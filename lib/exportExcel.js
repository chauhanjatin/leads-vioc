export const EXPORT_PERIODS = [
  { key: "weekly", label: "Weekly", subtitle: "Last 7 days" },
  { key: "monthly", label: "Monthly", subtitle: "Last 1 month" },
  { key: "three_months", label: "3 Months", subtitle: "Last 3 months" },
  { key: "all", label: "All Data", subtitle: "Complete list" },
];

export function parseUtcOrIsoDate(timestamp) {
  if (!timestamp) return null;

  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(timestamp)
    ? `${timestamp.replace(" ", "T")}Z`
    : timestamp;

  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function filterCustomersByPeriod(customers, periodKey, now = new Date()) {
  if (!Array.isArray(customers)) return [];
  if (periodKey === "all") return customers;

  const cutoff = new Date(now);
  if (periodKey === "weekly") {
    cutoff.setDate(cutoff.getDate() - 7);
  } else if (periodKey === "monthly") {
    cutoff.setMonth(cutoff.getMonth() - 1);
  } else if (periodKey === "three_months") {
    cutoff.setMonth(cutoff.getMonth() - 3);
  } else {
    return customers;
  }

  return customers.filter((item) => {
    const createdDate = parseUtcOrIsoDate(item.createdAt);
    if (!createdDate) return false;
    return createdDate >= cutoff;
  });
}

function escapeCsvCell(value) {
  const str = value == null ? "" : String(value);
  const needsFormulaGuard =
    str.length > 1 && /^[=+\-@\t\r]/.test(str);
  const safe = needsFormulaGuard ? `'${str}` : str;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function buildCustomersExcelCsv(customers) {
  const headers = [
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

  const lines = [headers.map(escapeCsvCell).join(",")];

  for (const item of customers) {
    const latestAction =
      Array.isArray(item.actions) && item.actions.length > 0
        ? item.actions[item.actions.length - 1]?.summary || ""
        : "";

    const row = [
      item.name || "—",
      item.email || "—",
      item.mobile || "—",
      item.submittedDate || "—",
      item.submittedTime || "—",
      item.bookingDate || "—",
      item.bookingTime || "—",
      item.patientForm?.age || "—",
      item.patientForm?.city || "—",
      item.patientForm?.treatment || "—",
      item.patientForm?.previousTreatment || "—",
      item.patientForm?.preferredContactTime || "—",
      item.patientForm?.additionalInfo || "—",
      latestAction || "—",
    ];

    lines.push(row.map(escapeCsvCell).join(","));
  }

  return `\uFEFF${lines.join("\r\n")}`;
}

export function downloadCustomersExcel(customers, periodKey) {
  const matching = filterCustomersByPeriod(customers, periodKey);
  if (matching.length === 0) {
    return { exported: false, count: 0 };
  }

  const csvContent = buildCustomersExcelCsv(matching);
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);

  const dateStamp = new Date().toISOString().split("T")[0];
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `vioc-customers-${periodKey}-${dateStamp}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  return { exported: true, count: matching.length };
}
