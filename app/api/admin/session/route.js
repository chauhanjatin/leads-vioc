import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/adminAuth";
import {
  getAdminSessionCookieOptions,
  SESSION_COOKIE,
} from "@/lib/security";

export async function GET(req) {
  const admin = getAuthenticatedAdmin(req);
  if (!admin) {
    return NextResponse.json({ authenticated: false }, { status: 401 });
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      adminId: admin.admin_id,
      username: admin.username,
      role: admin.role,
    },
  });
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set(SESSION_COOKIE, "", {
    ...getAdminSessionCookieOptions(),
    maxAge: 0,
  });
  return response;
}