import {
  createUserWithEmailAndPassword,
  getRedirectResult,
  GoogleAuthProvider,
  sendEmailVerification,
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
import {
  auth,
  db,
  getAuthRedirectCallbackUrl,
  handleFirestoreError,
  OperationType,
} from "../lib/firebase";
import type {
  DifficultyLevel,
  GalaxyPass,
  LanguageItem,
  LanguageProgressDoc,
  SubscriptionTier,
  UserProfileDoc,
  WelcomeEmailResult,
} from "../types";

export const TOTAL_CURRICULUM_MODULES = JOURNEY_UNITS.reduce(
  (sum, unit) => sum + unit.nodes.length,
  0
);

export function deriveSubscriptionTier(
  pass: GalaxyPass | null,
  activeLangCode: string
): SubscriptionTier {
  if (!pass || !pass.active || pass.expiresAt <= Date.now()) {
    return "Free";
  }
  if (pass.languageCode !== activeLangCode) {
    return "Free";
  }
  if (pass.planId === "90_days" || pass.planId === "180_days" || pass.planId === "365_days") {
    return "Premium";
  }
  return "Pro";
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

export function mapFirebaseAuthError(error: unknown): string {
  const { code, message: msg } = extractFirebaseErrorDetails(error);

  if (code === "auth/email-already-in-use") {
    return "Email ini sudah terdaftar. Silakan masuk menggunakan tab Login.";
  }
  if (code === "auth/invalid-email") {
    return "Format email tidak valid. Periksa kembali alamat email Anda.";
  }
  if (code === "auth/weak-password") {
    return "Kata sandi terlalu lemah. Gunakan minimal 6 karakter.";
  }
  if (
    code === "auth/invalid-credential" ||
    code === "auth/wrong-password" ||
    code === "auth/user-not-found"
  ) {
    return "Email atau kata sandi tidak sesuai. Periksa kembali kredensial Anda.";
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
  return code
    ? `Kendala autentikasi (${code}): ${msg || "Silakan coba lagi."}`
    : msg || "Terjadi kendala autentikasi. Silakan coba lagi.";
}

export function generateActivationToken(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function parseJsonObjectSafe(rawText: string): Record<string, unknown> {
  if (!rawText) return {};
  try {
    const parsed = JSON.parse(rawText);
    return parsed && typeof parsed === "object" ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function formatEmailHttpError(
  status: number,
  endpoint: string,
  parsed: Partial<WelcomeEmailResult>,
  rawText: string
): string {
  const rawServerMsg =
    (typeof parsed.error === "string" && parsed.error.trim()) ||
    (typeof parsed.message === "string" && parsed.message.trim()) ||
    "";
  if (rawServerMsg) {
    return rawServerMsg.includes(String(status))
      ? rawServerMsg
      : `${rawServerMsg} (HTTP ${status})`;
  }
  if (status === 405) {
    return `Server email mengembalikan status 405 (Method Not Allowed) pada POST ${endpoint}. Pastikan Cloudflare Pages Functions (/functions${endpoint}.ts) ikut ter-deploy atau backend Node/Express aktif.`;
  }
  if (status === 522) {
    return `Server asal tidak merespons (status 522) saat menghubungi ${endpoint}. Pastikan domain aktif (https://www.superlingo.my.id) atau VITE_API_BASE_URL mengarah ke deployment yang benar.`;
  }
  if (status === 404) {
    return `Endpoint pengiriman email (${endpoint}) tidak ditemukan (status 404).`;
  }
  const snippet = rawText.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 140);
  return snippet
    ? `Server email mengembalikan status ${status}: ${snippet}`
    : `Server email mengembalikan status ${status}.`;
}

export async function triggerActivationEmail(
  user: User,
  fullName: string,
  activationToken: string
): Promise<WelcomeEmailResult> {
  const endpoint = buildApiUrl("/api/auth/activation-email");
  try {
    const idToken = await user.getIdToken();
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ fullName, activationToken }),
    });

    const rawText = await res.text().catch(() => "");
    const data = parseJsonObjectSafe(rawText) as Partial<WelcomeEmailResult>;

    if (!res.ok || !data.sent) {
      const errorDetail = formatEmailHttpError(
        res.status,
        "/api/auth/activation-email",
        data,
        rawText
      );
      console.error("[Email Activation] Dispatch failed:", {
        endpoint,
        method: "POST",
        status: res.status,
        statusText: res.statusText,
        email: user.email,
        data,
        rawBodyPreview: rawText.slice(0, 200),
      });
      return {
        sent: false,
        configured: Boolean(data.configured),
        subject: data.subject || "Aktivasi Akun Superlingo Anda",
        from: data.from,
        error: errorDetail,
        message: errorDetail,
      };
    }

    return {
      sent: true,
      configured: true,
      subject: data.subject || "Aktivasi Akun Superlingo Anda",
      from: data.from,
      messageId: data.messageId,
      message:
        data.message ||
        `Email aktivasi telah dikirim ke ${user.email || "alamat email Anda"}.`,
    };
  } catch (err) {
    const { code, message } = extractFirebaseErrorDetails(err);
    console.error("[Email Activation] Network or token error:", {
      endpoint,
      code,
      message,
      email: user.email,
      error: err,
    });
    const detail = message || "Gagal menghubungi endpoint pengiriman email aktivasi.";
    return {
      sent: false,
      configured: false,
      subject: "Aktivasi Akun Superlingo Anda",
      error: detail,
      message: `Gagal mengirim email aktivasi: ${detail}`,
    };
  }
}

export async function triggerWelcomeEmail(
  user: User,
  fullName: string
): Promise<WelcomeEmailResult> {
  const endpoint = buildApiUrl("/api/auth/welcome-email");
  try {
    const idToken = await user.getIdToken();
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ fullName }),
    });
    const rawText = await res.text().catch(() => "");
    const data = parseJsonObjectSafe(rawText) as Partial<WelcomeEmailResult>;
    if (!res.ok) {
      const errorDetail = formatEmailHttpError(
        res.status,
        "/api/auth/welcome-email",
        data,
        rawText
      );
      console.error("[Email Welcome] Dispatch failed:", {
        endpoint,
        method: "POST",
        status: res.status,
        statusText: res.statusText,
        email: user.email,
        data,
      });
      return {
        sent: false,
        configured: Boolean(data.configured),
        subject: "Registrasi Sukses",
        error: errorDetail,
        message:
          data.message || "Email verifikasi Firebase telah dikirim ke kotak masuk Anda.",
      };
    }
    return data as WelcomeEmailResult;
  } catch (err) {
    const { code, message } = extractFirebaseErrorDetails(err);
    console.error("[Email Welcome] Network or token error:", {
      endpoint,
      code,
      message,
      error: err,
    });
    return {
      sent: false,
      configured: false,
      subject: "Registrasi Sukses",
      error: message,
      message: "Email verifikasi Firebase telah dikirim ke kotak masuk Anda.",
    };
  }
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

