"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { apiUrl, assetUrl } from "@/lib/api";
import { ClientOnly } from "@/components/ClientOnly";

const LOGIN_CONFIG = {
  brandName: "VIOC ADMIN",
  logoUrl: assetUrl("/vioc-logo.svg"),
  logoAlt: "VIOC Care Center Logo",
  submitButtonText: "LOGIN",
  subtitle: "Admin Dashboard Access"
};

export default function LoginPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    username: "",
    password: "",
  });

  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [loginSuccess, setLoginSuccess] = useState(false);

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
    if (loginError) {
      setLoginError("");
    }
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.username.trim()) {
      newErrors.username = "Please enter your username or email";
    }

    if (!formData.password) {
      newErrors.password = "Please enter your password";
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
    setLoginError("");

    try {
      const response = await fetch(apiUrl("/api/admin/login"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: formData.username,
          password: formData.password,
        }),
      });

      const data = await response.json().catch(() => null);

      if (response.ok && data?.success) {
        setLoginSuccess(true);
        setTimeout(() => {
          setIsSubmitting(false);
          router.push("/dashboard");
        }, 800);
        return;
      }

      setIsSubmitting(false);
      setLoginError(data?.error || "Invalid username or password. Please try again.");
    } catch (err) {
      console.error("Login error:", err);
      setIsSubmitting(false);
      setLoginError("Unable to reach the login server. Please try again.");
    }
  };

  return (
    <ClientOnly>
    <main
      className="min-h-screen w-full bg-[#000E14] text-white flex flex-col items-center justify-center selection:bg-cyan-500 selection:text-black antialiased relative overflow-hidden px-4 sm:px-6 md:px-10 py-12"
      suppressHydrationWarning
    >
      <div
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl h-[550px] opacity-20 blur-[140px] rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(66,179,229,0.4) 0%, rgba(244,63,94,0.25) 60%, transparent 100%)",
        }}
      />

      <div className="w-full max-w-3xl mx-auto flex flex-col items-center relative z-10 animate-fade-in text-center">
        <Link href="/" className="mb-6 sm:mb-8 flex flex-col items-center group cursor-pointer transition-transform duration-300 hover:scale-105">
          {LOGIN_CONFIG.logoUrl ? (
            <img
              src={LOGIN_CONFIG.logoUrl}
              alt={LOGIN_CONFIG.logoAlt}
              className="h-12 sm:h-14 md:h-16 w-auto object-contain drop-shadow-[0_0_20px_rgba(66,179,229,0.35)]"    
            />
          ) : (
            <span className="text-2xl sm:text-3xl font-extrabold tracking-widest text-white">
              {LOGIN_CONFIG.brandName}
            </span>
          )}
        </Link>

        <div className="mb-8 sm:mb-10 max-w-2xl px-2">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-extrabold tracking-tight leading-tight mb-3 sm:mb-4">
            <span className="text-[#42B3E5] block sm:inline">
              VIOC Admin Area
            </span>
          </h1>
          <p className="text-xs sm:text-sm md:text-base text-slate-300 font-sans leading-relaxed max-w-xl mx-auto opacity-90">
            {LOGIN_CONFIG.subtitle}
          </p>
        </div>

        <div className="w-full max-w-md bg-[#001622]/80 backdrop-blur-xl border border-slate-800/80 rounded-3xl p-6 sm:p-8 shadow-[0_0_50px_rgba(0,0,0,0.6)] relative overflow-hidden transition-all duration-300 hover:border-[#42B3E5]/40 hover:shadow-[0_0_40px_rgba(66,179,229,0.15)]">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-3/4 h-[2px] bg-gradient-to-r from-transparent via-[#42B3E5] to-transparent" />

          <div className="mb-6 text-center">
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
              Sign In
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Enter your credentials to continue
            </p>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4 text-left">
            <div>
              <div className="relative">
                <input
                  type="text"
                  name="username"
                  value={formData.username}
                  onChange={handleChange}
                  placeholder="Username / Email"
                  autoComplete="username"
                  className={`w-full bg-white text-slate-900 placeholder:text-slate-400 text-sm sm:text-base rounded-full px-5 py-3.5 outline-none transition-all duration-200 shadow-inner font-medium ${
                    errors.username
                      ? "ring-2 ring-red-500 bg-red-50/90"
                      : "focus:ring-2 focus:ring-[#42B3E5] focus:bg-white"
                  }`}
                />
              </div>
              {errors.username && (
                <p className="text-xs text-red-400 mt-1.5 ml-4 font-medium">
                  {errors.username}
                </p>
              )}
            </div>

            <div>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Password"
                  autoComplete="current-password"
                  className={`w-full bg-white text-slate-900 placeholder:text-slate-400 text-sm sm:text-base rounded-full px-5 py-3.5 pr-12 outline-none transition-all duration-200 shadow-inner font-medium ${
                    errors.password
                      ? "ring-2 ring-red-500 bg-red-50/90"
                      : "focus:ring-2 focus:ring-[#42B3E5] focus:bg-white"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 transition cursor-pointer p-1"
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l18 18" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-red-400 mt-1.5 ml-4 font-medium">
                  {errors.password}
                </p>
              )}
            </div>

            {loginError && (
              <div className="p-3 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-medium text-center animate-fade-in">
                {loginError}
              </div>
            )}

            {loginSuccess && (
              <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-medium text-center animate-fade-in flex items-center justify-center gap-2">
                <span>✓</span>
                <span>Login successful! Redirecting...</span>
              </div>
            )}

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting || loginSuccess}
                className="w-full bg-[#42B3E5] hover:bg-[#38a2d1] active:scale-[0.98] text-white font-bold text-base sm:text-lg tracking-wider rounded-full py-3.5 sm:py-4 transition-all duration-300 shadow-[0_0_25px_rgba(66,179,229,0.45)] hover:shadow-[0_0_35px_rgba(66,179,229,0.7)] cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <span>Authenticating...</span>
                  </>
                ) : (
                  <span>{LOGIN_CONFIG.submitButtonText}</span>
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
