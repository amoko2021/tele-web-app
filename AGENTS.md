# Project Context

## 1. Project Overview
`tele-web-app` is a **Telegram Mini App (TMA)** frontend for Northern Vietnam Lottery (**XSMB**) results, hourly/daily number predictions, coin/ticket rewards, mini-games, and a referral system.

- **Platform**: Telegram WebApp (`window.Telegram.WebApp` via `https://telegram.org/js/telegram-web-app.js?59`).
- **Core Capabilities**:
  - Live and historical XSMB lottery results.
  - Free hourly prediction tournaments (closing at `:45` of each hour) and Ticket-based daily XSMB predictions.
  - Ad-gated predictions and ad-rewarded coin earning (Adsgram, Monetag, Sonar, Tads, Telegram Ads, CPX Research).
  - User account management, bank/crypto (BEP20) withdrawal requests, withdrawal history, and coin-to-ticket conversion.
  - Referral link sharing and invited friends tracking.
  - Mini-games (`FlappyBird` via iframe, `GiftRain` in React).

---

## 2. Tech Stack
- **Framework**: React `19.2.0` (`react-dom` `19.2.0`)
- **Build Tool**: Vite `7.2.4` (`@vitejs/plugin-react` `5.1.1`)
- **Language**: JavaScript (ESModules, `"type": "module"`). No TypeScript.
- **Package Manager**: `pnpm` (`pnpm-lock.yaml`, `pnpm-workspace.yaml`)
- **Routing**: `react-router-dom` `7.11.0`
- **HTTP Client**: `axios` `1.13.2`
- **Styling**:
  - **Tailwind CSS (Play CDN)** loaded in `index.html` (`https://cdn.tailwindcss.com?plugins=forms,container-queries`) with custom theme colors (`primary`, `background-light/dark`, `card-light/dark`, etc.).
  - **CSS Modules** (`*.module.css`) used in specific components (`BottomNavBar`, `JoinChannelScreen`, `AdsgramTask`, `FlappyBird`, `GiftRain`).
  - **Icons**: Material Symbols Outlined (Google Fonts) and `lucide-react` `0.562.0`.
- **Ad SDKs**: `@adsgram/react` `1.0.2`, `monetag-tg-sdk` `1.0.1`, `react-tads-widget` `0.1.0`, plus global scripts in `index.html` (Sonar, TelegramAdsController, Adsgram, Monetag).
- **Crypto**: `crypto-js` `4.2.0` (used for MD5 secure hash in CPX Research offerwall).
- **Linting**: ESLint `9.39.1` (`eslint.config.js`).
- **Testing**: None configured.

---

## 3. Project Structure
```text
tele-web-app/
├── index.html                  # Loads Telegram SDK, Tailwind CDN, and Ad SDK scripts
├── vite.config.js              # Generates public/version.json, configures dev server
├── eslint.config.js            # ESLint flat config (ignores dist/)
├── package.json                # Dependencies and pnpm scripts
├── public/
│   ├── ads.txt
│   ├── version.json            # Auto-generated timestamp on Vite config load
│   └── floppybird/             # Legacy HTML5/jQuery Flappy Bird game hosted in iframe
└── src/
    ├── main.jsx                # React root, ErrorBoundary, TadsWidgetProvider
    ├── App.jsx                 # Telegram auth, channel membership gate, auto-update, router
    ├── config/
    │   └── uiText.js           # Centralized VI/EN UI strings (selected at module load)
    ├── routes/
    │   ├── AppRoutes.jsx       # Route definitions
    │   └── PrivateRoute.jsx    # Empty file (unused)
    ├── services/
    │   ├── logger.js           # Console + remote POST /api/logs logger
    │   ├── api/
    │   │   ├── axios.config.js # Shared apiClient with tma auth & logging interceptors
    │   │   ├── lotteryApi.js   # Lottery, prediction, and tournament endpoints
    │   │   ├── userApi.js      # User, coins, tickets, bank, referral, withdrawal endpoints
    │   │   ├── mockData.js     # Fallback/mock datasets
    │   │   └── index.js        # Barrel exports
    │   └── telegram/
    │       ├── telegramAuthService.js # initData backend validation & 24h localStorage cache
    │       └── telegramService.js     # Empty file (unused)
    ├── hooks/                  # Custom hooks (useTelegram, useApi, useTournament, ad hooks, etc.)
    ├── components/
    │   ├── common/             # ErrorBoundary, Loading, Modal, JoinChannelScreen, Withdrawal/Bank modals
    │   └── layout/             # BottomNavBar
    ├── pages/                  # Home, Prediction, Account, Invite, WithdrawalHistory, TournamentHistory, GiftRain, FlappyBird, Test
    ├── styles/                 # variables.css, global.css, themes.css (currently empty)
    └── utils/                  # constants.js, helpers.js, validators.js (currently empty)
```

