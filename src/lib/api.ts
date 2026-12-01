export const DEFAULT_API_BASE_URL = "https://www.superlingo.my.id";

export function getApiBaseUrl(): string {
  const runtimeOrigin =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin.replace(/\/+$/, "")
      : "";
  const runtimeHost =
    typeof window !== "undefined" && window.location?.hostname
      ? window.location.hostname.toLowerCase()
      : "";

  const envBase = (import.meta.env.VITE_API_BASE_URL || "").trim();
  if (envBase) {
    try {
      const parsed = new URL(envBase);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        const envHost = parsed.hostname.toLowerCase();
        const isSuperlingoAliasMismatch =
          (runtimeHost === "superlingo.my.id" || runtimeHost === "www.superlingo.my.id") &&
          (envHost === "superlingo.my.id" || envHost === "www.superlingo.my.id") &&
          runtimeHost !== envHost;

        if (!isSuperlingoAliasMismatch) {
          return `${parsed.protocol}//${parsed.host}${parsed.pathname}`.replace(/\/+$/, "");
        }
      }
    } catch {
      // Ignore malformed VITE_API_BASE_URL and fall back to runtime origin
    }
  }

  if (
    runtimeOrigin &&
    (runtimeOrigin.startsWith("http://") || runtimeOrigin.startsWith("https://"))
  ) {
    return runtimeOrigin;
  }

  return DEFAULT_API_BASE_URL;
}

export function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${getApiBaseUrl()}${normalizedPath}`;
}
