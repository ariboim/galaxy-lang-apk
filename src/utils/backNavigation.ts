import type { AppTab } from "../types";

export type AppSubView =
  | "none"
  | "exam"
  | "video"
  | "club"
  | "affiliate"
  | "club_rule"
  | "kids_club_notice";

export type AppSpecialRoute =
  | "none"
  | "upgrade"
  | "payment_success"
  | "payment_confirmation"
  | "admin"
  | "admin_notif_test";

export interface AppViewSnapshot {
  tab: AppTab;
  subView: AppSubView;
  specialRoute: AppSpecialRoute;
}

export type BackPressResolution =
  | { action: "dismiss_exit_confirm" }
  | { action: "close_registered_overlay"; overlayId: string }
  | { action: "close_app_modal" }
  | { action: "go_previous_view"; targetView: AppViewSnapshot }
  | { action: "show_exit_confirm"; reason: "root" | "double_back" };

export const DOUBLE_BACK_WINDOW_MS = 2000;
export const MAX_VIEW_STACK_LENGTH = 24;

export const ROOT_VIEW_SNAPSHOT: AppViewSnapshot = {
  tab: "journey",
  subView: "none",
  specialRoute: "none",
};

interface RegisteredOverlayEntry {
  id: string;
  priority: number;
  close: () => void;
  registeredAt: number;
}

const overlayRegistry = new Map<string, RegisteredOverlayEntry>();
const overlayChangeListeners = new Set<() => void>();

function notifyOverlayRegistryChanged() {
  overlayChangeListeners.forEach((listener) => {
    try {
      listener();
    } catch {
      // ignore listener errors
    }
  });
}

export function registerBackOverlay(
  id: string,
  closeFn: () => void,
  priority = 100
): () => void {
  try {
    overlayRegistry.set(id, {
      id,
      priority,
      close: closeFn,
      registeredAt: Date.now(),
    });
    notifyOverlayRegistryChanged();
  } catch {
    // ignore registry error
  }

  return () => {
    try {
      const existing = overlayRegistry.get(id);
      if (existing && existing.close === closeFn) {
        overlayRegistry.delete(id);
        notifyOverlayRegistryChanged();
      }
    } catch {
      // ignore registry cleanup error
    }
  };
}

export function subscribeBackOverlayRegistry(listener: () => void): () => void {
  overlayChangeListeners.add(listener);
  return () => {
    overlayChangeListeners.delete(listener);
  };
}

export function getTopRegisteredOverlay(): RegisteredOverlayEntry | null {
  try {
    let top: RegisteredOverlayEntry | null = null;
    overlayRegistry.forEach((entry) => {
      if (
        !top ||
        entry.priority > top.priority ||
        (entry.priority === top.priority && entry.registeredAt >= top.registeredAt)
      ) {
        top = entry;
      }
    });
    return top;
  } catch {
    return null;
  }
}

export function clearRegisteredOverlaysForTests(): void {
  overlayRegistry.clear();
}

export function areViewSnapshotsEqual(
  a: AppViewSnapshot,
  b: AppViewSnapshot
): boolean {
  return (
    a.tab === b.tab &&
    a.subView === b.subView &&
    a.specialRoute === b.specialRoute
  );
}

export function isRootViewSnapshot(snapshot: AppViewSnapshot): boolean {
  return (
    snapshot.specialRoute === "none" &&
    snapshot.subView === "none" &&
    snapshot.tab === "journey"
  );
}

export function pushViewSnapshot(
  stack: AppViewSnapshot[],
  next: AppViewSnapshot
): AppViewSnapshot[] {
  try {
    const safeStack = Array.isArray(stack) ? stack : [];
    const last = safeStack[safeStack.length - 1];
    if (last && areViewSnapshotsEqual(last, next)) {
      return safeStack;
    }

    // Returning cleanly to root trims redundant forward/back loops while keeping root anchor
    if (isRootViewSnapshot(next)) {
      return [ROOT_VIEW_SNAPSHOT];
    }

    // If navigating back to an earlier entry already in stack, unwind cleanly instead of duplicating
    const existingIdx = safeStack.findIndex((item) =>
      areViewSnapshotsEqual(item, next)
    );
    if (existingIdx >= 0) {
      return safeStack.slice(0, existingIdx + 1);
    }

    const updated = [...safeStack, next];
    if (updated.length > MAX_VIEW_STACK_LENGTH) {
      return [ROOT_VIEW_SNAPSHOT, ...updated.slice(-(MAX_VIEW_STACK_LENGTH - 1))];
    }
    return updated;
  } catch {
    return [ROOT_VIEW_SNAPSHOT, next];
  }
}

