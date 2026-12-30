"use client";

import React, { useState, useEffect, useRef } from "react";
import Lenis from "lenis";
import { useRouter } from "next/navigation";
import { Reveal } from "@/components/Reveal";
import { ClientOnly } from "@/components/ClientOnly";
import { apiUrl, assetUrl } from "@/lib/api";

// Wistia Video Player Component
function WistiaPlayer({ mediaId = "xzcgspfm24" }) {
  useEffect(() => {
    if (!document.querySelector('script[src*="fast.wistia.com/player.js"]')) {
      const s1 = document.createElement("script");
      s1.src = "https://fast.wistia.com/player.js";
      s1.async = true;
      document.head.appendChild(s1);
    }
    const embedScriptSrc = `https://fast.wistia.com/embed/${mediaId}.js`;
    if (!document.querySelector(`script[src="${embedScriptSrc}"]`)) {
      const s2 = document.createElement("script");
      s2.src = embedScriptSrc;
      s2.type = "module";
      s2.async = true;
      document.head.appendChild(s2);
    }
  }, [mediaId]);

  return (
    <wistia-player
      media-id={mediaId}
      autoplay
      aspect="1.7777777777777777"
      style={{ width: "100%", height: "100%", display: "block" }}
    ></wistia-player>
  );
}

const PAGE_CONFIG = {
  logoUrl: assetUrl("/vioc-logo.svg"),
  logoAlt: "VIOC Fertility & Oncology Care Center",
  titleLine1: "All IVF journeys cannot be the same.",
  titleLine2: "Your IVF journey can't be a guesswork.",
  sabtitleLine:
    "A guided approach with best technology & experience to take you to  parenthood",
  wistiaMediaId: "xzcgspfm24",
  ctaText: "Book A Call",
  calendarEmail: "lisharsh2002@gmail.com",
  googleCalendarWebhookUrl:
    "https://script.google.com/macros/s/AKfycbzDGpKICC0kRyfxPF_STCZgdXMtCPN5_JhkVJ-C2pT1e6Fbsn05nSmUtZESbpZjHc68wg/exec",

  threeStepsSection: {
    sabtitleLine:
      "Personalised Fertility Program with Industry best available techniques to support a couple to become parents with a painless fertility Journey ",
    titleLine1: "HOW TO GET STARTED IN",
    titleLine2: "THREE EASY STEPS",
    arrowbottom: assetUrl("/arrow-bottom.svg"),
    arrowtop: assetUrl("/arrow-top.svg"),
    btnText: "Book A Call",
    steps: [
      {
        number: "01",
        description:
          "Book an Introductory call with our counsellor from the book a call option.",
      },
      {
        number: "02",
        description:
          "Brief about your history and efforts in this parenthood journey and understand how are we different and best for you on call.",
      },
      {
        number: "03",
        description:
          "Our team will book a detailed call or arrange your visit to the centre to discuss the whole journey with your fertility doctor.",
      },
    ],
  },
  therapistSectionSonal: {
    title: "MEET YOUR THERAPIST",
    image: assetUrl("/sonal.png"),
    imageAlt: "Dr. Sonal Agarwal",
    name: "Dr. Sonal Agarwal",
    role: "MBBS, MS, DNB, FMAS , FNB (Reproductive Medicine)",
    intro:
      "MBBS, MS, DNB, FMAS, FNB (Reproductive Medicine) Specialist in IVF, IUI, fertility preservation surgeries and advanced fertility treatments Passionate about helping couples achieve their dream of parenthood",
    awardParagraph:
      "Specializes in Onco Fertility treatment, Oncofertility is an interdisciplinary field bridging oncology and reproductive medicine, designed to preserve fertility for cancer patients whose treatment (chemotherapy, radiation, surgery) may threaten future reproductive potential. It enables fertility preservation for young patients through methods like egg/embryo freezing and tissue banking.",
  },
  therapistSectionSwati: {
    title: "MEET YOUR THERAPIST",
    image: assetUrl("/swati.png"),
    imageAlt: "Dr. Swati Srivastava",
    name: "Dr. Swati Srivastava",
    role: "Consultant Gynaecologist , Cosmetic Gynaecologic Surgeon",
    intro:
      "With over a decade of experience, I am a dedicated Obstetrician and Gynaecologist focused on preventive care, accurate diagnosis and evidence-based treatment for comprehensive women's healthcare.",
    awardParagraph:
      "I've successfully delivered many healthy babies, performed complex surgeries, and managed various gynaecological conditions with excellent outcomes. Earning patient trust through a compassionate, patient centered approach is my greatest achievement. My strong communication, attention to detail and proficiency in advanced medical technologies ensure exceptional care.",
  },
};

