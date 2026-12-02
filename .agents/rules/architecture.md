---
trigger: model_decision
description: "Detailed application bootstrap, routing, daily prediction lifecycle, and auto-update architecture for tele-web-app."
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
Defined in `src/routes/AppRoutes.jsx` (8 active routes):
- `/` → `Home`
- `/account` → `Account`
- `/invite` → `Invite`
- `/withdrawal-history` → `WithdrawalHistory`
- `/prediction` → `Prediction`
- `/gift-rain` → `GiftRain`
- `/flappy-bird` → `FlappyBird`
- `/test` → `Test` (CPX Research offerwall)

`BottomNavBar` is rendered in `AppContent` (`src/App.jsx`) for all routes **except** `hideNavBarRoutes = ['/flappy-bird', '/gift-rain']`. When adding full-screen game or modal routes, update `hideNavBarRoutes`.

Note: `src/routes/PrivateRoute.jsx` is currently empty and unused.

## 3. Daily XSMB Prediction Lifecycle
`src/pages/Prediction/Prediction.jsx` manages daily XSMB predictions in `Asia/Ho_Chi_Minh` time:
- Cutoff window: `18:30–18:59` VN (`isTimeUp` disables adding/deleting).
- Result window: `18:45–18:59` VN (`isResultTime` fetches `lotteryApi.getMyPredictionResults(false)` instead of `lotteryApi.getMyPredictions(false)`).
- Next day opens at `19:00` VN (`isAfter19h`).
- Note: `useTournament.js`, `useCountdown.js`, and `TournamentHistory.jsx` remain in the repo as legacy unmounted code.

## 4. Auto-Update Mechanism
- `vite.config.js` generates `public/version.json` with `{ version: "<timestamp>" }` and defines `__APP_VERSION__` at build/dev startup.
- `useAutoUpdate.js` fetches `/version.json?t=<timestamp>` and clears `window.caches` before calling `window.location.reload(true)` when versions differ.