export function popPreviousViewSnapshot(
  stack: AppViewSnapshot[],
  currentView: AppViewSnapshot
): { nextStack: AppViewSnapshot[]; targetView: AppViewSnapshot } {
  try {
    const safeStack = Array.isArray(stack) ? [...stack] : [];
    while (
      safeStack.length > 0 &&
      areViewSnapshotsEqual(safeStack[safeStack.length - 1], currentView)
    ) {
      safeStack.pop();
    }

    const previous = safeStack.pop();
    if (previous) {
      return {
        nextStack: safeStack.length > 0 ? safeStack : [previous],
        targetView: previous,
      };
    }

    return {
      nextStack: [ROOT_VIEW_SNAPSHOT],
      targetView: ROOT_VIEW_SNAPSHOT,
    };
  } catch {
    return {
      nextStack: [ROOT_VIEW_SNAPSHOT],
      targetView: ROOT_VIEW_SNAPSHOT,
    };
  }
}

export interface EvaluateBackPressInput {
  exitConfirmOpen: boolean;
  hasAppModalOpen: boolean;
  topRegisteredOverlayId: string | null;
  currentView: AppViewSnapshot;
  viewStack: AppViewSnapshot[];
  lastBackPressAt: number;
  now: number;
  doubleBackWindowMs?: number;
}

export function evaluateBackPress(
  input: EvaluateBackPressInput
): {
  resolution: BackPressResolution;
  nextViewStack: AppViewSnapshot[];
  nextLastBackPressAt: number;
} {
  try {
    const windowMs = input.doubleBackWindowMs ?? DOUBLE_BACK_WINDOW_MS;

    if (input.exitConfirmOpen) {
      return {
        resolution: { action: "dismiss_exit_confirm" },
        nextViewStack: input.viewStack,
        nextLastBackPressAt: input.now,
      };
    }

    if (input.topRegisteredOverlayId) {
      return {
        resolution: {
          action: "close_registered_overlay",
          overlayId: input.topRegisteredOverlayId,
        },
        nextViewStack: input.viewStack,
        nextLastBackPressAt: input.now,
      };
    }

    if (input.hasAppModalOpen) {
      return {
        resolution: { action: "close_app_modal" },
        nextViewStack: input.viewStack,
        nextLastBackPressAt: input.now,
      };
    }

    if (!isRootViewSnapshot(input.currentView)) {
      const popped = popPreviousViewSnapshot(input.viewStack, input.currentView);
      const isRapidDoubleBack =
        input.lastBackPressAt > 0 &&
        input.now - input.lastBackPressAt <= windowMs &&
        isRootViewSnapshot(popped.targetView);

      if (isRapidDoubleBack) {
        return {
          resolution: { action: "show_exit_confirm", reason: "double_back" },
          nextViewStack: [ROOT_VIEW_SNAPSHOT],
          nextLastBackPressAt: input.now,
        };
      }

      return {
        resolution: {
          action: "go_previous_view",
          targetView: popped.targetView,
        },
        nextViewStack: popped.nextStack,
        nextLastBackPressAt: input.now,
      };
    }

    const isRapid =
      input.lastBackPressAt > 0 && input.now - input.lastBackPressAt <= windowMs;

    return {
      resolution: {
        action: "show_exit_confirm",
        reason: isRapid ? "double_back" : "root",
      },
      nextViewStack: [ROOT_VIEW_SNAPSHOT],
      nextLastBackPressAt: input.now,
    };
  } catch {
    return {
      resolution: { action: "show_exit_confirm", reason: "root" },
      nextViewStack: [ROOT_VIEW_SNAPSHOT],
      nextLastBackPressAt: input.now,
    };
  }
}

