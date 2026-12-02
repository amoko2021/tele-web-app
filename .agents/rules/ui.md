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
- `UI_TEXT` exports `VI_TEXT` directly (Vietnamese-only UI; `EN_TEXT` remains in the file unused).
- Always add new user-facing copy to `VI_TEXT` in `src/config/uiText.js`.

## 3. Ad-Gating & Rewarded Ads (`Prediction.jsx` & Ad Hooks)
`Prediction.jsx` gates daily predictions behind ad views (with a 15-second `adCooldown` between ads) using `pendingCategoryRef` so ad callbacks access the selected category:
- Category `1` (`db_2`): `useMonetag` (`type: 'pop'`)
- Category `2` (`loto_2`): `useMonetag` (default type)
- Category `3` (`db_3`): `useSonarAds` (`window.Sonar.show`)
- Category `4` (`loto_3`): `useAdsgram` (with `fallbackBlockId`)
- `Home.jsx` and `Prediction.jsx` also embed `<TadsWidget />` from `react-tads-widget`.

**Mistake to avoid**: Always pass `userId` to ad hooks that reward coins (`useMonetag`, `useSonarAds`, `useTads`), and preserve `pendingCategoryRef` cleanup in both success and error callbacks.
In `SpecialPrize.jsx` and `ResultsTable.jsx`, always coerce prize values with `String(num)` before calling `.slice(...)` because historical `xsmb.json` entries may contain numeric values.
