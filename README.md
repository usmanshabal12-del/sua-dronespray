# SUA — DroneSpray AI

**SUA — DroneSpray AI** is a full-stack precision agriculture platform built with **Next.js (App Router, JavaScript, Tailwind CSS)**, **MongoDB Atlas**, **OpenWeatherMap**, **Cloudinary**, and **Google Gemini (`@google/genai`)**. It helps agricultural drone operators make drift-free pre-flight spray decisions, calculate exact tank mixes and sorties, prevent pesticide resistance, and diagnose crop stress from leaf photos in both **English** and **اردو (Urdu)**.

---

## Key Features

- **Field-Ready UI (360px Mobile to Desktop):** High-contrast sun-readable design anchored in forest green (`#15803D`), deep slate (`#0F172A`), and crisp white (`#FFFFFF`) cards with `tabular-nums` telemetry, loading skeletons, clear empty states, and an agricultural advisory disclaimer.
- **Secure Custom Authentication:** `bcryptjs` password hashing + `jose` HS256 JWT stored in an `httpOnly` cookie (`sua_token`) with strict per-user `userId` ownership enforced on every database query.
- **Fields & Drone Fleet CRUD (`/fields`):** Manage farm blocks, crops, growth stages, acreage, GPS coordinates (with one-click Pakistan city presets), and drone tank capacities.
- **Pre-Flight Spray Decision Maker (`/spray-planner`):**
  - Fetches 48-hour forecast from OpenWeatherMap and caches it on the MongoDB `Field` document for **60 minutes**.
  - Inspects the field's last 3 `SprayMission` records to trigger pesticide resistance / active-ingredient rotation warnings.
  - Calls Google Gemini (`maxOutputTokens: 800`, strict `zod` schema validation) to return `GO` / `WAIT` / `NO_GO`, optimal windows, drift/wash-off risks, exact tank-mix sorties, and bilingual **English / اردو** summaries.
- **Crop Stress Vision Scanner (`/crop-scanner`):**
  - Client-side **HTML5 Canvas compression** (max width `1024px`, JPEG `<= 250KB`) before upload; strict server MIME type and `< 2MB` validation.
  - Uploads images to **Cloudinary** and runs **`gemini-3.5-flash-lite` vision + `zod` schema** diagnostics (`issueName`, `confidence`, `severity`, `sprayStrategy`, `treatmentSteps`, `urduAdvice`).
  - Automatic low-confidence prompt when `confidence < 0.60`, plus Yes/No accuracy feedback (`wasAccurate`).
- **Per-User Daily AI Rate Limit:** Strictly enforces **15 combined AI calls/day** (Spray Plans + Crop Scans) counted directly from MongoDB.
- **Operations Dashboard (`/dashboard`):** KPI cards (Total Acres Covered, Drone Sorties Logged, Bad-Weather Sprays Avoided, Total Scans) and interactive **Recharts** visualizations.
- **Mission & Scan History (`/history`):** Paginated, searchable, filterable history with one-click mission status updates (`completed` / `cancelled`).
- **Instant Evaluator Demo Seed (`/api/seed`):** Seeds `evaluator@sua.pk` / `Test1234!` with 3 Punjab fields, 4 spray missions, and 3 crop scans.

---

## Setup Instructions

### 1. Prerequisites
- Node.js 18+ (LTS recommended)
- MongoDB Atlas cluster (`MONGODB_URI`)
- Google Gemini API key (`GEMINI_API_KEY`)
- OpenWeatherMap API key (`OPENWEATHER_API_KEY`)
- Cloudinary account (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`)

### 2. Environment Configuration
Copy `.env.example` to `.env.local` and fill in your credentials (never commit `.env.local` — `.env*` is excluded in `.gitignore`):

```bash
cp .env.example .env.local
```

Required variables (see `.env.example`):

| Variable | Description |
| --- | --- |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Random secret (minimum 16+ characters) used to sign `sua_token` JWTs |
| `GEMINI_API_KEY` | Google AI Studio / Gemini API key |
| `GEMINI_MODEL` | Gemini model ID (default: `gemini-3.5-flash-lite`) |
| `OPENWEATHER_API_KEY` | OpenWeatherMap 5-day/3-hour forecast API key |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |

### 3. Install & Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 4. Instant Demo Testing
Click **Launch Instant Demo** on the Landing Page (or call `POST /api/seed` and sign in at `/login` with):
- **Email:** `evaluator@sua.pk`
- **Password:** `Test1234!`

---

## Documentation

See [`docs/DESIGN.md`](docs/DESIGN.md) for full architecture diagrams, Mongoose schemas, AI pipeline validation contracts, and REST API documentation.

> **Agricultural Advisory Disclaimer:** SUA — DroneSpray AI provides AI-assisted guidance for informational support only. Always verify registered pesticide labels, live on-field wind gusts, and local aviation regulations before operating spray drones.
