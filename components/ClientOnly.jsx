"use client";

import { useState, useEffect } from "react";

/**
 * Renders children only after the client has mounted.
 * Default fallback is null so no SSR markup is hydrated (avoids extension-injected attribute mismatches).
 */
export function ClientOnly({ children, fallback = null }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return fallback;
  }

  return children;
}
