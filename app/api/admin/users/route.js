import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/adminAuth";
import { getDb } from "@/lib/db";
import { createAdmin, listAdmins } from "@/lib/repositories/adminUsers";

export async function GET(req) {
  if (!getAuthenticatedAdmin(req)) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const db = getDb();
    const users = listAdmins(db).map((user) => ({
      adminId: user.admin_id,
      username: user.username,
      role: user.role,
      createdAt: user.created_at,
    }));

    return NextResponse.json(users);
  } catch (error) {
    console.error("Error fetching admin users:", error);
    return NextResponse.json({ error: "Failed to fetch admin users" }, { status: 500 });
  }
}

export async function POST(request) {
  if (!getAuthenticatedAdmin(request)) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const { username, password, role } = await request.json();

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username and password are required" },
        { status: 400 }
      );
    }

    const db = getDb();
    const existing = db
      .prepare("SELECT admin_id FROM admin_users WHERE username = ?")
      .get(username);

    if (existing) {
      return NextResponse.json(
        { error: "Username already exists" },
        { status: 409 }
      );
    }

    const result = createAdmin(db, { username, password, role });

    return NextResponse.json(
      { success: true, adminId: result.lastInsertRowid },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating admin user:", error);
    return NextResponse.json({ error: "Failed to create admin user" }, { status: 500 });
  }
}