export interface GuardedHistoryState {
  __superlingoGuard?: boolean;
  __superlingoBase?: boolean;
  seq?: number;
}

export function isSuperlingoGuardState(state: unknown): boolean {
  try {
    return Boolean(
      state &&
        typeof state === "object" &&
        (state as GuardedHistoryState).__superlingoGuard === true
    );
  } catch {
    return false;
  }
}

export function isSuperlingoBaseState(state: unknown): boolean {
  try {
    return Boolean(
      state &&
        typeof state === "object" &&
        (state as GuardedHistoryState).__superlingoBase === true
    );
  } catch {
    return false;
  }
}

export function ensureHistoryBaseAndSentinel(
  seq: number,
  targetUrl?: string
): boolean {
  if (typeof window === "undefined" || !window.history) return false;
  try {
    const url = targetUrl || window.location.href;
    const currentState = window.history.state as Record<string, unknown> | null;

    if (!isSuperlingoGuardState(currentState)) {
      if (!isSuperlingoBaseState(currentState)) {
        const baseState =
          currentState && typeof currentState === "object"
            ? { ...currentState, __superlingoBase: true }
            : { __superlingoBase: true };
        window.history.replaceState(baseState, "", url);
      }
      window.history.pushState(
        { __superlingoGuard: true, seq },
        "",
        url
      );
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function pushHistorySentinel(seq: number, targetUrl?: string): boolean {
  if (typeof window === "undefined" || !window.history) return false;
  try {
    const url = targetUrl || window.location.href;
    window.history.pushState(
      { __superlingoGuard: true, seq },
      "",
      url
    );
    return true;
  } catch {
    return false;
  }
}

interface AndroidBridgeWindow extends Window {
  Capacitor?: {
    Plugins?: {
      App?: {
        exitApp?: () => void;
        addListener?: (
          eventName: string,
          cb: (data?: { canGoBack?: boolean }) => void
        ) => Promise<{ remove?: () => void }> | { remove?: () => void };
      };
    };
  };
  Android?: {
    exitApp?: () => void;
    closeApp?: () => void;
  };
  SuperlingoAndroid?: {
    exitApp?: () => void;
    closeApp?: () => void;
  };
}

export function attemptSafeAppExit(guardsPushedCount = 1): "apk_bridge" | "window_close" | "history_back" | "browser_blocked" {
  if (typeof window === "undefined") return "browser_blocked";
  try {
    const win = window as AndroidBridgeWindow;

    if (typeof win.Capacitor?.Plugins?.App?.exitApp === "function") {
      win.Capacitor.Plugins.App.exitApp();
      return "apk_bridge";
    }

    if (typeof win.SuperlingoAndroid?.exitApp === "function") {
      win.SuperlingoAndroid.exitApp();
      return "apk_bridge";
    }
    if (typeof win.SuperlingoAndroid?.closeApp === "function") {
      win.SuperlingoAndroid.closeApp();
      return "apk_bridge";
    }

    if (typeof win.Android?.exitApp === "function") {
      win.Android.exitApp();
      return "apk_bridge";
    }
    if (typeof win.Android?.closeApp === "function") {
      win.Android.closeApp();
      return "apk_bridge";
    }

    const navWithCordova = navigator as Navigator & {
      app?: { exitApp?: () => void };
    };
    if (typeof navWithCordova?.app?.exitApp === "function") {
      navWithCordova.app.exitApp();
      return "apk_bridge";
    }

    try {
      window.close();
      if (window.closed) {
        return "window_close";
      }
    } catch {
      // ignore window.close security restriction
    }

    // Standard browser / TWA / WebView fallback: step back past our guard entries
    if (window.history.length > 1) {
      const stepsBack = Math.max(1, guardsPushedCount) + 1;
      if (window.history.length >= stepsBack) {
        window.history.go(-stepsBack);
      } else {
        window.history.back();
      }
      return "history_back";
    }

    return "browser_blocked";
  } catch {
    return "browser_blocked";
  }
}
