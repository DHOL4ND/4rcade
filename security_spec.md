# DHØL ARCADE Security Specification

- **Firestore Zero-Trust Rules**: `firestore.rules` enforces authenticated, email-verified ownership for `/users/{userId}`, `/leaderboard/{userId}`, and bounded public/private Mabar rooms `/rooms/{roomId}` + `/rooms/{roomId}/players/{playerId}`.
- **Key Hygiene**: `GEMINI_API_KEY` is read strictly server-side in `server.js` and never exposed in browser assets.
- **No Unbounded Reads**: All public collection queries (`leaderboard`, `rooms`, `players`) require strict `limit` bounds.
- **Input Validation**: All API request bodies (`/api/decide/triage`, `/api/decide/match`) are validated for length and type before invoking `@google/genai`.
