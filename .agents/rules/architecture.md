---
trigger: model_decision
description: "Detailed application bootstrap, routing, tournament lifecycle, and auto-update architecture for tele-web-app."
---

# Architecture Rules

## 1. Application Bootstrap & Startup Gate
`src/main.jsx` mounts `<App />` inside `<StrictMode>`, `<ErrorBoundary>`, and `<TadsWidgetProvider>`.

`src/App.jsx` controls access before rendering routes:
1. Calls `useTelegram()` to initialize `window.Telegram.WebApp` (`tg.ready()`) and validate `initData`.
2. Calls `useUserInfo(userId)` to preload the user profile.
3. Calls `useAutoUpdate()` to poll `/version.json` every 30s and reload if `remoteVersion !== __APP_VERSION__`.
4. Calls `userApi.checkMembership(userId)` on mount when `userId` is present and `isJoined === null`.
5. **Render gates**:
   - Shows `<Loading />` while `isValidating` or `(userId && (isJoined === null || isCheckingMembership || loadingUserInfo))`.
   - Shows `<JoinChannelScreen onCheck={handleCheckJoin} />` when `userId && isJoined === false`.
   - Otherwise renders `<BrowserRouter>` and `<AppContent />`.

**Preserve**: Do not bypass the membership gate or remove `useAutoUpdate()` without user approval.

## 2. Routing & Navigation Shell
Defined in `src/routes/AppRoutes.jsx`:
- `/` → `Home`
- `/account` → `Account`
- `/invite` → `Invite`
- `/withdrawal-history` → `WithdrawalHistory`
- `/prediction` → `Prediction`
- `/gift-rain` → `GiftRain`
- `/flappy-bird` → `FlappyBird`
- `/tournament-history` → `TournamentHistory`
- `/test` → `Test` (CPX Research offerwall)

`BottomNavBar` is rendered in `AppContent` (`src/App.jsx`) for all routes **except** `hideNavBarRoutes = ['/flappy-bird', '/gift-rain']`. When adding full-screen game or modal routes, update `hideNavBarRoutes`.

Note: `src/routes/PrivateRoute.jsx` is currently empty and unused.

## 3. Hourly Tournament Engine (`useTournament`)
`src/hooks/useTournament.js` manages the Free Prediction hourly cycle:
- Each hourly tournament closes at minute `:45` (`isResultPhase = currentMinutes >= 45`).
- Combines **REST polling** (`lotteryApi.getTournamentStatus()` + `lotteryApi.getTotalPredictions()` every 60s, or every 10s when `isResultPhase && !fullResult`) with a **WebSocket** (`wss://<API_HOST>/tournaments/ws/tournaments`, auto-reconnects after 3s).
- On WebSocket `tournament_closed` event: sets `lastWsUpdateTime`, updates `fullResult` and `isResultPhase: true`, and schedules a REST refresh after 1000ms.
- **Preserve**: Keep the `isRecentWsUpdate` guard in `fetchStatus` so stale REST responses do not overwrite a fresher WebSocket `full_result`.

## 4. Auto-Update Mechanism
- `vite.config.js` generates `public/version.json` with `{ version: "<timestamp>" }` and defines `__APP_VERSION__` at build/dev startup.
- `useAutoUpdate.js` fetches `/version.json?t=<timestamp>` and clears `window.caches` before calling `window.location.reload(true)` when versions differ.
