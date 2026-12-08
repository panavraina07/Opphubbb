# OpportunityHub Mobile (Expo Go · iOS & Android)

A cross-platform React Native (Expo Go) starter app modeled after the **OppHubb** website (`opphubb`). Designed to run immediately in Expo Go on both iOS and Android and be easy to customize.

## Quick Start with Expo Go

1. Open a terminal in `d:\Panav.1\it pro`:
   - **In PowerShell** (VS Code default):
     ```powershell
     npx.cmd expo start
     ```
   - **If you are on campus/public Wi-Fi** (where phones cannot reach your PC's local IP `172.16.x.x`), use ngrok tunnel mode:
     ```powershell
     npx.cmd expo start --tunnel ngrok
     ```
   - **In Command Prompt (`cmd`)**:
     ```cmd
     npx expo start
     ```
   *(Optional: if you want `npx` and `npm` to work in PowerShell without `.cmd`, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once.)*
2. Scan the QR code with:
   - **Android**: Expo Go app (Play Store)
   - **iOS**: Camera app -> opens in Expo Go (App Store)

## Project Structure (Where to Edit)

- `App.tsx` — App root, bottom navigation (`Explore`, `+`, `Saved`), modals, and toast notifications.
- `src/theme/tokens.ts` — Dark & Light color palettes and category accent colors (mirrored from `opphubb/frontend/css/variables.css`).
- `src/theme/ThemeContext.tsx` — Persistent Dark/Light theme switcher.
- `src/data/seedOpportunities.ts` — Categories (`CATEGORIES`) and initial opportunities (`SEED_OPPORTUNITIES`, mirrored from `opphubb/backend/seed.py`).
- `src/services/opportunityService.ts` — Local AsyncStorage persistence + optional sync with your `opphubb/backend` Flask API.
- `src/screens/HomeScreen.tsx` — Hero search banner, category filter pills, and grouped opportunity sections.
- `src/screens/SavedScreen.tsx` — Bookmarked opportunities, alert preferences, and optional Flask backend URL settings.
- `src/components/` — Modular UI cards, header, and modals (`AddOpportunityModal`, `AlertsModal`, `OpportunityDetailModal`).

## Connecting Supabase (Database)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor -> New Query**, paste the contents of `supabase/schema.sql`, and click **Run** (this creates `opportunities`, `subscribers`, RLS policies, and starter rows).
3. Copy your **Project URL** and **Anon Public Key** from **Project Settings -> API**.
4. Either:
   - Paste them directly inside the app under **Saved -> Supabase Database -> Test & Connect**, **or**
   - Copy `.env.example` to `.env` and fill in `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`.

## Google Authentication (Supabase Auth)

The app includes a Google Sign-In screen (`src/screens/LoginScreen.tsx`) in front of the main feed. To activate Google OAuth:
1. In **Google Cloud Console** -> **APIs & Services -> Credentials**, create an **OAuth 2.0 Client ID** (Web application) with Authorized redirect URI:
   `https://YOUR-PROJECT-ID.supabase.co/auth/v1/callback`
2. In **Supabase Dashboard -> Authentication -> Providers -> Google**, enable Google and paste your Google **Client ID** and **Client Secret**.
3. In **Supabase Dashboard -> Authentication -> URL Configuration -> Redirect URLs**, add:
   - `opportunityhub://auth/callback`
   - `exp://**` and `exps://**` (for Expo Go testing)
   - Your Vercel URL (e.g. `https://your-app.vercel.app`)

## Automatic Live Opportunity Scraper

The app automatically discovers and inserts new scholarships, internships, hackathons, workshops, competitions, and India scholarship updates from **Unstop**, **Devpost**, and **Google News India Scholarship RSS**:
- **In-App Auto-Sync**: Runs automatically on app launch every 6 hours (or anytime via **Sync Live** on the Home banner / **Saved -> Live Opportunity Auto-Scraper**).
- **Web Proxy (`/api/scrape`)**: `api/scrape.js` handles scraping on Vercel with zero browser CORS issues.
- **24/7 Daily Background Job**: `.github/workflows/daily-scrape.yml` runs `scripts/auto-scrape.mjs` daily at 06:00 AM IST when you add `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` to your GitHub repo Secrets. You can also test it locally anytime with `npm.cmd run scrape`.

## Hosting & Demoing Without Running Terminal Every Time

### Option 1: Host on Vercel (Instant Web Link for Your Professor)
`vercel.json` is already configured so you can deploy directly to Vercel (just like a normal web app):
1. Push `d:\Panav.1\it pro` to a GitHub repo and import it in **Vercel** (or run `npx.cmd vercel` in the folder).
2. In Vercel **Project Settings -> Environment Variables**, add:
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_KEY`
3. Deploy — anyone (professor, iPhone, Android, laptop) can open your `https://...vercel.app` link directly and even tap **Add to Home Screen**.

### Option 2: Standalone Mobile App (No Expo Go / No Terminal Needed)
`eas.json` is configured for **EAS Build**:
- **Android APK (install directly on any Android phone):**
  ```powershell
  npm.cmd install -g eas-cli
  eas.cmd login
  eas.cmd build -p android --profile preview
  ```
- **iOS Build:** `eas.cmd build -p ios --profile preview` *(requires an Apple Developer account)*

## Connecting to Your OppHubb Flask Backend (Optional)

1. Start `opphubb/backend/app.py` bound to your network interface (`host='0.0.0.0'`, port `5000`).
2. In the app, go to the **Saved** tab -> **OppHubb Backend Connection** and enter:
   `http://<YOUR_PC_LAN_IP>:5000/api`
3. Tap **Save & Sync Backend**.