function generateTimeSlots(startHour, endHour, intervalMinutes) {
  const slots = [];
  let totalMinutes = startHour * 60;
  const endMinutes = endHour * 60;

  while (totalMinutes <= endMinutes) {
    const hours24 = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    const period = hours24 >= 12 ? "PM" : "AM";
    let hours12 = hours24 % 12;
    if (hours12 === 0) hours12 = 12;

    slots.push(
      `${String(hours12).padStart(2, "0")}:${String(mins).padStart(2, "0")} ${period}`,
    );
    totalMinutes += intervalMinutes;
  }

  return slots;
}

const TIME_SLOTS = generateTimeSlots(10, 18, 30);

export default function Home() {
  const router = useRouter();
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [bookingDate, setBookingDate] = useState("");
  const [bookingTime, setBookingTime] = useState("");
  const [bookingError, setBookingError] = useState("");
  const [currentTime, setCurrentTime] = useState(null);
  const lenisRef = useRef(null);
  const dateInputRef = useRef(null);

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

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      orientation: "vertical",
      gestureOrientation: "vertical",
      smoothWheel: true,
      wheelMultiplier: 1,
      touchMultiplier: 1.5,
    });
    lenisRef.current = lenis;

    function raf(time) {
      lenis.raf(time);
      requestAnimationFrame(raf);
    }

    const rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  useEffect(() => {
    setCurrentTime(new Date());
    const interval = setInterval(() => {
      setCurrentTime(new Date());
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (lenisRef.current) {
      if (isBookingModalOpen) {
        lenisRef.current.stop();
      } else {
        lenisRef.current.start();
      }
    }
  }, [isBookingModalOpen]);

  const isTimeSlotDisabled = (slot) => {
    if (!bookingDate || !currentTime) return false;

    const selectedDate = new Date(`${bookingDate}T00:00:00`);

    const isToday =
      selectedDate.getFullYear() === currentTime.getFullYear() &&
      selectedDate.getMonth() === currentTime.getMonth() &&
      selectedDate.getDate() === currentTime.getDate();

    // Future date → all time slots remain available
    if (!isToday) return false;

    // Convert "09:30 AM" into minutes
    const [time, period] = slot.split(" ");
    let [hours, minutes] = time.split(":").map(Number);

    if (period === "PM" && hours !== 12) {
      hours += 12;
    }

    if (period === "AM" && hours === 12) {
      hours = 0;
    }

    const slotMinutes = hours * 60 + minutes;

    const currentMinutes =
      currentTime.getHours() * 60 + currentTime.getMinutes();

    // Disable only slots BEFORE current time
    return slotMinutes < currentMinutes;
  };

  const handleConfirmBooking = async (e) => {
    e.preventDefault();
    if (!bookingDate) {
      setBookingError("Please select a date for your consultation call.");
      return;
    }
    if (!bookingTime) {
      setBookingError("Please select a preferred time slot.");
      return;
    }

    if (isTimeSlotDisabled(bookingTime)) {
      setBookingError(
        "The selected time slot has passed. Please select another time slot.",
      );
      setBookingTime("");
      return;
    }

    let savedUser = {};
    try {
      savedUser = JSON.parse(localStorage.getItem("vioc_current_user") || "{}");
    } catch (err) {
      console.warn("Could not read saved user:", err);
    }

    let appointmentId = savedUser.appointmentId || null;

    const bookingData = {
      date: bookingDate,
      time: bookingTime,
      clientName: savedUser.name || "Client",
      clientEmail: savedUser.email || "",
      clientMobile: savedUser.mobile || "",
      customerId: savedUser.customerId || null,
      appointmentId,
      hostEmail: PAGE_CONFIG.calendarEmail,
      bookedAt: new Date().toISOString(),
    };

    try {
      const response = await fetch(apiUrl("/api/appointments"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: savedUser.customerId || undefined,
          customerName: savedUser.name || "Client",
          customerEmail: savedUser.email || "",
          customerMobile: savedUser.mobile || "",
          appotDate: bookingDate,
          appotTime: bookingTime,
        }),
      }).catch(() => null);

      if (response?.ok) {
        const data = await response.json().catch(() => null);
        if (data?.appointmentId) {
          appointmentId = data.appointmentId;
          bookingData.appointmentId = appointmentId;
        }
        if (data?.customerId) {
          bookingData.customerId = data.customerId;
        }
      }
    } catch (err) {
      console.warn("API appointment error:", err);
    }

    try {
      localStorage.setItem(
        "vioc_current_user",
        JSON.stringify({
          ...savedUser,
          customerId: bookingData.customerId || savedUser.customerId || null,
          appointmentId: bookingData.appointmentId || null,
        }),
      );
      localStorage.setItem("vioc_booking", JSON.stringify(bookingData));

      // Update lead in vioc_all_leads
      const existingLeads = JSON.parse(
        localStorage.getItem("vioc_all_leads") || "[]",
      );
      let matched = false;
      const updatedLeads = existingLeads.map((lead) => {
        if (
          (savedUser.email && lead.client_email === savedUser.email) ||
          (savedUser.customerId && lead.customer_id === savedUser.customerId)
        ) {
          matched = true;
          return {
            ...lead,
            date: bookingDate,
            time: bookingTime,
          };
        }
        return lead;
      });

      if (!matched) {
        updatedLeads.unshift({
          id: savedUser.customerId || "lead_" + Date.now(),
          customer_id: savedUser.customerId || null,
          client_name: savedUser.name || "Client",
          client_email: savedUser.email || "—",
          client_mobile: savedUser.mobile || "—",
          date: bookingDate,
          time: bookingTime,
          created_at: new Date().toISOString(),
        });
      }

      localStorage.setItem("vioc_all_leads", JSON.stringify(updatedLeads));

      if (PAGE_CONFIG.googleCalendarWebhookUrl) {
        fetch(PAGE_CONFIG.googleCalendarWebhookUrl, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(bookingData),
        }).catch((err) => console.warn("Calendar background sync:", err));
      }
    } catch (err) {
      console.warn("Could not save booking to localStorage", err);
    }

    setIsBookingModalOpen(false);
    router.push("/patient-form");
  };

  return (
    <ClientOnly>
      <main
        className="min-h-screen w-full bg-[#000E14] text-white flex flex-col items-center selection:bg-cyan-500 selection:text-black antialiased relative overflow-hidden px-4 sm:px-6 md:px-8 lg:px-12 xl:px-20 2xl:px-[180px] py-8 md:py-14"
        suppressHydrationWarning
      >
        <div
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-5xl h-[450px] opacity-15 blur-[120px] rounded-full"
          style={{
            background:
              "radial-gradient(circle, rgba(56,189,248,0.4) 0%, rgba(244,63,94,0.2) 60%, transparent 100%)",
          }}
        />

        <div className="w-full mx-auto flex flex-col items-center relative z-10">
          <Reveal direction="up" delay={50}>
            <header className="mb-6 md:mb-9 flex justify-center items-center">
              <img
                src={PAGE_CONFIG.logoUrl}
                alt={PAGE_CONFIG.logoAlt}
                className="h-10 sm:h-12 md:h-14 w-auto object-contain transition-transform hover:scale-105 duration-300 drop-shadow-md cursor-pointer"
              />
            </header>
          </Reveal>

          <Reveal direction="up" delay={120} className="w-full max-w-5xl">
            <section className="text-center mb-8 md:mb-15 px-2">
              <h1 className="text-[18px] md:text-[34px] lg:text-[44px] font-extrabold tracking-tight leading-[1.25] text-white font-sans drop-shadow-sm capitalize">
                <span>{PAGE_CONFIG.titleLine1}</span>
                <br className="hidden sm:inline" />
                <span className="mt-1 inline-block">
                  {PAGE_CONFIG.titleLine2}
                </span>
              </h1>
              <p className="text-slate-300 mt-3 text-[16px] md:text-[18px]">
                {PAGE_CONFIG.sabtitleLine}
              </p>
              <div className="w-full flex justify-center mt-8">
                <button
                  onClick={() => setIsBookingModalOpen(true)}
                  className="btn-highlight group relative inline-flex items-center justify-center gap-2 md:px-15 px-13 md:py-4 py-3 rounded-lg md:rounded-xl bg-[#42B3E5] hover:bg-[#0ea5e9] text-[#FFFFFF] font-bold text-[16px] md:text-[18px] transition-all duration-300 transform hover:-translate-y-1 hover:shadow-[0_0_35px_rgba(56,189,248,0.8)] active:translate-y-0 cursor-pointer"
                >
                  <span className="relative z-10">{PAGE_CONFIG.ctaText}</span>
                </button>
              </div>
            </section>
          </Reveal>

          <Reveal direction="zoom" delay={180} className="w-full">
            <section className="w-[100%] mb-8 mx-auto">
              <div className="relative w-full aspect-[16/7] sm:aspect-[14/8.5] rounded-2xl md:rounded-3xl overflow-hidden bg-slate-900 border border-slate-800 shadow-2xl transition-all duration-500 hover:border-[#42B3E5]/40 hover:shadow-[0_0_35px_rgba(66,179,229,0.2)]">
                <WistiaPlayer mediaId={PAGE_CONFIG.wistiaMediaId} />
              </div>
            </section>
          </Reveal>

          <section className="w-full mt-10 md:mt-18 max-w-6xl mx-auto">
            <Reveal direction="up" delay={50}>
              <p className="text-base md:text-[18px] text-center max-w-4xl mx-auto mb-8 sm:mb-10 text-slate-200 leading-relaxed px-2">
                {PAGE_CONFIG.threeStepsSection.sabtitleLine}
              </p>
            </Reveal>

            <Reveal direction="zoom" delay={120}>
              <div className="w-full bg-[#42B3E5] rounded-2xl md:rounded-3xl px-4 py-8 sm:px-8 sm:py-12 md:px-10 md:py-14 lg:px-10 lg:py-16 text-center text-white shadow-2xl relative overflow-hidden transition-all duration-500 hover:shadow-[0_15px_50px_rgba(66,179,229,0.3)]">
                <h2 className="text-lg sm:text-2xl md:text-[24px] lg:text-[26px] font-bold tracking-[0.12em] uppercase leading-snug mb-8 sm:mb-12 lg:mb-14 relative after:content-[''] after:block after:w-[80px] sm:after:w-[100px] after:h-[2px] after:bg-[#000e14bd] after:mx-auto after:mt-2">
                  <span>{PAGE_CONFIG.threeStepsSection.titleLine1}</span>
                  <br />
                  <span>{PAGE_CONFIG.threeStepsSection.titleLine2}</span>
                </h2>

                <div className="flex flex-col lg:flex-row items-center lg:items-start justify-between gap-8 lg:gap-2 relative max-w-5xl mx-auto">
                  {PAGE_CONFIG.threeStepsSection.steps.map((step, index) => (
                    <React.Fragment key={index}>
                      <div className="flex-1 flex flex-col items-center text-center px-2 sm:px-4 w-full max-w-sm lg:max-w-none group transition-transform duration-300 hover:-translate-y-1">
                        <div className="flex flex-col items-center mb-2 sm:mb-3">
                          <span className="text-[#FFFFF] text-sm uppercase tracking-widest font-semibold opacity-90">
                            Step
                          </span>
                          <div className="text-4xl sm:text-5xl lg:text-5xl xl:text-6xl font-bold tracking-tight text-[#000e14bd] transition-transform group-hover:scale-105 duration-300 leading-none mt-1">
                            {step.number}
                          </div>
                        </div>
                        <p className="text-sm md:text-base lg:text-[15px] xl:text-[17px] leading-relaxed text-white/95 font-sans max-w-[280px] sm:max-w-xs lg:max-w-[260px] xl:max-w-[290px] mx-auto">
                          {step.description}
                        </p>
                      </div>

                      {index <
                        PAGE_CONFIG.threeStepsSection.steps.length - 1 && (
                        <>
                          <div className="hidden lg:flex items-center justify-center self-start mt-6 xl:mt-8 px-1 xl:px-2 flex-shrink-0 transition-transform duration-300 hover:scale-110">
                            <img
                              src={
                                index === 0
                                  ? PAGE_CONFIG.threeStepsSection.arrowbottom
                                  : PAGE_CONFIG.threeStepsSection.arrowtop
                              }
                              alt={index === 0 ? "arrow bottom" : "arrow top"}
                              className="w-14 xl:w-20 object-contain"
                              loading="lazy"
                            />
                          </div>
                          <div className="flex lg:hidden items-center justify-center -my-2 text-white/80 transition-transform hover:scale-110">
                            <svg
                              className="w-6 h-6 text-white/80"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.5"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M19 14l-7 7m0 0l-7-7m7 7V3"
                              />
                            </svg>
                          </div>
                        </>
                      )}
                    </React.Fragment>
                  ))}
                </div>

                <div className="mt-8 sm:mt-12 md:mt-14 flex justify-center">
                  <button
                    onClick={() => setIsBookingModalOpen(true)}
                    className="btn-highlight-light group relative inline-flex items-center justify-center gap-2 px-10 sm:px-14 py-3.5 sm:py-4 rounded-lg md:rounded-xl bg-[#FFFFFF] hover:bg-[#F8FAFC] text-[#42B3E5] font-bold text-base sm:text-[18px] transition-all duration-300 transform hover:-translate-y-1 hover:shadow-[0_10px_30px_rgba(255,255,255,0.4)] active:translate-y-0 cursor-pointer"
                  >
                    <span className="relative z-10">
                      {PAGE_CONFIG.threeStepsSection.btnText}
                    </span>
                  </button>
                </div>
              </div>
            </Reveal>
          </section>

          <section className="w-full mt-12 md:mt-20">
            <Reveal direction="up" delay={50}>
              <h2 className="relative text-xl sm:text-2xl md:text-[28px] font-bold tracking-[0.14em] uppercase text-[#FFFFFF] text-center mb-8 md:mb-14 after:content-[''] after:block after:w-[100px] after:h-[2px] after:bg-[#ff3b8a] after:mx-auto after:mt-2">
                {PAGE_CONFIG.therapistSectionSonal.title}
              </h2>
            </Reveal>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start mx-auto">
              <Reveal
                direction="left"
                delay={100}
                className="lg:col-span-4 flex justify-center w-full"
              >
                <div className="w-full rounded-2xl md:rounded-3xl overflow-hidden bg-[#0A1820] border border-slate-800 shadow-2xl transition-all duration-500 hover:scale-[1.02] hover:border-[#42B3E5]/40 hover:shadow-[0_0_30px_rgba(66,179,229,0.2)]">
                  <div className="w-full aspect-[4/5] overflow-hidden bg-slate-900">
                    <img
                      src={PAGE_CONFIG.therapistSectionSonal.image}
                      alt={PAGE_CONFIG.therapistSectionSonal.imageAlt}
                      className="w-full h-full object-cover object-top filter brightness-[0.96] transition-transform duration-700 hover:scale-105"
                      loading="lazy"
                    />
                  </div>
                </div>
              </Reveal>

              <Reveal
                direction="right"
                delay={150}
                className="lg:col-span-7 flex flex-col items-start text-left text-slate-200 space-y-4 mt-2 lg:mt-10"
              >
                <h3 className="text-lg sm:text-xl font-bold tracking-tight mb-1 text-white">
                  {PAGE_CONFIG.therapistSectionSonal.name}
                </h3>
                <p className="text-[14px] text-[#ff3b8a] leading-tight font-medium">
                  {PAGE_CONFIG.therapistSectionSonal.role}
                </p>
                <p className="text-xs sm:text-sm md:text-[18px] leading-relaxed text-slate-300">
                  {PAGE_CONFIG.therapistSectionSonal.intro}
                </p>
                <p className="text-xs sm:text-sm md:text-[18px] leading-relaxed text-slate-300">
                  {PAGE_CONFIG.therapistSectionSonal.awardParagraph}
                </p>
              </Reveal>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start mx-auto mt-14 md:mt-20">
              <Reveal
                direction="left"
                delay={150}
                className="order-2 lg:order-1 lg:col-span-7 flex flex-col items-start text-left text-slate-200 space-y-4 mt-2 lg:mt-10"
              >
                <h3 className="text-lg sm:text-xl font-bold tracking-tight mb-1 text-white">
                  {PAGE_CONFIG.therapistSectionSwati.name}
                </h3>
                <p className="text-[14px] text-[#ff3b8a] leading-tight font-medium">
                  {PAGE_CONFIG.therapistSectionSwati.role}
                </p>
                <p className="text-xs sm:text-sm md:text-[18px] leading-relaxed text-slate-300">
                  {PAGE_CONFIG.therapistSectionSwati.intro}
                </p>
                <p className="text-xs sm:text-sm md:text-[18px] leading-relaxed text-slate-300">
                  {PAGE_CONFIG.therapistSectionSwati.awardParagraph}
                </p>
              </Reveal>

              <Reveal
                direction="right"
                delay={100}
                className="order-1 lg:order-2 lg:col-span-4 flex justify-center w-full"
              >
                <div className="w-full rounded-2xl md:rounded-3xl overflow-hidden bg-[#0A1820] border border-slate-800 shadow-2xl transition-all duration-500 hover:scale-[1.02] hover:border-[#42B3E5]/40 hover:shadow-[0_0_30px_rgba(66,179,229,0.2)]">
                  <div className="w-full aspect-[4/5] overflow-hidden bg-slate-900">
                    <img
                      src={PAGE_CONFIG.therapistSectionSwati.image}
                      alt={PAGE_CONFIG.therapistSectionSwati.imageAlt}
                      className="w-full h-full object-cover object-top filter brightness-[0.96] transition-transform duration-700 hover:scale-105"
                      loading="lazy"
                    />
                  </div>
                </div>
              </Reveal>
            </div>
          </section>
        </div>

        {isBookingModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in"
            onClick={() => setIsBookingModalOpen(false)}
          >
            <div
              className="relative w-full max-w-3xl bg-[#001622] border border-[#42B3E5]/40 rounded-3xl p-6 sm:p-8 shadow-2xl text-left"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between pb-4 mb-6 border-b border-slate-800">
                <div>
                  <h3 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                    Book A Consultation Call
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Choose your preferred date and convenient time slot
                  </p>
                </div>
                <button
                  onClick={() => setIsBookingModalOpen(false)}
                  className="w-9 h-9 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white flex items-center justify-center text-lg font-bold transition cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleConfirmBooking} className="space-y-6">
                <div>
                  <label className="block text-xs uppercase tracking-widest text-[#42B3E5] font-bold mb-2">
                    1. Select Date
                  </label>
                  <input
                    ref={dateInputRef}
                    type="date"
                    min={new Date().toISOString().split("T")[0]}
                    value={bookingDate}
                    onClick={openDatePicker}
                    onChange={(e) => {
                      setBookingDate(e.target.value);
                      setBookingError("");
                    }}
                    className="w-full bg-[#000E14] border border-slate-700 focus:border-[#42B3E5] focus:ring-2 focus:ring-[#42B3E5]/20 rounded-2xl px-4 py-3.5 text-white text-sm outline-none transition cursor-pointer [color-scheme:dark]"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-widest text-[#42B3E5] font-bold mb-2">
                    2. Select Time Slot
                  </label>
                  <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
                    {TIME_SLOTS.map((slot) => {
                      const isSelected = bookingTime === slot;
                      const isDisabled = isTimeSlotDisabled(slot);

                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={isDisabled}
                          onClick={() => {
                            if (isDisabled) return;

                            setBookingTime(slot);
                            setBookingError("");
                          }}
                          className={`py-2 px-1.5 rounded-xl text-[10px] sm:text-xs font-semibold transition-all duration-200 border ${
                            isDisabled
                              ? "bg-[#000E14] text-slate-600 border-slate-800 opacity-50 cursor-not-allowed"
                              : isSelected
                                ? "bg-[#42B3E5] text-[#00141E] border-[#42B3E5] shadow-lg shadow-[#42B3E5]/30 scale-105 cursor-pointer"
                                : "bg-[#000E14] text-slate-300 border-slate-800 hover:border-slate-600 hover:text-white cursor-pointer"
                          }`}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {bookingError && (
                  <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-medium">
                    {bookingError}
                  </div>
                )}

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-2 md:py-4 px-6 rounded-full bg-[#42B3E5] hover:bg-[#38a2d1] active:scale-[0.98] text-[#001724] font-bold  tracking-widest text-sm sm:text-base shadow-xl shadow-[#42B3E5]/25 transition-all duration-300 cursor-pointer flex items-center justify-center gap-2"
                  >
                    <span>Confirm & Book Call</span>
                    <span className="text-lg">→</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>
    </ClientOnly>
  );
}
