import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  setPersistence,
  browserSessionPersistence,
  inMemoryPersistence,
  type User
} from "firebase/auth";
import {
  initializeFirestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp
} from "firebase/firestore";
import firebaseConfig from "../firebase-applet-config.json";

const app = initializeApp(firebaseConfig);
export const db = initializeFirestore(
  app,
  { experimentalForceLongPolling: true },
  firebaseConfig.firestoreDatabaseId
);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write"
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
          email: provider.email
        })) || []
    },
    operationType,
    path
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection(): Promise<void> {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    if (typeof window !== "undefined") {
      window.addEventListener("online", () => {
        void testConnection();
      }, { once: true });
    }
    return;
  }
  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.error("Please check your Firebase configuration.");
    }
  }
}
void testConnection();

const VALID_BUDDIES = new Set(["bit", "glow", "spark", "rex", "nova", "void"]);
const VALID_GAMES = [
  "neon",
  "break-void",
  "orbit-core",
  "runner",
  "sky",
  "turbo",
  "snake",
  "bubble",
  "croak",
  "color",
  "forest"
];

export const RANK_TIERS = [
  { tier: "ROOKIE", min: 0, color: "#a6a8c0" },
  { tier: "CHALLENGER", min: 1000, color: "#8cf126" },
  { tier: "ACE PILOT", min: 3000, color: "#08d9ff" },
  { tier: "CYBER MASTER", min: 6000, color: "#c084fc" },
  { tier: "GRANDMASTER", min: 10000, color: "#ff218c" },
  { tier: "ARCADE TITAN", min: 16000, color: "#ffd11a" }
];

export function getRankInfo(totalScore: number) {
  const score = Math.max(0, Math.floor(Number(totalScore) || 0));
  let cur = RANK_TIERS[0];
  let next: (typeof RANK_TIERS)[number] | null = RANK_TIERS[1];
  for (let i = 0; i < RANK_TIERS.length; i++) {
    if (score >= RANK_TIERS[i].min) {
      cur = RANK_TIERS[i];
      next = RANK_TIERS[i + 1] || null;
    }
  }
  const pct = next
    ? Math.max(0, Math.min(100, Math.round(((score - cur.min) / (next.min - cur.min)) * 100)))
    : 100;
  return {
    tier: cur.tier,
    color: cur.color,
    min: cur.min,
    nextTier: next ? next.tier : null,
    nextMin: next ? next.min : cur.min,
    pct
  };
}

export interface LocalSyncPayload {
  activeBuddy: string;
  buddyLevel: number;
  coins: number;
  unlocked: string[];
  xpMap: Record<string, number>;
  scores: Record<string, number>;
  totalScore: number;
  gamesPlayed: number;
  topGame: string;
  topScore: number;
}

function sanitizeDisplayName(user: User): string {
  const raw = (user.displayName || user.email?.split("@")[0] || "PLAYER").trim();
  const safe = raw.slice(0, 40);
  return safe || "PLAYER";
}

function sanitizePhotoUrl(user: User): string {
  const raw = (user.photoURL || "").trim();
  return raw.slice(0, 500);
}

function sanitizePayload(uid: string, user: User, state: LocalSyncPayload) {
  const activeBuddy = VALID_BUDDIES.has(state.activeBuddy) ? state.activeBuddy : "bit";
  const unlockedRaw = Array.isArray(state.unlocked)
    ? state.unlocked.filter((id) => VALID_BUDDIES.has(id))
    : ["bit"];
  if (!unlockedRaw.includes("bit")) unlockedRaw.unshift("bit");
  const unlocked = [...new Set(unlockedRaw)].slice(0, 6);

  const xpMap: Record<string, number> = {};
  for (const b of VALID_BUDDIES) {
    const val = Math.max(0, Math.min(1000000, Math.floor(Number(state.xpMap?.[b]) || 0)));
    xpMap[b] = val;
  }

  const scores: Record<string, number> = {};
  let totalScore = 0;
  let gamesPlayed = 0;
  let topGame = "NONE";
  let topScore = 0;

  for (const gid of VALID_GAMES) {
    const sc = Math.max(0, Math.min(10000000, Math.floor(Number(state.scores?.[gid]) || 0)));
    scores[gid] = sc;
    totalScore += sc;
    if (sc > 0) {
      gamesPlayed++;
      if (sc > topScore) {
        topScore = sc;
        topGame = gid.toUpperCase().slice(0, 32);
      }
    }
  }

  const rankTier = getRankInfo(totalScore).tier.slice(0, 32);
  const coins = Math.max(0, Math.min(10000000, Math.floor(Number(state.coins) || 0)));
  const buddyLevel = Math.max(1, Math.min(5, Math.floor(Number(state.buddyLevel) || 1)));

  return {
    uid,
    displayName: sanitizeDisplayName(user),
    photoURL: sanitizePhotoUrl(user),
    activeBuddy,
    buddyLevel,
    coins,
    unlocked,
    xpMap,
    scores,
    totalScore: Math.min(100000000, totalScore),
    gamesPlayed: Math.min(11, gamesPlayed),
    rankTier,
    topGame: topGame || "NONE",
    topScore
  };
}

