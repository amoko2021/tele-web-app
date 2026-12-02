---
trigger: model_decision
description: "UI styling, localization (UI_TEXT), icons, modals, and ad-gating UI patterns."
---

# UI, Styling & Ad-Gating Rules

## 1. Styling System
- **Tailwind CSS (Play CDN)** is loaded in `index.html` with custom theme tokens (`primary`, `background-light/dark`, `card-light/dark`, `text-light/dark`, `border-light/dark`, `accent-green`, `accent-red`). Most pages (`Home`, `Prediction`, `Account`, `Invite`, `WithdrawalHistory`, `TournamentHistory`) use Tailwind utility classes.
- **CSS Modules (`*.module.css`)** are used in `BottomNavBar`, `JoinChannelScreen`, `AdsgramTask`, `FlappyBird`, and `GiftRain` (plus `Gift`).
- **Empty style files**: `src/styles/variables.css`, `src/styles/global.css`, and `src/styles/themes.css` are currently empty. Do not assume CSS variables exist in those files.
- **Icons**: Material Symbols Outlined (`<span className="material-symbols-outlined">...</span>`) and `lucide-react` (used in `BottomNavBar` and `Invite`).

## 2. Localization (`src/config/uiText.js`)
- `UI_TEXT` exports either `VI_TEXT` or `EN_TEXT` (default `'en'`) based on `getLanguage()` at **module load time** (reads `telegramAuthService.getCachedValidation()` first, then `window.Telegram?.WebApp?.initDataUnsafe?.user?.language_code`).
- Keep `VI_TEXT` and `EN_TEXT` keys in sync whenever adding new UI text.
- Note: Changing language requires a full page reload to re-evaluate `UI_TEXT`.

## 3. Ad-Gating & Rewarded Ads (`Prediction.jsx` & Ad Hooks)
`Prediction.jsx` gates Free-mode predictions behind ad views (with a 15-second `adCooldown` between ads) using `pendingCategoryRef` so ad callbacks access the selected category:
- Category `1` (`db_2`): `useMonetag` (`type: 'pop'`)
- Category `2` (`loto_2`): `useMonetag` (default type)
- Category `3` (`db_3`): `useSonarAds` (`window.Sonar.show`)
- Category `4` (`loto_3`): `useAdsgram` (with `fallbackBlockId`)
- Ticket mode (`usingTicket === true`) skips ads and deducts 1 ticket via `userApi.deductTicket(userId)` before `lotteryApi.addPrediction`.
- `Home.jsx` and `Prediction.jsx` also embed `<TadsWidget />` from `react-tads-widget`.

**Mistake to avoid**: Always pass `userId` to ad hooks that reward coins (`useMonetag`, `useSonarAds`, `useTads`), and preserve `pendingCategoryRef` cleanup in both success and error callbacks.
