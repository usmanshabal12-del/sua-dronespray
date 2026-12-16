# SUA — DroneSpray AI

**SUA — DroneSpray AI** is an installable, bilingual (**English** and **اردو / Urdu RTL**) precision agriculture Progressive Web Application (PWA) built with **Next.js (App Router, JavaScript, Tailwind CSS, Framer Motion)**, **MongoDB Atlas**, **OpenWeatherMap**, **Cloudinary**, **Google OAuth 2.0**, and **Google Gemini (`@google/genai`)**. It helps agricultural drone operators and farmers make drift-free pre-flight spray decisions, calculate exact tank mixes and sorties, prevent pesticide resistance, diagnose crop stress from leaf photos, and book certified drone sorties.

---

## Live Links & Submission Assets

- **Live Deployed App:** [https://sua-dronespray.vercel.app](https://sua-dronespray.vercel.app)
- **Narrated Video Walkthrough & Submission Folder:** [Google Drive Archive (`SUA-DroneSpray-Demo.mp4` & Report)](https://drive.google.com/drive/folders/1kICs14hm-SvTRQVRrxYFeEfXsKpxOMwO?usp=sharing)

---

## Author & Course Details

- **Student Name:** Muhammad Usman
- **SAP ID:** `70177852`
- **Program:** BS Robotics & Artificial Intelligence (BSRAI — Section A)
- **Department:** Department of Intelligent Systems, The University of Lahore

---

## Key Features

- **5-Section Animated Showcase & Bilingual EN / اردو RTL UI:** Responsive landing showcase powered by Framer Motion with full right-to-left (RTL) Nastaliq Urdu support and high-contrast, field-readable telemetry (`tabular-nums`).
- **Installable Offline-Capable PWA:** Network-first service worker (`sw.js`) with automatic client cache updates (`skipWaiting` / `clients.claim`) for seamless mobile installation on iOS and Android.
- **Dual Authentication (Custom JWT + Google OAuth 2.0):** `bcryptjs` password hashing + `jose` HS256 JWT stored in an `httpOnly` cookie (`sua_token`) alongside Google OAuth 2.0 sign-in and role-based Farmer/Admin access.
- **Fields & Drone Fleet CRUD (`/fields`):** Manage farm blocks, crops, growth stages, acreage, GPS coordinates (with one-click Pakistan city presets), and drone tank capacities.
- **Pre-Flight Spray Decision Maker (`/spray-planner`):**
  - Fetches 48-hour forecast from OpenWeatherMap and caches it on the MongoDB `Field` document for **60 minutes**.
  - Inspects the field's last 3 `SprayMission` records to trigger pesticide resistance / active-ingredient rotation warnings.
  - Evaluates wind speed, gusts, precipitation probability, and temperature to return `GO` / `WAIT` / `NO_GO`, optimal windows, drift/wash-off risks, exact tank-mix sorties, and bilingual **English / اردو** summaries.
- **Crop Stress Vision Scanner (`/crop-scanner`):**
  - Client-side **HTML5 Canvas compression** before upload; strict server MIME type and size validation.
  - Uploads images to **Cloudinary** and runs **Google Gemini multimodal vision + `zod` schema** diagnostics (`issueName`, `confidence`, `severity`, `sprayStrategy`, `treatmentSteps`, `urduAdvice`).
  - Automatic low-confidence prompt when `confidence < 0.60`, plus Yes/No accuracy feedback (`wasAccurate`).
- **On-Demand Drone Spray Booking & Admin Dispatch:** Schedule certified drone spray sorties directly from validated spray plans with end-to-end admin approval and audit logs.
- **Per-User Daily AI Rate Limit:** Strictly enforces **15 combined AI calls/day** (Spray Plans + Crop Scans) counted directly from MongoDB.
- **Operations Dashboard (`/dashboard`):** KPI cards (Total Acres Covered, Drone Sorties Logged, Bad-Weather Sprays Avoided, Total Scans) and interactive **Recharts** visualizations.
- **Mission & Scan History (`/history`):** Paginated, searchable, filterable history with one-click mission status updates (`completed` / `cancelled`).
- **Instant Evaluator Demo Seed (`/api/seed`):** Seeds `evaluator@sua.pk` / `Test1234!` with Punjab fields, spray missions, and crop scans.

---

## Application Screenshots

| Landing Showcase (English) | Bilingual Nastaliq Urdu RTL |
| :---: | :---: |
| ![Landing Showcase](submission-assets/screenshots/01-landing.png) | ![Urdu RTL Interface](submission-assets/screenshots/02-urdu-rtl.png) |

| Operations Dashboard | Pre-Flight Spray Planner (`GO / WAIT / NO-GO`) |
| :---: | :---: |
| ![Operations Dashboard](submission-assets/screenshots/03-dashboard.png) | ![Spray Planner](submission-assets/screenshots/04-spray-planner.png) |

| Crop Stress Vision Scanner (Gemini AI + Urdu NLG) | On-Demand Drone Spray Booking |
| :---: | :---: |
| ![Vision Scanner](submission-assets/screenshots/05-vision-scanner.png) | ![Drone Spray Booking](submission-assets/screenshots/06-booking.png) |

---

## Setup Instructions

### 1. Prerequisites
- Node.js 18+ (LTS recommended)
- MongoDB Atlas cluster (`MONGODB_URI`)
- Google Gemini API key (`GEMINI_API_KEY`)
- OpenWeatherMap API key (`OPENWEATHER_API_KEY`)
- Cloudinary account (`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`)
- Google Cloud OAuth 2.0 credentials (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`)

### 2. Environment Configuration
Copy `.env.example` to `.env.local` and fill in your credentials (never commit `.env.local` — `.env*` is excluded in `.gitignore`):

```bash
cp .env.example .env.local