---

## 4. Architecture
The project is a **client-side React SPA** organized by **feature/page modules** and **shared services/hooks** (no Redux/Zustand/MVC/MVVM layer).

- **State Management**: Local React state (`useState`, `useRef`) and custom hooks (`useTelegram`, `useUserInfo`, `useXSMB`, `useLotteryHistory`, `useTournament`). No global React Context store (other than `TadsWidgetProvider` and `BrowserRouter`).
- **Service Layer**: `src/services/api/` encapsulates backend HTTP calls via `apiClient` (`axios` instance) and third-party XSMB HTTP calls via raw `axios`.
- **Real-time Updates**: `useTournament` combines REST polling with a WebSocket connection (`/tournaments/ws/tournaments`) for hourly tournament closure events.
- **Routing & Access Control**: `App.jsx` acts as the startup gate: it validates Telegram `initData`, checks channel membership (`userApi.checkMembership`), and either renders `Loading`, `JoinChannelScreen`, or `BrowserRouter` + `AppRoutes`.

---

## 5. Important Modules
- **Authentication & Telegram Bridge**: `src/hooks/useTelegram.js` and `src/services/telegram/telegramAuthService.js`
- **API & Caching**: `src/services/api/axios.config.js`, `src/services/api/lotteryApi.js`, `src/services/api/userApi.js`
- **Tournament & Countdown Engine**: `src/hooks/useTournament.js`, `src/hooks/useCountdown.js`
- **Lottery Results & History**: `src/hooks/useApi.js` (`useXSMB`), `src/hooks/useLotteryHistory.js`
- **Ad Monetization & Gating**: `src/hooks/useAdsgram.js`, `src/hooks/useMonetag.js`, `src/hooks/useSonarAds.js`, `src/hooks/useTads.js`
- **Localization / UI Copy**: `src/config/uiText.js`
- **Remote Telemetry**: `src/services/logger.js`

---

