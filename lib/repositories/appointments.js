import { PENDING_DATE, PENDING_TIME } from "@/lib/constants";

export function findAppointmentByCustomerId(db, customerId) {
  return db
    .prepare("SELECT * FROM appointment WHERE customer_id = ?")
    .get(customerId);
}

export function findAppointmentById(db, appointmentId) {
  return db
    .prepare("SELECT * FROM appointment WHERE appointment_id = ?")
    .get(appointmentId);
}

export function upsertAppointment(db, { customerId, appotDate, appotTime }) {
  const existing = findAppointmentByCustomerId(db, customerId);

  if (existing) {
    db.prepare(`
      UPDATE appointment
      SET appot_date = ?, appot_time = ?
      WHERE customer_id = ?
    `).run(appotDate, appotTime, customerId);

    return existing.appointment_id;
  }

  const result = db
    .prepare(`
      INSERT INTO appointment (customer_id, appot_date, appot_time)
      VALUES (?, ?, ?)
    `)
    .run(customerId, appotDate, appotTime);

  return result.lastInsertRowid;
}

export function createPendingAppointment(db, customerId) {
  return upsertAppointment(db, {
    customerId,
    appotDate: PENDING_DATE,
    appotTime: PENDING_TIME,
  });
}

export function deleteAppointment(db, appointmentId) {
  return db
    .prepare("DELETE FROM appointment WHERE appointment_id = ?")
    .run(appointmentId);
}
