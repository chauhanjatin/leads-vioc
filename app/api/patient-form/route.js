import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import {
  createCustomer,
  findCustomerByEmail,
  findCustomerById,
} from "@/lib/repositories/customers";
import { upsertPatientForm } from "@/lib/repositories/patientForms";
import { syncCustomerToGoogleSheet } from "@/lib/googleSheetPush";
import {
  OTHER_OPTION_VALUE,
  validatePatientFormValues,
} from "@/lib/patientForm";

function resolveCustomerId(db, body) {
  if (body?.customerId) {
    const customer = findCustomerById(db, body.customerId);
    if (customer) {
      return customer.customer_id;
    }
  }

  if (body?.customerEmail) {
    const email = String(body.customerEmail).trim().toLowerCase();
    if (email) {
      const existing = findCustomerByEmail(db, email);
      if (existing) {
        return existing.customer_id;
      }
      if (body?.customerName && body?.customerMobile) {
        const created = createCustomer(db, {
          name: String(body.customerName),
          email,
          mobile: String(body.customerMobile),
        });
        return created.lastInsertRowid;
      }
    }
  }

  return null;
}

/**
 * POST /api/patient-form
 * Validates and saves patient questionnaire answers into SQLite for the dashboard.
 */
export async function POST(req) {
  try {
    const body = await req.json();
    const values = {
      age: body?.age || "",
      ageOther: body?.ageOther || "",
      city: body?.city || "",
      treatment: body?.treatment || "",
      previousTreatment: body?.previousTreatment || "",
      preferredContactTime: body?.preferredContactTime || "",
      additionalInfo: body?.additionalInfo || "",
    };

    const errors = validatePatientFormValues(values);
    if (Object.keys(errors).length > 0) {
      return NextResponse.json(
        { error: "Please complete all required fields.", errors },
        { status: 400 }
      );
    }

    const db = getDb();
    const resolvedCustomerId = resolveCustomerId(db, body);

    if (!resolvedCustomerId) {
      return NextResponse.json(
        { error: "Customer session not found. Please start from the intake form." },
        { status: 400 }
      );
    }

    const displayAge =
      values.age === OTHER_OPTION_VALUE
        ? values.ageOther.trim()
        : values.age;

    upsertPatientForm(db, {
      customerId: resolvedCustomerId,
      age: displayAge,
      city: values.city,
      treatment: values.treatment,
      previousTreatment: values.previousTreatment,
      preferredContactTime: values.preferredContactTime,
      additionalInfo: values.additionalInfo,
    });

    await syncCustomerToGoogleSheet(db, resolvedCustomerId);

    return NextResponse.json({
      success: true,
      customerId: resolvedCustomerId,
    });
  } catch (error) {
    console.error("Error saving patient form:", error);
    return NextResponse.json(
      { error: "Failed to save patient form." },
      { status: 500 }
    );
  }
}