## 6. Important Files
- [index.html](file:///c:/Users/My/Desktop/web_app_tele/tele-web-app/index.html) — External SDK scripts (Telegram, Tailwind CDN, Adsgram, Sonar, Monetag, TelegramAdsController).
- [vite.config.js](file:///c:/Users/My/Desktop/web_app_tele/tele-web-app/vite.config.js) — Injects `__APP_VERSION__` and writes `public/version.json`.
- [src/main.jsx](file:///c:/Users/My/Desktop/web_app_tele/tele-web-app/src/main.jsx) — App root wrapped in `ErrorBoundary` and `TadsWidgetProvider`.
- [src/App.jsx](file:///c:/Users/My/Desktop/web_app_tele/tele-web-app/src/App.jsx) — Telegram validation, channel membership gate, auto-update, and `BottomNavBar` visibility.
- [src/routes/AppRoutes.jsx](file:///c:/Users/My/Desktop/web_app_tele/tele-web-app/src/routes/AppRoutes.jsx) — All 9 application routes.
- [src/services/api/axios.config.js](file:///c:/Users/My/Desktop/web_app_tele/tele-web-app/src/services/api/axios.config.js) — `apiClient` base URL, `tma` auth header, and response unwrapping (`return response.data`).
- [src/services/api/lotteryApi.js](file:///c:/Users/My/Desktop/web_app_tele/tele-web-app/src/services/api/lotteryApi.js) — XSMB results, predictions, and tournament APIs.
- [src/services/api/userApi.js](file:///c:/Users/My/Desktop/web_app_tele/tele-web-app/src/services/api/userApi.js) — User profile, coins, tickets, bank account, referrals, and withdrawals.
- [src/config/uiText.js](file:///c:/Users/My/Desktop/web_app_tele/tele-web-app/src/config/uiText.js) — All VI/EN UI strings.
- [src/pages/Prediction/Prediction.jsx](file:///c:/Users/My/Desktop/web_app_tele/tele-web-app/src/pages/Prediction/Prediction.jsx) — Core prediction flow (Free hourly tournament vs. Ticket daily mode, ad-gating, ticket conversion).

---

## 7. Data Flow
1. **App Startup & Auth**:
   `main.jsx` → `App.jsx` → `useTelegram()` → checks `localStorage` via `telegramAuthService.getCachedValidation()` → if missing/expired/user-changed, `POST /validate` with `initData` → `userApi.checkMembership(userId)` (`GET /check-membership/:userId`) → renders `JoinChannelScreen` if `is_joined` is `false`, otherwise renders `AppRoutes`.
2. **Backend API Requests**:
   Page / Hook → `userApi` or `lotteryApi` → `apiClient` (attaches `Authorization: tma <initData>`) → Backend (`VITE_API_URL` or Railway fallback) → Response interceptor logs via `logger.apiResponse` and unwraps `response.data`.
3. **Hourly Tournament (Free Prediction Mode)**:
   `Prediction.jsx` → `useTournament()` → parallel REST (`GET /tournaments/current`, `GET /total-predictions`) + WebSocket (`wss://.../tournaments/ws/tournaments` listening for `tournament_closed`) + 1s local countdown to minute `:45` → user clicks Add → ad hook (`useAdsgram` / `useSonarAds` / `useMonetag`) → `onReward` opens modal → `lotteryApi.addPrediction()` (`POST /my-predictions`) → `refreshTournament()`.
4. **Daily XSMB Results**:
   `Home.jsx` → `useXSMB()` (`lotteryApi.getXSMB()` → `GET https://api-xsmb-today.onrender.com/api/v1`, cached in memory for same day outside 18:00–18:30) and `useLotteryHistory()` (fetches GitHub JSON for past dates).

---

## 8. Coding Conventions
- **Exports**: Functional components and hooks use named exports (`export const Component = ...`). API service modules export both named and default exports.
- **File Organization**: Pages live in `src/pages/<PageName>/` with `index.js` barrels and page-local `components/` folders. Shared UI lives in `src/components/common/` or `src/components/layout/`.
- **Formatting**: Single quotes in JS, double quotes in JSX attributes, no semicolons, 2-space indentation.
- **UI Text**: User-facing copy is centralized in `src/config/uiText.js` (`UI_TEXT`), though a few inline Vietnamese/English strings exist in `Prediction.jsx`, `Test.jsx`, `useLotteryHistory.js`, and `GiftRain.jsx`.
- **Styling**: Most pages use Tailwind utility classes; legacy/game/shell components (`BottomNavBar`, `JoinChannelScreen`, `FlappyBird`, `GiftRain`, `AdsgramTask`) use CSS Modules (`*.module.css`).

---

## 9. Important Constraints
- **Do not duplicate `apiClient`**: All authenticated backend calls must go through `src/services/api/axios.config.js` so `Authorization: tma <initData>` and `logger` interceptors apply.
- **Interceptor Unwrapping**: `apiClient`'s response interceptor returns `response.data` directly (not the full Axios response). Callers must not assume `.data` is the Axios wrapper.
- **External APIs Bypass `apiClient`**: Third-party lottery APIs (`XSMB_API_URL`, `LOTTERY_HISTORY_API`) use raw `axios.get` directly so Telegram `initData` is never leaked to third parties.
- **Balance & Coin Mutations**: Backend `PUT /balance/:userId` and `PUT /coins/:userId` are **incremental** (passing negative amounts deducts, positive amounts add).
- **No Secrets in Source**: Use `import.meta.env.VITE_*` (note: fallback IDs/URLs currently exist in source for development convenience).

---

## 10. Build / Run / Test
- **Install**: `pnpm install`
- **Dev Server**: `pnpm run dev` (Vite on `0.0.0.0:5173`, writes `public/version.json`)
- **Build**: `pnpm run build` (outputs to `dist/`, writes `public/version.json`)
- **Preview**: `pnpm run preview`
- **Lint**: `pnpm run lint` (`eslint .`) — *Note: currently exits with code 1 (155 errors, 3 warnings) largely because `eslint.config.js` does not ignore `public/floppybird/js/` (legacy jQuery/buzz libs), plus several unused-var/hook warnings in `src/`.*
- **Tests**: Not configured (`package.json` has no `test` script and no test runner is installed).

---

## 11. Current Implementation Status
- **Implemented**:
  - Telegram WebApp auth validation & 24h per-user cache (`useTelegram`, `telegramAuthService`).
  - Forced channel membership screen (`JoinChannelScreen`).
  - Auto-update polling against `/version.json` (`useAutoUpdate`).
  - XSMB live & historical results (`Home`), Hourly Tournament & Ticket predictions (`Prediction`, `TournamentHistory`).
  - Account profile, bank/BEP20 withdrawal requests, coin-to-ticket conversion (`Account`, `WithdrawalHistory`).
  - Referral links and friends list (`Invite`).
  - Mini-games (`FlappyBird` iframe, `GiftRain`) and CPX Research offerwall (`Test`).
- **Unused / Empty Placeholders**:
  - `src/routes/PrivateRoute.jsx`, `src/services/telegram/telegramService.js`, `src/hooks/useLocalStorage.js`, `src/hooks/useTheme.js`, `src/styles/variables.css`, `src/styles/global.css`, `src/styles/themes.css`, `src/utils/constants.js`, `src/utils/helpers.js`, `src/utils/validators.js` are all empty files.
  - `Account.jsx` `handleDeposit` only shows an alert ("feature in development").

---

## 12. Known TODOs / Technical Debt
- **No explicit `TODO` or `FIXME` comments** were found in `src/`.
- **Outdated `API_USAGE.md`**: Claims `USE_MOCK = true` by default, whereas `lotteryApi.js` and `userApi.js` both have `USE_MOCK = false`.
- **Silent Mock Fallback**: `userApi.getUserInfo` catches errors and returns `mockUserInfo` instead of throwing.
- **Double `.data` Unwrap in `submitPrediction`**: `lotteryApi.submitPrediction` returns `response.data` even though `apiClient` already unwraps `response.data`.
- **ESLint Scope**: `eslint.config.js` lints `public/floppybird/js/*.min.js`, causing `pnpm run lint` to fail.
- **Module-Load Localization**: `UI_TEXT` in `src/config/uiText.js` resolves language once at import time; changing language dynamically requires a page reload.
- **Tailwind via CDN**: Loaded at runtime from `cdn.tailwindcss.com` in `index.html` rather than bundled via PostCSS/Vite.

---

## 13. Important Architectural Decisions
- **Direct `response.data` return in `apiClient`**: Simplifies service calls, but requires care when reading response fields.
- **Dual Prediction Modes (`usingTicket` flag)**: Free mode is driven by hourly tournaments (`useTournament` + WebSocket + ad-gating per category); Ticket mode is driven by daily XSMB (cutoff 18:30–18:59 VN) and deducts tickets via `userApi.deductTicket` before calling `POST /my-predictions/ticket`.
- **Hybrid Styling**: New/refactored pages use Tailwind CDN utility classes; older shell/game components retain CSS Modules.

---

## 14. Rules for AI Agents
- **Always read `.agents/rules/`** relevant to your task (`architecture.md`, `api.md`, `ui.md`, `security.md`) before modifying code.
- **Check `src/routes/AppRoutes.jsx` and `src/App.jsx`** before adding or modifying routes (especially `hideNavBarRoutes`).
- **Use `apiClient`** for all backend calls and `logger` (`src/services/logger.js`) for critical error/event telemetry.
- **Put new user-facing text in `src/config/uiText.js`** in both `VI_TEXT` and `EN_TEXT`.
- **Do not assume empty utility/style files are populated** — check before importing from `src/utils/` or `src/styles/`.
- **Keep `vite.config.js` version generation intact** (`public/version.json` + `__APP_VERSION__`) so `useAutoUpdate` continues to work.
