import { NextResponse } from "next/server";
import { getAuthenticatedAdmin } from "@/lib/adminAuth";
import { getDb } from "@/lib/db";
import { syncAllCustomersToGoogleSheet } from "@/lib/googleSheetPush";

/**
 * POST /api/customers/sync-sheet
 * Pushes all current customer, booking, patient form, and summary rows to Google Sheets.
 */
export async function POST(req) {
  if (!getAuthenticatedAdmin(req)) {
    return NextResponse.json(
      { error: "Authentication required" },
      { status: 401 }
    );
  }

  try {
    const db = getDb();
    const result = await syncAllCustomersToGoogleSheet(db);
    if (!result.configured) {
      return NextResponse.json(
        { error: "GOOGLE_SHEET_WEBHOOK_URL is not configured." },
        { status: 400 }
      );
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Error syncing all customers to Google Sheet:", error);
    return NextResponse.json(
      { error: "Failed to sync to Google Sheet." },
      { status: 500 }
    );
  }
}