async function sendVerificationWithCustomRedirect(user: User): Promise<void> {
  try {
    await sendEmailVerification(user, {
      url: getAuthRedirectCallbackUrl(),
      handleCodeInApp: false,
    });
  } catch (error) {
    const code =
      typeof error === "object" && error !== null && "code" in error
        ? String((error as { code?: unknown }).code)
        : "";
    if (
      code === "auth/unauthorized-continue-uri" ||
      code === "auth/invalid-continue-uri"
    ) {
      await sendEmailVerification(user);
      return;
    }
    throw error;
  }
}

export async function registerWithEmailPassword(params: {
  fullName: string;
  email: string;
  password: string;
}): Promise<{ user: User; welcomeEmail: WelcomeEmailResult }> {
  const cleanName = params.fullName.trim();
  const cleanEmail = params.email.trim();

  const credential = await createUserWithEmailAndPassword(auth, cleanEmail, params.password);
  await updateProfile(credential.user, { displayName: cleanName });

  try {
    await sendVerificationWithCustomRedirect(credential.user);
  } catch {
    // Verification link might fail if rate-limited; proceed to welcome email check
  }

  const welcomeEmail = await triggerWelcomeEmail(credential.user, cleanName);
  return { user: credential.user, welcomeEmail };
}

export async function loginWithEmailPassword(params: {
  email: string;
  password: string;
}): Promise<User> {
  const credential = await signInWithEmailAndPassword(
    auth,
    params.email.trim(),
    params.password
  );
  return credential.user;
}

