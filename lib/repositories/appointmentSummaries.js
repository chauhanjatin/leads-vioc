export function listSummariesByAppointmentId(db, appointmentId) {
  return db
    .prepare(`
      SELECT
        s.appot_summary_id,
        s.appointment_id,
        s.admin_id,
        s.action_date,
        s.summary,
        s.created_at,
        u.username AS admin_name
      FROM appointment_summary s
      JOIN admin_users u ON u.admin_id = s.admin_id
      WHERE s.appointment_id = ?
      ORDER BY s.created_at ASC
    `)
    .all(appointmentId);
}

export function listAllSummaries(db) {
  return db
    .prepare(`
      SELECT
        s.appot_summary_id,
        s.appointment_id,
        s.admin_id,
        s.action_date,
        s.summary,
        s.created_at,
        u.username AS admin_name
      FROM appointment_summary s
      JOIN admin_users u ON u.admin_id = s.admin_id
      ORDER BY s.created_at ASC
    `)
    .all();
}

export function createSummary(db, { appointmentId, adminId, actionDate, summary }) {
  const result = db
    .prepare(`
      INSERT INTO appointment_summary (appointment_id, admin_id, action_date, summary)
      VALUES (?, ?, ?, ?)
    `)
    .run(appointmentId, adminId, actionDate, summary || "");

  return db
    .prepare(`
      SELECT
        s.appot_summary_id,
        s.appointment_id,
        s.admin_id,
        s.action_date,
        s.summary,
        s.created_at,
        u.username AS admin_name
      FROM appointment_summary s
      JOIN admin_users u ON u.admin_id = s.admin_id
      WHERE s.appot_summary_id = ?
    `)
    .get(result.lastInsertRowid);
}

export function mapSummaryRow(row) {
  return {
    id: row.appot_summary_id,
    adminId: row.admin_id,
    admin: row.admin_name,
    date: row.action_date,
    summary: row.summary || "",
    createdAt: row.created_at,
  };
}
