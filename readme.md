# OOTD — Men's Outfit Recommender & Digital Wardrobe

A full-stack men's outfit inspiration feed, AI-assisted style planner, and digital wardrobe manager built with **Next.js 14 (App Router)**, **React 18**, **Vanilla CSS**, and **MongoDB / Mongoose**.

## Verified Technology Stack

| Layer | Technology |
|---|---|
| Framework | Next.js `14.2.35` (App Router, JavaScript) |
| UI & Icons | React `18.3.1`, Vanilla CSS (no Tailwind), `lucide-react` `0.344.0` |
| Database / ODM | MongoDB via Mongoose `8.24.2` |
| Authentication & Security | Built-in Node.js `crypto` — OWASP `scrypt` password hashing (`N=65536, r=8, p=2`, 64 MiB memory), SHA-256 hashed opaque session cookies (`HttpOnly`, `SameSite=Lax`, `Secure` in production), same-origin CSRF validation, centralized input validation, per-IP/global rate limiting, and HTTP security headers |
| External APIs (Server-Side) | Unsplash Search Photos API (`UNSPLASH_ACCESS_KEY`), Open-Meteo Geocoding & Forecast API, Brevo Transactional Email HTTPS API (`BREVO_API_KEY`, `BREVO_SENDER_EMAIL`, `APP_URL`), Google Gemini REST API (`gemini-2.5-flash` / `gemini-2.0-flash` via `x-goog-api-key` header) |
| Deterministic Fallback | Rule-based color-theory, proportion, and wardrobe engine (`lib/ai/fallbackEngine.js`) used when `GEMINI_API_KEY` is not set |
| Tests | Node.js built-in test runner (`node --test tests/security.test.mjs`) |
| Hosting Target | Vercel (`s51-jaswant-capstone-ootd`) |

*(Note: A legacy Vite + React Router sub-app under `client/` and legacy CommonJS files `Server.js`, `db.js`, `schema.js` remain in the repository from an earlier milestone and are not used by the active Next.js app.)*

## Implemented Features

1. **Outfit Inspiration Feed & Explore (`/`, `/explore`)**
   - Pinterest-style masonry grid populated from the Unsplash API server-side, with fallback to MongoDB `Outfit` documents and `lib/mockOutfits.js`.
   - Occasion and season filtering, including URL query-param support (`/explore?occasion=Office`, etc.).
   - Toggleable **AI Vibe** semantic search converting natural-language queries into structured intent and Unsplash search queries.

2. **AI Style Architect (`/style-quiz`)**
   - Generates 3 outfit blueprints tailored to occasion, skin tone, body build, height, aesthetic vibe, budget, and live Open-Meteo city weather.
   - Pairs recommendations with live Unsplash fashion photography.

3. **Vision Outfit Rater & Stylist Chat (`/ai-stylist`)**
   - Upload an outfit photo (JPEG/PNG/WebP, max 4 MB) or try a sample look for structured scoring, color palette extraction, and upgrade suggestions.
   - Conversational stylist chat grounded in user profile (and persisted Digital Closet items when signed in).

4. **Digital Closet & Wardrobe Gap Analyzer (`/wardrobe`)**
   - Authenticated MongoDB-backed wardrobe CRUD strictly scoped to the signed-in user (`GET/POST/DELETE /api/wardrobe`).
   - AI auto-tagging from text or photo (`POST /api/ai/auto-tag`) and owned-closet mix-and-match gap analysis (`POST /api/ai/wardrobe-architect`).
   - Guest preview mode uses local starter items without modifying the database.

5. **Account Auth & Reset Flows (`/login`, `/signup`, `/forgot-password`, `/reset-password`)**
   - Real server-backed registration, login, session persistence (`/api/auth/me`), and logout revocation (`/api/auth/logout`).
   - Legacy plaintext passwords are automatically invalidated (`403 PASSWORD_RESET_REQUIRED`) without deleting user records.
   - Password reset tokens are stored strictly as SHA-256 hashes (15-minute expiry, single-use, revokes existing sessions).

6. **Publishing & Legal Pages**
   - Authenticated pin publishing (`POST /api/outfits`), persistent like/save toggles (`POST /api/outfits/[id]`), owner-only pin deletion (`DELETE /api/outfits/[id]`).
   - Informational pages: `/about`, `/privacy`, `/terms`.

## API Routes

### Public (with validation, CSRF checks, and quota/rate limiting)
- `GET /api/outfits` — Feed & search (Unsplash -> DB -> mock fallback)
- `GET /api/outfits/[id]` — Single outfit lookup
- `POST /api/ai/style-recommend` — Weather-aware outfit planner
- `POST /api/ai/analyze-outfit` — Vision outfit critique (4 MB, JPEG/PNG/WebP limit)
- `POST /api/ai/semantic-search` — Natural-language intent parser
- `POST /api/ai/chat` — Stylist chat (loads private closet only when authenticated)

### Authentication
- `POST /api/auth/register` — Create account (salted `scrypt` hash + `HttpOnly` session)
- `POST /api/auth/login` — Authenticate (rate-limited, fails closed on missing DB)
- `POST /api/auth/logout` — Revoke session & clear cookie
- `GET /api/auth/me` — Current session status (`force-dynamic`)
- `POST /api/auth/request-reset` — Generate hashed reset token (no enumeration, no token leaked)
- `POST /api/auth/reset-password` — Consume single-use token, update hash, revoke all sessions

