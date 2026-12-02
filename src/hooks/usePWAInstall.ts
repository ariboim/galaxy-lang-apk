import { useCallback, useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

const PWA_INSTALLED_STORAGE_KEY = "superlingo_pwa_installed_v1";
const PWA_HEADER_DISMISSED_STORAGE_KEY = "superlingo_pwa_header_dismissed_v1";
const PWA_STATE_SYNC_EVENT = "superlingo-pwa-state-sync";

let cachedDeferredPrompt: BeforeInstallPromptEvent | null = null;

function notifyPwaStateSync(): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(PWA_STATE_SYNC_EVENT));
}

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
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () => cachedDeferredPrompt
  );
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
            notifyPwaStateSync();
          }
        })
        .catch(() => {
          // Ignore unsupported environments
        });
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      cachedDeferredPrompt = e as BeforeInstallPromptEvent;
      setDeferredPrompt(cachedDeferredPrompt);
      notifyPwaStateSync();
    };

    const handleAppInstalled = () => {
      cachedDeferredPrompt = null;
      setIsInstalled(true);
      setIsPreviouslyInstalled(true);
      writeStorageFlag(PWA_INSTALLED_STORAGE_KEY, true);
      setDeferredPrompt(null);
      notifyPwaStateSync();
    };

    const handleStateSync = () => {
      setDeferredPrompt(cachedDeferredPrompt);
      setIsHeaderDismissed(readStorageFlag(PWA_HEADER_DISMISSED_STORAGE_KEY));
      setIsPreviouslyInstalled(
        detectStandaloneMode() || readStorageFlag(PWA_INSTALLED_STORAGE_KEY)
      );
    };

    standaloneQuery.addEventListener?.("change", updateStandalone);
    fullscreenQuery.addEventListener?.("change", updateStandalone);
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    window.addEventListener(PWA_STATE_SYNC_EVENT, handleStateSync);

    return () => {
      standaloneQuery.removeEventListener?.("change", updateStandalone);
      fullscreenQuery.removeEventListener?.("change", updateStandalone);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
      window.removeEventListener(PWA_STATE_SYNC_EVENT, handleStateSync);
    };
  }, []);

  const install = useCallback(async () => {
    const promptEvent = deferredPrompt || cachedDeferredPrompt;
    if (!promptEvent) return false;
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === "accepted") {
      cachedDeferredPrompt = null;
      setIsInstalled(true);
      setIsPreviouslyInstalled(true);
      writeStorageFlag(PWA_INSTALLED_STORAGE_KEY, true);
      setDeferredPrompt(null);
      notifyPwaStateSync();
      return true;
    }
    return false;
  }, [deferredPrompt]);

  const dismissHeaderPrompt = useCallback(() => {
    setIsHeaderDismissed(true);
    writeStorageFlag(PWA_HEADER_DISMISSED_STORAGE_KEY, true);
    notifyPwaStateSync();
  }, []);

  return {
    isInstallable: Boolean(deferredPrompt || cachedDeferredPrompt),
    isInstalled,
    isPreviouslyInstalled,
    isHeaderDismissed,
    isIOS,
    install,
    dismissHeaderPrompt,
  };
}


