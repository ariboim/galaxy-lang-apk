export const DEFAULT_API_BASE_URL = "https://www.superlingo.my.id";

export function getApiBaseUrl(): string {
  const envBase = (import.meta.env.VITE_API_BASE_URL || "").trim();
  if (envBase) {
    try {
      const parsed = new URL(envBase);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return `${parsed.protocol}//${parsed.host}${parsed.pathname}`.replace(/\/+$/, "");
      }
    } catch {
      // Ignore malformed VITE_API_BASE_URL and fall back to runtime origin
    }
  }

  if (typeof window !== "undefined" && window.location?.origin) {
    const origin = window.location.origin;
    if (origin.startsWith("http://") || origin.startsWith("https://")) {
      return origin.replace(/\/+$/, "");
    }
  }

  return DEFAULT_API_BASE_URL;
}

export function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${getApiBaseUrl()}${normalizedPath}`;
}
