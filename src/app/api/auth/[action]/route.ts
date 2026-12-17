import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { getPool, uuid } from "@/lib/mysql";
import { createSession, currentUserId, sessionCookie } from "@/lib/auth";

export async function POST(request: NextRequest, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  const pool = await getPool();

  if (action === "signout") {
    const response = NextResponse.json({ data: true });
    response.cookies.set(sessionCookie, "", { httpOnly: true, path: "/", maxAge: 0 });
    return response;
  }

  const body = await request.json();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  if (!email || password.length < (action === "signup" ? 8 : 1)) {
    return NextResponse.json({ error: "Valid email and password are required." }, { status: 400 });
  }

  if (action === "signup") {
    const [[existing]] = await pool.query<any[]>("SELECT id FROM users WHERE email = ? LIMIT 1", [email]);
    if (existing) return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    const [[{ count }]] = await pool.query<any[]>("SELECT COUNT(*) AS count FROM users");
    const id = uuid();
    const fullName = String(body.full_name || "").trim().slice(0, 80);
    await pool.query(
      "INSERT INTO users (id,email,password_hash,full_name,is_admin) VALUES (?,?,?,?,?)",
      [id, email, await bcrypt.hash(password, 12), fullName, Number(count) === 0]
    );
    const response = NextResponse.json({ data: { id } });
    response.cookies.set(sessionCookie, createSession(id), { httpOnly: true, sameSite: "lax", secure: false, path: "/", maxAge: 7 * 24 * 60 * 60 });
    return response;
  }

  if (action === "signin") {
    const [[user]] = await pool.query<any[]>("SELECT * FROM users WHERE email = ? LIMIT 1", [email]);
    if (!user || !(await bcrypt.compare(password, user.password_hash))) {
      return NextResponse.json({ error: "Invalid email or password." }, { status: 401 });
    }
    await pool.query("UPDATE users SET last_sign_in_at = CURRENT_TIMESTAMP WHERE id = ?", [user.id]);
    const response = NextResponse.json({ data: { id: user.id } });
    response.cookies.set(sessionCookie, createSession(user.id), { httpOnly: true, sameSite: "lax", secure: false, path: "/", maxAge: 7 * 24 * 60 * 60 });
    return response;
  }

  return NextResponse.json({ error: "Unknown auth action." }, { status: 404 });
}

export async function GET(_request: NextRequest, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (action !== "me") return NextResponse.json({ error: "Not found" }, { status: 404 });
  const id = await currentUserId();
  if (!id) return NextResponse.json({ data: null });
  const pool = await getPool();
  const [[user]] = await pool.query<any[]>("SELECT id,email,full_name,avatar_url,is_admin FROM users WHERE id = ? LIMIT 1", [id]);
  if (!user) return NextResponse.json({ data: null });
  return NextResponse.json({
    data: {
      id: user.id,
      email: user.email,
      user_metadata: { full_name: user.full_name, avatar_url: user.avatar_url }
    }
  });
}

export async function PUT(request: NextRequest) {
  const id = await currentUserId();
  if (!id) return NextResponse.json({ error: "Sign in to update your profile." }, { status: 401 });
  const body = await request.json();
  const fullName = String(body.full_name || "").trim().slice(0, 80);
  if (!fullName) return NextResponse.json({ error: "Full name is required." }, { status: 400 });
  const pool = await getPool();
  await pool.query("UPDATE users SET full_name = ? WHERE id = ?", [fullName, id]);
  return NextResponse.json({ data: true });
}
