import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getAuthenticatedAdmin } from "@/lib/adminAuth";
import { PENDING_DATE, PENDING_TIME } from "@/lib/constants";

export async function GET(req) {
  if (!getAuthenticatedAdmin(req)) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const db = getDb();

    const totalCustomers = db
      .prepare("SELECT COUNT(*) as count FROM customers")
      .get().count;

    const totalAppointments = db
      .prepare("SELECT COUNT(*) as count FROM appointment")
      .get().count;

    const pendingAppointments = db
      .prepare(`
        SELECT COUNT(*) as count
        FROM appointment
        WHERE appot_date = ? OR appot_time = ?
      `)
      .get(PENDING_DATE, PENDING_TIME).count;

    const confirmedAppointments = totalAppointments - pendingAppointments;

    const recentCustomers = db
      .prepare(`
        SELECT
          c.customer_id,
          c.customer_name,
          c.customer_email,
          c.customer_mobile,
          c.created_at,
          a.appointment_id,
          a.appot_date,
          a.appot_time
        FROM customers c
        LEFT JOIN appointment a ON a.customer_id = c.customer_id
        ORDER BY c.created_at DESC
        LIMIT 5
      `)
      .all();

    return NextResponse.json({
      totalCustomers,
      totalAppointments,
      pendingAppointments,
      confirmedAppointments,
      recentCustomers,
    });
  } catch (error) {
    console.error("Error getting stats:", error);
    return NextResponse.json({ error: "Failed to get stats" }, { status: 500 });
  }
}
