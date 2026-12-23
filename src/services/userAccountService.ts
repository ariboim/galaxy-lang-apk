import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  GoogleAuthProvider,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from "firebase/firestore";
import { JOURNEY_UNITS } from "../data/languages";
import { buildApiUrl } from "../lib/api";
import { sendWelcomeWhatsAppNonBlocking } from "./welcomeWaService";
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from "../lib/firebase";
import {
  extractWhatsAppFromInternalEmail,
  isValidWhatsApp628,
} from "../../shared/whatsapp";
import { readCapturedReferral } from "../utils/affiliateReferral";
import type {
  AdminDurationDays,
  AdminManagedUser,
  DifficultyLevel,
  FamilyPackStatusPayload,
  GalaxyPass,
  LanguageItem,
  LanguageProgressDoc,
  SubscriptionPlanId,
  SubscriptionTier,
  UserProfileDoc,
} from "../types";

export const TOTAL_CURRICULUM_MODULES = JOURNEY_UNITS.reduce(
  (sum, unit) => sum + unit.nodes.length,
  0
);

export function deriveSubscriptionTier(
  pass: GalaxyPass | null,
  _activeLangCode?: string
): SubscriptionTier {
  if (!pass || !pass.active || pass.expiresAt <= Date.now()) {
    return "Free";
  }
  return "Premium";
}

export function extractFirebaseErrorDetails(error: unknown): {
  code: string;
  message: string;
} {
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String((error as { code?: unknown }).code || "")
      : "";
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "object" && error !== null && "message" in error
        ? String((error as { message?: unknown }).message || "")
        : String(error ?? "Terjadi kesalahan autentikasi.");
  return { code, message };
}

export const BLOCKED_OR_DELETED_ACCOUNT_MESSAGE =
  "Maaf, akun Anda saat ini terblokir / terhapus. Silakan hubungi Admin.";

export function isBlockedOrDeletedError(error: unknown): boolean {
  const { code, message } = extractFirebaseErrorDetails(error);
  if (code === "auth/account-blocked" || code === "auth/user-disabled") {
    return true;
  }
  const lower = message.toLowerCase();
  return (
    lower.includes("terblokir") ||
    lower.includes("diblokir") ||
    lower.includes("terhapus") ||
    lower.includes("dihapus") ||
    lower.includes("akun anda telah diblokir") ||
    lower.includes("akun anda telah dihapus")
  );
}

export function mapFirebaseAuthError(error: unknown): string {
  const { code, message: msg } = extractFirebaseErrorDetails(error);

  if (isBlockedOrDeletedError(error)) {
    return BLOCKED_OR_DELETED_ACCOUNT_MESSAGE;
  }
  if (code === "auth/email-already-in-use") {
    return "Nomor WhatsApp / Email ini sudah terdaftar. Silakan masuk menggunakan tab Login.";
  }
  if (code === "auth/invalid-email") {
    return "Format nomor WhatsApp / email tidak valid. Periksa kembali data Anda.";
  }
  if (code === "auth/weak-password") {
    return "Kata sandi terlalu lemah. Gunakan minimal 6 karakter.";
  }
  if (
    code === "auth/invalid-credential" ||
    code === "auth/wrong-password" ||
    code === "auth/user-not-found"
  ) {
    return "Nomor WhatsApp / Email atau kata sandi tidak sesuai. Periksa kembali kredensial Anda.";
  }
  if (code === "auth/too-many-requests") {
    return "Terlalu banyak percobaan login. Tunggu beberapa saat sebelum mencoba lagi.";
  }
  if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
    return "Proses login Google dibatalkan atau jendela pemilihan akun ditutup sebelum selesai. Silakan klik 'Lanjutkan dengan Google' lagi.";
  }
  if (code === "auth/popup-blocked") {
    return "Popup pemilihan akun Google diblokir oleh browser. Izinkan popup atau gunakan mode alihkan halaman penuh di bawah.";
  }
  if (code === "auth/unauthorized-domain") {
    const host = typeof window !== "undefined" ? window.location.hostname : "domain ini";
    return `Domain "${host}" belum terdaftar di Authorized domains Firebase Authentication.`;
  }
  if (code === "auth/account-exists-with-different-credential") {
    return "Email ini sudah terdaftar dengan metode login lain (Email/Password). Silakan masuk menggunakan Email & Password.";
  }
  if (
    code === "auth/operation-not-supported-in-this-environment" ||
    code === "auth/web-storage-unsupported"
  ) {
    return "Browser atau mode saat ini tidak mendukung popup login Google. Gunakan mode alihkan halaman penuh atau buka di browser utama.";
  }
  if (code === "auth/internal-error") {
    return "Gagal membuka pemilih akun Google (kemungkinan popup atau cookie pihak ketiga diblokir browser). Coba gunakan tombol mode alihkan halaman penuh.";
  }
  if (code === "auth/invalid-api-key" || code === "auth/app-not-authorized") {
    return "Konfigurasi Firebase pada build ini tidak sesuai dengan proyek Firebase. Periksa apiKey dan appId.";
  }
  if (code === "auth/operation-not-allowed") {
    return "Metode login belum diaktifkan di Firebase Console (Authentication > Sign-in method).";
  }
  if (code === "auth/network-request-failed") {
    return "Koneksi internet bermasalah saat menghubungi Google. Periksa jaringan Anda lalu coba lagi.";
  }
  if (
    code === "auth/redirect-cancelled-by-user" ||
    msg.toLowerCase().includes("redirect_uri_mismatch")
  ) {
    return "Konfigurasi Redirect URI OAuth belum cocok (redirect_uri_mismatch). Pastikan https://www.superlingo.my.id/__/auth/handler terdaftar di Authorized redirect URIs atau kosongkan VITE_FIREBASE_AUTH_DOMAIN sementara.";
  }
  return code
    ? `Kendala autentikasi (${code}): ${msg || "Silakan coba lagi."}`
    : msg || "Terjadi kendala autentikasi. Silakan coba lagi.";
}

export function mapPasswordResetError(error: unknown): string {
  const { code } = extractFirebaseErrorDetails(error);

  if (code === "auth/invalid-email" || code === "auth/missing-email") {
    return "Format email tidak valid. Masukkan alamat email akun yang benar.";
  }
  if (code === "auth/user-not-found") {
    return "Email tersebut tidak ditemukan atau belum terdaftar di Superlingo.";
  }
  if (code === "auth/too-many-requests") {
    return "Terlalu banyak permintaan reset password. Tunggu beberapa saat sebelum mencoba lagi.";
  }
  if (code === "auth/network-request-failed") {
    return "Koneksi internet bermasalah. Periksa jaringan Anda lalu coba lagi.";
  }
  if (code === "auth/operation-not-allowed") {
    return "Fitur reset password Email/Password belum diaktifkan di Firebase Console.";
  }
  return mapFirebaseAuthError(error);
}

function createGoogleAuthProvider(): GoogleAuthProvider {
  const provider = new GoogleAuthProvider();
  provider.addScope("email");
  provider.addScope("profile");
  provider.setCustomParameters({
    prompt: "select_account",
  });
  return provider;
}

const GOOGLE_REDIRECT_INTENT_KEY = "superlingo_google_auth_intent";

let activeAuthOperationPromise: Promise<unknown> | null = null;

export function waitForPendingAuthOperation(): Promise<unknown> {
  return activeAuthOperationPromise
    ? activeAuthOperationPromise.catch(() => null)
    : Promise.resolve(null);
}

function trackAuthOperation<T>(operation: () => Promise<T>): Promise<T> {
  const tracked = operation().finally(() => {
    if (activeAuthOperationPromise === tracked) {
      activeAuthOperationPromise = null;
    }
  });
  activeAuthOperationPromise = tracked;
  return tracked;
}

function savePendingGoogleRedirectIntent(intent: "login" | "register"): void {
  try {
    sessionStorage.setItem(GOOGLE_REDIRECT_INTENT_KEY, intent);
  } catch {
    // ignore storage errors
  }
}

export function consumePendingGoogleRedirectIntent(): "login" | "register" | null {
  try {
    const raw = sessionStorage.getItem(GOOGLE_REDIRECT_INTENT_KEY);
    sessionStorage.removeItem(GOOGLE_REDIRECT_INTENT_KEY);
    if (raw === "login" || raw === "register") return raw;
  } catch {
    // ignore storage errors
  }
  return null;
}

