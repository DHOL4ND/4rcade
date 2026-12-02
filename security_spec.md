# DHØL ARCADE — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. A `UserProfile` at `/users/{userId}` can ONLY be read (`get`), created, or updated by the authenticated owner (`request.auth.uid == userId`) whose email is verified (`request.auth.token.email_verified == true`), and `uid` inside the document must strictly equal `request.auth.uid`.
2. Listing `/users` is strictly forbidden to prevent scraping of player save profiles.
3. No PII fields (`email`, `phone`, `address`) are allowed in `/users/{userId}` or `/leaderboard/{userId}`.
4. `createdAt` on `/users/{userId}` is immutable after creation and must equal `request.time` at creation; `updatedAt` must equal `request.time` on every write.
5. `unlocked` is bounded to `1..6` valid mascot IDs (`bit`, `glow`, `spark`, `rex`, `nova`, `void`).
6. `coins`, `totalScore`, `gamesPlayed`, `xpMap`, and `scores` are bounded numeric structures with zero shadow/unknown fields permitted.
7. A `LeaderboardEntry` at `/leaderboard/{userId}` can only be created or updated by `request.auth.uid == userId` with verified email, bounded fields, and `updatedAt == request.time`. Public `get` and `list` are restricted to validated leaderboard documents containing no PII.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Identity Spoofing on UserProfile Create**: `uid` set to `"victim_uid"` while `request.auth.uid == "attacker_uid"`.
2. **Cross-User Profile Read (`get`)**: Authenticated user reads `/users/other_user_uid`.
3. **Users Collection Scraping (`list`)**: Authenticated user executes `getDocs(collection(db, "users"))`.
4. **Shadow Field Injection on UserProfile**: Create/update `/users/{uid}` with extra field `isAdmin: true` or `email: "leak@test.com"`.
5. **Unverified Email Spoof**: Write attempt where `request.auth.token.email_verified == false`.
6. **Negative Coins / Score Tampering**: `coins: -500` or `totalScore: 999999999999`.
7. **Unbounded Array Bomb on `unlocked`**: `unlocked` array containing 20 strings or non-mascot values `["hacker"]`.
8. **Timestamp Forgery on `createdAt`/`updatedAt`**: Client supplies `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()`.
9. **Immutable `createdAt` Mutation**: Update `/users/{uid}` attempting to alter `createdAt`.
10. **Path ID Poisoning**: Document ID exceeding 128 chars or containing invalid characters (`../admin`).
11. **Leaderboard Hijack**: Authenticated attacker attempts to overwrite `/leaderboard/victim_uid`.
12. **Leaderboard Shadow Field / Invalid Type**: Update `/leaderboard/{uid}` with `totalScore: "999999"` (string) or extra field `role: "admin"`.
