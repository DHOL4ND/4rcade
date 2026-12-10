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
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  writeBatch,
  runTransaction,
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

const VALID_BUDDIES = new Set([
  "bit",
  "glow",
  "spark",
  "rex",
  "nova",
  "void",
  "panda",
  "werewolf",
  "rabbit",
  "skull"
]);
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
  "forest",
  "starshield"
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
  streakCount?: number;
  bestStreak?: number;
  lastStreakDate?: string;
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
  const unlocked = [...new Set(unlockedRaw)].slice(0, 10);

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
  const streakCount = Math.max(0, Math.min(100000, Math.floor(Number(state.streakCount) || 0)));
  const bestStreak = Math.max(streakCount, Math.min(100000, Math.floor(Number(state.bestStreak) || 0)));
  const rawStreakDate = typeof state.lastStreakDate === "string" ? state.lastStreakDate.trim() : "";
  const lastStreakDate = /^\d{4}-\d{2}-\d{2}$/.test(rawStreakDate) ? rawStreakDate : "";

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
    gamesPlayed: Math.min(12, gamesPlayed),
    rankTier,
    topGame: topGame || "NONE",
    topScore,
    streakCount,
    bestStreak,
    lastStreakDate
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

let profileWriteQueue: Promise<unknown> = Promise.resolve();

function writeProfileToCloud(state: LocalSyncPayload) {
  const run = async () => {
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
        streakCount: clean.streakCount,
        bestStreak: clean.bestStreak,
        lastStreakDate: clean.lastStreakDate,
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
  };

  const next = profileWriteQueue.then(run, run);
  profileWriteQueue = next.catch(() => {});
  return next;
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

/* =========================================================
   MABAR REAL-TIME MULTIPLAYER ROOMS (Firestore Sync)
   ========================================================= */
const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function normalizeRoomCode(raw: string): string {
  return String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 6);
}

function isValidRoomCodeStr(code: string): boolean {
  return /^[A-Z0-9]{6}$/.test(code);
}

function requireVerifiedMabarUser(): User {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error("Silakan login dengan Google terlebih dahulu untuk main Mabar.");
  }
  return user;
}

function normalizeBuddyMeta(meta?: { activeBuddy?: string; buddyLevel?: number }) {
  const activeBuddy = meta?.activeBuddy && VALID_BUDDIES.has(meta.activeBuddy) ? meta.activeBuddy : "bit";
  const buddyLevel = Math.max(1, Math.min(5, Math.floor(Number(meta?.buddyLevel) || 1)));
  return { activeBuddy, buddyLevel };
}

function randomRoomCode(): string {
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += ROOM_ALPHABET[Math.floor(Math.random() * ROOM_ALPHABET.length)];
  }
  return code;
}

export interface MabarRoomInput {
  gameId: string;
  gameTitle: string;
  durationSec?: number;
  isPublic?: boolean;
  activeBuddy?: string;
  buddyLevel?: number;
}

async function createMabarRoom(input: MabarRoomInput) {
  const user = requireVerifiedMabarUser();
  const gameId = VALID_GAMES.includes(input.gameId) ? input.gameId : "neon";
  const gameTitle = (String(input.gameTitle || gameId.toUpperCase()).trim().slice(0, 40)) || "ARCADE";
  const durationSec = Math.max(30, Math.min(300, Math.floor(Number(input.durationSec) || 90)));
  const isPublic = input.isPublic !== false;
  const { activeBuddy, buddyLevel } = normalizeBuddyMeta(input);

  let roomId = "";
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = randomRoomCode();
    const snap = await getDoc(doc(db, "rooms", candidate));
    if (!snap.exists()) {
      roomId = candidate;
      break;
    }
  }
  if (!roomId) {
    throw new Error("Gagal membuat kode room unik. Coba lagi.");
  }

  const roomRef = doc(db, "rooms", roomId);
  const playerRef = doc(db, "rooms", roomId, "players", user.uid);
  const batch = writeBatch(db);

  batch.set(roomRef, {
    roomId,
    hostUid: user.uid,
    hostName: sanitizeDisplayName(user),
    gameId,
    gameTitle,
    isPublic,
    lobbyKey: isPublic ? "open" : "closed",
    status: "waiting",
    durationSec,
    maxPlayers: 4,
    playerCount: 1,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  batch.set(playerRef, {
    uid: user.uid,
    roomId,
    displayName: sanitizeDisplayName(user),
    photoURL: sanitizePhotoUrl(user),
    activeBuddy,
    buddyLevel,
    ready: true,
    score: 0,
    finished: false,
    joinedAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });

  try {
    await batch.commit();
    return { roomId };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `rooms/${roomId}`);
  }
}