function createBlockedAccountError(customMessage?: string): Error {
  const err = new Error(
    customMessage && isBlockedOrDeletedError(new Error(customMessage))
      ? BLOCKED_OR_DELETED_ACCOUNT_MESSAGE
      : customMessage || BLOCKED_OR_DELETED_ACCOUNT_MESSAGE
  ) as Error & { code?: string };
  err.name = "BlockedAccountError";
  err.code = "auth/account-blocked";
  return err;
}

function isFirestoreProfileBlockedOrDeleted(
  data: Record<string, unknown> | undefined | null
): { blocked: boolean; deleted: boolean } {
  if (!data || typeof data !== "object") {
    return { blocked: false, deleted: false };
  }
  const statusCandidates = [
    data.accountStatus,
    data.subscriptionStatus,
    data.status,
  ]
    .filter((v): v is string => typeof v === "string")
    .map((v) => v.trim().toLowerCase());

  const deleted =
    data.isDeleted === true ||
    data.deleted === true ||
    statusCandidates.some((s) => s === "deleted" || s === "dihapus");
  const blocked =
    data.isBlocked === true ||
    data.blocked === true ||
    statusCandidates.some(
      (s) => s === "blocked" || s === "diblokir" || s === "banned" || s === "suspended"
    );

  return { blocked, deleted };
}

export async function checkFirestoreUserBlockedOrDeleted(
  uid: string
): Promise<{ blocked: boolean; deleted: boolean }> {
  if (!uid) return { blocked: false, deleted: false };
  try {
    const snap = await getDoc(doc(db, "users", uid));
    if (!snap.exists()) return { blocked: false, deleted: false };
    return isFirestoreProfileBlockedOrDeleted(snap.data() as Record<string, unknown>);
  } catch {
    return { blocked: false, deleted: false };
  }
}

