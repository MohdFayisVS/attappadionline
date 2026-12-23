import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { newLocalPostgresStore, postgresIncrement } from "./postgresStore.js";

function adminDb() {
  if (!getApps().length) {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    if (!projectId) throw new Error("FIREBASE_PROJECT_ID is required");
    const json = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    initializeApp({
      projectId,
      credential: json ? cert(JSON.parse(json)) : applicationDefault()
    });
  }
  return getFirestore(process.env.FIREBASE_DATABASE_ID || "(default)");
}

// PostgreSQL is opt-in and restricted to explicit self-hosted modes. Never silently fall back.
let postgres: ReturnType<typeof newLocalPostgresStore> | undefined;
export function isLocalPostgres() { return ["postgres-staging", "postgres-production"].includes(process.env.DB_BACKEND || ""); }
export function getServerFirestore(): FirebaseFirestore.Firestore {
  if (isLocalPostgres()) {
    postgres ??= newLocalPostgresStore();
    // The adapter implements the limited Firestore methods used by these routes.
    return postgres as unknown as FirebaseFirestore.Firestore;
  }
  if (process.env.DB_BACKEND && process.env.DB_BACKEND !== "firestore") throw new Error("Unknown database backend");
  return adminDb();
}

// Compatibility wrappers preserve the existing API call sites while replacing
// unauthenticated client SDK access with server-side Firebase Admin credentials.
export function collection(db: FirebaseFirestore.Firestore, name: string) {
  return db.collection(name);
}
export function doc(db: FirebaseFirestore.Firestore, name: string, id: string) {
  return db.collection(name).doc(id);
}
export async function getDocs(ref: FirebaseFirestore.CollectionReference) {
  return ref.get();
}
export async function getDoc(ref: FirebaseFirestore.DocumentReference) {
  return ref.get();
}
export async function setDoc(ref: FirebaseFirestore.DocumentReference, data: any) {
  await ref.set(data);
}
export async function deleteDoc(ref: FirebaseFirestore.DocumentReference) {
  await ref.delete();
}

export function increment(n: number) { return isLocalPostgres() ? postgresIncrement(n) : FieldValue.increment(n); }
