import { getApps, initializeApp, type FirebaseOptions } from "firebase/app";
import { getAuth } from "firebase/auth";
import { doc, getDocFromServer, getFirestore } from "firebase/firestore";
import firebaseConfig from "../../firebase-applet-config.json";

function readConfigValue(envVal: unknown, fallbackVal: string): string {
  if (typeof envVal === "string" && envVal.trim().length > 0) {
    return envVal.trim();
  }
  return fallbackVal;
}

function resolveAuthDomain(envAuthDomain: unknown, fallbackAuthDomain: string): string {
  const configured =
    typeof envAuthDomain === "string" && envAuthDomain.trim().length > 0
      ? envAuthDomain.trim()
      : "";

  if (!configured) {
    return fallbackAuthDomain;
  }

  if (typeof window !== "undefined") {
    const host = window.location.hostname.toLowerCase();
    const isProductionCustomHost =
      host === "www.superlingo.my.id" ||
      host === "superlingo.my.id" ||
      host === configured.toLowerCase();

    if (!isProductionCustomHost) {
      return fallbackAuthDomain;
    }
  }

  return configured;
}

const env = (import.meta as unknown as { env?: Record<string, unknown> }).env ?? {};

export const resolvedFirebaseConfig: FirebaseOptions & { firestoreDatabaseId: string } = {
  apiKey: readConfigValue(env.VITE_FIREBASE_API_KEY, firebaseConfig.apiKey),
  authDomain: resolveAuthDomain(env.VITE_FIREBASE_AUTH_DOMAIN, firebaseConfig.authDomain),
  projectId: readConfigValue(env.VITE_FIREBASE_PROJECT_ID, firebaseConfig.projectId),
  appId: readConfigValue(env.VITE_FIREBASE_APP_ID, firebaseConfig.appId),
  storageBucket: readConfigValue(env.VITE_FIREBASE_STORAGE_BUCKET, firebaseConfig.storageBucket),
  messagingSenderId: readConfigValue(
    env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    firebaseConfig.messagingSenderId
  ),
  firestoreDatabaseId: readConfigValue(
    env.VITE_FIREBASE_FIRESTORE_DATABASE_ID,
    firebaseConfig.firestoreDatabaseId
  ),
};

const missingFirebaseKeys = (["apiKey", "authDomain", "projectId", "appId"] as const).filter(
  (key) => {
    const val = resolvedFirebaseConfig[key];
    return typeof val !== "string" || val.trim().length === 0;
  }
);

if (missingFirebaseKeys.length > 0) {
  console.error(
    "[Firebase Config] Missing required Firebase configuration fields:",
    missingFirebaseKeys.join(", ")
  );
}

export const FIREBASE_AUTH_DOMAIN = String(resolvedFirebaseConfig.authDomain || "");
export const APP_CANONICAL_URL = "https://www.superlingo.my.id";
export const AUTH_REDIRECT_CALLBACK_URL = `${APP_CANONICAL_URL}/?tab=dashboard`;

export function getAuthRedirectCallbackUrl(): string {
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host === "www.superlingo.my.id" || host === "superlingo.my.id") {
      return AUTH_REDIRECT_CALLBACK_URL;
    }
    return `${window.location.origin}/?tab=dashboard`;
  }
  return AUTH_REDIRECT_CALLBACK_URL;
}

const app = getApps().length > 0 ? getApps()[0] : initializeApp(resolvedFirebaseConfig);
export const firebaseApp = app;

export const auth = getAuth(app);
auth.useDeviceLanguage();
export const db = getFirestore(app, resolvedFirebaseConfig.firestoreDatabaseId);

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.error("Please check your Firebase configuration.");
    }
  }
}

void testConnection();
