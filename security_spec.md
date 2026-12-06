# DHØL ARCADE — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. A `UserProfile` at `/users/{userId}` can ONLY be read (`get`), created, or updated by the authenticated owner (`request.auth.uid == userId`) whose email is verified (`request.auth.token.email_verified == true`), and `uid` inside the document must strictly equal `request.auth.uid`.
2. Listing `/users` is strictly forbidden to prevent scraping of player save profiles.
3. No PII fields (`email`, `phone`, `address`) are allowed in `/users/{userId}`, `/leaderboard/{userId}`, `/rooms/{roomId}`, or `/rooms/{roomId}/players/{playerId}`.
4. `createdAt` on `/users/{userId}` and `/rooms/{roomId}` (and `joinedAt` on `MabarPlayer`) is immutable after creation and must equal `request.time` at creation; `updatedAt` must equal `request.time` on every write.
5. `unlocked` is bounded to `1..6` valid mascot IDs (`bit`, `glow`, `spark`, `rex`, `nova`, `void`).
6. `coins`, `totalScore`, `gamesPlayed`, `xpMap`, and `scores` are bounded numeric structures with zero shadow/unknown fields permitted.
7. A `LeaderboardEntry` at `/leaderboard/{userId}` can only be created or updated by `request.auth.uid == userId` with verified email, bounded fields, and `updatedAt == request.time`. Public `get` and `list` are restricted to bounded leaderboard queries (`limit <= 50`).
8. A `MabarRoom` at `/rooms/{roomId}` enforces:
   - `roomId` is a strict 6-char uppercase alphanumeric code (`^[A-Z0-9]{6}$`) matching the document ID.
   - `hostUid` is immutable and must equal `request.auth.uid` on creation.
   - `lobbyKey` is `'open'` only when `isPublic == true && status == 'waiting' && playerCount > 0`, otherwise `'closed'`. Private rooms (`isPublic == false`) can NEVER be returned by `list` queries (`allow list` checks `resource.data.lobbyKey == 'open'` + `limit <= 20`).
   - State transitions are strictly one-way (`waiting` -> `playing` -> `finished`), and once `status == 'finished'`, the room document is permanently locked against updates (Terminal State Locking).
   - Joining or leaving a room atomically updates `playerCount` (`+1` / `-1`) alongside creating/deleting `/rooms/{roomId}/players/{uid}` verified with `existsAfter` / `!existsAfter`.
9. A `MabarPlayer` at `/rooms/{roomId}/players/{playerId}` enforces:
   - Master Gate: parent `/rooms/{roomId}` must exist (or be created in the same batch via `getAfter`), and `roomId` inside the document must match the parent `{roomId}`.
   - Only the verified owner (`request.auth.uid == playerId`) can create, update, or delete their player seat.
   - Players cannot modify `score`, `ready`, or `finished` once the parent room reaches `status == 'finished'`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Identity Spoofing on UserProfile Create**: `uid` set to `"victim_uid"` while `request.auth.uid == "attacker_uid"`.
2. **Cross-User Profile Read (`get`)**: Authenticated user reads `/users/other_user_uid`.
3. **Users Collection Scraping (`list`)**: Authenticated user executes `getDocs(collection(db, "users"))`.
4. **Shadow Field Injection on UserProfile**: Create/update `/users/{uid}` with extra field `isAdmin: true` or `email: "leak@test.com"`.
5. **Unverified Email Spoof**: Write attempt where `request.auth.token.email_verified == false`.
6. **Negative Coins / Score Tampering**: `coins: -500` or `totalScore: 999999999999`.
7. **Unbounded Array Bomb on `unlocked`**: `unlocked` array containing 20 strings or non-mascot values `["hacker"]`.
8. **Timestamp Forgery on `createdAt`/`updatedAt`**: Client supplies `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()`.
9. **Private Mabar Room Enumeration (`list`)**: Attacker queries `collection(db, "rooms")` without `where("lobbyKey", "==", "open")` to scrape private rooms.
10. **Mabar Terminal State Tampering**: Player attempts to update `winnerUid` or `status` on `/rooms/{roomId}` after `status == "finished"`.
11. **Mabar Seat Hijack**: Attacker attempts to overwrite `/rooms/{roomId}/players/victim_uid` score or delete victim's seat.
12. **Mabar Orphaned Seat / Capacity Bypass**: Attacker attempts to join `/rooms/{roomId}/players/{uid}` when `room.status != "waiting"` or `playerCount >= maxPlayers`, or modify `playerCount` without adding/removing their own player seat.
