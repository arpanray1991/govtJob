import { NextResponse } from "next/server";
import { safeNext } from "@/lib/exam-utils";

export async function GET(request: Request) {
  const url = new URL(request.url);
  return NextResponse.redirect(new URL(safeNext(url.searchParams.get("next")), url.origin));
}
