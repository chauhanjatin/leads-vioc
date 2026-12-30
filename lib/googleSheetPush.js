import {
  findCustomerWithDetailsById,
  listCustomersWithAppointments,
} from "./repositories/customers.js";
import {
  listAllSummaries,
  listSummariesByAppointmentId,
} from "./repositories/appointmentSummaries.js";

export const SHEET_HEADERS = [
  "Name",
  "Email",
  "Mobile Number",
  "Submitted Date",
  "Submitted Time",
  "Booking Date",
  "Booking Time",
  "Your Age",
  "City / Location",
  "Treatment",
  "Previous Treatment",
  "Preferred Contact Time",
  "Additional Information",
  "Latest Summary",
];

function formatDateDDMMYYYY(dateStr) {
  if (!dateStr || dateStr === "-") return "—";
  const parts = String(dateStr).split("-");
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day}-${month}-${year}`;
  }
  return dateStr;
}

function formatTimestampIST(timestamp) {
  if (!timestamp) return { date: "—", time: "—" };
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(timestamp)
    ? `${timestamp.replace(" ", "T")}Z`
    : timestamp;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return { date: timestamp, time: "—" };

  const dateFormatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  const timeFormatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });

  return {
    date: dateFormatter.format(parsed).replaceAll("/", "-"),
    time: timeFormatter.format(parsed),
  };
}

export function buildSheetRowArray(row, latestSummary = "—") {
  const hasAppointment =
    row.appointment_id && row.appot_date !== "-" && row.appot_time !== "-";
  const submitted = formatTimestampIST(row.customer_created_at);

  return [
    row.customer_name || "—",
    row.customer_email || "—",
    row.customer_mobile || "—",
    submitted.date,
    submitted.time,
    hasAppointment ? formatDateDDMMYYYY(row.appot_date) : "—",
    hasAppointment ? row.appot_time : "—",
    row.pf_age || "—",
    row.pf_city || "—",
    row.pf_treatment || "—",
    row.pf_previous_treatment || "—",
    row.pf_preferred_contact_time || "—",
    row.pf_additional_info || "—",
    latestSummary || "—",
  ];
}

async function postToSheetWebhook(payload) {
  const webhookUrl = process.env.GOOGLE_SHEET_WEBHOOK_URL?.trim();
  if (!webhookUrl) {
    return { synced: false, configured: false };
  }

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(5000),
    });
    return { synced: response.ok, configured: true, status: response.status };
  } catch (error) {
    console.warn("Google Sheet webhook error:", error?.message || error);
    return { synced: false, configured: true };
  }
}

export async function syncCustomerToGoogleSheet(db, customerId) {
  if (!process.env.GOOGLE_SHEET_WEBHOOK_URL?.trim() || !customerId) {
    return { synced: false, configured: false };
  }

  const row = findCustomerWithDetailsById(db, customerId);
  if (!row) return { synced: false, configured: true };

  let latestSummary = "—";
  if (row.appointment_id) {
    const summaries = listSummariesByAppointmentId(db, row.appointment_id);
    if (summaries.length > 0) {
      latestSummary = summaries[summaries.length - 1]?.summary || "—";
    }
  }

  return postToSheetWebhook({
    action: "upsert",
    headers: SHEET_HEADERS,
    email: row.customer_email,
    row: buildSheetRowArray(row, latestSummary),
  });
}

export async function syncAllCustomersToGoogleSheet(db) {
  if (!process.env.GOOGLE_SHEET_WEBHOOK_URL?.trim()) {
    return { synced: false, configured: false, count: 0 };
  }

  const customers = listCustomersWithAppointments(db);
  const summaries = listAllSummaries(db);
  const latestByAppointment = {};
  for (const s of summaries) {
    latestByAppointment[s.appointment_id] = s.summary || "—";
  }

  const rows = customers.map((row) =>
    buildSheetRowArray(
      row,
      row.appointment_id ? latestByAppointment[row.appointment_id] || "—" : "—"
    )
  );

  const result = await postToSheetWebhook({
    action: "replaceAll",
    headers: SHEET_HEADERS,
    rows,
  });

  return { ...result, count: rows.length };
}
