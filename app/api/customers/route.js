import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/adminAuth";
import { getDb } from "@/lib/db";
import { sendLeadNotification } from "@/lib/email";
import {
  createCustomer,
  findCustomerByEmail,
  listCustomersWithAppointments,
  updateCustomer,
} from "@/lib/repositories/customers";
import {
  listAllSummaries,
  mapSummaryRow,
} from "@/lib/repositories/appointmentSummaries";
import { syncCustomerToGoogleSheet } from "@/lib/googleSheetPush";

/**
 * GET /api/customers
 * Returns customers with appointment data and summaries for the dashboard.
 */
export async function GET(req) {
  if (!getAuthenticatedAdmin(req)) {
    return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  }

  try {
    const db = getDb();
    const customers = listCustomersWithAppointments(db);
    const summaries = listAllSummaries(db);

    const summariesByAppointment = {};
    for (const summary of summaries) {
      if (!summariesByAppointment[summary.appointment_id]) {
        summariesByAppointment[summary.appointment_id] = [];
      }
      summariesByAppointment[summary.appointment_id].push(mapSummaryRow(summary));
    }

    const result = customers.map((row) => ({
      customerId: row.customer_id,
      customerName: row.customer_name,
      customerEmail: row.customer_email,
      customerMobile: row.customer_mobile,
      createdAt: row.customer_created_at,
      appointmentId: row.appointment_id || null,
      appotDate: row.appot_date || null,
      appotTime: row.appot_time || null,
      appointmentCreatedAt: row.appointment_created_at || null,
      patientForm: row.patient_form_id
        ? {
            patientFormId: row.patient_form_id,
            age: row.pf_age,
            city: row.pf_city,
            treatment: row.pf_treatment,
            previousTreatment: row.pf_previous_treatment,
            preferredContactTime: row.pf_preferred_contact_time,
            additionalInfo: row.pf_additional_info || "",
            answers: (() => {
              if (!row.pf_answers_json) return null;
              try {
                return JSON.parse(row.pf_answers_json);
              } catch {
                return null;
              }
            })(),
            submittedAt: row.pf_updated_at || row.pf_created_at || null,
          }
        : null,
      summaries: row.appointment_id
        ? summariesByAppointment[row.appointment_id] || []
        : [],
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error fetching customers:", error);
    return NextResponse.json({ error: "Failed to fetch customers" }, { status: 500 });
  }
}

/**
 * POST /api/customers
 * Creates or updates a customer from the intake form.
 */
export async function POST(req) {
  try {
    const body = await req.json();
    const {
      customerName,
      customerEmail,
      customerMobile,
      clientName,
      clientEmail,
      clientMobile,
    } = body;

    const name = (customerName || clientName || "").trim();
    const email = (customerEmail || clientEmail || "").trim().toLowerCase();
    const mobile = (customerMobile || clientMobile || "").trim();

    if (!name || !email || !mobile) {
      return NextResponse.json(
        { error: "Name, email, and mobile are required" },
        { status: 400 }
      );
    }

    const db = getDb();
    const existing = findCustomerByEmail(db, email);

    if (existing) {
      updateCustomer(db, existing.customer_id, { name, mobile });
      await syncCustomerToGoogleSheet(db, existing.customer_id);
      try {
        await sendLeadNotification({ name, email, mobile });
      } catch (emailError) {
        console.error("Error sending lead notification:", emailError);
      }
      return NextResponse.json({
        success: true,
        message: "Customer updated successfully",
        customerId: existing.customer_id,
      });
    }

    const result = createCustomer(db, { name, email, mobile });
    await syncCustomerToGoogleSheet(db, result.lastInsertRowid);

    try {
      await sendLeadNotification({ name, email, mobile });
    } catch (emailError) {
      console.error("Error sending lead notification:", emailError);
    }

    return NextResponse.json(
      {
        success: true,
        message: "Customer saved successfully",
        customerId: result.lastInsertRowid,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error saving customer:", error);
    return NextResponse.json({ error: "Failed to save customer" }, { status: 500 });
  }
}
