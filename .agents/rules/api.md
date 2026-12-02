---
trigger: model_decision
description: "API client configuration, endpoints, caching, mock flags, and remote logging conventions."
---

# API & Services Rules

## 1. Shared `apiClient` (`src/services/api/axios.config.js`)
- Base URL: `import.meta.env.VITE_API_URL || 'https://betestminiapp-production-9a0b.up.railway.app'`, timeout `5000ms`.
- **Request interceptor**: Attaches `Authorization: tma ${tg.initData}` if `window.Telegram?.WebApp?.initData` exists, and records `config.metadata.startTime`.
- **Response interceptor**: Logs via `logger.apiResponse(response)` (or `logger.apiError(error.config, error)` on failure) and **returns `response.data` directly**.

**Mistake to avoid**: Because the interceptor already unwraps `response.data`, callers receive the JSON body directly (e.g. `{ ok, data, message }`). Do not access `response.data.data` expecting an Axios response wrapper. (Note: `lotteryApi.submitPrediction` currently has a legacy `return response.data` that should be treated carefully if touched.)

## 2. Backend vs. External APIs
- **Backend APIs** (`lotteryApi.js`, `userApi.js`): Always use `apiClient`.
  - `userApi`: `/userInfo/:userId` (GET/PUT), `/balance/:userId` (PUT, incremental), `/coins/:userId` (PUT, incremental), `/language/:userId` (PUT), `/bank-account/:userId` (GET/PUT), `/invites/:userId` (GET, 5-min in-memory cache), `/withdraw-history/:userId` (GET), `/withdraw-request` (POST), `/ticket/add/:userId` (POST, `ticket: 0` deducts 1 ticket), `/check-membership/:userId` (GET).
  - `lotteryApi`: `/my-predictions` (GET/POST), `/my-predictions/ticket` (POST), `/my-predictions/:id` (DELETE), `/my-predictions/result` (GET), `/total-predictions` (GET), `/tournaments/current` (GET), `/tournaments/my-history` (GET), plus legacy `/prediction`, `/prediction-loto`, `/prediction/today/:userId`, `/predictions/today/:userId`.
- **External 3rd-party APIs**: Use raw `axios.get` directly (never `apiClient`) so Telegram `initData` is not sent externally:
  - `lotteryApi.getXSMB()` → `VITE_LOTTERY_API_URL` (`https://api-xsmb-today.onrender.com/api/v1`), cached in memory for the same day outside `18:00–18:30`.
  - `useLotteryHistory` → `VITE_LOTTERY_HISTORY_URL` (GitHub raw `xsmb.json`).

## 3. Mock Flags & Fallbacks
- Both `lotteryApi.js` and `userApi.js` currently have `const USE_MOCK = false`, and `useApi.js` has `const USE_MOCK_XSMB = false` (despite `API_USAGE.md` stating otherwise).
- `userApi.getUserInfo` catches errors and silently falls back to `mockUserInfo`. Be aware of this when debugging profile/balance issues.

## 4. Remote Logging (`src/services/logger.js`)
- Sends `POST ${VITE_API_URL}/api/logs` via `fetch` with `Authorization: tma <initData>` (when available), plus device and Telegram user metadata.
- Use `logger.info`, `logger.warn`, `logger.error`, `logger.apiError`, etc., for important lifecycle and error events.
