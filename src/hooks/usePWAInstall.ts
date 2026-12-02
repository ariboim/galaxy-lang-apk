import { useCallback, useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const PWA_INSTALLED_STORAGE_KEY = "superlingo_pwa_installed_v1";
const PWA_HEADER_DISMISSED_STORAGE_KEY = "superlingo_pwa_header_dismissed_v1";

function readStorageFlag(key: string): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function writeStorageFlag(key: string, value: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (value) {
      window.localStorage.setItem(key, "1");
    } else {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors in private browsing or restricted contexts
  }
}

function detectStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const standaloneQuery = window.matchMedia("(display-mode: standalone)");
    const fullscreenQuery = window.matchMedia("(display-mode: fullscreen)");
    return (
      standaloneQuery.matches ||
      fullscreenQuery.matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    );
  } catch {
    return false;
  }
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectStandaloneMode());
  const [isPreviouslyInstalled, setIsPreviouslyInstalled] = useState<boolean>(
    () => detectStandaloneMode() || readStorageFlag(PWA_INSTALLED_STORAGE_KEY)
  );
  const [isHeaderDismissed, setIsHeaderDismissed] = useState<boolean>(() =>
    readStorageFlag(PWA_HEADER_DISMISSED_STORAGE_KEY)
  );
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const standaloneQuery = window.matchMedia("(display-mode: standalone)");
    const fullscreenQuery = window.matchMedia("(display-mode: fullscreen)");
    const updateStandalone = () => {
      const isStandalone = detectStandaloneMode();
      setIsInstalled(isStandalone);
      if (isStandalone) {
        setIsPreviouslyInstalled(true);
        writeStorageFlag(PWA_INSTALLED_STORAGE_KEY, true);
      }
    };
    updateStandalone();

    const userAgent = window.navigator.userAgent.toLowerCase();
    const isIOSDevice = /iphone|ipad|ipod/.test(userAgent);
    setIsIOS(isIOSDevice);

    const navigatorWithRelatedApps = window.navigator as Navigator & {
      getInstalledRelatedApps?: () => Promise<Array<unknown>>;
    };
    if (typeof navigatorWithRelatedApps.getInstalledRelatedApps === "function") {
      navigatorWithRelatedApps
        .getInstalledRelatedApps()
        .then((apps) => {
          if (Array.isArray(apps) && apps.length > 0) {
            setIsPreviouslyInstalled(true);
            writeStorageFlag(PWA_INSTALLED_STORAGE_KEY, true);
          }
        })
        .catch(() => {
          // Ignore unsupported environments
        });
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setIsPreviouslyInstalled(true);
      writeStorageFlag(PWA_INSTALLED_STORAGE_KEY, true);
      setDeferredPrompt(null);
    };

    standaloneQuery.addEventListener?.("change", updateStandalone);
    fullscreenQuery.addEventListener?.("change", updateStandalone);
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      standaloneQuery.removeEventListener?.("change", updateStandalone);
      fullscreenQuery.removeEventListener?.("change", updateStandalone);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const install = useCallback(async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setIsInstalled(true);
      setIsPreviouslyInstalled(true);
      writeStorageFlag(PWA_INSTALLED_STORAGE_KEY, true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  }, [deferredPrompt]);

  const dismissHeaderPrompt = useCallback(() => {
    setIsHeaderDismissed(true);
    writeStorageFlag(PWA_HEADER_DISMISSED_STORAGE_KEY, true);
  }, []);

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isPreviouslyInstalled,
    isHeaderDismissed,
    isIOS,
    install,
    dismissHeaderPrompt,
  };
}

