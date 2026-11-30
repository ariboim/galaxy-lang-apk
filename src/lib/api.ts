export const DEFAULT_API_BASE_URL = "https://superlingo.my.id";

export function getApiBaseUrl(): string {
  const raw = (import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL).trim();
  if (!raw) {
    return DEFAULT_API_BASE_URL;
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return `${parsed.protocol}//${parsed.host}${parsed.pathname}`.replace(/\/+$/, "");
    }
  } catch {
    // Fall back to default production API base URL if VITE_API_BASE_URL is malformed
  }
  return DEFAULT_API_BASE_URL;
}

export function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${getApiBaseUrl()}${normalizedPath}`;
}
