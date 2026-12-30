import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/adminAuth";
import { getDb } from "@/lib/db";

/** Placeholder used when a customer logs in but has not booked yet. */
export const PENDING_DATE = "-";
export const PENDING_TIME = "-";

/**
 * POST /api/bookings
 *
 * Creates a new record, or updates an existing one by id / email
 * (same behaviour as the old PHP endpoint).
 */
export async function POST(req) {
  try {
    const body = await req.json();
    const {
      id,
      date,
      time,
      clientName,
      clientEmail,
      clientMobile,
      hostEmail,
      notes,
    } = body;

    if (!clientName || !clientEmail || !clientMobile) {
      return NextResponse.json(
        { error: "Name, email, and mobile are required" },
        { status: 400 }
      );
    }

    const bookingDate = date || PENDING_DATE;
    const bookingTime = time || PENDING_TIME;
    const email = clientEmail.trim().toLowerCase();
    const name = clientName.trim();
    const mobile = clientMobile.trim();
    const host = hostEmail || "";
    const note = notes || "";

    const db = getDb();

    // Update by numeric id when provided
    if (id != null && id !== "" && !String(id).startsWith("lead_")) {
      const existingById = db
        .prepare("SELECT id FROM bookings WHERE id = ?")
        .get(id);

      if (existingById) {
        db.prepare(`
          UPDATE bookings
          SET
            client_name = ?,
            client_email = ?,
            client_mobile = ?,
            date = CASE WHEN ? = '-' THEN date ELSE ? END,
            time = CASE WHEN ? = '-' THEN time ELSE ? END,
            host_email = CASE WHEN ? = '' THEN host_email ELSE ? END,
            notes = CASE WHEN ? = '' THEN notes ELSE ? END
          WHERE id = ?
        `).run(
          name,
          email,
          mobile,
          bookingDate,
          bookingDate,
          bookingTime,
          bookingTime,
          host,
          host,
          note,
          note,
          id
        );

        return NextResponse.json({
          success: true,
          message: "Record updated successfully",
          bookingId: Number(id),
        });
      }
    }

    // Update by email if a prior lead/booking exists
    const existingByEmail = db
      .prepare(
        "SELECT id FROM bookings WHERE LOWER(client_email) = LOWER(?) ORDER BY created_at DESC LIMIT 1"
      )
      .get(email);

    if (existingByEmail) {
      db.prepare(`
        UPDATE bookings
        SET
          client_name = ?,
          client_mobile = ?,
          date = CASE WHEN ? = '-' THEN date ELSE ? END,
          time = CASE WHEN ? = '-' THEN time ELSE ? END,
          host_email = CASE WHEN ? = '' THEN host_email ELSE ? END,
          notes = CASE WHEN ? = '' THEN notes ELSE ? END
        WHERE id = ?
      `).run(
        name,
        mobile,
        bookingDate,
        bookingDate,
        bookingTime,
        bookingTime,
        host,
        host,
        note,
        note,
        existingByEmail.id
      );

      return NextResponse.json({
        success: true,
        message: "Record updated successfully",
        bookingId: existingByEmail.id,
      });
    }

    const result = db
      .prepare(`
        INSERT INTO bookings (
          date, time, client_name, client_email, client_mobile,
          host_email, notes
        )
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `)
      .run(bookingDate, bookingTime, name, email, mobile, host, note);

    return NextResponse.json(
      {
        success: true,
        message: "Record saved successfully",
        bookingId: result.lastInsertRowid,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error saving booking:", error);
    return NextResponse.json({ error: "Failed to save record" }, { status: 500 });
  }
}

/**
 * GET /api/bookings
 * Returns all customer records (logins and bookings), newest first.
 */
export async function GET(request) {
  if (!getAuthenticatedAdmin(request)) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const db = getDb();
    const bookings = db
      .prepare(`
        SELECT * FROM bookings
        ORDER BY created_at DESC
      `)
      .all();
    return NextResponse.json(bookings);
  } catch (error) {
    console.error("Error fetching bookings:", error);
    return NextResponse.json({ error: "Failed to fetch bookings" }, { status: 500 });
  }
}
