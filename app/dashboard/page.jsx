"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { FaRegEye } from "react-icons/fa";
import { LuFilePenLine } from "react-icons/lu";
import { apiUrl, assetUrl } from "@/lib/api";
import { EXPORT_PERIODS, downloadCustomersExcel } from "@/lib/exportExcel";

/** Converts YYYY-MM-DD (from database) to DD/MM/YYYY for display. */
function formatDateDDMMYYYY(dateStr) {
  if (!dateStr || dateStr === "-") return "—";

  const parts = dateStr.split("-");
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day}/${month}/${year}`;
  }

  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;

  const day = String(parsed.getDate()).padStart(2, "0");
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const year = parsed.getFullYear();
  return `${day}/${month}/${year}`;
}

/** Converts a SQLite UTC timestamp or ISO timestamp to DD/MM/YYYY and hh:mm AM/PM. */
function formatTimestampDateTime(timestamp) {
  if (!timestamp) return { date: "—", time: "" };

  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(timestamp)
    ? `${timestamp.replace(" ", "T")}Z`
    : timestamp;

  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) {
    return { date: timestamp, time: "" };
  }

  const day = String(parsed.getDate()).padStart(2, "0");
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const year = parsed.getFullYear();

  const hours24 = parsed.getHours();
  const minutes = String(parsed.getMinutes()).padStart(2, "0");
  const period = hours24 >= 12 ? "PM" : "AM";
  const hours12 = String(hours24 % 12 || 12).padStart(2, "0");

  return {
    date: `${day}/${month}/${year}`,
    time: `${hours12}:${minutes} ${period}`,
  };
}

/** Build compact pagination items with ellipsis when totalPages > 7. */
function getPaginationItems(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  if (currentPage <= 3) {
    return [1, 2, 3, 4, "ellipsis-right", totalPages];
  }

  if (currentPage >= totalPages - 2) {
    return [
      1,
      "ellipsis-left",
      totalPages - 3,
      totalPages - 2,
      totalPages - 1,
      totalPages,
    ];
  }

  return [
    1,
    "ellipsis-left",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "ellipsis-right",
    totalPages,
  ];
}

function formatCustomerRow(customer, index) {
  const hasAppointment =
    customer.appointmentId &&
    customer.appotDate !== "-" &&
    customer.appotTime !== "-";
  const submittedAt = formatTimestampDateTime(customer.createdAt);

  return {
    id: customer.customerId ? `c_${customer.customerId}` : `c_local_${index}`,
    customerId: customer.customerId,
    appointmentId: customer.appointmentId || null,
    name: customer.customerName || "—",
    email: customer.customerEmail || "—",
    mobile: customer.customerMobile || "—",
    submittedDate: submittedAt.date,
    submittedTime: submittedAt.time,
    rawDate: hasAppointment ? customer.appotDate : "",
    bookingDate: hasAppointment ? formatDateDDMMYYYY(customer.appotDate) : "—",
    bookingTime: hasAppointment ? customer.appotTime : "—",
    patientForm: customer.patientForm || null,
    actions: Array.isArray(customer.summaries) ? customer.summaries : [],
    createdAt: customer.createdAt || "",
  };
}

export default function AdminDashboardPage() {
  const router = useRouter();

  const [hasMounted, setHasMounted] = useState(false);
  const [customersList, setCustomersList] = useState([]);
  const [currentAdmin, setCurrentAdmin] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [expandedCustomerId, setExpandedCustomerId] = useState(null);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exportNotice, setExportNotice] = useState("");
  const [actionModalOpen, setActionModalOpen] = useState(false);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [viewBooking, setViewBooking] = useState(null);
  const [actionDate, setActionDate] = useState("");
  const [summary, setSummary] = useState("");
  const [isSavingAction, setIsSavingAction] = useState(false);
  const dateInputRef = useRef(null);
  const exportMenuRef = useRef(null);
  const itemsPerPage = 8;

  const openDatePicker = () => {
    const input = dateInputRef.current;
    if (!input) return;

    if (typeof input.showPicker === "function") {
      try {
        input.showPicker();
      } catch {
        input.focus();
      }
    } else {
      input.focus();
    }
  };

  const fetchCustomers = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(apiUrl("/api/customers"));
      if (!response.ok) {
        throw new Error(`Failed to load customers (${response.status})`);
      }
      const json = await response.json();
      setCustomersList(
        (Array.isArray(json) ? json : []).map(formatCustomerRow),
      );
    } catch (err) {
      console.error("Error loading customers:", err);
      setCustomersList([]);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    setHasMounted(true);

    const loadDashboard = async () => {
      const sessionResponse = await fetch(apiUrl("/api/admin/session"));
      if (!sessionResponse.ok) {
        router.push("/login");
        return;
      }

      const session = await sessionResponse.json();
      setCurrentAdmin(session.user || null);
      fetchCustomers();
      setCurrentPage(1);
      setSearchQuery("");
    };

    loadDashboard().catch(() => {
      router.push("/login");
    });
  }, [router]);

  const filteredData = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return customersList;

    return customersList.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        item.email.toLowerCase().includes(query) ||
        item.mobile.toLowerCase().includes(query) ||
        item.patientForm?.city?.toLowerCase().includes(query) ||
        item.patientForm?.treatment?.toLowerCase().includes(query) ||
        item.patientForm?.age?.toLowerCase().includes(query),
    );
  }, [customersList, searchQuery]);

  const toggleCustomerAccordion = (customerRowId) => {
    setExpandedCustomerId((prev) =>
      prev === customerRowId ? null : customerRowId,
    );
  };

  const totalPages = Math.ceil(filteredData.length / itemsPerPage) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const paginationItems = useMemo(
    () => getPaginationItems(safeCurrentPage, totalPages),
    [safeCurrentPage, totalPages],
  );
  const paginatedData = useMemo(() => {
    const start = (safeCurrentPage - 1) * itemsPerPage;
    return filteredData.slice(start, start + itemsPerPage);
  }, [filteredData, safeCurrentPage, itemsPerPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  const onLogout = () => {
    fetch(apiUrl("/api/admin/session"), { method: "DELETE" }).finally(() => {
      router.push("/login");
    });
  };

  const openActionModal = (item) => {
    setSelectedBooking(item);
    setActionDate(item.rawDate || new Date().toISOString().split("T")[0]);
    setSummary("");
    setActionModalOpen(true);
  };

  const closeActionModal = () => {
    setActionModalOpen(false);
    setSelectedBooking(null);
  };

  const openViewModal = (item) => {
    setViewBooking(item);
    setViewModalOpen(true);
  };

  const closeViewModal = () => {
    setViewModalOpen(false);
    setViewBooking(null);
  };

  const handleActionSubmit = async (e) => {
    e.preventDefault();
    if (!selectedBooking?.appointmentId) return;

    setIsSavingAction(true);
    try {
      const response = await fetch(
        apiUrl(`/api/appointments/${selectedBooking.appointmentId}/summary`),
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            actionDate,
            summary,
          }),
        },
      );

      if (!response.ok) {
        throw new Error(`Failed to save summary (${response.status})`);
      }

      const data = await response.json();
      const newAction = data.summary;

      setCustomersList((prev) =>
        prev.map((customer) =>
          customer.appointmentId === selectedBooking.appointmentId
            ? { ...customer, actions: [...customer.actions, newAction] }
            : customer,
        ),
      );

      if (viewBooking?.appointmentId === selectedBooking.appointmentId) {
        setViewBooking((prev) => ({
          ...prev,
          actions: [...prev.actions, newAction],
        }));
      }

      closeActionModal();
    } catch (err) {
      console.error("Error saving booking action:", err);
    } finally {
      setIsSavingAction(false);
    }
  };

  useEffect(() => {
    if (!actionModalOpen && !viewModalOpen && !exportMenuOpen) return;

    const onKeyDown = (e) => {
      if (e.key !== "Escape") return;
      if (actionModalOpen) closeActionModal();
      if (viewModalOpen) closeViewModal();
      if (exportMenuOpen) setExportMenuOpen(false);
    };

    const onMouseDown = (e) => {
      if (
        exportMenuOpen &&
        exportMenuRef.current &&
        !exportMenuRef.current.contains(e.target)
      ) {
        setExportMenuOpen(false);
      }
    };

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onMouseDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onMouseDown);
    };
  }, [actionModalOpen, viewModalOpen, exportMenuOpen]);

  const handleExportExcel = (periodKey) => {
    setExportMenuOpen(false);
    const result = downloadCustomersExcel(filteredData, periodKey);
    if (!result.exported) {
      setExportNotice("No customer records found for the selected period.");
      setTimeout(() => setExportNotice(""), 3000);
      return;
    }
    setExportNotice("");
  };

  if (!hasMounted) {
    return null;
  }

  return (
    <div
      className="min-h-screen bg-gray-50 text-gray-900 font-sans antialiased"
      suppressHydrationWarning
    >
      <header className="sticky top-0 z-30 bg-white border-b border-gray-200 px-4 sm:px-8 py-3.5 shadow-sm">
        <div className="mx-auto flex items-center justify-between gap-4">
          <img
            src={assetUrl("/vioc-logo.svg")}
            alt="VIOC Logo"
            className="h-9 sm:h-10 w-auto object-contain"
          />

          <div className="flex items-center gap-3 sm:gap-4">
            <div className="text-right">
              <div className="text-sm font-bold text-gray-900 leading-tight">
                Admin1
              </div>
            </div>
            <button
              onClick={onLogout}
              title="Logout"
              className="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-all duration-200 cursor-pointer"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <div className="p-4 sm:p-8 w-full max-w-6xl mx-auto flex flex-col">
        <div className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
            Customers
          </h2>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <div className="relative flex-1 sm:w-64">
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white text-gray-900 placeholder:text-gray-400 text-sm rounded-xl pl-10 pr-4 py-2.5 outline-none border border-gray-300 focus:border-[#42B3E5] focus:ring-2 focus:ring-[#42B3E5]/20 transition shadow-sm"
              />
              <svg
                className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>

            <div className="relative" ref={exportMenuRef}>
              <button
                type="button"
                onClick={() => setExportMenuOpen((prev) => !prev)}
                aria-expanded={exportMenuOpen}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#107C41] hover:bg-[#0d6535] text-white text-sm font-semibold shadow-sm transition cursor-pointer"
              >
                <svg
                  className="w-4 h-4 shrink-0"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V3"
                  />
                </svg>
                <span>Download Excel</span>
                <svg
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    exportMenuOpen ? "rotate-180" : ""
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2.5}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>

              {exportMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white border border-gray-200 shadow-lg py-1.5 z-40">
                  {EXPORT_PERIODS.map((period) => (
                    <button
                      key={period.key}
                      type="button"
                      onClick={() => handleExportExcel(period.key)}
                      className="w-full px-4 py-2.5 text-left hover:bg-gray-50 flex items-center justify-between gap-2 transition cursor-pointer"
                    >
                      <span className="text-sm font-semibold text-gray-800">
                        {period.label}
                      </span>
                      <span className="text-[11px] font-medium text-gray-400">
                        {period.subtitle}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {exportNotice && (
          <div className="mb-4 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs sm:text-sm font-medium">
            {exportNotice}
          </div>
        )}

        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex-1 flex flex-col">
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50 text-gray-600 text-xs font-semibold tracking-wider">
                  <th className="py-4 px-4 pl-6">Name</th>
                  <th className="py-4 px-4">Email</th>
                  <th className="py-4 px-4">Mobile Number</th>
                  <th className="py-4 px-4">Date &amp; Time</th>
                  <th className="py-4 px-4">Bookings</th>
                  <th className="py-4 px-4 text-center">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100 text-sm">
                {isLoading ? (
                  <tr>
                    <td colSpan="6" className="text-center py-12 text-gray-500">
                      <div className="flex items-center justify-center gap-2">
                        <svg
                          className="animate-spin h-5 w-5 text-[#42B3E5]"
                          fill="none"
                          viewBox="0 0 24 24"
                        >
                          <circle
                            className="opacity-25"
                            cx="12"
                            cy="12"
                            r="10"
                            stroke="currentColor"
                            strokeWidth="4"
                          />
                          <path
                            className="opacity-75"
                            fill="currentColor"
                            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                          />
                        </svg>
                        <span>Loading data...</span>
                      </div>
                    </td>
                  </tr>
                ) : paginatedData.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="text-center py-12 text-gray-500">
                      <p className="text-base font-semibold text-gray-600">
                        No records found
                      </p>
                    </td>
                  </tr>
                ) : (
                  paginatedData.map((item) => {
                    const isExpanded = expandedCustomerId === item.id;
                    const formSubmittedAt = item.patientForm?.submittedAt
                      ? formatTimestampDateTime(item.patientForm.submittedAt)
                      : null;

                    return (
                      <React.Fragment key={item.id}>
                        <tr
                          className={`transition-colors ${
                            isExpanded ? "bg-[#42B3E5]/5" : "hover:bg-gray-50"
                          }`}
                        >
                          <td className="py-4 px-4 pl-6">
                            <div className="flex items-center gap-2.5">
                              <button
                                type="button"
                                aria-expanded={isExpanded}
                                aria-label={
                                  isExpanded
                                    ? "Collapse patient form details"
                                    : "Expand patient form details"
                                }
                                onClick={() => toggleCustomerAccordion(item.id)}
                                className={`w-6 h-6 rounded-md flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                                  item.patientForm
                                    ? "bg-[#42B3E5]/15 text-[#42B3E5] hover:bg-[#42B3E5]/25"
                                    : "bg-gray-100 text-gray-400 hover:bg-gray-200"
                                }`}
                              >
                                <svg
                                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                                    isExpanded ? "rotate-180" : ""
                                  }`}
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={2.5}
                                    d="M19 9l-7 7-7-7"
                                  />
                                </svg>
                              </button>
                              <div className="flex flex-col">
                                <span className="font-semibold text-gray-900">
                                  {item.name}
                                </span>
                                {item.patientForm && (
                                  <span className="text-[11px] font-medium text-[#6a7282]">
                                    Patient Form Submitted
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          
                          <td className="py-4 px-4 text-gray-600 font-medium">
                            {item.email}
                          </td>
                          <td className="py-4 px-4 text-gray-600 font-medium">
                            {item.mobile}
                          </td>
                          <td className="py-4 px-4">
                            {item.submittedDate === "—" ? (
                              <span className="text-gray-400">—</span>
                            ) : (
                              <div className="flex flex-col gap-1">
                                <span className="inline-flex w-fit items-center text-gray-900 font-semibold rounded-lg text-[14px]">
                                  {item.submittedDate}
                                </span>
                                {item.submittedTime && (
                                  <span className="inline-flex w-fit items-center text-gray-500 font-medium rounded-lg text-[13px]">
                                    {item.submittedTime}
                                  </span>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="py-4 px-4">
                            {item.bookingDate === "—" ? (
                              <span className="text-gray-400">—</span>
                            ) : (
                              <div className="flex flex-col gap-1">
                                <span className="inline-flex w-fit items-center text-[#42B3E5] font-semibold rounded-lg text-[14px]">
                                  {item.bookingDate}
                                </span>
                                <span className="inline-flex w-fit items-center text-gray-600 font-semibold rounded-lg text-[14px]">
                                  {item.bookingTime}
                                </span>
                              </div>
                            )}
                          </td>
                          <td className="py-4 px-4 text-center">
                            {item.bookingDate === "—" ? (
                              <span className="text-gray-400">—</span>
                            ) : (
                              <div className="inline-flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => openActionModal(item)}
                                  title="Edit booking"
                                  className="inline-flex items-center justify-center p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition cursor-pointer"
                                >
                                  <LuFilePenLine className="w-5 h-5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    item.actions.length > 0 &&
                                    openViewModal(item)
                                  }
                                  disabled={item.actions.length === 0}
                                  title={
                                    item.actions.length > 0
                                      ? "View summary"
                                      : "No summary available yet"
                                  }
                                  className={`inline-flex items-center justify-center p-2 rounded-lg transition ${
                                    item.actions.length > 0
                                      ? "text-gray-600 hover:bg-gray-100 cursor-pointer"
                                      : "text-gray-300 cursor-not-allowed opacity-50"
                                  }`}
                                >
                                  <FaRegEye className="w-5 h-5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="bg-gray-50/80">
                            <td
                              colSpan="6"
                              className="px-6 py-4 border-t border-gray-100"
                            >
                              <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
                                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-gray-100">
                                  <div className="flex items-center gap-2">
                                    <span className="w-2 h-2 rounded-full bg-[#42B3E5]" />
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-gray-700">
                                      VIOC – Patient Form Details
                                    </h4>
                                  </div>
                                  {formSubmittedAt &&
                                    formSubmittedAt.date !== "—" && (
                                      <span className="text-xs text-gray-500 font-medium">
                                        Submitted: {formSubmittedAt.date}
                                        {formSubmittedAt.time
                                          ? ` • ${formSubmittedAt.time}`
                                          : ""}
                                      </span>
                                    )}
                                </div>

                                {!item.patientForm ? (
                                  <p className="text-xs sm:text-sm text-gray-500 py-2">
                                    Patient Form has not been submitted by this
                                    customer yet.
                                  </p>
                                ) : (
                                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs sm:text-sm">
                                    <div className="rounded-lg bg-gray-50 border border-gray-100 p-3">
                                      <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400 mb-1">
                                        Your Age
                                      </p>
                                      <p className="font-semibold text-gray-900">
                                        {item.patientForm.age}
                                      </p>
                                    </div>
                                    <div className="rounded-lg bg-gray-50 border border-gray-100 p-3">
                                      <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400 mb-1">
                                        City / Location
                                      </p>
                                      <p className="font-semibold text-gray-900">
                                        {item.patientForm.city}
                                      </p>
                                    </div>
                                    <div className="rounded-lg bg-gray-50 border border-gray-100 p-3">
                                      <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400 mb-1">
                                        Which treatment are you looking for?
                                      </p>
                                      <p className="font-semibold text-[#42B3E5]">
                                        {item.patientForm.treatment}
                                      </p>
                                    </div>
                                    <div className="rounded-lg bg-gray-50 border border-gray-100 p-3 lg:col-span-2">
                                      <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400 mb-1">
                                        Have you undergone any treatment before?
                                      </p>
                                      <p className="font-semibold text-gray-900">
                                        {item.patientForm.previousTreatment}
                                      </p>
                                    </div>
                                    <div className="rounded-lg bg-gray-50 border border-gray-100 p-3">
                                      <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400 mb-1">
                                        Preferred Contact Time
                                      </p>
                                      <p className="font-semibold text-gray-900">
                                        {item.patientForm.preferredContactTime}
                                      </p>
                                    </div>
                                    <div className="rounded-lg bg-gray-50 border border-gray-100 p-3 sm:col-span-2 lg:col-span-3">
                                      <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400 mb-1">
                                        Additional Information
                                      </p>
                                      <p className="font-medium text-gray-700 whitespace-pre-wrap">
                                        {item.patientForm.additionalInfo || "—"}
                                      </p>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="p-4 sm:p-5 border-t border-gray-200 bg-gray-50 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs text-gray-500">
            <div className="whitespace-nowrap">
              Showing{" "}
              <span className="font-semibold text-gray-900">
                {filteredData.length > 0
                  ? (safeCurrentPage - 1) * itemsPerPage + 1
                  : 0}
              </span>{" "}
              to{" "}
              <span className="font-semibold text-gray-900">
                {Math.min(safeCurrentPage * itemsPerPage, filteredData.length)}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-gray-900">
                {filteredData.length}
              </span>{" "}
              entries
            </div>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                disabled={safeCurrentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                className="px-3 py-1.5 rounded-xl border border-gray-300 bg-white text-gray-600 hover:border-[#42B3E5] hover:text-[#42B3E5] disabled:opacity-30 transition font-medium cursor-pointer disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <div className="flex flex-wrap items-center gap-1">
                {paginationItems.map((item) =>
                  typeof item === "string" ? (
                    <span
                      key={item}
                      className="px-2 h-8 inline-flex items-center justify-center text-gray-400 font-semibold select-none"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      type="button"
                      key={item}
                      onClick={() => setCurrentPage(item)}
                      className={`min-w-8 h-8 px-2 rounded-xl text-xs font-semibold transition cursor-pointer ${
                        safeCurrentPage === item
                          ? "bg-[#42B3E5] text-white shadow-sm"
                          : "bg-white text-gray-600 border border-gray-300 hover:border-[#42B3E5] hover:text-[#42B3E5]"
                      }`}
                    >
                      {item}
                    </button>
                  ),
                )}
              </div>
              <button
                type="button"
                disabled={safeCurrentPage === totalPages}
                onClick={() =>
                  setCurrentPage((p) => Math.min(p + 1, totalPages))
                }
                className="px-3 py-1.5 rounded-xl border border-gray-300 bg-white text-gray-600 hover:border-[#42B3E5] hover:text-[#42B3E5] disabled:opacity-30 transition font-medium cursor-pointer disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      </div>

      {viewModalOpen && viewBooking && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={closeViewModal}
        >
          <div
            className="relative w-full max-w-2xl bg-white border border-gray-200 rounded-2xl p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-gray-400">
              <h3 className="text-lg font-bold text-gray-900">Summary</h3>
              <button
                type="button"
                onClick={closeViewModal}
                className="w-8 h-8 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto space-y-4 text-sm">
              {viewBooking.actions.length === 0 ? (
                <p className="text-gray-500 text-center py-6">
                  No summaries available yet.
                </p>
              ) : (
                viewBooking.actions.map((action, index) => (
                  <div
                    key={action.id ?? index}
                    className="p-2 border-b border-gray-300"
                  >
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <div>
                        <p className="font-semibold text-gray-900">
                          {action.admin}
                        </p>
                      </div>

                      <div>
                        <p className="font-semibold text-gray-900">
                          {action.date ? formatDateDDMMYYYY(action.date) : "—"}
                        </p>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-semibold text-gray-500 mb-1">
                        Summary
                      </p>
                      <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">
                        {action.summary || "—"}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {actionModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
          onClick={closeActionModal}
        >
          <div
            className="relative w-full max-w-md bg-white border border-gray-200 rounded-2xl p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-gray-200">
              <h3 className="text-lg font-bold text-gray-900">
                Booking Action
              </h3>
              <button
                type="button"
                onClick={closeActionModal}
                className="w-8 h-8 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleActionSubmit} className="space-y-4">
              <p className="text-xs text-gray-500">
                Action recorded as{" "}
                {currentAdmin?.username || "the signed-in administrator"}.
              </p>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Select Date
                </label>
                <input
                  ref={dateInputRef}
                  type="date"
                  value={actionDate}
                  onClick={openDatePicker}
                  onChange={(e) => setActionDate(e.target.value)}
                  required
                  className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2.5 text-sm outline-none cursor-pointer focus:border-[#42B3E5] focus:ring-2 focus:ring-[#42B3E5]/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Summary
                </label>
                <textarea
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  rows={4}
                  placeholder="Enter summary..."
                  className="w-full bg-white border border-gray-300 rounded-xl px-3 py-2.5 text-sm outline-none resize-none focus:border-[#42B3E5] focus:ring-2 focus:ring-[#42B3E5]/20"
                />
              </div>

              <button
                type="submit"
                disabled={isSavingAction}
                className="w-full py-2.5 rounded-xl bg-[#42B3E5] text-white font-semibold text-sm hover:opacity-90 disabled:opacity-60 transition cursor-pointer"
              >
                {isSavingAction ? "Saving..." : "Save"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
