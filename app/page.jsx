"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { apiUrl, assetUrl } from "@/lib/api";
import { ClientOnly } from "@/components/ClientOnly";

const INTAKE_CONFIG = {
  brandName: "VIOC Fertility & Oncology Care Center",
  logoUrl: assetUrl("/vioc-logo.svg"),
  logoAlt: "VIOC Fertility & Oncology Care Center logo",
  titlePrefix: "An AI-Backed Smart Fertility Journey to",
  titleHighlight: "Pregnancy, Motherhood, and Parenthood",
  subtitle:
    "We guide you on your journey to parenthood in a homelike environment, with painless stimulation and AI-backed, cutting-edge technology. We are your partners from conception until your baby is in your arms.",
  submitButtonText: "SUBMIT",
};

export default function IntakeFormPage() {
  const router = useRouter();
  
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    mobile: "",
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccessMessage, setSubmitSuccessMessage] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: "",
      }));
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.name.trim()) {
      newErrors.name = "Please enter your name";
    } else if (formData.name.trim().length < 2) {
      newErrors.name = "Name must be at least 2 characters";
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!formData.email.trim()) {
      newErrors.email = "Please enter your email address";
    } else if (!emailRegex.test(formData.email.trim())) {
      newErrors.email = "Please enter a valid email address (e.g., name@example.com)";
    }

    const cleanMobile = formData.mobile.replace(/[\s\-+]/g, "");
    if (!formData.mobile.trim()) {
      newErrors.mobile = "Please enter your mobile number";
    } else if (!/^\d{10,12}$/.test(cleanMobile)) {
      newErrors.mobile = "Please enter a valid 10-digit mobile number";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    let customerId = null;
    try {
      const response = await fetch(apiUrl("/api/customers"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: formData.name,
          customerEmail: formData.email,
          customerMobile: formData.mobile,
        }),
      }).catch(() => null);

      if (response && response.ok) {
        const data = await response.json().catch(() => null);
        if (data?.customerId) {
          customerId = data.customerId;
        }
      }
    } catch (err) {
      console.warn("API fallback:", err);
    }

    const currentUser = {
      ...formData,
      customerId,
      submittedAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem("vioc_current_user", JSON.stringify(currentUser));

      const existingLeads = JSON.parse(localStorage.getItem("vioc_all_leads") || "[]");
      const newLead = {
        id: customerId || `lead_${Date.now()}`,
        customer_id: customerId,
        client_name: formData.name,
        client_email: formData.email,
        client_mobile: formData.mobile,
        date: "-",
        time: "-",
        created_at: new Date().toISOString(),
      };
      localStorage.setItem("vioc_all_leads", JSON.stringify([newLead, ...existingLeads.filter(l => l.client_email !== formData.email)]));
    } catch (err) {
      console.warn("Could not save to localStorage", err);
    }

    setTimeout(() => {
      setIsSubmitting(false);
      setSubmitSuccessMessage(true);

      setTimeout(() => {
        router.push("/home");
      }, 900);
    }, 500);
  };

  return (
    <ClientOnly>
    <main
      className="min-h-screen w-full bg-[#000E14] text-white flex flex-col items-center justify-center selection:bg-cyan-500 selection:text-black antialiased relative overflow-hidden px-4 sm:px-8 md:px-16 lg:px-24 xl:px-[200px] 2xl:px-[300px] py-12"
      suppressHydrationWarning
    >
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl h-[550px] opacity-20 blur-[140px] rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(153,43,43,0.45) 0%, rgba(56,189,248,0.2) 60%, transparent 100%)",
        }}
      />

      <div className="w-full  mx-auto flex flex-col items-center relative z-10 animate-fade-in text-center">
        <div className="mb-6 sm:mb-8 flex flex-col items-center group cursor-pointer" onClick={() => router.push("/")}>
          {INTAKE_CONFIG.logoUrl ? (
            <img
              src={INTAKE_CONFIG.logoUrl}
              alt={INTAKE_CONFIG.logoAlt}
              className="h-16 sm:h-20 w-auto object-contain transition-transform hover:scale-105 duration-300"
            />
          ) : (
            <div className="flex flex-col items-center">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-[#992B2B]/20 border border-[#992B2B]/40 flex items-center justify-center mb-2 shadow-lg">
                <svg
                  viewBox="0 0 48 48"
                  className="w-9 h-9 text-[#D96B6B] fill-current"
                >
                  <circle cx="24" cy="10" r="4" />
                  <path d="M24 16c-3 0-6 2-7 5l-3 8 4 1.5 2.5-6.5L22 34l-5 6 3 2.5 5-6 5 6 3-2.5-5-6 1.5-10 2.5 6.5 4-1.5-3-8c-1-3-4-5-7-5z" />
                  <path d="M14 42h20v2H14z" opacity="0.6" />
                </svg>
              </div>
              <span className="text-xs sm:text-sm font-bold tracking-[0.2em] text-[#E08558] uppercase">
                {INTAKE_CONFIG.brandName}
              </span>
            </div>
          )}
        </div>

        <h1 className="text-2xl sm:text-3xl md:text-[36px] font-extrabold tracking-tight leading-[1.3] text-white mb-3">
          <span>{INTAKE_CONFIG.titlePrefix}</span>
          <br />
          <span className="text-[#42B3E5] drop-shadow-sm">
            {INTAKE_CONFIG.titleHighlight}
          </span>
        </h1>

        <p className="text-slate-300 text-xs sm:text-sm md:text-base leading-relaxed max-w-4xl  mx-auto mb-8 sm:mb-10 ">
          {INTAKE_CONFIG.subtitle}
        </p>

        <div className="w-full max-w-lg bg-[#00141E]/80 backdrop-blur-md border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl">
            <form onSubmit={handleSubmit} className="space-y-4 text-left" noValidate>
              <div>
                <div className="relative">
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Name"
                    className={`w-full bg-white text-slate-900 placeholder:text-slate-400 text-sm sm:text-base rounded-full px-5 py-3.5 outline-none transition-all duration-200 border-2 ${
                      errors.name
                        ? "border-red-500 ring-2 ring-red-500/30"
                        : "border-transparent focus:border-[#E08558] focus:ring-4 focus:ring-[#E08558]/20"
                    }`}
                  />
                </div>
                {errors.name && (
                  <p className="text-xs text-red-400 mt-1.5 ml-4 font-medium">
                    {errors.name}
                  </p>
                )}
              </div>

              <div>
                <div className="relative">
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="Email"
                    className={`w-full bg-white text-slate-900 placeholder:text-slate-400 text-sm sm:text-base rounded-full px-5 py-3.5 outline-none transition-all duration-200 border-2 ${
                      errors.email
                        ? "border-red-500 ring-2 ring-red-500/30"
                        : "border-transparent focus:border-[#E08558] focus:ring-4 focus:ring-[#E08558]/20"
                    }`}
                  />
                </div>
                {errors.email && (
                  <p className="text-xs text-red-400 mt-1.5 ml-4 font-medium">
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <div className="relative">
                  <input
                    type="tel"
                    name="mobile"
                    value={formData.mobile}
                    onChange={handleChange}
                    placeholder="Mobile Number"
                    className={`w-full bg-white text-slate-900 placeholder:text-slate-400 text-sm sm:text-base rounded-full px-5 py-3.5 outline-none transition-all duration-200 border-2 ${
                      errors.mobile
                        ? "border-red-500 ring-2 ring-red-500/30"
                        : "border-transparent focus:border-[#E08558] focus:ring-4 focus:ring-[#E08558]/20"
                    }`}
                  />
                </div>
                {errors.mobile && (
                  <p className="text-xs text-red-400 mt-1.5 ml-4 font-medium">
                    {errors.mobile}
                  </p>
                )}
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 px-6 rounded-full bg-[#42B3E5] hover:bg-[#42B3E5] active:bg-[#42B3E5] text-white font-bold uppercase tracking-widest text-sm sm:text-base shadow-xl shadow-red-950/50 transition-all duration-300 transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <svg
                        className="animate-spin h-5 w-5 text-white"
                        viewBox="0 0 24 24"
                        fill="none"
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
                          d="M4 12a8 8 0 018-8v8H4z"
                        />
                      </svg>
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <span>{INTAKE_CONFIG.submitButtonText}</span>
                  )}
                </button>
              </div>
            </form>
        </div>
      </div>
    </main>
    </ClientOnly>
  );
}
