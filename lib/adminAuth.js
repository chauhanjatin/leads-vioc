import { getDb } from "@/lib/db";
import { findAdminById } from "@/lib/repositories/adminUsers";
import { SESSION_COOKIE, verifyAdminSession } from "@/lib/security";

export function getAuthenticatedAdmin(req) {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const session = verifyAdminSession(token);
  if (!session) return null;

  const admin = findAdminById(getDb(), session.adminId);
  return admin || null;
}