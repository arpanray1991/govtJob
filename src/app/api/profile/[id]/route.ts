import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/mysql";
import { currentUserId } from "@/lib/auth";

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const current = await currentUserId();
  if (!current || current !== id) return NextResponse.json({ error: "Sign in to view this profile." }, { status: 401 });
  const pool = await getPool();
  const [[profile]] = await pool.query<any[]>("SELECT full_name,avatar_url FROM users WHERE id = ? LIMIT 1", [id]);
  if (!profile) return NextResponse.json({ error: "Profile not found." }, { status: 404 });
  return NextResponse.json({ data: profile });
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const current = await currentUserId();
  if (!current || current !== id) return NextResponse.json({ error: "Sign in to update this profile." }, { status: 401 });
  const body = await request.json();
  const pool = await getPool();
  await pool.query("UPDATE users SET full_name = ?, avatar_url = ? WHERE id = ?", [
    String(body.full_name || "").trim().slice(0, 80),
    body.avatar_url ? String(body.avatar_url).trim().slice(0, 2048) : null,
    id
  ]);
  return NextResponse.json({ data: true });
}
