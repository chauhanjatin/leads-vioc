export function findCustomerByEmail(db, email) {
  return db
    .prepare(`
      SELECT *
      FROM customers
      WHERE LOWER(customer_email) = LOWER(?)
    `)
    .get(email.trim());
}

export function findCustomerById(db, customerId) {
  return db
    .prepare("SELECT * FROM customers WHERE customer_id = ?")
    .get(customerId);
}

export function createCustomer(db, { name, email, mobile }) {
  return db
    .prepare(`
      INSERT INTO customers (customer_name, customer_email, customer_mobile)
      VALUES (?, ?, ?)
    `)
    .run(name.trim(), email.trim().toLowerCase(), mobile.trim());
}

export function updateCustomer(db, customerId, { name, mobile }) {
  return db
    .prepare(`
      UPDATE customers
      SET customer_name = ?, customer_mobile = ?
      WHERE customer_id = ?
    `)
    .run(name.trim(), mobile.trim(), customerId);
}

const CUSTOMER_WITH_DETAILS_SELECT = `
  SELECT
    c.customer_id,
    c.customer_name,
    c.customer_email,
    c.customer_mobile,
    c.created_at AS customer_created_at,
    a.appointment_id,
    a.appot_date,
    a.appot_time,
    a.created_at AS appointment_created_at,
    pf.patient_form_id,
    pf.age AS pf_age,
    pf.city AS pf_city,
    pf.treatment AS pf_treatment,
    pf.previous_treatment AS pf_previous_treatment,
    pf.preferred_contact_time AS pf_preferred_contact_time,
    pf.additional_info AS pf_additional_info,
    pf.answers_json AS pf_answers_json,
    pf.created_at AS pf_created_at,
    pf.updated_at AS pf_updated_at
  FROM customers c
  LEFT JOIN appointment a ON a.customer_id = c.customer_id
  LEFT JOIN patient_forms pf ON pf.customer_id = c.customer_id
`;

export function listCustomersWithAppointments(db) {
  return db
    .prepare(`
      ${CUSTOMER_WITH_DETAILS_SELECT}
      ORDER BY c.created_at DESC, c.customer_id DESC
    `)
    .all();
}

export function findCustomerWithDetailsById(db, customerId) {
  return db
    .prepare(`
      ${CUSTOMER_WITH_DETAILS_SELECT}
      WHERE c.customer_id = ?
      LIMIT 1
    `)
    .get(customerId);
}
