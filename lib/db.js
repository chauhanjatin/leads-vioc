import { DatabaseSync as Database } from "node:sqlite";
import os from "node:os";
import path from "path";
import fs from "fs";
import { hashPassword } from "@/lib/security";

let dbInstance = null;

function tableExists(db, name) {
  const row = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?")
    .get(name);
  return Boolean(row);
}

function columnExists(db, table, column) {
  const columns = db.prepare(`PRAGMA table_info(${table})`).all();
  return columns.some((col) => col.name === column);
}

function migrateLegacySchema(db) {
  if (!tableExists(db, "bookings")) {
    return;
  }

  db.exec("BEGIN");
  try {
    const bookings = db.prepare("SELECT * FROM bookings ORDER BY id ASC").all();

    for (const booking of bookings) {
      const email = (booking.client_email || "").trim().toLowerCase();
      if (!email) continue;

      let customer = db
        .prepare("SELECT customer_id FROM customers WHERE LOWER(customer_email) = ?")
        .get(email);

      if (!customer) {
        const result = db
          .prepare(`
            INSERT INTO customers (customer_name, customer_email, customer_mobile, created_at)
            VALUES (?, ?, ?, ?)
          `)
          .run(
            booking.client_name || "",
            email,
            booking.client_mobile || "",
            booking.created_at || new Date().toISOString()
          );
        customer = { customer_id: result.lastInsertRowid };
      }

      const existingAppointment = db
        .prepare("SELECT appointment_id FROM appointment WHERE customer_id = ?")
        .get(customer.customer_id);

      let appointmentId = existingAppointment?.appointment_id;

      if (appointmentId) {
        db.prepare(`
          UPDATE appointment
          SET appot_date = ?, appot_time = ?
          WHERE appointment_id = ?
        `).run(booking.date || "-", booking.time || "-", appointmentId);
      } else {
        const result = db
          .prepare(`
            INSERT INTO appointment (customer_id, appot_date, appot_time, created_at)
            VALUES (?, ?, ?, ?)
          `)
          .run(
            customer.customer_id,
            booking.date || "-",
            booking.time || "-",
            booking.created_at || new Date().toISOString()
          );
        appointmentId = result.lastInsertRowid;
      }

      if (tableExists(db, "booking_actions")) {
        const actions = db
          .prepare("SELECT * FROM booking_actions WHERE booking_id = ?")
          .all(booking.id);

        for (const action of actions) {
          let admin = db
            .prepare("SELECT admin_id FROM admin_users WHERE username = ?")
            .get(action.admin);

          if (!admin) {
            const adminResult = db
              .prepare("INSERT INTO admin_users (username, password, role) VALUES (?, ?, ?)")
              .run(action.admin, "password123", "admin");
            admin = { admin_id: adminResult.lastInsertRowid };
          }

          db.prepare(`
            INSERT INTO appointment_summary (appointment_id, admin_id, action_date, summary, created_at)
            VALUES (?, ?, ?, ?, ?)
          `).run(
            appointmentId,
            admin.admin_id,
            action.action_date || "",
            action.summary || "",
            action.created_at || new Date().toISOString()
          );
        }
      }

      if (booking.action_admin) {
        let admin = db
          .prepare("SELECT admin_id FROM admin_users WHERE username = ?")
          .get(booking.action_admin);

        if (!admin) {
          const adminResult = db
            .prepare("INSERT INTO admin_users (username, password, role) VALUES (?, ?, ?)")
            .run(booking.action_admin, "password123", "admin");
          admin = { admin_id: adminResult.lastInsertRowid };
        }

        const duplicate = db
          .prepare(`
            SELECT appot_summary_id FROM appointment_summary
            WHERE appointment_id = ? AND admin_id = ? AND action_date = ?
          `)
          .get(appointmentId, admin.admin_id, booking.action_date || "");

        if (!duplicate) {
          db.prepare(`
            INSERT INTO appointment_summary (appointment_id, admin_id, action_date, summary, created_at)
            VALUES (?, ?, ?, ?, ?)
          `).run(
            appointmentId,
            admin.admin_id,
            booking.action_date || "",
            booking.action_summary || "",
            booking.created_at || new Date().toISOString()
          );
        }
      }
    }

    db.exec("DROP TABLE IF EXISTS booking_actions");
    db.exec("DROP TABLE IF EXISTS bookings");
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function migrateAdminUsersTable(db) {
  if (!tableExists(db, "admin_users")) {
    return;
  }

  if (columnExists(db, "admin_users", "admin_id")) {
    return;
  }

  if (!columnExists(db, "admin_users", "id")) {
    return;
  }

  db.exec(`
    CREATE TABLE admin_users_new (
      admin_id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    INSERT INTO admin_users_new (admin_id, username, password, role, created_at)
    SELECT id, username, password, role, created_at FROM admin_users;

    DROP TABLE admin_users;
    ALTER TABLE admin_users_new RENAME TO admin_users;
  `);
}

function migrateAdminPasswords(db) {
  const users = db.prepare("SELECT admin_id, password FROM admin_users").all();
  for (const user of users) {
    if (!user.password.startsWith("scrypt$")) {
      db.prepare("UPDATE admin_users SET password = ? WHERE admin_id = ?").run(
        hashPassword(user.password),
        user.admin_id,
      );
    }
  }
}

function resolveDbPath() {
  const localDir = path.join(process.cwd(), "data");
  if (!process.env.VERCEL) {
    try {
      if (!fs.existsSync(localDir)) {
        fs.mkdirSync(localDir, { recursive: true });
      }
      fs.accessSync(localDir, fs.constants.W_OK);
      return path.join(localDir, "vioc_database.db");
    } catch {
      // Fall through to writable temp directory on read-only serverless hosts
    }
  }

  const tmpDir = path.join(os.tmpdir(), "vioc-data");
  if (!fs.existsSync(tmpDir)) {
    fs.mkdirSync(tmpDir, { recursive: true });
  }
  return path.join(tmpDir, "vioc_database.db");
}

export function getDb() {
  if (dbInstance) {
    return dbInstance;
  }

  const dbPath = resolveDbPath();
  const db = new Database(dbPath);

  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");

  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_users (
      admin_id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS customers (
      customer_id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_name TEXT NOT NULL,
      customer_email TEXT NOT NULL UNIQUE,
      customer_mobile TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS appointment (
      appointment_id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL UNIQUE,
      appot_date TEXT NOT NULL DEFAULT '-',
      appot_time TEXT NOT NULL DEFAULT '-',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS appointment_summary (
      appot_summary_id INTEGER PRIMARY KEY AUTOINCREMENT,
      appointment_id INTEGER NOT NULL,
      admin_id INTEGER NOT NULL,
      action_date TEXT NOT NULL,
      summary TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (appointment_id) REFERENCES appointment(appointment_id) ON DELETE CASCADE,
      FOREIGN KEY (admin_id) REFERENCES admin_users(admin_id)
    );

    CREATE TABLE IF NOT EXISTS patient_forms (
      patient_form_id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL UNIQUE,
      age TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT '',
      treatment TEXT NOT NULL DEFAULT '',
      previous_treatment TEXT NOT NULL DEFAULT '',
      preferred_contact_time TEXT NOT NULL DEFAULT '',
      additional_info TEXT DEFAULT '',
      answers_json TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS patient_form_submissions (
      submission_id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      submitted_at TEXT NOT NULL,
      matched_sheet_key TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE CASCADE
    );
  `);

  if (
    tableExists(db, "patient_forms") &&
    !columnExists(db, "patient_forms", "answers_json")
  ) {
    db.exec("ALTER TABLE patient_forms ADD COLUMN answers_json TEXT DEFAULT '';");
  }

  migrateAdminUsersTable(db);
  migrateLegacySchema(db);

  const seedAdmins = [
    ["Admin1", "password123", "admin"],
    ["Admin2", "password123", "admin"],
    ["Admin3", "password123", "admin"],
    ["admin", "password123", "Super Admin"],
    ["admin@vioc.com", "password123", "Super Admin"],
    ["admin2", "password123", "Super Admin"],
  ];

  const insertAdmin = db.prepare(
    "INSERT OR IGNORE INTO admin_users (username, password, role) VALUES (?, ?, ?)"
  );

  for (const [username, password, role] of seedAdmins) {
    insertAdmin.run(username, password, role);
  }

  migrateAdminPasswords(db);

  console.log(`[SQLite] Database initialized at: ${dbPath}`);

  dbInstance = db;
  return dbInstance;
}
