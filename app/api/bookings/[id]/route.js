import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/adminAuth";
import { getDb } from "@/lib/db";

/**
 * PATCH /api/bookings/[id]
 * Updates date and time when a logged-in customer confirms an appointment.
 */
export async function PATCH(req, { params }) {
  if (!getAuthenticatedAdmin(req)) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const { date, time, hostEmail, notes } = await req.json();

    if (!date || !time) {
      return NextResponse.json(
        { error: "Date and time are required" },
        { status: 400 }
      );
    }

    const db = getDb();
    const result = db
      .prepare(`
        UPDATE bookings
        SET date = ?, time = ?, host_email = COALESCE(?, host_email), notes = COALESCE(?, notes)
        WHERE id = ?
      `)
      .run(date, time, hostEmail || null, notes || null, id);

    if (result.changes === 0) {
      return NextResponse.json({ error: "Record not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: "Booking updated successfully",
      bookingId: Number(id),
    });
  } catch (error) {
    console.error("Error updating booking:", error);
    return NextResponse.json({ error: "Failed to update booking" }, { status: 500 });
  }
}

export async function DELETE(_req, { params }) {
  if (!getAuthenticatedAdmin(_req)) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const db = getDb();
    const result = db.prepare("DELETE FROM bookings WHERE id = ?").run(id);

    if (result.changes === 0) {
      return NextResponse.json({ error: "Record not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: "Record deleted successfully" });
  } catch (error) {
    console.error("Error deleting record:", error);
    return NextResponse.json({ error: "Failed to delete record" }, { status: 500 });
  }
}
