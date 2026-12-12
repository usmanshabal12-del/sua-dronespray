# SUA — DroneSpray AI — System Design & Architecture

## 1. High-Level Architecture

SUA — DroneSpray AI is a full-stack Next.js 14 App Router application (JavaScript + Tailwind CSS) backed by MongoDB Atlas, OpenWeatherMap, Cloudinary, and Google Gemini (`@google/genai`).

```mermaid
flowchart LR
  Client["Next.js Client UI\n(360px Mobile & Desktop\nHTML5 Canvas Compressor\nRecharts Analytics)"]
  API["Next.js Route Handlers\n(/api/*)\nJWT Cookie Auth (jose)\nDaily 15-Call Rate Limiter"]
  DB[("MongoDB Atlas\nUser | Field (+60m Weather Cache)\nSprayMission | CropScan")]
  OWM["OpenWeatherMap API\n48h Forecast (16x3h)"]
  CLD["Cloudinary CDN\nLeaf Scan Storage"]
  GEM["Google Gemini (@google/genai)\nStructured JSON + Zod\nmaxOutputTokens: 800"]

  Client <--> API
  API <--> DB
  API --> OWM
  API --> CLD
  API --> GEM
```

### Core Isolation & Safety Principles
1. **Isolated AI Layer (`src/lib/ai.js`):** All `@google/genai` calls, prompts, `maxOutputTokens: 800`, and strict `zod` response schemas (`SprayDecisionSchema`, `CropVisionSchema`) live exclusively in `src/lib/ai.js`.
2. **Serverless DB Connection Caching (`src/lib/db.js`):** Caches the Mongoose connection promise on `global._suaMongooseCache` to prevent connection exhaustion across hot reloads and serverless invocations.
3. **Strict Multi-Tenant Ownership (`src/lib/auth.js`):** Every protected API route decodes and verifies the `httpOnly` `sua_token` JWT cookie (`HS256` via `jose`) and scopes **every** MongoDB read, update, and delete filter by `{ userId: authUser.userId }`.
4. **Daily AI Rate Limiting (`src/lib/rateLimit.js`):** Before invoking Gemini on `/api/spray` or `/api/scan`, the backend counts non-seeded documents created since `00:00 UTC` across `SprayMission` and `CropScan` for `userId` and rejects requests with `HTTP 429` once the combined cap of **15 calls/day** is reached.

---

## 2. Database Schema (Mongoose / MongoDB Atlas)

### `User` (`src/models/User.js`)
| Field | Type | Notes |
| --- | --- | --- |
| `name` | String | Required, operator name |
| `email` | String | Required, unique, lowercase, indexed |
| `passwordHash` | String | `bcryptjs` hash (12 salt rounds) |
| `farmName` | String | Farm or drone unit display name |

### `Field` (`src/models/Field.js`)
| Field | Type | Notes |
| --- | --- | --- |
| `userId` | ObjectId (ref `User`) | Required, indexed |
| `name` | String | Field/block name |
| `cropType` | String | Wheat, Cotton, Rice, Maize, etc. |
| `growthStage` | String | Crop phenology stage |
| `areaAcres` | Number | Field size in acres |
| `locationName` | String | City/region label |
| `coordinates` | `{ lat, lon }` | GPS coordinates for weather lookup |
| `droneTankLiters` | Number | Drone spray tank volume (L) |
| `droneModel` | String | Drone platform name |
| `weatherCache` | `{ fetchedAt, locationLabel, slots[] }` | 60-minute cached 48-hour OpenWeatherMap forecast |

### `SprayMission` (`src/models/SprayMission.js`)
| Field | Type | Notes |
| --- | --- | --- |
| `userId` | ObjectId (ref `User`) | Required, indexed |
| `fieldId` | ObjectId (ref `Field`) | Required, indexed |
| `chemicalName`, `activeIngredient` | String | Used for tank-mix & resistance rotation check |
| `waterRatePerAcre`, `dosageMlPerAcre` | Number | Dilution parameters |
| `weatherSnapshot` | Object | Wind km/h, gust km/h, rain %, temp °C, RH %, `cached` flag |
| `decision` | Enum | `GO` \| `WAIT` \| `NO_GO` |
| `bestWindows` | String[] | Recommended calm windows in next 48h |
| `driftRisk`, `washOffRisk` | String | AI safety explanations |
| `tankMixPlan` | Object | `totalSprayVolumeLiters`, `droneSortiesCount`, `chemicalMlPerTank`, `waterLitersPerTank` |
| `rotationWarning` | String | Resistance warning if active ingredient repeats last 3 missions |
| `englishSummary`, `urduSummary` | String | Bilingual operational summaries |
| `status` | Enum | `planned` \| `completed` \| `cancelled` |
| `isSeeded` | Boolean | Distinguishes demo seed records from live daily AI usage |

