"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ClientOnly } from "@/components/ClientOnly";
import { apiUrl } from "@/lib/api";
import {
  AGE_OPTIONS,
  CONTACT_TIME_OPTIONS,
  OTHER_OPTION_VALUE,
  PATIENT_FORM_CONFIG,
  PREVIOUS_TREATMENT_OPTIONS,
  TREATMENT_OPTIONS,
  validatePatientFormValues,
} from "@/lib/patientForm";

const INITIAL_VALUES = {
  age: "",
  ageOther: "",
  city: "",
  treatment: "",
  previousTreatment: "",
  preferredContactTime: "",
  additionalInfo: "",
};

function ThemedRadioOption({ name, value, label, checked, onChange }) {
  return (
    <label className="flex items-center gap-3 cursor-pointer select-none group py-0.5">
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={() => onChange(value)}
        className="sr-only"
      />
      <span
        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
          checked
            ? "border-[#42B3E5] shadow-[0_0_10px_rgba(66,179,229,0.35)]"
            : "border-slate-500 group-hover:border-slate-300"
        }`}
      >
        {checked && <span className="w-2.5 h-2.5 rounded-full bg-[#42B3E5]" />}
      </span>
      <span
        className={`text-sm leading-snug transition-colors ${
          checked ? "text-white font-medium" : "text-slate-300 group-hover:text-white"
        }`}
      >
        {label}
      </span>
    </label>
  );
}

function RequiredError({ message }) {
  if (!message) return null;
  return (
    <div className="mt-3 flex items-center gap-2 text-xs text-rose-400">
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
      </svg>
      <span>{message}</span>
    </div>
  );
}

export default function PatientFormPage() {
  const router = useRouter();
  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingConfirmed, setBookingConfirmed] = useState(false);
  const [savedUser, setSavedUser] = useState(null);

  useEffect(() => {
    try {
      const user = JSON.parse(
        localStorage.getItem("vioc_current_user") || "null"
      );
      if (user) {
        setSavedUser(user);
      }
      const savedBooking = JSON.parse(
        localStorage.getItem("vioc_booking") || "null"
      );
      if (savedBooking?.date && savedBooking?.time) {
        setBookingConfirmed(true);
      }
    } catch {
      // Ignore storage read errors
    }
  }, []);

  const updateField = (field, value) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    setSubmitError("");
    if (errors[field] || (field === "age" && errors.ageOther)) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        if (field === "age") {
          delete next.ageOther;
        }
        return next;
      });
    }
  };

  const handleClear = () => {
    setValues(INITIAL_VALUES);
    setErrors({});
    setSubmitError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = validatePatientFormValues(values);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setSubmitError("Please answer all required questions before submitting.");
      return;
    }

    setIsSubmitting(true);
    setSubmitError("");

    try {
      const response = await fetch(apiUrl("/api/patient-form"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          customerId: savedUser?.customerId || undefined,
          customerEmail: savedUser?.email || undefined,
          customerName: savedUser?.name || undefined,
          customerMobile: savedUser?.mobile || undefined,
        }),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        if (data?.errors) {
          setErrors(data.errors);
        }
        setSubmitError(
          data?.error || "Unable to save your responses. Please try again."
        );
        setIsSubmitting(false);
        return;
      }

      router.push("/thank-you");
    } catch {
      setIsSubmitting(false);
      setSubmitError("Unable to submit the form right now. Please try again.");
    }
  };

  return (
    <ClientOnly>
      <main
        className="min-h-screen w-full bg-[#000E14] text-white flex flex-col items-center selection:bg-cyan-500 selection:text-black antialiased relative overflow-hidden px-4 sm:px-8 md:px-12 py-8 md:py-12"
        suppressHydrationWarning
      >
        <div
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-4xl h-[480px] opacity-20 blur-[140px] rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(56,189,248,0.4) 0%, rgba(244,63,94,0.22) 60%, transparent 100%)",
          }}
        />

        <div className="w-full max-w-[640px] mx-auto flex flex-col items-center relative z-10 animate-fade-in">
          {bookingConfirmed && (
            <div className="mb-5 inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-xs sm:text-sm text-emerald-300 shadow-lg shadow-emerald-950/30">
              <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
              <strong className="font-semibold text-emerald-200">
                Your session booked successfully
              </strong>
            </div>
          )}

          <header className="mb-5 md:mb-6 flex justify-center items-center">
            <img
              src={PATIENT_FORM_CONFIG.logoUrl}
              alt={PATIENT_FORM_CONFIG.logoAlt}
              className="h-10 sm:h-12 md:h-14 w-auto object-contain drop-shadow-md"
            />
          </header>

          <div className="text-center mb-6 md:mb-8">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-white tracking-tight">
              {PATIENT_FORM_CONFIG.heading}
            </h1>
          </div>

          <form
            onSubmit={handleSubmit}
            className="w-full space-y-3.5"
            noValidate
          >
            {/* 1. Your Age */}
            <div
              className={`bg-[#001622]/90 backdrop-blur-md rounded-2xl border p-5 sm:p-6 shadow-xl transition-colors ${
                errors.age || errors.ageOther
                  ? "border-rose-500/70"
                  : "border-slate-800 hover:border-[#42B3E5]/35"
              }`}
            >
              <div className="text-[15px] sm:text-base font-medium text-white mb-4">
                Your Age <span className="text-rose-400">*</span>
              </div>
              <div className="space-y-3">
                {AGE_OPTIONS.map((option) => (
                  <ThemedRadioOption
                    key={option}
                    name="age"
                    value={option}
                    label={option}
                    checked={values.age === option}
                    onChange={(val) => updateField("age", val)}
                  />
                ))}
                <div className="flex items-center gap-3">
                  <ThemedRadioOption
                    name="age"
                    value={OTHER_OPTION_VALUE}
                    label="Other:"
                    checked={values.age === OTHER_OPTION_VALUE}
                    onChange={(val) => updateField("age", val)}
                  />
                  <input
                    type="text"
                    value={values.ageOther}
                    onFocus={() => {
                      if (values.age !== OTHER_OPTION_VALUE) {
                        updateField("age", OTHER_OPTION_VALUE);
                      }
                    }}
                    onChange={(e) => updateField("ageOther", e.target.value)}
                    aria-label="Other age"
                    className="flex-1 border-b border-slate-700 focus:border-b-2 focus:border-[#42B3E5] py-1 text-sm text-white placeholder:text-slate-500 outline-none bg-transparent transition-colors"
                  />
                </div>
              </div>
              <RequiredError message={errors.age || errors.ageOther} />
            </div>

            {/* 2. City / Location */}
            <div
              className={`bg-[#001622]/90 backdrop-blur-md rounded-2xl border p-5 sm:p-6 shadow-xl transition-colors ${
                errors.city
                  ? "border-rose-500/70"
                  : "border-slate-800 hover:border-[#42B3E5]/35"
              }`}
            >
              <label
                htmlFor="patient-city"
                className="block text-[15px] sm:text-base font-medium text-white mb-5"
              >
                City / Location <span className="text-rose-400">*</span>
              </label>
              <input
                id="patient-city"
                type="text"
                value={values.city}
                onChange={(e) => updateField("city", e.target.value)}
                placeholder="Your answer"
                className="w-full sm:w-2/3 border-b border-slate-700 focus:border-b-2 focus:border-[#42B3E5] py-1.5 text-sm text-white placeholder:text-slate-500 outline-none bg-transparent transition-colors"
              />
              <RequiredError message={errors.city} />
            </div>

            {/* 3. Which treatment are you looking for? */}
            <div
              className={`bg-[#001622]/90 backdrop-blur-md rounded-2xl border p-5 sm:p-6 shadow-xl transition-colors ${
                errors.treatment
                  ? "border-rose-500/70"
                  : "border-slate-800 hover:border-[#42B3E5]/35"
              }`}
            >
              <div className="text-[15px] sm:text-base font-medium text-white mb-4">
                Which treatment are you looking for?{" "}
                <span className="text-rose-400">*</span>
              </div>
              <div className="space-y-3">
                {TREATMENT_OPTIONS.map((option) => (
                  <ThemedRadioOption
                    key={option}
                    name="treatment"
                    value={option}
                    label={option}
                    checked={values.treatment === option}
                    onChange={(val) => updateField("treatment", val)}
                  />
                ))}
              </div>
              <RequiredError message={errors.treatment} />
            </div>

            {/* 4. Have you undergone any treatment before? */}
            <div
              className={`bg-[#001622]/90 backdrop-blur-md rounded-2xl border p-5 sm:p-6 shadow-xl transition-colors ${
                errors.previousTreatment
                  ? "border-rose-500/70"
                  : "border-slate-800 hover:border-[#42B3E5]/35"
              }`}
            >
              <div className="text-[15px] sm:text-base font-medium text-white mb-4">
                Have you undergone any treatment before?{" "}
                <span className="text-rose-400">*</span>
              </div>
              <div className="space-y-3">
                {PREVIOUS_TREATMENT_OPTIONS.map((option) => (
                  <ThemedRadioOption
                    key={option}
                    name="previousTreatment"
                    value={option}
                    label={option}
                    checked={values.previousTreatment === option}
                    onChange={(val) => updateField("previousTreatment", val)}
                  />
                ))}
              </div>
              <RequiredError message={errors.previousTreatment} />
            </div>

            {/* 5. When would you prefer our team to contact you? */}
            <div
              className={`bg-[#001622]/90 backdrop-blur-md rounded-2xl border p-5 sm:p-6 shadow-xl transition-colors ${
                errors.preferredContactTime
                  ? "border-rose-500/70"
                  : "border-slate-800 hover:border-[#42B3E5]/35"
              }`}
            >
              <div className="text-[15px] sm:text-base font-medium text-white mb-4">
                When would you prefer our team to contact you?{" "}
                <span className="text-rose-400">*</span>
              </div>
              <div className="space-y-3">
                {CONTACT_TIME_OPTIONS.map((option) => (
                  <ThemedRadioOption
                    key={option}
                    name="preferredContactTime"
                    value={option}
                    label={option}
                    checked={values.preferredContactTime === option}
                    onChange={(val) =>
                      updateField("preferredContactTime", val)
                    }
                  />
                ))}
              </div>
              <RequiredError message={errors.preferredContactTime} />
            </div>

            {/* 6. Any additional information you would like to share? */}
            <div className="bg-[#001622]/90 backdrop-blur-md rounded-2xl border border-slate-800 hover:border-[#42B3E5]/35 p-5 sm:p-6 shadow-xl transition-colors">
              <label
                htmlFor="patient-additional-info"
                className="block text-[15px] sm:text-base font-medium text-white mb-5"
              >
                Any additional information you would like to share?
              </label>
              <input
                id="patient-additional-info"
                type="text"
                value={values.additionalInfo}
                onChange={(e) =>
                  updateField("additionalInfo", e.target.value)
                }
                placeholder="Your answer"
                className="w-full border-b border-slate-700 focus:border-b-2 focus:border-[#42B3E5] py-1.5 text-sm text-white placeholder:text-slate-500 outline-none bg-transparent transition-colors"
              />
            </div>

            {submitError && (
              <div className="rounded-2xl bg-rose-500/10 border border-rose-500/40 px-4 py-3 text-xs sm:text-sm text-rose-300 font-medium">
                {submitError}
              </div>
            )}

            <div className="pt-2 flex items-center justify-between">
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-7 py-2.5 rounded-lg bg-[#42B3E5] hover:bg-[#38a2d1] active:scale-[0.98] text-[#001724] font-bold text-sm shadow-lg shadow-[#42B3E5]/25 transition-all cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isSubmitting
                  ? "Submitting..."
                  : PATIENT_FORM_CONFIG.submitButtonText}
              </button>

              <button
                type="button"
                onClick={handleClear}
                disabled={isSubmitting}
                className="px-3 py-2 rounded-lg text-[#42B3E5] hover:bg-[#42B3E5]/10 font-semibold text-sm transition cursor-pointer disabled:opacity-50"
              >
                Clear form
              </button>
            </div>
          </form>
        </div>
      </main>
    </ClientOnly>
  );
}