export async function resetUserProfileForFreshTrialInFirestore(params: {
  user: User;
  fullName?: string;
}): Promise<void> {
  const { user } = params;
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, "users", user.uid);
  const snap = await getDoc(userRef);
  if (!snap.exists()) return;

  const existing = snap.data() as UserProfileDoc;
  const cleanName =
    params.fullName && params.fullName.trim().length >= 2
      ? params.fullName.trim().slice(0, 100)
      : existing.fullName || user.displayName || user.email?.split("@")[0] || "Pembelajar Superlingo";

  try {
    if (cleanName !== existing.fullName) {
      await updateDoc(userRef, {
        fullName: cleanName,
        updatedAt: serverTimestamp(),
      });
    }

    await updateDoc(userRef, {
      subscriptionTier: "Free",
      subscriptionPlanLabel: "Free Trial Available",
      subscriptionExpiresAt: 0,
      accountStatus: "free_trial",
      subscriptionStatus: "free_trial",
      paymentProvider: "none",
      paymentStatus: "unpaid",
      mayarOrderRef: "",
      mayarTransactionId: "",
      mayarCustomerId: "",
      updatedAt: serverTimestamp(),
    });

    await updateDoc(userRef, {
      trialUsed: false,
      accountStatus: "free_trial",
      subscriptionStatus: "free_trial",
      updatedAt: serverTimestamp(),
    });

    await updateDoc(userRef, {
      activeLanguageCode: existing.activeLanguageCode || "es",
      activeLanguageName: existing.activeLanguageName || "Spanish",
      languageLevel: "beginner",
      modulesCompleted: 0,
      totalModules: TOTAL_CURRICULUM_MODULES,
      progressPercentage: 0,
      totalPracticeMinutes: 0,
      lastScore: 0,
      xp: 120,
      streak: 4,
      trialUsed: false,
      updatedAt: serverTimestamp(),
    });

    const lpQuery = query(
      collection(db, "users", user.uid, "languageProgress"),
      where("userId", "==", user.uid)
    );
    const lpSnaps = await getDocs(lpQuery);
    await Promise.all(
      lpSnaps.docs.map((d) => {
        const data = d.data() as Partial<LanguageProgressDoc>;
        return updateDoc(d.ref, {
          languageName: data.languageName || existing.activeLanguageName || "Spanish",
          languageLevel: "beginner",
          completedNodeIds: [],
          modulesCompleted: 0,
          totalModules: TOTAL_CURRICULUM_MODULES,
          progressPercentage: 0,
          practiceMinutes: 0,
          lastScore: 0,
          updatedAt: serverTimestamp(),
        });
      })
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function registerWithEmailPassword(params: {
  fullName: string;
  email: string;
  whatsapp?: string;
  password: string;
  referredByCode?: string;
}): Promise<{ user: User; reRegistered: boolean }> {
  return trackAuthOperation(async () => {
    const cleanName = params.fullName.trim();
    const cleanEmail = params.email.trim().toLowerCase();
    const cleanWhatsapp =
      params.whatsapp && isValidWhatsApp628(params.whatsapp)
        ? params.whatsapp.trim()
        : extractWhatsAppFromInternalEmail(cleanEmail) || undefined;
    const referredByCode =
      (params.referredByCode || "").trim().toLowerCase() || readCapturedReferral() || undefined;

    try {
      const credential = await createUserWithEmailAndPassword(auth, cleanEmail, params.password);
      await updateProfile(credential.user, { displayName: cleanName });
      const syncRes = await syncRegisteredUserToBackend(credential.user, cleanName, {
        intent: "register",
        whatsapp: cleanWhatsapp,
        referredByCode,
      });
      if (syncRes.blocked || syncRes.deleted) {
        await credential.user.delete().catch(() => null);
        await signOut(auth).catch(() => null);
        throw createBlockedAccountError(BLOCKED_OR_DELETED_ACCOUNT_MESSAGE);
      }
      if (!syncRes.ok) {
        await credential.user.delete().catch(() => null);
        await signOut(auth).catch(() => null);
        throw new Error(
          syncRes.error || "Gagal memverifikasi status akun ke server. Silakan coba lagi."
        );
      }
      if (syncRes.action === "re_registered") {
        await resetUserProfileForFreshTrialInFirestore({
          user: credential.user,
          fullName: cleanName,
        }).catch(() => null);
      }
      if (cleanWhatsapp) {
        void sendWelcomeWhatsAppNonBlocking({
          uid: credential.user.uid,
          nama: cleanName,
          whatsapp: cleanWhatsapp,
          referralCode: referredByCode,
        });
      }
      return {
        user: credential.user,
        reRegistered: syncRes.action === "re_registered",
      };
    } catch (err) {
      const { code } = extractFirebaseErrorDetails(err);
      if (code !== "auth/email-already-in-use") {
        throw err;
      }

      // Firebase Auth user still exists (e.g. Cloudflare Workers cannot delete Firebase Auth user).
      // Verify ownership via signInWithEmailAndPassword, then confirm backend blocked/deleted status.
      let existingCred;
      try {
        existingCred = await signInWithEmailAndPassword(auth, cleanEmail, params.password);
      } catch (signInErr) {
        const signInDetails = extractFirebaseErrorDetails(signInErr);
        if (
          signInDetails.code === "auth/invalid-credential" ||
          signInDetails.code === "auth/wrong-password"
        ) {
          throw new Error(
            "Nomor WhatsApp / Email ini sudah pernah terdaftar di sistem. Silakan masuk lewat tab Masuk (Login)."
          );
        }
        throw signInErr;
      }

      const [checkRes, fsStatus] = await Promise.all([
        syncRegisteredUserToBackend(existingCred.user, cleanName, {
          intent: "check",
          whatsapp: cleanWhatsapp,
          referredByCode,
        }),
        checkFirestoreUserBlockedOrDeleted(existingCred.user.uid),
      ]);
      if (checkRes.blocked || checkRes.deleted || fsStatus.blocked || fsStatus.deleted) {
        await signOut(auth).catch(() => null);
        throw createBlockedAccountError(BLOCKED_OR_DELETED_ACCOUNT_MESSAGE);
      }
      if (!checkRes.ok) {
        await signOut(auth).catch(() => null);
        throw new Error(
          checkRes.error || "Gagal memverifikasi status akun ke server. Silakan coba lagi."
        );
      }
      if (!checkRes.canReRegister) {
        await signOut(auth).catch(() => null);
        const alreadyInUseErr = new Error(
          "Nomor WhatsApp / Email ini sudah terdaftar. Silakan masuk menggunakan tab Login."
        ) as Error & { code?: string };
        alreadyInUseErr.code = "auth/email-already-in-use";
        throw alreadyInUseErr;
      }

      await updateProfile(existingCred.user, { displayName: cleanName });
      const reSyncRes = await syncRegisteredUserToBackend(existingCred.user, cleanName, {
        intent: "register",
        whatsapp: cleanWhatsapp,
        referredByCode,
      });
      if (reSyncRes.blocked || reSyncRes.deleted) {
        await signOut(auth).catch(() => null);
        throw createBlockedAccountError(BLOCKED_OR_DELETED_ACCOUNT_MESSAGE);
      }
      await resetUserProfileForFreshTrialInFirestore({
        user: existingCred.user,
        fullName: cleanName,
      }).catch(() => null);
      if (cleanWhatsapp) {
        void sendWelcomeWhatsAppNonBlocking({
          uid: existingCred.user.uid,
          nama: cleanName,
          whatsapp: cleanWhatsapp,
          referralCode: referredByCode,
        });
      }

      return {
        user: existingCred.user,
        reRegistered: true,
      };
    }
  });
}

export async function loginWithEmailPassword(params: {
  email: string;
  password: string;
}): Promise<User> {
  return trackAuthOperation(async () => {
    const credential = await signInWithEmailAndPassword(
      auth,
      params.email.trim().toLowerCase(),
      params.password
    );
    const [syncRes, fsStatus] = await Promise.all([
      syncRegisteredUserToBackend(
        credential.user,
        credential.user.displayName || undefined,
        { intent: "login" }
      ),
      checkFirestoreUserBlockedOrDeleted(credential.user.uid),
    ]);
    if (syncRes.blocked || syncRes.deleted || fsStatus.blocked || fsStatus.deleted) {
      await signOut(auth).catch(() => null);
      throw createBlockedAccountError(BLOCKED_OR_DELETED_ACCOUNT_MESSAGE);
    }
    if (!syncRes.ok) {
      await signOut(auth).catch(() => null);
      throw new Error(
        syncRes.error || "Gagal memverifikasi status akun ke server. Silakan coba lagi."
      );
    }
    return credential.user;
  });
}

export async function loginWithGoogleAccount(
  intent: "login" | "register" = "login"
): Promise<{
  user: User | null;
  redirecting: boolean;
  isNewOrWelcomeSent: boolean;
  reRegistered: boolean;
}> {
  return trackAuthOperation(async () => {
    const provider = createGoogleAuthProvider();
    try {
      const credential = await signInWithPopup(auth, provider);
      const [syncRes, fsStatus] = await Promise.all([
        syncRegisteredUserToBackend(
          credential.user,
          credential.user.displayName || undefined,
          { intent }
        ),
        checkFirestoreUserBlockedOrDeleted(credential.user.uid),
      ]);
      if (syncRes.blocked || syncRes.deleted || fsStatus.blocked || fsStatus.deleted) {
        await signOut(auth).catch(() => null);
        throw createBlockedAccountError(BLOCKED_OR_DELETED_ACCOUNT_MESSAGE);
      }
      if (!syncRes.ok) {
        await signOut(auth).catch(() => null);
        throw new Error(
          syncRes.error || "Gagal memverifikasi status akun ke server. Silakan coba lagi."
        );
      }
      const reRegistered = syncRes.action === "re_registered";
      if (reRegistered) {
        await resetUserProfileForFreshTrialInFirestore({
          user: credential.user,
          fullName: credential.user.displayName || undefined,
        }).catch(() => null);
      }
      return {
        user: credential.user,
        redirecting: false,
        isNewOrWelcomeSent: false,
        reRegistered,
      };
    } catch (error) {
      const { code, message } = extractFirebaseErrorDetails(error);
      console.error("[Firebase Auth] signInWithPopup error:", {
        code,
        message,
        error,
      });

      const isInIframe = typeof window !== "undefined" && window.self !== window.top;
      const shouldFallbackToRedirect =
        !isInIframe &&
        (code === "auth/popup-blocked" ||
          code === "auth/operation-not-supported-in-this-environment" ||
          code === "auth/web-storage-unsupported" ||
          code === "auth/internal-error");

      if (shouldFallbackToRedirect) {
        try {
          savePendingGoogleRedirectIntent(intent);
          await signInWithRedirect(auth, provider);
          return {
            user: null,
            redirecting: true,
            isNewOrWelcomeSent: false,
            reRegistered: false,
          };
        } catch (redirectError) {
          const redirectDetails = extractFirebaseErrorDetails(redirectError);
          console.error("[Firebase Auth] signInWithRedirect fallback error:", {
            code: redirectDetails.code,
            message: redirectDetails.message,
            error: redirectError,
          });
          throw redirectError;
        }
      }

      throw error;
    }
  });
}

export async function loginWithGoogleRedirect(
  intent: "login" | "register" = "login"
): Promise<void> {
  const provider = createGoogleAuthProvider();
  try {
    savePendingGoogleRedirectIntent(intent);
    await signInWithRedirect(auth, provider);
  } catch (error) {
    const { code, message } = extractFirebaseErrorDetails(error);
    console.error("[Firebase Auth] signInWithRedirect error:", {
      code,
      message,
      error,
    });
    throw error;
  }
}

export async function completeGoogleRedirectSignIn(): Promise<User | null> {
  try {
    const result = await getRedirectResult(auth);
    return result?.user ?? null;
  } catch (error) {
    const { code, message } = extractFirebaseErrorDetails(error);
    console.error("[Firebase Auth] getRedirectResult error:", {
      code,
      message,
      error,
    });
    throw error;
  }
}

export async function requestPasswordResetEmail(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) {
    const err = new Error("Masukkan alamat email akun Anda.") as Error & { code?: string };
    err.code = "auth/missing-email";
    throw err;
  }
  await sendPasswordResetEmail(auth, cleanEmail);
}

export async function logoutUserAccount(): Promise<void> {
  await signOut(auth);
}

export async function ensureUserProfileDocument(params: {
  user: User;
  activeLanguage: LanguageItem;
  level: DifficultyLevel;
  xp: number;
  streak: number;
  completedNodeIds: string[];
  galaxyPass: GalaxyPass | null;
  totalPracticeMinutes?: number;
  lastScore?: number;
}): Promise<{ profile: UserProfileDoc | null }> {
  const { user, activeLanguage, level, xp, streak, completedNodeIds, galaxyPass } = params;
  if (!user.email) {
    return { profile: null };
  }

  const userPath = `users/${user.uid}`;
  const userRef = doc(db, "users", user.uid);

  let existingSnap;
  try {
    existingSnap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (existingSnap.exists()) {
    const existingProfile = existingSnap.data() as UserProfileDoc;
    const fsRestricted = isFirestoreProfileBlockedOrDeleted(
      existingProfile as unknown as Record<string, unknown>
    );
    if (fsRestricted.blocked || fsRestricted.deleted) {
      return { profile: null };
    }
    const hasPaidLocalPass = Boolean(
      galaxyPass && galaxyPass.active && galaxyPass.expiresAt > Date.now()
    );
    const localPassEmailMatches =
      !galaxyPass?.customerEmail ||
      galaxyPass.customerEmail.trim().toLowerCase() === user.email.trim().toLowerCase();

    if (
      hasPaidLocalPass &&
      localPassEmailMatches &&
      galaxyPass &&
      (existingProfile.paymentStatus !== "paid" ||
        existingProfile.subscriptionTier === "Free" ||
        (existingProfile.subscriptionExpiresAt || 0) < galaxyPass.expiresAt)
    ) {
      await syncSubscriptionToFirestore({
        uid: user.uid,
        pass: galaxyPass,
        activeLangCode: galaxyPass.languageCode || activeLanguage.code,
      });
      if (!existingProfile.trialUsed) {
        await syncTrialUsedToFirestore(user.uid, true, true).catch(() => {});
      }
      return {
        profile: {
          ...existingProfile,
          subscriptionTier: "Premium",
          subscriptionPlanLabel: (galaxyPass.planLabel || "Superlingo Pass").slice(0, 80),
          subscriptionExpiresAt: Math.max(0, Math.round(galaxyPass.expiresAt)),
          accountStatus: "active_paid",
          subscriptionStatus: "active",
          paymentProvider: "mayar",
          paymentStatus: "paid",
          mayarOrderRef: (galaxyPass.orderRef || "").slice(0, 100),
          trialUsed: true,
        },
      };
    }
    const derivedWa = extractWhatsAppFromInternalEmail(user.email);
    if (derivedWa && !existingProfile.whatsapp) {
      await updateDoc(userRef, {
        whatsapp: derivedWa,
        updatedAt: serverTimestamp(),
      }).catch(() => null);
      existingProfile.whatsapp = derivedWa;
    }
    return { profile: existingProfile };
  }

  const derivedWa = extractWhatsAppFromInternalEmail(user.email);
  const safeFullName =
    user.displayName && user.displayName.trim().length >= 2
      ? user.displayName.trim().slice(0, 100)
      : (derivedWa || user.email.split("@")[0] || "Pembelajar Superlingo").slice(0, 100);

  const boundedCompleted = completedNodeIds.slice(0, 50);
  const modulesCompleted = boundedCompleted.length;
  const totalModules = Math.max(1, TOTAL_CURRICULUM_MODULES);
  const progressPercentage = Math.min(
    100,
    Math.round((modulesCompleted / totalModules) * 100)
  );
  const tier = deriveSubscriptionTier(galaxyPass, activeLanguage.code);
  const hasPaidPass = tier !== "Free";

  const payload: Record<string, unknown> = {
    uid: user.uid,
    fullName: safeFullName,
    email: user.email.trim().toLowerCase(),
    ...(derivedWa ? { whatsapp: derivedWa } : {}),
    subscriptionTier: tier,
    subscriptionPlanLabel: hasPaidPass
      ? (galaxyPass?.planLabel || "Superlingo Pass").slice(0, 80)
      : "Free Trial Available",
    subscriptionExpiresAt: hasPaidPass
      ? Math.max(0, Math.round(galaxyPass?.expiresAt ?? 0))
      : 0,
    activeLanguageCode: activeLanguage.code,
    activeLanguageName: activeLanguage.name,
    languageLevel: level,
    modulesCompleted,
    totalModules,
    progressPercentage,
    totalPracticeMinutes: Math.max(0, Math.round(params.totalPracticeMinutes ?? 0)),
    lastScore: Math.max(0, Math.min(100, Math.round(params.lastScore ?? 0))),
    xp: Math.max(0, Math.round(xp)),
    streak: Math.max(0, Math.round(streak)),
    trialUsed: false,
    welcomeEmailSent: false,
    accountActivated: true,
    activationStatus: "activated",
    activationToken: "",
    activationEmailSent: false,
    accountStatus: hasPaidPass ? "active_paid" : "free_trial",
    subscriptionStatus: hasPaidPass ? "active" : "free_trial",
    paymentProvider: hasPaidPass ? "mayar" : "none",
    paymentStatus: hasPaidPass ? "paid" : "unpaid",
    mayarOrderRef: hasPaidPass ? (galaxyPass?.orderRef || "").slice(0, 100) : "",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(userRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, userPath);
  }

  // Seed initial per-language progress doc so subcollection matches immediately
  const langPath = `users/${user.uid}/languageProgress/${activeLanguage.code}`;
  const langRef = doc(db, "users", user.uid, "languageProgress", activeLanguage.code);
  try {
    await setDoc(langRef, {
      userId: user.uid,
      languageCode: activeLanguage.code,
      languageName: activeLanguage.name,
      languageLevel: level,
      completedNodeIds: boundedCompleted,
      modulesCompleted,
      totalModules,
      progressPercentage,
      practiceMinutes: Math.max(0, Math.round(params.totalPracticeMinutes ?? 0)),
      lastScore: Math.max(0, Math.min(100, Math.round(params.lastScore ?? 0))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, langPath);
  }

  return {
    profile: payload as unknown as UserProfileDoc,
  };
}

export function subscribeToUserAccount(
  uid: string,
  onProfile: (profile: UserProfileDoc | null) => void,
  onLanguages: (items: LanguageProgressDoc[]) => void,
  onError: (err: Error) => void
): () => void {
  const userPath = `users/${uid}`;
  const langColPath = `users/${uid}/languageProgress`;

  const unsubProfile: Unsubscribe = onSnapshot(
    doc(db, "users", uid),
    (snapshot) => {
      onProfile(snapshot.exists() ? (snapshot.data() as UserProfileDoc) : null);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, userPath);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );

  const languageProgressQuery = query(
    collection(db, "users", uid, "languageProgress"),
    where("userId", "==", uid)
  );

  const unsubLanguages: Unsubscribe = onSnapshot(
    languageProgressQuery,
    (snapshot) => {
      const items: LanguageProgressDoc[] = snapshot.docs.map(
        (d) => d.data() as LanguageProgressDoc
      );
      items.sort((a, b) => b.progressPercentage - a.progressPercentage);
      onLanguages(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, langColPath);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );

  return () => {
    unsubProfile();
    unsubLanguages();
  };
}

export async function syncUserProgressToFirestore(params: {
  uid: string;
  activeLanguage: LanguageItem;
  level: DifficultyLevel;
  completedNodeIds: string[];
  totalPracticeMinutes: number;
  languagePracticeMinutes: number;
  lastScore: number;
  xp: number;
  streak: number;
}): Promise<void> {
  const {
    uid,
    activeLanguage,
    level,
    completedNodeIds,
    totalPracticeMinutes,
    languagePracticeMinutes,
    lastScore,
    xp,
    streak,
  } = params;

  const boundedCompleted = completedNodeIds.slice(0, 50);
  const modulesCompleted = boundedCompleted.length;
  const totalModules = Math.max(1, TOTAL_CURRICULUM_MODULES);
  const progressPercentage = Math.min(
    100,
    Math.round((modulesCompleted / totalModules) * 100)
  );
  const clampedScore = Math.max(0, Math.min(100, Math.round(lastScore)));

  const userPath = `users/${uid}`;
  try {
    await updateDoc(doc(db, "users", uid), {
      activeLanguageCode: activeLanguage.code,
      activeLanguageName: activeLanguage.name,
      languageLevel: level,
      modulesCompleted,
      totalModules,
      progressPercentage,
      totalPracticeMinutes: Math.max(0, Math.round(totalPracticeMinutes)),
      lastScore: clampedScore,
      xp: Math.max(0, Math.round(xp)),
      streak: Math.max(0, Math.round(streak)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }

  const langPath = `users/${uid}/languageProgress/${activeLanguage.code}`;
  const langRef = doc(db, "users", uid, "languageProgress", activeLanguage.code);
  try {
    const langSnap = await getDoc(langRef);
    if (langSnap.exists()) {
      await updateDoc(langRef, {
        languageName: activeLanguage.name,
        languageLevel: level,
        completedNodeIds: boundedCompleted,
        modulesCompleted,
        totalModules,
        progressPercentage,
        practiceMinutes: Math.max(0, Math.round(languagePracticeMinutes)),
        lastScore: clampedScore,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(langRef, {
        userId: uid,
        languageCode: activeLanguage.code,
        languageName: activeLanguage.name,
        languageLevel: level,
        completedNodeIds: boundedCompleted,
        modulesCompleted,
        totalModules,
        progressPercentage,
        practiceMinutes: Math.max(0, Math.round(languagePracticeMinutes)),
        lastScore: clampedScore,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, langPath);
  }
}

export async function markMayarCheckoutPending(params: {
  uid: string;
  orderRef: string;
}): Promise<void> {
  const userPath = `users/${params.uid}`;
  try {
    await updateDoc(doc(db, "users", params.uid), {
      paymentProvider: "mayar",
      paymentStatus: "pending",
      mayarOrderRef: params.orderRef.slice(0, 100),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export interface MayarVerificationResponse {
  status: "paid" | "pending";
  verifiedVia?: string;
  supabaseSynced?: boolean;
  needsEmail?: boolean;
  apiConfigured?: boolean;
  supabaseConfigured?: boolean;
  customerEmail?: string;
  customerName?: string;
  message?: string;
  planId?: GalaxyPass["planId"];
  plan?: string;
  durationDays?: number;
  priceIdr?: number;
  languageCode?: string;
  languageName?: string;
  paymentMethod?: string;
  activatedAt?: number;
  expiresAt?: number;
  orderRef?: string;
  mayarTransactionId?: string;
  mayarCustomerId?: string;
  familyRole?: "family_master" | "family_member";
  familyMasterEmail?: string;
}

export type MayarVerificationErrorKind = "network" | "timeout" | "server";

export class MayarVerificationError extends Error {
  readonly kind: MayarVerificationErrorKind;
  readonly httpStatus?: number;

  constructor(
    message: string,
    kind: MayarVerificationErrorKind,
    httpStatus?: number
  ) {
    super(message);
    this.name = "MayarVerificationError";
    this.kind = kind;
    this.httpStatus = httpStatus;
  }
}

export async function verifyMayarPaymentWithServer(params: {
  planId?: string;
  languageCode: string;
  languageName: string;
  orderRef?: string;
  startedAt?: number;
  transactionId?: string;
  email?: string;
  timeoutMs?: number;
}): Promise<MayarVerificationResponse> {
  const currentUser = auth.currentUser;
  let idToken = "";
  if (currentUser) {
    try {
      idToken = await currentUser.getIdToken();
    } catch {
      idToken = "";
    }
  }

  const cleanEmail = params.email?.trim().toLowerCase() || "";
  const cleanTxId = params.transactionId?.trim() || "";
  if (!idToken && !cleanEmail && !cleanTxId) {
    return {
      status: "pending",
      needsEmail: true,
      message:
        "Masukkan email yang Anda gunakan saat membayar di Mayar untuk memeriksa dan mengaktifkan paket.",
    };
  }

  const endpoint = buildApiUrl("/api/mayar/verify-payment");
  const controller = new AbortController();
  const timeoutMs = Math.max(3000, Math.min(12000, params.timeoutMs ?? 8000));
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  const baseHeaders: Record<string, string> = {
    Accept: "application/json",
  };
  if (idToken) {
    baseHeaders.Authorization = `Bearer ${idToken}`;
  }

  const payload = {
    planId: params.planId,
    languageCode: params.languageCode,
    languageName: params.languageName,
    orderRef: params.orderRef,
    startedAt: params.startedAt,
    transactionId: cleanTxId || undefined,
    email: cleanEmail || undefined,
  };

  let res: Response;
  try {
    res = await fetch(endpoint, {
      method: "POST",
      headers: {
        ...baseHeaders,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (res.status === 405) {
      const getUrl = new URL(endpoint);
      if (cleanEmail) getUrl.searchParams.set("email", cleanEmail);
      if (cleanTxId) getUrl.searchParams.set("transactionId", cleanTxId);
      if (params.planId) getUrl.searchParams.set("planId", params.planId);
      if (params.orderRef) getUrl.searchParams.set("orderRef", params.orderRef);
      if (params.languageCode) getUrl.searchParams.set("languageCode", params.languageCode);
      if (params.languageName) getUrl.searchParams.set("languageName", params.languageName);
      if (params.startedAt) getUrl.searchParams.set("startedAt", String(params.startedAt));

      const getRes = await fetch(getUrl.toString(), {
        method: "GET",
        headers: baseHeaders,
        signal: controller.signal,
      });
      res = getRes;
    }
  } catch (networkErr) {
    if (networkErr instanceof DOMException && networkErr.name === "AbortError") {
      throw new MayarVerificationError(
        "Permintaan ke server verifikasi melebihi batas waktu (timeout). Silakan coba periksa status lagi.",
        "timeout"
      );
    }
    console.error("[Mayar Verify] Network error:", networkErr);
    throw new MayarVerificationError(
      "Tidak dapat terhubung ke server pengecekan pembayaran. Periksa koneksi internet Anda lalu coba lagi.",
      "network"
    );
  } finally {
    window.clearTimeout(timeoutId);
  }

  const rawText = await res.text();
  const trimmedText = rawText.trim();
  let parsed: (MayarVerificationResponse & { error?: string }) | null = null;

  if (trimmedText) {
    if (trimmedText.startsWith("<!") || trimmedText.toLowerCase().startsWith("<html")) {
      throw new MayarVerificationError(
        `Server mengembalikan halaman HTML SPA (HTTP ${res.status}), bukan respons JSON dari API /api/mayar/verify-payment. Pastikan konfigurasi Cloudflare Worker (wrangler.jsonc + worker.ts) atau Cloudflare Pages (_routes.json) sudah ter-deploy.`,
        "server",
        res.status
      );
    }
    try {
      parsed = JSON.parse(trimmedText) as MayarVerificationResponse & { error?: string };
    } catch (parseErr) {
      console.error("[Mayar Verify] Non-JSON response:", {
        status: res.status,
        endpoint,
        preview: trimmedText.slice(0, 200),
        parseErr,
      });
      throw new MayarVerificationError(
        `Server API mengembalikan respons bukan JSON valid (HTTP ${res.status}). Periksa log fungsi /api/mayar/verify-payment di Cloudflare.`,
        "server",
        res.status
      );
    }
  }

  if (!parsed) {
    if (res.status === 405) {
      throw new MayarVerificationError(
        "Server mengembalikan HTTP 405 kosong karena request /api/mayar/verify-payment ditangani aset statis Cloudflare, bukan backend Worker/Functions. Pastikan wrangler.jsonc (run_worker_first) atau _routes.json aktif.",
        "server",
        405
      );
    }
    throw new MayarVerificationError(
      `Server pengecekan pembayaran mengembalikan respons kosong (HTTP ${res.status}). Periksa fungsi /api/mayar/verify-payment di Cloudflare.`,
      "server",
      res.status
    );
  }

  if (!res.ok) {
    throw new MayarVerificationError(
      parsed.error ||
        `Server verifikasi pembayaran Mayar mengembalikan error (HTTP ${res.status}).`,
      "server",
      res.status
    );
  }

  return parsed;
}

export async function syncSubscriptionToFirestore(params: {
  uid: string;
  pass: GalaxyPass | null;
  activeLangCode: string;
  mayarTransactionId?: string;
  mayarCustomerId?: string;
}): Promise<void> {
  const { uid, pass, activeLangCode, mayarTransactionId, mayarCustomerId } = params;
  const tier = deriveSubscriptionTier(pass, activeLangCode);
  const isPaid = tier !== "Free";
  const userPath = `users/${uid}`;

  try {
    await updateDoc(doc(db, "users", uid), {
      subscriptionTier: tier,
      subscriptionPlanLabel:
        !isPaid ? "Free Plan" : (pass?.planLabel || "Superlingo Pass").slice(0, 80),
      subscriptionExpiresAt:
        !isPaid ? 0 : Math.max(0, Math.round(pass?.expiresAt ?? 0)),
      accountStatus: isPaid ? "active_paid" : "expired",
      subscriptionStatus: isPaid ? "active" : "expired",
      paymentProvider: isPaid ? "mayar" : "none",
      paymentStatus: isPaid ? "paid" : "expired",
      mayarOrderRef: isPaid ? (pass?.orderRef || "").slice(0, 100) : "",
      mayarTransactionId: isPaid ? (mayarTransactionId || "").slice(0, 128) : "",
      mayarCustomerId: isPaid ? (mayarCustomerId || "").slice(0, 128) : "",
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function syncTrialUsedToFirestore(
  uid: string,
  trialUsed: boolean,
  hasActivePass = false
): Promise<void> {
  const userPath = `users/${uid}`;
  const accountStatus = hasActivePass
    ? "active_paid"
    : trialUsed
      ? "trial_used"
      : "free_trial";
  const subscriptionStatus = hasActivePass
    ? "active"
    : trialUsed
      ? "inactive"
      : "free_trial";

  try {
    await updateDoc(doc(db, "users", uid), {
      trialUsed,
      accountStatus,
      subscriptionStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function updateFullNameInFirestore(uid: string, fullName: string): Promise<void> {
  const cleanName = fullName.trim().slice(0, 100);
  if (cleanName.length < 2) {
    throw new Error("Nama lengkap minimal 2 karakter.");
  }

  if (auth.currentUser) {
    await updateProfile(auth.currentUser, { displayName: cleanName });
  }

  const userPath = `users/${uid}`;
  try {
    await updateDoc(doc(db, "users", uid), {
      fullName: cleanName,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

const ALLOWED_AVATAR_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);
const MAX_AVATAR_UPLOAD_FILE_BYTES = 10 * 1024 * 1024;
const MAX_AVATAR_DATA_URL_CHARS = 75_000;

export async function compressAndCropProfilePhoto(file: File): Promise<string> {
  if (!file) {
    throw new Error("Pilih file foto terlebih dahulu.");
  }
  const mime = (file.type || "").toLowerCase();
  if (!ALLOWED_AVATAR_MIME_TYPES.has(mime)) {
    throw new Error("Format foto harus JPG, PNG, atau WEBP.");
  }
  if (file.size <= 0 || file.size > MAX_AVATAR_UPLOAD_FILE_BYTES) {
    throw new Error("Ukuran file foto maksimal 10 MB.");
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Gagal membaca gambar. Coba pilih foto lain."));
      el.src = objectUrl;
    });

    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) {
      throw new Error("Dimensi foto tidak valid.");
    }

    const side = Math.min(srcW, srcH);
    const sx = Math.floor((srcW - side) / 2);
    const sy = Math.floor((srcH - side) / 2);

    const canvas = document.createElement("canvas");
    const targetSizes = [192, 160, 128];
    const qualitySteps = [0.82, 0.72, 0.6, 0.48];
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("Browser tidak mendukung pemrosesan gambar.");
    }

    for (const targetDim of targetSizes) {
      canvas.width = targetDim;
      canvas.height = targetDim;
      ctx.clearRect(0, 0, targetDim, targetDim);
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, targetDim, targetDim);
      ctx.drawImage(img, sx, sy, side, side, 0, 0, targetDim, targetDim);

      for (const quality of qualitySteps) {
        const webpCandidate = canvas.toDataURL("image/webp", quality);
        const jpegCandidate = canvas.toDataURL("image/jpeg", quality);
        const bestCandidate =
          webpCandidate.startsWith("data:image/webp;base64,") &&
          webpCandidate.length <= jpegCandidate.length
            ? webpCandidate
            : jpegCandidate;

        if (
          /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(bestCandidate) &&
          bestCandidate.length <= MAX_AVATAR_DATA_URL_CHARS
        ) {
          return bestCandidate;
        }
      }
    }

    throw new Error("Ukuran foto terlalu kompleks setelah kompresi. Pilih foto lain.");
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function fetchOwnProfilePhotoFromBackend(): Promise<string> {
  const currentUser = auth.currentUser;
  if (!currentUser) return "";
  try {
    const idToken = await currentUser.getIdToken();
    const res = await fetch(buildApiUrl("/api/profile/avatar"), {
      method: "GET",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${idToken}`,
      },
    });
    if (!res.ok) return "";
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      photoDataUrl?: unknown;
    };
    if (
      data.ok &&
      typeof data.photoDataUrl === "string" &&
      /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(data.photoDataUrl)
    ) {
      return data.photoDataUrl;
    }
    return "";
  } catch {
    return "";
  }
}

export async function saveProfilePhoto(
  uid: string,
  photoDataUrl: string
): Promise<string> {
  const cleanDataUrl = photoDataUrl.trim();
  if (
    !cleanDataUrl ||
    cleanDataUrl.length > 80_000 ||
    !/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(cleanDataUrl)
  ) {
    throw new Error("Format foto profil tidak valid.");
  }

  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== uid) {
    throw new Error("Sesi login tidak cocok. Muat ulang halaman lalu coba lagi.");
  }

  const idToken = await currentUser.getIdToken();
  const apiRes = await fetch(buildApiUrl("/api/profile/avatar"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ photoDataUrl: cleanDataUrl }),
  });
  const apiJson = (await apiRes.json().catch(() => ({}))) as {
    ok?: boolean;
    photoDataUrl?: string;
    error?: string;
  };
  if (!apiRes.ok || !apiJson.ok) {
    throw new Error(apiJson.error || "Gagal menyimpan foto profil ke server.");
  }

  const userPath = `users/${uid}`;
  try {
    await updateDoc(doc(db, "users", uid), {
      photoDataUrl: cleanDataUrl,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }

  return cleanDataUrl;
}

export async function removeProfilePhoto(uid: string): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== uid) {
    throw new Error("Sesi login tidak cocok. Muat ulang halaman lalu coba lagi.");
  }

  const idToken = await currentUser.getIdToken();
  const apiRes = await fetch(buildApiUrl("/api/profile/avatar"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ action: "remove" }),
  });
  if (!apiRes.ok) {
    const apiJson = (await apiRes.json().catch(() => ({}))) as { error?: string };
    throw new Error(apiJson.error || "Gagal menghapus foto profil di server.");
  }

  const userPath = `users/${uid}`;
  try {
    await updateDoc(doc(db, "users", uid), {
      photoDataUrl: "",
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export const ADMIN_SYNC_PING_STORAGE_KEY = "superlingo_admin_sync_ping";

export function notifyAdminSyncChannel(type: "user-synced" | "admin-updated", email?: string) {
  if (typeof window === "undefined") return;
  const cleanEmail = email?.trim().toLowerCase();
  const timestamp = Date.now();

  if (typeof BroadcastChannel !== "undefined") {
    try {
      const channel = new BroadcastChannel("superlingo-admin-sync");
      channel.postMessage({ type, email: cleanEmail, at: timestamp });
      channel.close();
    } catch {
      // ignore BroadcastChannel unsupported errors
    }
  }

  try {
    window.localStorage.setItem(
      ADMIN_SYNC_PING_STORAGE_KEY,
      JSON.stringify({ type, at: timestamp, nonce: Math.random().toString(36).slice(2, 8) })
    );
  } catch {
    // ignore storage quota/privacy mode errors
  }
}

export async function syncRegisteredUserToBackend(
  user: User,
  fullName?: string,
  options?: {
    intent?: "login" | "register" | "session" | "check";
    whatsapp?: string;
    referredByCode?: string;
  }
): Promise<{
  ok: boolean;
  blocked?: boolean;
  deleted?: boolean;
  canReRegister?: boolean;
  httpStatus?: number;
  error?: string;
  action?: string;
  user?: AdminManagedUser;
}> {
  if (!user.email) return { ok: false, error: "Email pengguna tidak tersedia." };
  const resolvedWa =
    options?.whatsapp && isValidWhatsApp628(options.whatsapp)
      ? options.whatsapp.trim()
      : extractWhatsAppFromInternalEmail(user.email) || undefined;
  const resolvedRef =
    (options?.referredByCode || "").trim().toLowerCase() || readCapturedReferral() || undefined;
  const attemptSync = async () => {
    const idToken = await user.getIdToken();
    const res = await fetch(buildApiUrl("/api/users/register-sync"), {
      method: "POST",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        fullName: fullName || user.displayName || undefined,
        intent: options?.intent || "session",
        ...(resolvedWa ? { whatsapp: resolvedWa } : {}),
        ...(resolvedRef ? { referredByCode: resolvedRef } : {}),
      }),
    });
    const raw = await res.text();
    if (!raw.trim()) {
      return {
        ok: false,
        httpStatus: res.status,
        error: `Respons kosong dari server (HTTP ${res.status}).`,
      };
    }
    const data = JSON.parse(raw) as {
      ok?: boolean;
      blocked?: boolean;
      deleted?: boolean;
      canReRegister?: boolean;
      error?: string;
      action?: string;
      user?: AdminManagedUser;
    };
    if (res.status === 403 || data.blocked || data.deleted) {
      return {
        ok: false,
        blocked: true,
        deleted: Boolean(data.deleted),
        httpStatus: res.status,
        action: data.action || (data.deleted ? "deleted" : "blocked"),
        error: BLOCKED_OR_DELETED_ACCOUNT_MESSAGE,
      };
    }
    if (!res.ok) {
      return {
        ok: false,
        blocked: false,
        deleted: false,
        httpStatus: res.status,
        error: data.error || `Gagal menyinkronkan akun (HTTP ${res.status}).`,
      };
    }
    if (data.ok) {
      notifyAdminSyncChannel("user-synced", user.email || undefined);
    }
    return {
      ok: Boolean(data.ok),
      blocked: false,
      deleted: false,
      httpStatus: res.status,
      canReRegister: Boolean(data.canReRegister),
      action: data.action,
      user: data.user,
      error: data.error,
    };
  };

  try {
    const first = await attemptSync();
    if (!first.ok && !first.blocked && (!first.httpStatus || first.httpStatus >= 500)) {
      await new Promise((r) => setTimeout(r, 350));
      return await attemptSync();
    }
    return first;
  } catch (err) {
    try {
      await new Promise((r) => setTimeout(r, 350));
      return await attemptSync();
    } catch (retryErr) {
      return {
        ok: false,
        error:
          (retryErr instanceof Error ? retryErr.message : "") ||
          (err instanceof Error ? err.message : "Gagal menyinkronkan data pengguna."),
      };
    }
  }
}

async function parseSafeAdminJson<T>(res: Response): Promise<T & { ok?: boolean; error?: string }> {
  const raw = await res.text();
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error(`Server mengembalikan respons kosong (HTTP ${res.status}).`);
  }
  if (trimmed.startsWith("<!") || trimmed.toLowerCase().startsWith("<html")) {
    throw new Error(
      `Endpoint admin mengembalikan HTML SPA (HTTP ${res.status}), bukan JSON API. Pastikan Cloudflare Worker sudah di-deploy.`
    );
  }
  const parsed = JSON.parse(trimmed) as T & { ok?: boolean; error?: string };
  if (!res.ok) {
    throw new Error(parsed.error || `Permintaan gagal (HTTP ${res.status}).`);
  }
  return parsed;
}

export async function loginAdminSession(
  username: string,
  password: string
): Promise<{ token: string; username: string; expiresAt: number }> {
  const res = await fetch(buildApiUrl("/api/admin/login"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ username: username.trim(), password }),
  });
  return parseSafeAdminJson<{ token: string; username: string; expiresAt: number }>(res);
}

export async function fetchAdminUsers(
  token: string,
  signal?: AbortSignal
): Promise<{
  users: AdminManagedUser[];
  storageMode: "supabase" | "memory";
  supabaseError?: string;
  fetchedAt: string;
}> {
  const res = await fetch(buildApiUrl(`/api/admin/users?_t=${Date.now()}`), {
    method: "GET",
    cache: "no-store",
    signal,
    headers: {
      Accept: "application/json",
      "Cache-Control": "no-cache",
      Authorization: `Bearer ${token}`,
    },
  });
  return parseSafeAdminJson<{
    users: AdminManagedUser[];
    storageMode: "supabase" | "memory";
    supabaseError?: string;
    fetchedAt: string;
  }>(res);
}

export interface AdminActivateAffiliateCommission {
  credited: boolean;
  duplicatePrevented: boolean;
  partnerCode?: string;
  partnerName?: string;
  planId?: string;
  planLabel?: string;
  planPriceIdr?: number;
  commissionRate: number;
  commissionIdr?: number;
}

export async function activateUserPremiumViaAdmin(
  token: string,
  params: {
    email?: string;
    whatsapp?: string;
    durationDays: AdminDurationDays;
    planId?: SubscriptionPlanId;
    name?: string;
  }
): Promise<{
  user: AdminManagedUser;
  extendedFromExisting: boolean;
  previousExpiresAt: string | null;
  storageMode: "supabase" | "memory";
  warning?: string;
  affiliateCommission?: AdminActivateAffiliateCommission | null;
  message: string;
}> {
  const cleanEmail = (params.email || "").trim().toLowerCase();
  const cleanWhatsapp = (params.whatsapp || "").trim().replace(/[\s-]+/g, "");
  const res = await fetch(buildApiUrl("/api/admin/activate"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      ...(cleanEmail ? { email: cleanEmail } : {}),
      ...(cleanWhatsapp ? { whatsapp: cleanWhatsapp } : {}),
      durationDays: params.durationDays,
      planId: params.planId || undefined,
      name: params.name?.trim() || undefined,
    }),
  });
  const data = await parseSafeAdminJson<{
    user: AdminManagedUser;
    extendedFromExisting: boolean;
    previousExpiresAt: string | null;
    storageMode: "supabase" | "memory";
    warning?: string;
    affiliateCommission?: AdminActivateAffiliateCommission | null;
    message: string;
  }>(res);
  notifyAdminSyncChannel("admin-updated", data.user?.email || cleanEmail || cleanWhatsapp);
  return data;
}

export async function blockUserViaAdmin(
  token: string,
  email: string
): Promise<{
  email: string;
  user?: AdminManagedUser;
  storageMode: "supabase" | "memory";
  warning?: string;
  message: string;
}> {
  const cleanEmail = email.trim().toLowerCase();
  const res = await fetch(buildApiUrl("/api/admin/block-user"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      email: cleanEmail,
    }),
  });
  const data = await parseSafeAdminJson<{
    email: string;
    user?: AdminManagedUser;
    storageMode: "supabase" | "memory";
    warning?: string;
    message: string;
  }>(res);
  notifyAdminSyncChannel("admin-updated", cleanEmail);
  return data;
}

export const blockOrDeleteUserViaAdmin = blockUserViaAdmin;

export async function unblockUserViaAdmin(
  token: string,
  email: string
): Promise<{
  email: string;
  user?: AdminManagedUser;
  storageMode: "supabase" | "memory";
  warning?: string;
  message: string;
}> {
  const cleanEmail = email.trim().toLowerCase();
  const res = await fetch(buildApiUrl("/api/admin/unblock-user"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      email: cleanEmail,
    }),
  });
  const data = await parseSafeAdminJson<{
    email: string;
    user?: AdminManagedUser;
    storageMode: "supabase" | "memory";
    warning?: string;
    message: string;
  }>(res);
  notifyAdminSyncChannel("admin-updated", cleanEmail);
  return data;
}

export async function deleteUserViaAdmin(
  token: string,
  email: string
): Promise<{
  email: string;
  authDeletedCount?: number;
  storageMode: "supabase" | "memory";
  warning?: string;
  message: string;
}> {
  const cleanEmail = email.trim().toLowerCase();
  const res = await fetch(buildApiUrl("/api/admin/delete-user"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      email: cleanEmail,
    }),
  });
  const data = await parseSafeAdminJson<{
    email: string;
    authDeletedCount?: number;
    storageMode: "supabase" | "memory";
    warning?: string;
    message: string;
  }>(res);
  notifyAdminSyncChannel("admin-updated", cleanEmail);
  return data;
}

export async function changeAdminPasswordViaApi(
  token: string,
  params: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }
): Promise<{
  username: string;
  token: string;
  expiresAt: number;
  storageMode?: "supabase" | "memory";
  warning?: string;
  message: string;
}> {
  const res = await fetch(buildApiUrl("/api/admin/change-password"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      currentPassword: params.currentPassword,
      newPassword: params.newPassword,
      confirmPassword: params.confirmPassword,
    }),
  });
  return parseSafeAdminJson<{
    username: string;
    token: string;
    expiresAt: number;
    storageMode?: "supabase" | "memory";
    warning?: string;
    message: string;
  }>(res);
}

export interface AdminNotifTestStatusPayload {
  ok: boolean;
  config: {
    ok: boolean;
    vapidPublicKey: string;
    firebaseVapidKey: string;
    webPushConfigured: boolean;
    fcmConfigured: boolean;
    webhookConfigured?: boolean;
  };
  registeredUserCount: number;
  registeredDeviceCount: number;
  storageMode?: "supabase" | "memory";
  subscribers?: Array<{
    uid: string;
    email: string;
    displayName: string;
    isPremium: boolean;
    deviceCount: number;
  }>;
  logs: import("../types").AdminNotifTestLogEntry[];
}

export interface AdminNotifTestDispatchPayload {
  ok: boolean;
  dispatchedCount: number;
  attemptedCount?: number;
  serverConfigured: boolean;
  webhookConfigured?: boolean;
  canLocalPreview?: boolean;
  entry?: import("../types").AdminNotifTestLogEntry;
  previewPayload?: {
    title: string;
    body: string;
    tag: string;
    url: string;
    channelType: "group" | "dm";
    messageId: string;
    senderUid?: string;
    senderName?: string;
    peerUid?: string;
    peerName?: string;
    peerLang?: string;
    isTest?: boolean;
  };
  logs: import("../types").AdminNotifTestLogEntry[];
}

async function fetchAdminWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 12000
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new Error(
        `Waktu habis (timeout ${Math.round(timeoutMs / 1000)} detik). Periksa koneksi atau endpoint notifikasi.`
      );
    }
    throw err;
  } finally {
    window.clearTimeout(timer);
  }
}

export async function fetchAdminNotifTestStatus(
  token: string
): Promise<AdminNotifTestStatusPayload> {
  const res = await fetchAdminWithTimeout(
    buildApiUrl(`/api/admin/notif-test?_t=${Date.now()}`),
    {
      method: "GET",
      cache: "no-store",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
    },
    10000
  );
  return parseSafeAdminJson<AdminNotifTestStatusPayload>(res);
}

export async function triggerAdminNotifTest(
  token: string,
  payload: {
    mode: "group" | "dm";
    targetScope?: "target" | "active_subscriptions" | "webhook_pipeline";
    targetUserId?: string;
    targetToken?: string;
    targetSubscription?: unknown;
    senderName?: string;
    messageContent?: string;
    allowLocalPreviewFallback?: boolean;
  }
): Promise<AdminNotifTestDispatchPayload> {
  const res = await fetchAdminWithTimeout(
    buildApiUrl("/api/admin/notif-test"),
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    },
    12000
  );
  return parseSafeAdminJson<AdminNotifTestDispatchPayload>(res);
}

export async function recordAdminNotifLocalPreview(
  token: string,
  payload: {
    mode: "group" | "dm";
    target: string;
    previewOk: boolean;
    detail: string;
  }
): Promise<{ ok: boolean; logs: import("../types").AdminNotifTestLogEntry[] }> {
  const res = await fetchAdminWithTimeout(
    buildApiUrl("/api/admin/notif-test"),
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        action: "record-local-preview",
        ...payload,
      }),
    },
    8000
  );
  return parseSafeAdminJson<{
    ok: boolean;
    logs: import("../types").AdminNotifTestLogEntry[];
  }>(res);
}

export async function fetchAdminAffiliateRecap(
  token: string,
  signal?: AbortSignal
): Promise<import("../../shared/affiliate").AdminAffiliateRecapPayload> {
  const res = await fetchAdminWithTimeout(
    buildApiUrl(`/api/admin/affiliate-recap?_t=${Date.now()}`),
    {
      method: "GET",
      cache: "no-store",
      signal,
      headers: {
        Accept: "application/json",
        "Cache-Control": "no-cache, no-store, must-revalidate",
        Pragma: "no-cache",
        Authorization: `Bearer ${token}`,
      },
    },
    10000
  );
  return parseSafeAdminJson<import("../../shared/affiliate").AdminAffiliateRecapPayload>(
    res
  );
}

export async function updateAdminAffiliateWithdrawalStatus(
  token: string,
  payload: {
    withdrawalId: string;
    status: import("../../shared/affiliate").AffiliateWithdrawalStatus;
    adminNote?: string;
  }
): Promise<{
  ok: boolean;
  withdrawal: import("../../shared/affiliate").AffiliateWithdrawalRecord;
  storageMode: "supabase" | "memory";
}> {
  const res = await fetchAdminWithTimeout(
    buildApiUrl("/api/admin/affiliate-withdrawal-status"),
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    },
    10000
  );
  return parseSafeAdminJson<{
    ok: boolean;
    withdrawal: import("../../shared/affiliate").AffiliateWithdrawalRecord;
    storageMode: "supabase" | "memory";
  }>(res);
}

export async function confirmAdminTeamLeaderBonus(
  token: string,
  payload: {
    leaderPartnerCode: string;
    tierId: import("../../shared/affiliate").TeamTierId;
    periodKey?: string;
    note?: string;
  }
): Promise<{
  ok: boolean;
  confirmation: import("../../shared/affiliate").AffiliateTeamBonusConfirmationRecord;
  teamLeader: import("../../shared/affiliate").TeamLeaderSummaryPayload;
  periodKey?: string;
  storageMode: "supabase" | "memory";
}> {
  const res = await fetchAdminWithTimeout(
    buildApiUrl("/api/admin/affiliate-team-bonus-confirm"),
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    },
    10000
  );
  return parseSafeAdminJson<{
    ok: boolean;
    confirmation: import("../../shared/affiliate").AffiliateTeamBonusConfirmationRecord;
    teamLeader: import("../../shared/affiliate").TeamLeaderSummaryPayload;
    periodKey?: string;
    storageMode: "supabase" | "memory";
  }>(res);
}

export async function markAdminMonthlyPayrollPaid(
  token: string,
  payload: {
    periodKey: string;
    partnerCode: string;
    paid: boolean;
    note?: string;
  }
): Promise<{
  ok: boolean;
  mark: import("../../shared/affiliate").AffiliateMonthlyPayrollMarkRecord;
  record: import("../../shared/affiliate").AffiliateMonthlyPayrollPartnerItem | null;
  storageMode: "supabase" | "memory";
}> {
  const res = await fetchAdminWithTimeout(
    buildApiUrl("/api/admin/affiliate-payroll-status"),
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    },
    10000
  );
  return parseSafeAdminJson<{
    ok: boolean;
    mark: import("../../shared/affiliate").AffiliateMonthlyPayrollMarkRecord;
    record: import("../../shared/affiliate").AffiliateMonthlyPayrollPartnerItem | null;
    storageMode: "supabase" | "memory";
  }>(res);
}

export interface FamilyPackApiResponse {
  ok: boolean;
  status?: FamilyPackStatusPayload;
  message?: string;
  error?: string;
}

async function callFamilyPackApi(
  path: "/api/family/status" | "/api/family/invite" | "/api/family/remove",
  method: "GET" | "POST",
  body?: Record<string, unknown>
): Promise<FamilyPackApiResponse> {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      return { ok: false, error: "Silakan masuk akun terlebih dahulu." };
    }
    const idToken = await currentUser.getIdToken();
    const url = buildApiUrl(
      method === "GET" ? `${path}?_t=${Date.now()}` : path
    );
    const res = await fetchAdminWithTimeout(
      url,
      {
        method,
        cache: "no-store",
        headers: {
          Accept: "application/json",
          ...(method === "POST" ? { "Content-Type": "application/json" } : {}),
          Authorization: `Bearer ${idToken}`,
        },
        ...(method === "POST" && body ? { body: JSON.stringify(body) } : {}),
      },
      10000
    );
    const raw = await res.text();
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith("<!") || trimmed.toLowerCase().startsWith("<html")) {
      return {
        ok: false,
        error: `Respons server Family Pack tidak valid (HTTP ${res.status}).`,
      };
    }
    const parsed = JSON.parse(trimmed) as FamilyPackApiResponse;
    if (!res.ok || !parsed.ok) {
      return {
        ok: false,
        error: parsed.error || `Gagal memproses permintaan Family Pack (HTTP ${res.status}).`,
      };
    }
    return parsed;
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Terjadi gangguan koneksi saat mengakses Family Pack.",
    };
  }
}

export async function fetchFamilyPackStatus(): Promise<FamilyPackApiResponse> {
  return callFamilyPackApi("/api/family/status", "GET");
}

export async function inviteFamilyMemberViaApi(
  memberEmail: string
): Promise<FamilyPackApiResponse> {
  return callFamilyPackApi("/api/family/invite", "POST", {
    memberEmail: memberEmail.trim().toLowerCase(),
  });
}

export async function removeFamilyMemberViaApi(
  memberEmail: string
): Promise<FamilyPackApiResponse> {
  return callFamilyPackApi("/api/family/remove", "POST", {
    memberEmail: memberEmail.trim().toLowerCase(),
  });
}