async function joinMabarRoom(
  rawCode: string,
  meta?: { activeBuddy?: string; buddyLevel?: number }
) {
  const user = requireVerifiedMabarUser();
  const roomId = normalizeRoomCode(rawCode);
  if (!isValidRoomCodeStr(roomId)) {
    throw new Error("Kode room harus 6 karakter huruf/angka.");
  }
  const { activeBuddy, buddyLevel } = normalizeBuddyMeta(meta);
  const roomRef = doc(db, "rooms", roomId);
  const playerRef = doc(db, "rooms", roomId, "players", user.uid);

  try {
    return await runTransaction(db, async (tx) => {
      const roomSnap = await tx.get(roomRef);
      if (!roomSnap.exists()) {
        throw new Error(`Room ${roomId} tidak ditemukan.`);
      }
      const room = roomSnap.data();
      const playerSnap = await tx.get(playerRef);

      if (playerSnap.exists()) {
        return { roomId, room, alreadyIn: true };
      }
      if (room.status !== "waiting") {
        throw new Error(
          room.status === "playing"
            ? "Pertandingan di room ini sudah berjalan."
            : "Pertandingan di room ini sudah selesai."
        );
      }
      const curCount = Number(room.playerCount) || 0;
      const maxPlayers = Number(room.maxPlayers) || 4;
      if (curCount >= maxPlayers) {
        throw new Error(`Room ${roomId} sudah penuh (${curCount}/${maxPlayers}).`);
      }

      tx.set(playerRef, {
        uid: user.uid,
        roomId,
        displayName: sanitizeDisplayName(user),
        photoURL: sanitizePhotoUrl(user),
        activeBuddy,
        buddyLevel,
        ready: false,
        score: 0,
        finished: false,
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      const nextCount = curCount + 1;
      tx.update(roomRef, {
        playerCount: nextCount,
        lobbyKey: room.isPublic ? "open" : "closed",
        updatedAt: serverTimestamp()
      });

      return { roomId, room: { ...room, playerCount: nextCount }, alreadyIn: false };
    });
  } catch (error) {
    if (error instanceof Error && !error.message.includes("Missing or insufficient permissions")) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `rooms/${roomId}`);
  }
}

async function leaveMabarRoom(rawCode: string) {
  const user = requireVerifiedMabarUser();
  const roomId = normalizeRoomCode(rawCode);
  if (!isValidRoomCodeStr(roomId)) return;

  const roomRef = doc(db, "rooms", roomId);
  const playerRef = doc(db, "rooms", roomId, "players", user.uid);

  try {
    await runTransaction(db, async (tx) => {
      const roomSnap = await tx.get(roomRef);
      if (!roomSnap.exists()) return;
      const room = roomSnap.data();
      if (room.status !== "waiting") return;
      const playerSnap = await tx.get(playerRef);
      if (!playerSnap.exists()) return;

      const curCount = Number(room.playerCount) || 1;
      tx.delete(playerRef);
      if (room.hostUid === user.uid && curCount <= 1) {
        tx.delete(roomRef);
      } else {
        const nextCount = Math.max(0, curCount - 1);
        tx.update(roomRef, {
          playerCount: nextCount,
          lobbyKey: room.isPublic && nextCount > 0 ? "open" : "closed",
          updatedAt: serverTimestamp()
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `rooms/${roomId}`);
  }
}

async function setMabarReady(
  rawCode: string,
  ready: boolean,
  meta?: { activeBuddy?: string; buddyLevel?: number }
) {
  const user = requireVerifiedMabarUser();
  const roomId = normalizeRoomCode(rawCode);
  if (!isValidRoomCodeStr(roomId)) return;
  const { activeBuddy, buddyLevel } = normalizeBuddyMeta(meta);

  try {
    await updateDoc(doc(db, "rooms", roomId, "players", user.uid), {
      displayName: sanitizeDisplayName(user),
      photoURL: sanitizePhotoUrl(user),
      activeBuddy,
      buddyLevel,
      ready: Boolean(ready),
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${roomId}/players/${user.uid}`);
  }
}

async function updateMabarRoomSettings(
  rawCode: string,
  settings: { gameId: string; gameTitle: string; durationSec: number; isPublic: boolean }
) {
  requireVerifiedMabarUser();
  const roomId = normalizeRoomCode(rawCode);
  if (!isValidRoomCodeStr(roomId)) return;
  const gameId = VALID_GAMES.includes(settings.gameId) ? settings.gameId : "neon";
  const gameTitle = (String(settings.gameTitle || gameId.toUpperCase()).trim().slice(0, 40)) || "ARCADE";
  const durationSec = Math.max(30, Math.min(300, Math.floor(Number(settings.durationSec) || 90)));
  const isPublic = Boolean(settings.isPublic);

  try {
    await updateDoc(doc(db, "rooms", roomId), {
      gameId,
      gameTitle,
      durationSec,
      isPublic,
      lobbyKey: isPublic ? "open" : "closed",
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${roomId}`);
  }
}

async function startMabarMatch(rawCode: string) {
  requireVerifiedMabarUser();
  const roomId = normalizeRoomCode(rawCode);
  if (!isValidRoomCodeStr(roomId)) return;
  try {
    await updateDoc(doc(db, "rooms", roomId), {
      status: "playing",
      lobbyKey: "closed",
      startedAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${roomId}`);
  }
}

async function syncMabarScore(
  rawCode: string,
  score: number,
  finished = false,
  meta?: { activeBuddy?: string; buddyLevel?: number }
) {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const roomId = normalizeRoomCode(rawCode);
  if (!isValidRoomCodeStr(roomId)) return;
  const { activeBuddy, buddyLevel } = normalizeBuddyMeta(meta);
  const safeScore = Math.max(0, Math.min(10000000, Math.floor(Number(score) || 0)));

  try {
    await updateDoc(doc(db, "rooms", roomId, "players", user.uid), {
      displayName: sanitizeDisplayName(user),
      photoURL: sanitizePhotoUrl(user),
      activeBuddy,
      buddyLevel,
      score: safeScore,
      finished: Boolean(finished),
      updatedAt: serverTimestamp()
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${roomId}/players/${user.uid}`);
  }
}

async function finishMabarMatch(
  rawCode: string,
  winner: { winnerUid: string; winnerName: string; winnerScore: number }
) {
  requireVerifiedMabarUser();
  const roomId = normalizeRoomCode(rawCode);
  if (!isValidRoomCodeStr(roomId)) return;
  const roomRef = doc(db, "rooms", roomId);

  const safeWinnerUid = String(winner.winnerUid || auth.currentUser?.uid || "player").slice(0, 128);
  const safeWinnerName = (String(winner.winnerName || "PLAYER").trim().slice(0, 40)) || "PLAYER";
  const safeWinnerScore = Math.max(0, Math.min(10000000, Math.floor(Number(winner.winnerScore) || 0)));

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(roomRef);
      if (!snap.exists()) return;
      const room = snap.data();
      if (room.status !== "playing") return;
      tx.update(roomRef, {
        status: "finished",
        lobbyKey: "closed",
        finishedAt: serverTimestamp(),
        winnerUid: safeWinnerUid,
        winnerName: safeWinnerName,
        winnerScore: safeWinnerScore,
        updatedAt: serverTimestamp()
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `rooms/${roomId}`);
  }
}

function subscribeOpenMabarRooms(
  onData: (rooms: Record<string, unknown>[]) => void,
  onErr?: (err: unknown) => void
) {
  if (!auth.currentUser || !auth.currentUser.emailVerified) {
    onData([]);
    return () => {};
  }
  const q = query(collection(db, "rooms"), where("lobbyKey", "==", "open"), limit(16));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a: Record<string, unknown>, b: Record<string, unknown>) => {
          const at = (a.updatedAt as { toMillis?: () => number } | undefined)?.toMillis?.() || 0;
          const bt = (b.updatedAt as { toMillis?: () => number } | undefined)?.toMillis?.() || 0;
          return bt - at;
        });
      onData(list);
    },
    (error) => {
      onErr?.(error);
      handleFirestoreError(error, OperationType.LIST, "rooms");
    }
  );
}

function subscribeMabarRoom(
  rawCode: string,
  onRoom: (room: Record<string, unknown> | null) => void,
  onPlayers: (players: Record<string, unknown>[]) => void,
  onErr?: (err: unknown) => void
) {
  const roomId = normalizeRoomCode(rawCode);
  if (!isValidRoomCodeStr(roomId) || !auth.currentUser || !auth.currentUser.emailVerified) {
    onRoom(null);
    onPlayers([]);
    return () => {};
  }
  const roomUnsub = onSnapshot(
    doc(db, "rooms", roomId),
    (snap) => {
      onRoom(snap.exists() ? { id: snap.id, ...snap.data() } : null);
    },
    (error) => {
      onErr?.(error);
      handleFirestoreError(error, OperationType.GET, `rooms/${roomId}`);
    }
  );
  const playersQuery = query(
    collection(db, "rooms", roomId, "players"),
    where("roomId", "==", roomId),
    limit(8)
  );
  const playersUnsub = onSnapshot(
    playersQuery,
    (snap) => {
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a: Record<string, unknown>, b: Record<string, unknown>) => {
          const diff = Number(b.score || 0) - Number(a.score || 0);
          if (diff !== 0) return diff;
          const aj = (a.joinedAt as { toMillis?: () => number } | undefined)?.toMillis?.() || 0;
          const bj = (b.joinedAt as { toMillis?: () => number } | undefined)?.toMillis?.() || 0;
          return aj - bj;
        });
      onPlayers(list);
    },
    (error) => {
      onErr?.(error);
      handleFirestoreError(error, OperationType.LIST, `rooms/${roomId}/players`);
    }
  );

  return () => {
    roomUnsub();
    playersUnsub();
  };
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
      createMabarRoom: typeof createMabarRoom;
      joinMabarRoom: typeof joinMabarRoom;
      leaveMabarRoom: typeof leaveMabarRoom;
      setMabarReady: typeof setMabarReady;
      updateMabarRoomSettings: typeof updateMabarRoomSettings;
      startMabarMatch: typeof startMabarMatch;
      syncMabarScore: typeof syncMabarScore;
      finishMabarMatch: typeof finishMabarMatch;
      subscribeOpenMabarRooms: typeof subscribeOpenMabarRooms;
      subscribeMabarRoom: typeof subscribeMabarRoom;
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
  subscribeLeaderboard,
  createMabarRoom,
  joinMabarRoom,
  leaveMabarRoom,
  setMabarReady,
  updateMabarRoomSettings,
  startMabarMatch,
  syncMabarScore,
  finishMabarMatch,
  subscribeOpenMabarRooms,
  subscribeMabarRoom
});

Object.defineProperty(window, "DHOL_AUTH", {
  value: dholAuthApi,
  writable: false,
  configurable: false
});

emitAuthChange();
