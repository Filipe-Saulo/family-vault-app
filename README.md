# Family Vault (mobile app)

The mobile client of **Family Vault**, a family finance tracker where bills are read by AI and a person always confirms before anything is saved. Built with **React Native (Expo SDK 57)** and **TypeScript**, it talks to the [`Family-Vault-Api`](https://github.com/Filipe-Saulo/Family-Vault-Api) (.NET 8) and sits beside the [`Family-Vault-Web`](https://github.com/Filipe-Saulo/Family-Vault-Web) admin panel (React).

| | |
|---|---|
| **Video** | [8-minute walkthrough of the app and the panel](https://youtu.be/L8fWF9lsuII) — the app is shown from sign-up to voice entry, with no install needed |
| **Live demo (web panel)** | [familyvault.filipesaulo.com.br](https://familyvault.filipesaulo.com.br) — read-only demo account `demo@familyvault.filipesaulo.com.br` / `Demo@Vault2026` (also on the login screen) |
| **Case study** | [filipesaulo.com.br](https://filipesaulo.com.br) |

> The demo runs on a free tier that scales to zero: the first request after a quiet period takes a few seconds, then it is fast.

<p>
<a href="docs/screenshots/app-bill-review.jpg"><img src="docs/screenshots/app-bill-review.jpg" alt="Bills read from Gmail, each with amount, due date, suggested category and Approve and Review buttons" width="170"></a>
<a href="docs/screenshots/app-ai-review.jpg"><img src="docs/screenshots/app-ai-review.jpg" alt="Review screen with the entries proposed by the AI and Discard, Edit and Save buttons" width="170"></a>
<a href="docs/screenshots/app-voice.jpg"><img src="docs/screenshots/app-voice.jpg" alt="Voice entry panel listening and showing the transcribed sentence" width="170"></a>
<a href="docs/screenshots/app-dashboard.jpg"><img src="docs/screenshots/app-dashboard.jpg" alt="Monthly dashboard with income, expenses, balance and a bar for each category" width="170"></a>
<a href="docs/screenshots/app-recurring.jpg"><img src="docs/screenshots/app-recurring.jpg" alt="New recurring form with the repeat rule by fixed day or business day" width="170"></a>
</p>

Bills read from Gmail waiting for approval, AI proposals saved only after review, entry by voice, the monthly dashboard and recurring entries.

```mermaid
flowchart LR
    App["Mobile app (Expo)"] -->|"/api/app/*"| API["API (.NET 8)"]
    Web["Web panel (React)"] -->|"/api/web/*"| API
    API --> DB[("Azure SQL")]
    API --> Claude["Claude (bill reading, voice)"]
    API --> Gmail["Gmail API (read-only)"]
```

## Highlights

**AI with a human in the loop**

- **Bills from Gmail**: connect the mailbox (OAuth, read-only) and the bills found there show up in a "To review" list with issuer, amount, due date and a suggested category. One tap on **Approve** creates the expense; nothing is saved without it
- **Bills from a photo or PDF**: camera, gallery or file picker, with live progress while the document is read and a clear message when it is not a bill, is a duplicate or needs a password
- **Voice entry**: say "I spent 50 on groceries today" or "my salary of 5,000 arrives every 5th"; speech is transcribed on the phone, the API proposes the entries and each one is confirmed on a review card
- **MCP tokens**: create and revoke the personal tokens that let an AI client (Claude Code, MCP Inspector) read your own finances through the API's read-only MCP server

**Engineering**

- **Refresh token in `expo-secure-store`** (OS Keychain/Keystore); access token in MMKV
- **Refresh queue**: concurrent 401s wait for a single in-flight refresh and are replayed
- **Cache-consistent mutations**: every write invalidates each TanStack Query entry it affects, including aggregates like the dashboard
- Explicit **loading and error states** on screens, **infinite scroll** on lists, and **accessibility** labels and roles on the reusable components
- **Portuguese and English**, following the device language with a manual switch; per-user **currency**
- **160 Jest tests** in 23 suites (`jest-expo`, with MMKV and SecureStore mocked), measured on 2026-12-07

> Reusable native UI components are built from scratch (no third-party UI kit beyond primitives).

## Tech stack

| Layer | Choice |
|---|---|
| Framework | [Expo SDK 57](https://docs.expo.dev/versions/v57.0.0/) (React Native 0.86, React 19) |
| Language | TypeScript (strict mode) |
| Navigation | React Navigation (bottom tabs + nested native-stacks) |
| Server state | [TanStack React Query](https://tanstack.com/query) |
| Client state | [Zustand](https://github.com/pmndrs/zustand) |
| Forms & validation | React Hook Form + Zod |
| HTTP | Axios (single instance, JWT refresh interceptor with request queueing) |
| Persistence | `react-native-mmkv` (access token, user id) + `expo-secure-store` (refresh token, in the OS Keychain/Keystore) |
| Styling | NativeWind (Tailwind for React Native) + `react-native-reusables` |
| Icons | `lucide-react-native` |
| Speech and i18n | `expo-speech-recognition` (on-device transcription) + `i18next` (PT/EN) |
| Tests | Jest (`jest-expo`) + React Native Testing Library |

## Features

- **Authentication**: login by e-mail or phone number, Google sign-in, sign-up and password recovery confirmed by a code (SMS or e-mail), JWT access + refresh tokens with automatic silent refresh and concurrent-request queueing on 401.
- **Bills**: Gmail connection and scans, upload by camera, gallery or file, review with duplicate warning, password-protected PDFs (enter the password or the amount), ignored senders.
- **Recurring entries**: monthly income and expenses (salary, rent) inside Transactions, also created by voice.
- **First-use tour**: balloons over the real screens pointing at each feature, reopened from the Profile.
- **Role/permission-aware UI** — claims decoded from the JWT (`Administrator` / `User`) gate what a screen allows (e.g. who can filter transactions by another user).
- **Transactions** — paginated list, create/edit with category → transaction-type auto-fill (derived from the category's purpose), a Nubank-style masked currency input, a native date picker (Android/iOS), and delete with confirmation.
- **Categories** — full CRUD, scoped by category "purpose" (income/expense).
- **Dashboard** — income/expense/balance summary and a per-category breakdown, with a period filter that defaults to the current month and supports either month-by-month navigation or an arbitrary custom date range.
- **Phone input with country picker** — a hand-built component (flag + dial code + searchable country list, ~190 countries, no network dependency) shared between Login and Register, defaulting to Brazil.
- **Profile** — view/edit personal info, light/dark theme toggle.
- **Cache-consistent mutations** — every create/update/delete invalidates every TanStack Query cache entry it affects (including derived/aggregate ones like the dashboard summary), so screens stay in sync without manual reloads.

## Project structure

```
src/
├── api/            # Axios instance + auth-refresh interceptor
├── components/ui/  # Reusable primitives (Button, Input, Select, DateField, PhoneField, Dialog, ...)
├── lib/             # Framework-agnostic helpers (countries, month-range/date math, permissions, MMKV, Gmail, uploads, tour)
├── navigation/       # Public (auth) stack + private bottom-tabs, one nested stack per tab
├── schemas/          # Zod request schemas, one per service
├── screens/          # screens/ (route) → containers/ (state) → components/ (presentational), per feature
├── services/         # One Axios call + one React Query hook per file, grouped by domain
├── store/            # Zustand stores (auth)
└── types/            # Shared entity/DTO types
```

Each screen feature follows the same three-layer split: a thin `screens/` wrapper reads route params, a `containers/` component owns form/query state, and `components/` holds presentational pieces — kept consistent across Login, Register, Transactions, Categories, and the Dashboard.

## Getting started

### Prerequisites

- Node.js, npm
- [Expo CLI](https://docs.expo.dev/get-started/installation/) (`npx expo`)
- A running instance of [`Family-Vault-Api`](https://github.com/Filipe-Saulo/Family-Vault-Api) (the app reads its address from `EXPO_PUBLIC_API_URL` — see `.env.example`)
- Android Studio / Xcode (or a physical device) for a native build — this project uses `expo-dev-client`, so it is **not** compatible with plain Expo Go

### Install & run

```bash
npm install   # .npmrc sets legacy-peer-deps: jest-expo and react-native pin different @react-native/jest-preset peers

# point the app at your running Family-Vault-Api instance
cp .env.example .env.local   # then edit EXPO_PUBLIC_API_URL (use the LAN IP on a physical device)

# dev build (expo-dev-client; Expo Go does not work)
npm run android   # or: npm run ios
# after changing android.package / ios.bundleIdentifier in app.json, regenerate the native folders first:
# npx expo prebuild --clean
```

### Other useful commands

```bash
npm run typecheck                       # tsc --noEmit
npm run lint                            # expo lint (eslint-config-expo)
npm test                                # jest-expo (mocks MMKV and SecureStore)
npx expo export --platform android      # bundle-only build check
```

## Related projects

- **Backend API**: [Family-Vault-Api](https://github.com/Filipe-Saulo/Family-Vault-Api) — .NET 8; owns the data and rules, reads the bills with Claude and exposes the MCP server. Its README covers the architecture, the AI evals and the known trade-offs.
- **Web panel**: [Family-Vault-Web](https://github.com/Filipe-Saulo/Family-Vault-Web) — React admin panel, with the public demo.

## License

[MIT](LICENSE)

---

Built by [Filipe Saulo](https://filipesaulo.com.br) as a portfolio project.