const DEVELOPER_EMAIL = "madmuadz05@gmail.com";

function isDeveloperUser(user: User | null): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      (user.email || "").trim().toLowerCase() === DEVELOPER_EMAIL
  );
}

let currentUser: User | null = null;
let authInitialized = false;
let syncTimer: ReturnType<typeof setTimeout> | null = null;
let lastKnownCreatedAt: unknown = null;
let syncStatus: "idle" | "syncing" | "saved" | "error" = "idle";

function emitAuthChange() {
  window.dispatchEvent(
    new CustomEvent("dhol:auth-changed", {
      detail: {
        ready: authInitialized,
        user: currentUser
          ? {
              uid: currentUser.uid,
              displayName: sanitizeDisplayName(currentUser),
              photoURL: sanitizePhotoUrl(currentUser),
              emailVerified: currentUser.emailVerified,
              isDeveloper: isDeveloperUser(currentUser)
            }
          : null,
        syncStatus
      }
    })
  );
}

onAuthStateChanged(auth, (user) => {
  currentUser = user;
  authInitialized = true;
  lastKnownCreatedAt = null;
  syncStatus = user ? "saved" : "idle";
  emitAuthChange();
});

async function signInWithGoogle() {
  const mapAuthError = (err: unknown) => {
    const code = (err as { code?: string })?.code || "";
    if (code === "auth/popup-closed-by-user") {
      return "Login dibatalkan (jendela popup ditutup).";
    }
    if (code === "auth/cancelled-popup-request") {
      return "Permintaan login sebelumnya dibatalkan. Silakan klik Login lagi.";
    }
    if (code === "auth/popup-blocked") {
      return "Popup login diblokir browser. Izinkan popup untuk situs ini lalu coba lagi.";
    }
    if (code === "auth/unauthorized-domain") {
      return "Domain situs ini belum diotorisasi di Firebase Authentication.";
    }
    if (code === "auth/operation-not-allowed") {
      return "Provider Google Sign-In belum aktif di Firebase Console.";
    }
    if (code === "auth/network-request-failed") {
      return "Gagal terhubung ke server autentikasi. Periksa koneksi internet.";
    }
    return err instanceof Error ? err.message : "Login gagal.";
  };

  try {
    const res = await signInWithPopup(auth, googleProvider);
    currentUser = res.user;
    authInitialized = true;
    emitAuthChange();
    return { ok: true, user: res.user };
  } catch (err) {
    const code = (err as { code?: string })?.code || "";
    if (code === "auth/web-storage-unsupported" || code === "auth/internal-error") {
      try {
        await setPersistence(auth, browserSessionPersistence);
        const retryRes = await signInWithPopup(auth, googleProvider);
        currentUser = retryRes.user;
        authInitialized = true;
        emitAuthChange();
        return { ok: true, user: retryRes.user };
      } catch {
        try {
          await setPersistence(auth, inMemoryPersistence);
          const memRes = await signInWithPopup(auth, googleProvider);
          currentUser = memRes.user;
          authInitialized = true;
          emitAuthChange();
          return { ok: true, user: memRes.user };
        } catch (retryErr) {
          return { ok: false, error: mapAuthError(retryErr) };
        }
      }
    }
    return { ok: false, error: mapAuthError(err) };
  }
}

async function signOutUser() {
  if (syncTimer) {
    clearTimeout(syncTimer);
    syncTimer = null;
  }
  await firebaseSignOut(auth);
  lastKnownCreatedAt = null;
  syncStatus = "idle";
  emitAuthChange();
}

