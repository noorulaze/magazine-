import { NextResponse } from "next/server";
import {
  clearSessionCookie,
  getRawSessionCookieToken,
  getSessionUser,
  revokeSessionToken,
} from "@/lib/auth";
import { verifySameOrigin } from "@/lib/security";

export async function POST(req: Request) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ error: "طلب غير مصرح به." }, { status: 403 });
  }
  const token = await getRawSessionCookieToken();
  await revokeSessionToken(token);
  await clearSessionCookie();
  return NextResponse.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }
  return NextResponse.json({ user });
}
