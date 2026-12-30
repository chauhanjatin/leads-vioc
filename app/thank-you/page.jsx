"use client";

import React from "react";
import Link from "next/link";
import { assetUrl } from "@/lib/api";

const THANK_YOU_CONFIG = {
  logoUrl: assetUrl("/vioc-logo.svg"),
  logoAlt: 'VIOC Care Center',
  eyebrow: 'REQUEST RECEIVED',
  title: 'Thank You!',
  messageLine1: 'Your consultation call has been booked successfully.',
  messageLine2: 'Our team will reach out to you at your chosen time slot.',
  buttonText: 'Back To Home',
  homeUrl: '/',
};

export default function ThankYouPage() {
  return (
    <main className="min-h-screen w-full bg-[#000E14] text-white flex flex-col items-center justify-center selection:bg-cyan-500 selection:text-black antialiased relative overflow-hidden px-4 sm:px-8 md:px-16 lg:px-24 xl:px-[200px] 2xl:px-[300px] py-12">
      
      <div 
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl h-[450px] opacity-20 blur-[130px] rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(255,46,147,0.35) 0%, rgba(56,189,248,0.25) 50%, transparent 80%)' }}
      />

      <div className="w-full max-w-xl mx-auto flex flex-col items-center text-center relative z-10 animate-fade-in">

        <div className="mb-8 md:mb-10 flex justify-center items-center">
          <img 
            src={THANK_YOU_CONFIG.logoUrl} 
            alt={THANK_YOU_CONFIG.logoAlt} 
            className="h-10 sm:h-12 md:h-14 w-auto object-contain transition-transform hover:scale-105 duration-300 drop-shadow-lg cursor-pointer"
          />
        </div>
       
        <p className="text-[#42B3E5] text-[14px] font-bold tracking-[0.25em] uppercase mb-3 drop-shadow-sm">
          {THANK_YOU_CONFIG.eyebrow}
        </p>

        <h1 className="text-4xl sm:text-5xl md:text-6xl font-extrabold text-white tracking-tight mb-4 drop-shadow-md">
          {THANK_YOU_CONFIG.title}
        </h1>

        <div className="text-slate-300 text-[12px] md:text-lg font-normal leading-relaxed space-y-1 mb-8 max-w-md">
          <p>{THANK_YOU_CONFIG.messageLine1}</p>
          <p>{THANK_YOU_CONFIG.messageLine2}</p>
        </div>

        <div>
          <Link
            href={THANK_YOU_CONFIG.homeUrl}
            className="inline-flex items-center justify-center px-8 py-3.5 rounded-full bg-[#42B3E5] hover:bg-[#38a2d1] text-[#001724] font-bold text-sm md:text-base shadow-[0_0_25px_rgba(66,179,229,0.35)] transition-all duration-300 transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer no-underline"
          > 
            {THANK_YOU_CONFIG.buttonText}
          </Link>
        </div>

      </div>

    </main>
  );
}