async function loadUserProfile(uid: string) {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, "users", uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    lastKnownCreatedAt = data.createdAt || null;
    return data;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

async function writeProfileToCloud(state: LocalSyncPayload) {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return null;
  const uid = user.uid;
  const clean = sanitizePayload(uid, user, state);

  syncStatus = "syncing";
  emitAuthChange();

  const userPath = `users/${uid}`;
  const lbPath = `leaderboard/${uid}`;

  try {
    if (!lastKnownCreatedAt) {
      const existingSnap = await getDoc(doc(db, "users", uid));
      if (existingSnap.exists()) {
        lastKnownCreatedAt = existingSnap.data().createdAt || null;
      }
    }

    const userDocPayload: Record<string, unknown> = {
      uid: clean.uid,
      displayName: clean.displayName,
      photoURL: clean.photoURL,
      activeBuddy: clean.activeBuddy,
      coins: clean.coins,
      unlocked: clean.unlocked,
      xpMap: clean.xpMap,
      scores: clean.scores,
      totalScore: clean.totalScore,
      gamesPlayed: clean.gamesPlayed,
      rankTier: clean.rankTier,
      createdAt: lastKnownCreatedAt || serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    try {
      await setDoc(doc(db, "users", uid), userDocPayload);
      if (!lastKnownCreatedAt) {
        const fresh = await getDoc(doc(db, "users", uid));
        if (fresh.exists()) lastKnownCreatedAt = fresh.data().createdAt || null;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, userPath);
    }

    const lbPayload: Record<string, unknown> = {
      uid: clean.uid,
      displayName: clean.displayName,
      photoURL: clean.photoURL,
      activeBuddy: clean.activeBuddy,
      buddyLevel: clean.buddyLevel,
      totalScore: clean.totalScore,
      gamesPlayed: clean.gamesPlayed,
      rankTier: clean.rankTier,
      topGame: clean.topGame,
      topScore: clean.topScore,
      updatedAt: serverTimestamp()
    };

    try {
      await setDoc(doc(db, "leaderboard", uid), lbPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, lbPath);
    }

    syncStatus = "saved";
    emitAuthChange();
    return clean;
  } catch (err) {
    syncStatus = "error";
    emitAuthChange();
    throw err;
  }
}

function scheduleSync(stateProvider: () => LocalSyncPayload, immediate = false) {
  if (!auth.currentUser) return;
  if (syncTimer) {
    clearTimeout(syncTimer);
    syncTimer = null;
  }
  if (immediate) {
    void writeProfileToCloud(stateProvider()).catch(() => {});
    return;
  }
  syncTimer = setTimeout(() => {
    syncTimer = null;
    void writeProfileToCloud(stateProvider()).catch(() => {});
  }, 1800);
}

function subscribeLeaderboard(onData: (entries: Record<string, unknown>[]) => void) {
  const path = "leaderboard";
  const q = query(collection(db, "leaderboard"), orderBy("totalScore", "desc"), limit(25));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

declare global {
  interface Window {
    DHOL_AUTH?: {
      isReady: () => boolean;
      isDeveloper: () => boolean;
      getUser: () => {
        uid: string;
        displayName: string;
        photoURL: string;
        emailVerified: boolean;
        isDeveloper: boolean;
      } | null;
      getSyncStatus: () => string;
      getRankInfo: typeof getRankInfo;
      signIn: typeof signInWithGoogle;
      signOut: typeof signOutUser;
      loadUserProfile: typeof loadUserProfile;
      writeProfileToCloud: typeof writeProfileToCloud;
      scheduleSync: typeof scheduleSync;
      subscribeLeaderboard: typeof subscribeLeaderboard;
    };
  }
}

const dholAuthApi = Object.freeze({
  isReady: () => authInitialized,
  isDeveloper: () => isDeveloperUser(auth.currentUser),
  getUser: () =>
    currentUser
      ? {
          uid: currentUser.uid,
          displayName: sanitizeDisplayName(currentUser),
          photoURL: sanitizePhotoUrl(currentUser),
          emailVerified: currentUser.emailVerified,
          isDeveloper: isDeveloperUser(currentUser)
        }
      : null,
  getSyncStatus: () => syncStatus,
  getRankInfo,
  signIn: signInWithGoogle,
  signOut: signOutUser,
  loadUserProfile,
  writeProfileToCloud,
  scheduleSync,
  subscribeLeaderboard
});

Object.defineProperty(window, "DHOL_AUTH", {
  value: dholAuthApi,
  writable: false,
  configurable: false
});

emitAuthChange();
