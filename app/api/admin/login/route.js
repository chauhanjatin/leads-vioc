import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { findAdminByCredentials } from "@/lib/repositories/adminUsers";
import {
  createAdminSession,
  getAdminSessionCookieOptions,
  SESSION_COOKIE,
} from "@/lib/security";

export async function POST(req) {
  try {
    const { username, password } = await req.json();
    if (!username || !password) {
      return NextResponse.json(
        { error: "Username and password are required" },
        { status: 400 }
      );
    }

    const db = getDb();
    const user = findAdminByCredentials(db, username, password);

    if (user) {
      const response = NextResponse.json({
        success: true,
        user: {
          adminId: user.admin_id,
          username: user.username,
          role: user.role,
        },
      });
      response.cookies.set(
        SESSION_COOKIE,
        createAdminSession(user),
        getAdminSessionCookieOptions(),
      );
      return response;
    }

    return NextResponse.json(
      { success: false, error: "Invalid username or password" },
      { status: 401 }
    );
  } catch (error) {
    console.error("Login verification error:", error);
    return NextResponse.json(
      { error: "Server authentication error" },
      { status: 500 }
    );
  }
}
