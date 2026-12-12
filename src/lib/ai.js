import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const MAX_OUTPUT_TOKENS = 800;

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add GEMINI_API_KEY to .env.local.'
    );
  }
  return new GoogleGenAI({ apiKey });
}

function extractJsonObject(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    throw new Error('AI returned an empty response.');
  }
  const cleaned = rawText
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1 || end < start) {
    throw new Error('AI response did not contain a valid JSON object.');
  }
  return JSON.parse(cleaned.slice(start, end + 1));
}

export const SprayDecisionSchema = z.object({
  decision: z.enum(['GO', 'WAIT', 'NO_GO']),
  bestWindows: z.array(z.string().min(1)).min(1).max(4),
  driftRisk: z.string().min(2).max(240),
  washOffRisk: z.string().min(2).max(240),
  tankMixPlan: z.object({
    totalSprayVolumeLiters: z.number().nonnegative(),
    droneSortiesCount: z.number().int().min(1),
    chemicalMlPerTank: z.number().nonnegative(),
    waterLitersPerTank: z.number().nonnegative(),
  }),
  rotationWarning: z.string().max(320),
  englishSummary: z.string().min(10).max(500),
  urduSummary: z.string().min(5).max(500),
});

export const CropVisionSchema = z.object({
  issueName: z.string().min(2).max(120),
  confidence: z.number().min(0).max(1),
  severity: z.enum(['none', 'low', 'moderate', 'high', 'critical']),
  sprayStrategy: z.enum(['spot_spray', 'full_field', 'no_spray']),
  treatmentSteps: z.array(z.string().min(3)).min(1).max(5),
  urduAdvice: z.string().min(5).max(500),
});

/**
 * Computes deterministic baseline drone tank-mix numbers to anchor and verify AI output.
 */
export function computeTankMixBaseline({
  areaAcres,
  waterRatePerAcre,
  dosageMlPerAcre,
  droneTankLiters,
}) {
  const totalWaterLiters = Number((areaAcres * waterRatePerAcre).toFixed(1));
  const totalChemicalMl = Math.round(areaAcres * dosageMlPerAcre);
  const totalSprayVolumeLiters = Number(
    (totalWaterLiters + totalChemicalMl / 1000).toFixed(1)
  );
  const safeTank = Math.max(1, droneTankLiters);
  const droneSortiesCount = Math.max(1, Math.ceil(totalSprayVolumeLiters / safeTank));
  const chemicalMlPerTank = Math.round(totalChemicalMl / droneSortiesCount);
  const waterLitersPerTank = Number((totalWaterLiters / droneSortiesCount).toFixed(2));

  return {
    totalSprayVolumeLiters,
    droneSortiesCount,
    chemicalMlPerTank,
    waterLitersPerTank,
    totalChemicalMl,
    totalWaterLiters,
  };
}

/**
 * Generates a structured Pre-Flight Spray Decision using Google Gemini + Zod validation.
 */
