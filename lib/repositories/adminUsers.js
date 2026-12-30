import { hashPassword, verifyPassword } from "@/lib/security";

export function findAdminByCredentials(db, username, password) {
  const user = db
    .prepare(`
      SELECT admin_id, username, password, role
      FROM admin_users
      WHERE LOWER(username) = LOWER(?)
    `)
    .get(username.trim());

  if (!user || !verifyPassword(password, user.password)) return null;

  if (!user.password.startsWith("scrypt$")) {
    db.prepare("UPDATE admin_users SET password = ? WHERE admin_id = ?").run(
      hashPassword(password),
      user.admin_id,
    );
  }

  return user;
}

export function findAdminById(db, adminId) {
  return db
    .prepare(`
      SELECT admin_id, username, role, created_at
      FROM admin_users
      WHERE admin_id = ?
    `)
    .get(adminId);
}

export function listAdmins(db) {
  return db
    .prepare(`
      SELECT admin_id, username, role, created_at
      FROM admin_users
      ORDER BY admin_id ASC
    `)
    .all();
}

export function createAdmin(db, { username, password, role = "admin" }) {
  return db
    .prepare(`
      INSERT INTO admin_users (username, password, role)
      VALUES (?, ?, ?)
    `)
    .run(username.trim(), hashPassword(password), role);
}
