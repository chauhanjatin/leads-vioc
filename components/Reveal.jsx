"use client";

import React, { useState, useEffect, useRef } from "react";

export function Reveal({
  children,
  className = "",
  direction = "up",
  delay = 0,
  threshold = 0.12,
}) {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold, rootMargin: "0px 0px -30px 0px" }
    );

    if (ref.current) {
      observer.observe(ref.current);
    }

    return () => observer.disconnect();
  }, [threshold]);

  const getInitClass = () => {
    switch (direction) {
      case "left":
        return "reveal-left-init";
      case "right":
        return "reveal-right-init";
      case "zoom":
        return "reveal-zoom-init";
      case "up":
      default:
        return "reveal-init";
    }
  };

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`${getInitClass()} ${isVisible ? "reveal-visible" : ""} ${className}`}
      suppressHydrationWarning
    >
      {children}
    </div>
  );
}
