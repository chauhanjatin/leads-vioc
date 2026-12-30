export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

function normalizePath(path) {
  return path.startsWith("/") ? path : `/${path}`;
}

/** Build a basePath-aware API path, e.g. apiUrl("/api/customers") */
export function apiUrl(path) {
  return `${BASE_PATH}${normalizePath(path)}`;
}

/** Build a basePath-aware public asset path, e.g. assetUrl("/vioc-logo.svg") */
export function assetUrl(path) {
  return `${BASE_PATH}${normalizePath(path)}`;
}