export async function generateSprayDecision({
  field,
  chemicalName,
  activeIngredient,
  waterRatePerAcre,
  dosageMlPerAcre,
  targetIssue,
  forecastSlots,
  recentMissions,
}) {
  const ai = getAiClient();
  const model = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;

  const baseline = computeTankMixBaseline({
    areaAcres: field.areaAcres,
    waterRatePerAcre,
    dosageMlPerAcre,
    droneTankLiters: field.droneTankLiters,
  });

  const compactForecast = forecastSlots.slice(0, 12).map((s) => ({
    time: s.dtTxt,
    tempC: s.tempC,
    rh: s.humidity,
    windKmh: s.windSpeedKmh,
    gustKmh: s.windGustKmh,
    rainPct: s.rainProbPct,
    rainMm: s.rainMm3h,
    cond: s.description,
  }));

  const recentHistory = recentMissions.map((m) => ({
    date: new Date(m.createdAt).toISOString().slice(0, 10),
    chemical: m.chemicalName,
    activeIngredient: m.activeIngredient,
    decision: m.decision,
    status: m.status,
  }));

  const prompt = `You are an expert agricultural drone spraying safety advisor for Pakistani farms (SUA DroneSpray AI).
Analyze the field, chemical, recent spray history, and 48-hour forecast below, and return ONLY valid JSON matching the exact schema.

Rules:
- decision: "GO" if wind < 12 km/h, gusts < 16 km/h, rainProb < 20%, temp < 36°C in upcoming window; "WAIT" if near-term is marginal/windy/hot but a safe window opens within 48h; "NO_GO" if sustained high wind (>18 km/h) or high rain wash-off risk (>50%) dominates.
- Check recentMissions for repeated activeIngredient or chemical class. If the proposed activeIngredient matches any of the last 3 missions, write a clear resistance/mode-of-action rotation warning in rotationWarning; otherwise set rotationWarning to "".
- Use these exact tank-mix calculations: totalSprayVolumeLiters=${baseline.totalSprayVolumeLiters}, droneSortiesCount=${baseline.droneSortiesCount}, chemicalMlPerTank=${baseline.chemicalMlPerTank}, waterLitersPerTank=${baseline.waterLitersPerTank}.
- Keep englishSummary concise (2-3 operational sentences) and urduSummary in natural, clear Urdu script (اردو) for a Pakistani farmer/pilot.

Input Data:
Field: ${field.name} (${field.cropType}, ${field.growthStage}, ${field.areaAcres} acres, ${field.locationName}, Drone Tank: ${field.droneTankLiters}L)
Chemical: ${chemicalName} | Active Ingredient: ${activeIngredient} | Target: ${targetIssue}
Last 3 Missions on this Field: ${JSON.stringify(recentHistory)}
48h Forecast (3h slots): ${JSON.stringify(compactForecast)}

Return ONLY a raw JSON object with these exact keys:
{
  "decision": "GO" | "WAIT" | "NO_GO",
  "bestWindows": ["string"],
  "driftRisk": "string",
  "washOffRisk": "string",
  "tankMixPlan": {
    "totalSprayVolumeLiters": number,
    "droneSortiesCount": integer,
    "chemicalMlPerTank": number,
    "waterLitersPerTank": number
  },
  "rotationWarning": "string",
  "englishSummary": "string",
  "urduSummary": "string"
}`;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      temperature: 0.2,
    },
  });

  const parsed = extractJsonObject(response.text);
  const validated = SprayDecisionSchema.parse(parsed);

  // Enforce deterministic tank-mix precision so sorties & dilution math never drift
  return {
    ...validated,
    tankMixPlan: {
      ...baseline,
      totalSprayVolumeLiters: baseline.totalSprayVolumeLiters,
      droneSortiesCount: baseline.droneSortiesCount,
      chemicalMlPerTank: baseline.chemicalMlPerTank,
      waterLitersPerTank: baseline.waterLitersPerTank,
    },
  };
}

/**
 * Analyzes a crop leaf image with Gemini vision (GEMINI_MODEL / gemini-3.5-flash-lite) + strict Zod schema.
 */
export async function analyzeCropLeafImage({
  imageBuffer,
  mimeType,
  cropType,
  fieldName,
}) {
  const ai = getAiClient();
  const visionModel = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;

  const prompt = `You are an expert agronomist and agricultural drone vision diagnostician (SUA DroneSpray AI).
Inspect this crop leaf/canopy photo${cropType ? ` (reported crop: ${cropType})` : ''}${fieldName ? ` from field "${fieldName}"` : ''}.

Rules:
- Identify the primary plant disease, pest damage, nutrient deficiency, abiotic stress, or "Healthy Leaf / No Visible Stress".
- Be strictly honest with confidence (0.0 to 1.0). If the image is blurry, dark, distant, not a plant/leaf, or ambiguous, set confidence below 0.55.
- severity must be one of: "none", "low", "moderate", "high", "critical".
- sprayStrategy must be one of: "spot_spray", "full_field", "no_spray".
- Provide 2 to 4 actionable, concise drone/agronomic treatmentSteps (never fabricate illegal dosages; advise consulting local extension/label).
- Provide clear, natural Urdu advice (اردو) in urduAdvice.

Return ONLY valid JSON with these exact keys:
{
  "issueName": "string",
  "confidence": number,
  "severity": "none" | "low" | "moderate" | "high" | "critical",
  "sprayStrategy": "spot_spray" | "full_field" | "no_spray",
  "treatmentSteps": ["string"],
  "urduAdvice": "string"
}`;

  const response = await ai.models.generateContent({
    model: visionModel,
    contents: [
      {
        role: 'user',
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType,
              data: imageBuffer.toString('base64'),
            },
          },
        ],
      },
    ],
    config: {
      responseMimeType: 'application/json',
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      temperature: 0.2,
    },
  });

  const parsed = extractJsonObject(response.text);
  return CropVisionSchema.parse(parsed);
}
