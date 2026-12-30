import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/adminAuth";
import { getDb } from "@/lib/db";
import { findAppointmentById } from "@/lib/repositories/appointments";
import {
  createSummary,
  listSummariesByAppointmentId,
  mapSummaryRow,
} from "@/lib/repositories/appointmentSummaries";
import { syncCustomerToGoogleSheet } from "@/lib/googleSheetPush";

/**
 * GET /api/appointments/[id]/summary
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

    const summaries = listSummariesByAppointmentId(db, id).map(mapSummaryRow);

    return NextResponse.json({ summaries });
  } catch (error) {
    console.error("Error fetching appointment summaries:", error);
    return NextResponse.json(
      { error: "Failed to fetch appointment summaries" },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/appointments/[id]/summary
 */
export async function PUT(req, { params }) {
  try {
    const authenticatedAdmin = getAuthenticatedAdmin(req);
    if (!authenticatedAdmin) {
      return NextResponse.json({ error: "Authentication required" }, { status: 401 });
    }

    const { id } = await params;
    const { actionDate, summary, date } = await req.json();
    const resolvedDate = actionDate || date;

    if (!resolvedDate) {
      return NextResponse.json(
        { error: "Admin and date are required" },
        { status: 400 }
      );
    }

    const db = getDb();
    const appointment = findAppointmentById(db, id);

    if (!appointment) {
      return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
    }

    const saved = createSummary(db, {
      appointmentId: id,
      adminId: authenticatedAdmin.admin_id,
      actionDate: resolvedDate,
      summary,
    });

    await syncCustomerToGoogleSheet(db, appointment.customer_id);

    return NextResponse.json({
      success: true,
      summary: mapSummaryRow(saved),
    });
  } catch (error) {
    console.error("Error saving appointment summary:", error);
    return NextResponse.json(
      { error: "Failed to save appointment summary" },
      { status: 500 }
    );
  }
}
