---
trigger: model_decision
description: "Telegram initData authentication, caching, external iframe/postMessage boundaries, and environment variables."
---

# Security & Authentication Rules

## 1. Telegram `initData` Validation & Caching
Handled by `src/services/telegram/telegramAuthService.js` and `src/hooks/useTelegram.js`:
- Validates `tg.initData` via `POST ${VITE_API_URL}/validate`.
- Caches validation response in `localStorage` under `telegram_validation_data_<userId>` for **24 hours** (`CACHE_DURATION`).
- Tracks `telegram_current_user_id` in `localStorage`. If `tg.initDataUnsafe.user.id` changes, `clearAllCache()` wipes all `telegram_validation_data_*` keys before caching the new user.
- `useTelegram` performs a secondary check comparing `cachedData?.data?.user?.id || cachedData?.user?.id` against `currentUserId`.

**Preserve**: Never share validation cache across Telegram user IDs, and never send `initData` to non-backend URLs.

## 2. Backend Request Authentication
- `apiClient` (`src/services/api/axios.config.js`) and `logger.js` attach `Authorization: tma ${tg.initData}` when `tg?.initData` is present.
- Outside Telegram (e.g., local browser without `initData`), `useTelegram` logs a warning and skips `/validate`.

## 3. Third-Party & Iframe Integrations
- **CPX Research (`src/pages/Test/Test.jsx`)**: Computes `CryptoJS.MD5(\`${userId}-${APP_SECURE_HASH}\`)` for `secure_hash`. Ideally `VITE_CPX_SECURE_HASH` should be provided via environment variables rather than relying on the hardcoded fallback.
- **FlappyBird (`src/pages/FlappyBird/FlappyBird.jsx`)**: Listens to `window.addEventListener('message', ...)` for `{ type: 'FLAPPY_BIRD_SCORE', score }` from `/floppybird/index.html` and caps coins at `Math.min(score, 1000) * 2`. Note: `event.origin` is not currently checked (there is a comment noting this for production).

## 4. Environment Variables (`VITE_*`)
All client config uses `import.meta.env.VITE_*` (and `%VITE_*%` in `index.html`):
- Backend/API: `VITE_API_URL`, `VITE_LOTTERY_API_URL`, `VITE_LOTTERY_HISTORY_URL`
- Telegram/Channels: `VITE_BOT_USERNAME`, `VITE_CHANNEL_URL`, `VITE_SUB_CHANNEL_URL`, `VITE_SUPPORT_CONTACT`
- Ads/Offers: `VITE_ADSGRAM_BLOCK_ID`, `VITE_ADSGRAM_FALLBACK_BLOCK_ID`, `VITE_MONETAG_ZONE_ID`, `VITE_SONAR_APP_ID`, `VITE_TADS_WIDGET_ID_1`, `VITE_TADS_WIDGET_ID_2`, `VITE_TADS_WIDGET_ID_3`, `VITE_TELEGRAM_ADS_PUB_ID`, `VITE_TELEGRAM_ADS_APP_ID`, `VITE_CPX_APP_ID`, `VITE_CPX_SECURE_HASH`
- Withdrawals: `VITE_PAYPAL_EMAIL`, `VITE_CRYPTO_ADDRESS`

Never commit `.env` files containing production secrets.
