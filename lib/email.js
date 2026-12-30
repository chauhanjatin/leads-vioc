import nodemailer from "nodemailer";

const DEFAULT_RECIPIENT = "ivf.vslpages@gmail.com";
const DEFAULT_FROM = "leads@vioc.in";

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function getTransporter() {
  const password = process.env.ZOHO_SMTP_PASSWORD;
  if (!password) {
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.ZOHO_SMTP_HOST || "smtp.zoho.com",
    port: Number(process.env.ZOHO_SMTP_PORT || 465),
    secure: process.env.ZOHO_SMTP_SECURE !== "false",
    auth: {
      user: process.env.ZOHO_SMTP_USER || DEFAULT_FROM,
      pass: password,
    },
  });
}

export async function sendLeadNotification({ name, email, mobile }) {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn("Lead email skipped: ZOHO_SMTP_PASSWORD is not configured");
    return { sent: false, configured: false };
  }

  const from = process.env.LEADS_FROM_EMAIL || DEFAULT_FROM;
  const to = process.env.LEADS_TO_EMAIL || DEFAULT_RECIPIENT;
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeMobile = escapeHtml(mobile);

  await transporter.sendMail({
    from,
    to,
    replyTo: email,
    subject: `New VIOC lead: ${name}`,
    text: `New VIOC lead\n\nName: ${name}\nEmail: ${email}\nMobile: ${mobile}`,
    html: `
      <h2>New VIOC lead</h2>
      <p><strong>Name:</strong> ${safeName}</p>
      <p><strong>Email:</strong> ${safeEmail}</p>
      <p><strong>Mobile:</strong> ${safeMobile}</p>
    `,
  });

  return { sent: true, configured: true };
}

export async function sendAppointmentNotification({
  name,
  email,
  mobile,
  date,
  time,
}) {
  const transporter = getTransporter();
  if (!transporter) {
    console.warn(
      "Appointment email skipped: ZOHO_SMTP_PASSWORD is not configured",
    );
    return { sent: false, configured: false };
  }

  const from = process.env.LEADS_FROM_EMAIL || DEFAULT_FROM;
  const to = process.env.LEADS_TO_EMAIL || DEFAULT_RECIPIENT;
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeMobile = escapeHtml(mobile);
  const safeDate = escapeHtml(date);
  const safeTime = escapeHtml(time);

  await transporter.sendMail({
    from,
    to,
    replyTo: email,
    subject: `New VIOC appointment: ${name}`,
    text: [
      "New VIOC appointment",
      "",
      `Name: ${name}`,
      `Email: ${email}`,
      `Mobile: ${mobile}`,
      `Date: ${date}`,
      `Time: ${time}`,
    ].join("\n"),
    html: `
      <h2>New VIOC appointment</h2>
      <p><strong>Name:</strong> ${safeName}</p>
      <p><strong>Email:</strong> ${safeEmail}</p>
      <p><strong>Mobile:</strong> ${safeMobile}</p>
      <p><strong>Date:</strong> ${safeDate}</p>
      <p><strong>Time:</strong> ${safeTime}</p>
    `,
  });

  return { sent: true, configured: true };
}