### `CropScan` (`src/models/CropScan.js`)
| Field | Type | Notes |
| --- | --- | --- |
| `userId` | ObjectId (ref `User`) | Required, indexed |
| `fieldId` | ObjectId (ref `Field`) | Optional linked field |
| `imageUrl`, `cloudinaryPublicId` | String | Cloudinary secure URL & public asset ID |
| `issueName` | String | Diagnosed disease, pest, deficiency, or healthy status |
| `confidence` | Number (0–1) | Values `< 0.60` trigger retake prompt in UI |
| `severity` | Enum | `none` \| `low` \| `moderate` \| `high` \| `critical` |
| `sprayStrategy` | Enum | `spot_spray` \| `full_field` \| `no_spray` |
| `treatmentSteps` | String[] | Actionable drone & agronomic steps |
| `urduAdvice` | String | Urdu script farmer guidance |
| `wasAccurate` | Boolean \| null | Operator accuracy feedback |

---

## 3. Level-3 AI Pipelines

### Pipeline A: Pre-Flight Spray Decision Maker (`POST /api/spray`)
1. Authenticate JWT (`getAuthUser`) and check daily AI usage (`< 15`).
2. Load `Field` scoped to `{ _id: fieldId, userId }`.
3. Call `getFieldForecast48h(field)` (`src/lib/weather.js`): returns cached 16-slot (48h) OpenWeatherMap forecast if `fetchedAt` is `< 60 minutes` old; otherwise fetches fresh data and saves back onto `field.weatherCache`.
4. Query the last 3 `SprayMission` records on that field to detect repeated active ingredients / pesticide resistance risk.
5. Compute deterministic baseline tank-mix figures (`computeTankMixBaseline`) and invoke Gemini (`GEMINI_MODEL`, `maxOutputTokens: 800`, `responseMimeType: 'application/json'`).
6. Validate response against `SprayDecisionSchema` (`zod`), enforce deterministic tank-mix precision, apply server-side resistance safeguard, persist `SprayMission`, and return result.

### Pipeline B: Crop Stress Vision Scanner (`POST /api/scan`)
1. **Client-Side Compression:** Browser resizes photo via HTML5 Canvas (`maxWidth: 1024px`) and iteratively adjusts JPEG quality until payload `<= 250KB`.
2. **Server Validation:** Verifies MIME type (`image/jpeg`, `image/png`, `image/webp`) and strict size `< 2MB`, plus daily AI cap (`< 15`).
3. **Parallel Cloud + Vision Execution:** Uploads image to Cloudinary (`src/lib/cloudinary.js`) and analyzes inline image bytes with `gemini-3.5-flash-lite` (`maxOutputTokens: 800`).
4. **Validation & Safety Gate:** Validates JSON with `CropVisionSchema` (`zod`), saves `CropScan`, and flags `lowConfidence: confidence < 0.60` so the UI prompts the user to retake a closer, well-lit photo.

---

## 4. API Routes Reference

| Method & Path | Auth | Description |
| --- | --- | --- |
| `POST /api/auth/register` | Public | Register operator, hash password, set `sua_token` cookie |
| `POST /api/auth/login` | Public | Verify credentials, set `sua_token` cookie |
| `POST /api/auth/logout` | Public | Clear `sua_token` cookie |
| `GET /api/auth/me` | Required | Return authenticated user profile & daily AI quota |
| `GET /api/fields` | Required | List all fields owned by user |
| `POST /api/fields` | Required | Create a new farm field |
| `GET/PUT/PATCH/DELETE /api/fields/[id]` | Required | Read, update (clears weather cache on GPS change), or delete owned field |
| `GET /api/spray` | Required | Paginated, searchable, filterable Spray Missions |
| `POST /api/spray` | Required | Run 48h Weather + Resistance + Gemini Pre-Flight Spray Decision |
| `PATCH/DELETE /api/spray/[id]` | Required | Mark mission `completed` / `cancelled` / `planned`, or delete |
| `GET /api/scan` | Required | Paginated, searchable, filterable Crop Scans |
| `POST /api/scan` | Required | Validate image, upload to Cloudinary, run Gemini 3.5 Flash Lite Vision |
| `PATCH /api/scan/[id]/feedback` | Required | Record Yes/No accuracy feedback (`wasAccurate`) |
| `GET /api/stats` | Required | Dashboard KPIs, 7-day Recharts data, decision & stress breakdowns |
| `GET/POST /api/seed` | Public | Idempotently seeds demo account (`evaluator@sua.pk` / `Test1234!`) with 3 fields, 4 missions, and 3 crop scans |
