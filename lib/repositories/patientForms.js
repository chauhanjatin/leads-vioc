/**
 * Insert or update a customer's VIOC / Google Form answers.
 */
export function upsertPatientForm(
  db,
  {
    customerId,
    age = "",
    city = "",
    treatment = "",
    previousTreatment = "",
    preferredContactTime = "",
    additionalInfo = "",
    answersJson = "",
  }
) {
  const result = db
    .prepare(`
      INSERT INTO patient_forms (
        customer_id,
        age,
        city,
        treatment,
        previous_treatment,
        preferred_contact_time,
        additional_info,
        answers_json
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(customer_id) DO UPDATE SET
        age = excluded.age,
        city = excluded.city,
        treatment = excluded.treatment,
        previous_treatment = excluded.previous_treatment,
        preferred_contact_time = excluded.preferred_contact_time,
        additional_info = excluded.additional_info,
        answers_json = CASE
          WHEN excluded.answers_json != '' THEN excluded.answers_json
          ELSE patient_forms.answers_json
        END,
        updated_at = CURRENT_TIMESTAMP
    `)
    .run(
      customerId,
      (age || "").trim(),
      (city || "").trim(),
      (treatment || "").trim(),
      (previousTreatment || "").trim(),
      (preferredContactTime || "").trim(),
      (additionalInfo || "").trim(),
      answersJson || ""
    );

  return result.lastInsertRowid;
}

/**
 * Record when a customer submits the embedded Google Form iframe so it can be
 * matched to a Google Sheet row without requiring an Email field in the form.
 */
export function recordPatientFormSubmission(db, { customerId, submittedAt }) {
  return db
    .prepare(`
      INSERT INTO patient_form_submissions (customer_id, submitted_at)
      VALUES (?, ?)
    `)
    .run(customerId, submittedAt || new Date().toISOString());
}

export function listUnmatchedFormSubmissions(db) {
  return db
    .prepare(`
      SELECT submission_id, customer_id, submitted_at
      FROM patient_form_submissions
      WHERE matched_sheet_key IS NULL
      ORDER BY submission_id ASC
    `)
    .all();
}

export function markFormSubmissionMatched(db, submissionId, sheetKey) {
  return db
    .prepare(`
      UPDATE patient_form_submissions
      SET matched_sheet_key = ?
      WHERE submission_id = ?
    `)
    .run(sheetKey, submissionId);
}

export function isSheetKeyMatched(db, sheetKey) {
  const row = db
    .prepare(`
      SELECT submission_id
      FROM patient_form_submissions
      WHERE matched_sheet_key = ?
      LIMIT 1
    `)
    .get(sheetKey);
  return Boolean(row);
}