### Protected (requires valid session cookie + same-origin CSRF check + user ownership)
- `GET / POST / DELETE /api/wardrobe` — User-scoped Digital Closet CRUD
- `POST /api/outfits` — Create outfit pin (owner forced server-side)
- `POST /api/outfits/[id]` — Toggle `like` / `save`
- `DELETE /api/outfits/[id]` — Delete own outfit pin (`403` for non-owners)
- `POST /api/ai/auto-tag` — Garment auto-tagging
- `POST /api/ai/wardrobe-architect` — Owned-closet analysis & gap report

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and fill in your rotated server-side credentials:
   ```env
   DataBase_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<database>?retryWrites=true&w=majority
   UNSPLASH_ACCESS_KEY=your_unsplash_access_key_here
   BREVO_API_KEY=your_brevo_api_key_here
   BREVO_SENDER_EMAIL=verified-sender@yourdomain.com
   BREVO_SENDER_NAME=OOTD
   APP_URL=http://localhost:3000 # use https://your-domain.vercel.app in production
   GEMINI_API_KEY=your_google_gemini_api_key_here # optional
   ```
   Never commit `.env`, never use `NEXT_PUBLIC_` for API secrets, and never include `UNSPLASH_SECRET_KEY`.
3. Optional bulk invalidation for legacy plaintext passwords (dry-run by default):
   ```bash
   node scripts/invalidate-plaintext-passwords.mjs
   # Only after reviewing dry-run counts and approving updates:
   node scripts/invalidate-plaintext-passwords.mjs --apply
   ```
4. Run checks, dev server, or production build:
   ```bash
   npm test
   npm run dev
   npm run build
   ```

## Verified Deployment & Test Results (2026-12-30)

- **Live URL:** `https://s51-jaswant-capstone-ootd.vercel.app` (Vercel deployment `dpl_ENYo3iy4d4cZc73adTc9Vi8ieawh`, zero `.env` files in deployment source tree via `.vercelignore`).
- **`npm test`** (`node --test tests/security.test.mjs`): **9/9 passed** — OWASP `scrypt$65536$8$2$` hashing & constant-time verification, legacy plaintext/sentinel rejection, CSRF same-origin rules, opaque SHA-256 tokens, input validators & mass-assignment stripping, rate limits & public AI quotas, Brevo HTTPS email adapter (HTTPS `APP_URL`, HTML escaping, `api-key` header, safe failure handling), static secret/password-logging regression scans, and preset asset/route existence.
- **`npm run build`**: **Passed (`exit 0`)** — 28/28 static pages and 15 dynamic API routes compiled cleanly (zero warnings/errors on Vercel; local OneDrive build shows a pre-existing non-fatal `patch-incorrect-lockfile.js` warning).
- **Live local HTTP security smoke tests (no-DB mode)**: **32/32 passed** (security headers, 9 pages `200`, 9 `/assets/*` images `200`, 8 private APIs `401`, validation `400`, logout `200`, login rate limit `429`) + **12/12 passed** (CSRF `403`, public AI anonymous quota `5` allowed -> `6th` `429`).
- **Disposable MongoDB E2E integration tests**: **14/14 passed** (isolated `ootd_disposable_*` DB, dropped/cleaned afterward) — registration, OWASP `scrypt`, `HttpOnly; SameSite=Lax` cookie, SHA-256 session hash, duplicate `409`, `/api/auth/me`, login (`401`/`200`), CSRF (`403`), wardrobe/outfit user scoping & IDOR protection, legacy plaintext invalidation without data loss, reset-token lifecycle, logout revocation, and AI quota (`429`).
- **Live Brevo email delivery + isolated recovery test**: **Passed** (`sent=true`, `hasMessageId=true`, expiry/wrong/reused token rejected `400`, prior session revoked).
- **Live production smoke tests (`https://s51-jaswant-capstone-ootd.vercel.app`)**: **13/13 passed** — homepage & 4 security headers, 11/11 pages `200`, 9/9 `/assets/*` images `200`, live Unsplash feed (`30` pins), private routes `401` & CSRF `403`, disposable signup (`Secure; HttpOnly; SameSite=Lax`), `/api/auth/me`, logout/login, password-reset request (`200`, no token leak), wardrobe CRUD + auto-tag + wardrobe-architect, outfit create + like toggle + owner `DELETE`, and all 4 public AI endpoints (disposable smoke user & records deleted afterward).

### Known Limitations
- **Distributed rate limiting:** Built-in rate limiting is in-memory per serverless instance; add Upstash Redis or Vercel WAF rate limits for strict multi-instance enforcement at scale.
- **Optional live Gemini AI:** `GEMINI_API_KEY` is optional and unset in Production; AI endpoints fall back deterministically to `lib/ai/fallbackEngine.js` when unset.
- **Legacy password account:** Read-only audit found `1/1` legacy plaintext password record (preserved intact). It is blocked and auto-invalidated on first login (`403 PASSWORD_RESET_REQUIRED`) and recoverable via Brevo password reset.
- **Git history & legacy files:** Older commits on `kalviumcommunity/S51_Jaswant_Capstone_OOTD` retain historical (rotated) `.env` and `node_modules/` blobs (no history rewrite or force-push performed). Legacy `client/`, `Server.js`, `db.js`, and `schema.js` remain excluded from Vercel deployments via `.vercelignore`.