export async function loginWithGoogleAccount(): Promise<{
  user: User | null;
  redirecting: boolean;
  isNewOrWelcomeSent: boolean;
}> {
  const provider = createGoogleAuthProvider();
  try {
    const credential = await signInWithPopup(auth, provider);
    return {
      user: credential.user,
      redirecting: false,
      isNewOrWelcomeSent: false,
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
        await signInWithRedirect(auth, provider);
        return {
          user: null,
          redirecting: true,
          isNewOrWelcomeSent: false,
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
}

export async function loginWithGoogleRedirect(): Promise<void> {
  const provider = createGoogleAuthProvider();
  try {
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

export async function resendVerificationEmail(user: User): Promise<void> {
  await sendVerificationWithCustomRedirect(user);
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
}): Promise<{ profile: UserProfileDoc | null; activationEmail: WelcomeEmailResult | null }> {
  const { user, activeLanguage, level, xp, streak, completedNodeIds, galaxyPass } = params;
  if (!user.emailVerified || !user.email) {
    return { profile: null, activationEmail: null };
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
    if (existingProfile.accountActivated === false && !existingProfile.activationEmailSent) {
      let token = existingProfile.activationToken || "";
      if (token.length < 16) {
        token = generateActivationToken();
        try {
          await updateDoc(userRef, {
            activationToken: token,
            activationEmailSent: false,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, userPath);
        }
      }
      const activationEmail = await triggerActivationEmail(
        user,
        existingProfile.fullName,
        token
      );
      if (activationEmail.sent) {
        try {
          await updateDoc(userRef, {
            activationEmailSent: true,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, userPath);
        }
      }
      return {
        profile: {
          ...existingProfile,
          activationToken: token,
          activationEmailSent: activationEmail.sent,
        },
        activationEmail,
      };
    }

    return { profile: existingProfile, activationEmail: null };
  }

  const safeFullName =
    user.displayName && user.displayName.trim().length >= 2
      ? user.displayName.trim().slice(0, 100)
      : (user.email.split("@")[0] || "Pembelajar Superlingo").slice(0, 100);

  const boundedCompleted = completedNodeIds.slice(0, 50);
  const modulesCompleted = boundedCompleted.length;
  const totalModules = Math.max(1, TOTAL_CURRICULUM_MODULES);
  const progressPercentage = Math.min(
    100,
    Math.round((modulesCompleted / totalModules) * 100)
  );
  const tier = deriveSubscriptionTier(galaxyPass, activeLanguage.code);

  const isPasswordAccount = user.providerData?.some((p) => p.providerId === "password");
  const requiresPostSignupActivation = !isPasswordAccount;
  const activationToken = requiresPostSignupActivation ? generateActivationToken() : "";

  const payload: Record<string, unknown> = {
    uid: user.uid,
    fullName: safeFullName,
    email: user.email,
    subscriptionTier: tier,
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
    welcomeEmailSent: !requiresPostSignupActivation,
    accountActivated: !requiresPostSignupActivation,
    activationStatus: requiresPostSignupActivation ? "pending" : "activated",
    activationToken,
    activationEmailSent: !requiresPostSignupActivation,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (galaxyPass && galaxyPass.active && galaxyPass.expiresAt > Date.now()) {
    payload.subscriptionPlanLabel = (galaxyPass.planLabel || "Superlingo Pass").slice(0, 80);
    payload.subscriptionExpiresAt = galaxyPass.expiresAt;
  }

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

  let activationEmail: WelcomeEmailResult | null = null;
  if (requiresPostSignupActivation) {
    activationEmail = await triggerActivationEmail(user, safeFullName, activationToken);
    if (activationEmail.sent) {
      try {
        await updateDoc(userRef, {
          activationEmailSent: true,
          updatedAt: serverTimestamp(),
        });
        payload.activationEmailSent = true;
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, userPath);
      }
    }
  }

  return {
    profile: payload as unknown as UserProfileDoc,
    activationEmail,
  };
}

export async function resendGoogleActivationEmail(
  user: User,
  fullName?: string
): Promise<{ token: string; result: WelcomeEmailResult }> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, "users", user.uid);
  const newToken = generateActivationToken();

  try {
    await updateDoc(userRef, {
      activationToken: newToken,
      activationEmailSent: false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }

  const resolvedName =
    fullName?.trim() ||
    user.displayName?.trim() ||
    user.email?.split("@")[0] ||
    "Pembelajar Superlingo";

  const result = await triggerActivationEmail(user, resolvedName, newToken);
  if (result.sent) {
    try {
      await updateDoc(userRef, {
        activationEmailSent: true,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
  }

  return { token: newToken, result };
}

export async function activateGoogleUserAccount(
  uid: string,
  tokenFromLink: string,
  knownExpectedToken?: string
): Promise<void> {
  const cleanToken = tokenFromLink.trim();
  if (!cleanToken) {
    throw new Error("Token aktivasi tidak ditemukan di tautan.");
  }

  const userPath = `users/${uid}`;
  const userRef = doc(db, "users", uid);
  let expectedToken = knownExpectedToken;

  if (expectedToken === undefined) {
    let snap;
    try {
      snap = await getDoc(userRef);
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, userPath);
    }
    if (!snap.exists()) {
      throw new Error("Profil pengguna tidak ditemukan untuk aktivasi.");
    }
    const data = snap.data() as UserProfileDoc;
    if (data.accountActivated !== false) {
      return;
    }
    expectedToken = data.activationToken || "";
  }

  if (!expectedToken || expectedToken !== cleanToken) {
    throw new Error(
      "Tautan aktivasi tidak valid atau sudah kedaluwarsa. Klik 'Kirim Ulang Email Aktivasi' untuk mendapatkan tautan terbaru."
    );
  }

  try {
    await updateDoc(userRef, {
      accountActivated: true,
      activationStatus: "activated",
      activationToken: "",
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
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

export async function syncSubscriptionToFirestore(params: {
  uid: string;
  pass: GalaxyPass | null;
  activeLangCode: string;
}): Promise<void> {
  const { uid, pass, activeLangCode } = params;
  const tier = deriveSubscriptionTier(pass, activeLangCode);
  const userPath = `users/${uid}`;

  try {
    await updateDoc(doc(db, "users", uid), {
      subscriptionTier: tier,
      subscriptionPlanLabel:
        tier === "Free" ? "Free Plan" : (pass?.planLabel || "Superlingo Pass").slice(0, 80),
      subscriptionExpiresAt:
        tier === "Free" ? 0 : Math.max(0, Math.round(pass?.expiresAt ?? 0)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function syncTrialUsedToFirestore(
  uid: string,
  trialUsed: boolean
): Promise<void> {
  const userPath = `users/${uid}`;
  try {
    await updateDoc(doc(db, "users", uid), {
      trialUsed,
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
