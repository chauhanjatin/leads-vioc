import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/adminAuth";
import { getDb } from "@/lib/db";
import {
  deleteAppointment,
  findAppointmentById,
} from "@/lib/repositories/appointments";

/**
 * GET /api/appointments/[id]
 */
export async function GET(_req, { params }) {
  if (!getAuthenticatedAdmin(_req)) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const db = getDb();
    const appointment = findAppointmentById(db, id);

    if (!appointment) {
      return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
    }

    return NextResponse.json({
      appointmentId: appointment.appointment_id,
      customerId: appointment.customer_id,
      appotDate: appointment.appot_date,
      appotTime: appointment.appot_time,
      createdAt: appointment.created_at,
    });
  } catch (error) {
    console.error("Error fetching appointment:", error);
    return NextResponse.json({ error: "Failed to fetch appointment" }, { status: 500 });
  }
}

/**
 * DELETE /api/appointments/[id]
 */
export async function DELETE(_req, { params }) {
  if (!getAuthenticatedAdmin(_req)) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const db = getDb();
    const result = deleteAppointment(db, id);

    if (result.changes === 0) {
      return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Appointment deleted successfully" });
  } catch (error) {
    console.error("Error deleting appointment:", error);
    return NextResponse.json({ error: "Failed to delete appointment" }, { status: 500 });
  }
}
