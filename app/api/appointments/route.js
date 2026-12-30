import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { PENDING_DATE, PENDING_TIME } from "@/lib/constants";
import { sendAppointmentNotification } from "@/lib/email";
import {
  createCustomer,
  findCustomerByEmail,
  findCustomerById,
  updateCustomer,
} from "@/lib/repositories/customers";
import { upsertAppointment } from "@/lib/repositories/appointments";
import { syncCustomerToGoogleSheet } from "@/lib/googleSheetPush";

/**
 * POST /api/appointments
 * Creates or updates an appointment for a customer.
 */
export async function POST(req) {
  try {
    const body = await req.json();
    const {
      customerId,
      customerName,
      customerEmail,
      customerMobile,
      clientName,
      clientEmail,
      clientMobile,
      appotDate,
      appotTime,
      date,
      time,
    } = body;

    const name = (customerName || clientName || "").trim();
    const email = (customerEmail || clientEmail || "").trim().toLowerCase();
    const mobile = (customerMobile || clientMobile || "").trim();
    const appointmentDate = appotDate || date || PENDING_DATE;
    const appointmentTime = appotTime || time || PENDING_TIME;

    const db = getDb();
    let resolvedCustomerId = customerId;
    let appointmentContact = { name, email, mobile };

    if (resolvedCustomerId) {
      const customer = findCustomerById(db, resolvedCustomerId);
      if (!customer) {
        return NextResponse.json({ error: "Customer not found" }, { status: 404 });
      }

      appointmentContact = {
        name: name || customer.customer_name,
        email: email || customer.customer_email,
        mobile: mobile || customer.customer_mobile,
      };

      if (name || mobile) {
        updateCustomer(db, resolvedCustomerId, {
          name: name || customer.customer_name,
          mobile: mobile || customer.customer_mobile,
        });
      }
    } else if (email) {
      const existing = findCustomerByEmail(db, email);

      if (existing) {
        resolvedCustomerId = existing.customer_id;
        appointmentContact = {
          name: name || existing.customer_name,
          email: email || existing.customer_email,
          mobile: mobile || existing.customer_mobile,
        };
        if (name || mobile) {
          updateCustomer(db, resolvedCustomerId, {
            name: name || existing.customer_name,
            mobile: mobile || existing.customer_mobile,
          });
        }
      } else if (name && mobile) {
        const result = createCustomer(db, { name, email, mobile });
        resolvedCustomerId = result.lastInsertRowid;
        appointmentContact = { name, email, mobile };
      } else {
        return NextResponse.json(
          { error: "Customer details are required" },
          { status: 400 }
        );
      }
    } else {
      return NextResponse.json(
        { error: "Customer id or email is required" },
        { status: 400 }
      );
    }

    const appointmentId = upsertAppointment(db, {
      customerId: resolvedCustomerId,
      appotDate: appointmentDate,
      appotTime: appointmentTime,
    });

    await syncCustomerToGoogleSheet(db, resolvedCustomerId);

    try {
      await sendAppointmentNotification({
        ...appointmentContact,
        date: appointmentDate,
        time: appointmentTime,
      });
    } catch (emailError) {
      console.error("Error sending appointment notification:", emailError);
    }

    return NextResponse.json({
      success: true,
      message: "Appointment saved successfully",
      customerId: resolvedCustomerId,
      appointmentId,
    });
  } catch (error) {
    console.error("Error saving appointment:", error);
    return NextResponse.json({ error: "Failed to save appointment" }, { status: 500 });
  }
}
