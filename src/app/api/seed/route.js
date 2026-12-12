import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { connectDB } from '@/lib/db';
import { getAuthUser, ADMIN_EMAIL, resolveUserRole } from '@/lib/auth';
import User from '@/models/User';
import Field from '@/models/Field';
import SprayMission from '@/models/SprayMission';
import CropScan from '@/models/CropScan';

export const dynamic = 'force-dynamic';

async function authorizeAdminSeed() {
  const authUser = await getAuthUser();
  if (!authUser) {
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    );
  }
  const email = String(authUser.email || '').trim().toLowerCase();
  const role = resolveUserRole(email, authUser.role);
  if (email !== ADMIN_EMAIL || role !== 'admin') {
    return NextResponse.json(
      { error: 'Admin access required to run seed endpoint' },
      { status: 403 }
    );
  }
  return null;
}

async function seedDemoData() {
  await connectDB();

  const demoEmail = 'evaluator@sua.pk';
  const passwordHash = await bcrypt.hash('Test1234!', 12);

  let user = await User.findOne({ email: demoEmail });
  if (!user) {
    user = await User.create({
      name: 'Tariq Mahmood (Evaluator)',
      email: demoEmail,
      passwordHash,
      farmName: 'Indus Precision Farms — Punjab',
    });
  } else {
    user.passwordHash = passwordHash;
    await user.save();
  }

  // Clean existing seeded/demo records for evaluator account so seed is cleanly idempotent
  await Promise.all([
    Field.deleteMany({ userId: user._id }),
    SprayMission.deleteMany({ userId: user._id }),
    CropScan.deleteMany({ userId: user._id }),
  ]);

  const fields = await Field.insertMany([
    {
      userId: user._id,
      name: 'Sector B-4 Wheat Block',
      cropType: 'Wheat',
      growthStage: 'Stem Elongation / Booting',
      areaAcres: 42,
      locationName: 'Multan, Punjab',
      coordinates: { lat: 30.1575, lon: 71.5249 },
      droneTankLiters: 40,
      droneModel: 'DJI Agras T40',
    },
    {
      userId: user._id,
      name: 'Canal East Cotton Plot',
      cropType: 'Cotton',
      growthStage: 'Flowering / Heading',
      areaAcres: 55,
      locationName: 'Bahawalpur, Punjab',
      coordinates: { lat: 29.3956, lon: 71.6836 },
      droneTankLiters: 30,
      droneModel: 'DJI Agras T30',
    },
    {
      userId: user._id,
      name: 'Chak 214 Maize Belt',
      cropType: 'Maize (Corn)',
      growthStage: 'Vegetative / Tillering',
      areaAcres: 28,
      locationName: 'Faisalabad, Punjab',
      coordinates: { lat: 31.4504, lon: 73.135 },
      droneTankLiters: 16,
      droneModel: 'XAG P40',
    },
  ]);

  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  const missions = await SprayMission.insertMany([
    {
      userId: user._id,
      fieldId: fields[0]._id,
      fieldName: fields[0].name,
      cropType: fields[0].cropType,
      areaAcres: fields[0].areaAcres,
      droneTankLiters: fields[0].droneTankLiters,
      chemicalName: 'Azoxystrobin + Tebuconazole (Fungicide)',
      activeIngredient: 'Triazole + Strobilurin',
      waterRatePerAcre: 5,
      dosageMlPerAcre: 250,
      targetIssue: 'Early leaf rust lesions (Puccinia triticina)',
      weatherSnapshot: {
        windSpeedKmh: 7.4,
        windGustKmh: 11.2,
        rainProbPct: 5,
        tempC: 24.2,
        humidity: 52,
        description: 'clear sky',
        cached: false,
      },
      decision: 'GO',
      bestWindows: ['Today 06:30 – 10:15 PKT', 'Tomorrow 06:00 – 09:30 PKT'],
      driftRisk: 'Low — steady 7.4 km/h laminar breeze well under 15 km/h drone drift threshold.',
      washOffRisk: 'Minimal — 5% rain probability over the next 12 hours ensures full leaf absorption.',
      tankMixPlan: {
        totalSprayVolumeLiters: 220.5,
        droneSortiesCount: 6,
        chemicalMlPerTank: 1750,
        waterLitersPerTank: 35.0,
        totalChemicalMl: 10500,
        totalWaterLiters: 210,
      },
      rotationWarning: '',
      englishSummary:
        'Optimal early-morning spray window with low drift and zero wash-off risk. Execute 6 sorties at 2.5m canopy height with medium-fine 180 µm nozzles for full wheat leaf rust coverage.',
      urduSummary:
        'صبح سویرے اسپرے کے لیے موسم بالکل محفوظ ہے۔ ہوا کم ہے اور بارش کا خطرہ نہیں۔ 40 لیٹر ٹینک کے ساتھ 6 پروازوں میں گندم کی فصل پر یکساں اسپرے مکمل کریں۔',
      status: 'completed',
      isSeeded: true,
      createdAt: new Date(now - 0.5 * dayMs),
    },
    {
      userId: user._id,
      fieldId: fields[2]._id,
      fieldName: fields[2].name,
      cropType: fields[2].cropType,
      areaAcres: fields[2].areaAcres,
      droneTankLiters: fields[2].droneTankLiters,
      chemicalName: 'Emamectin Benzoate 1.9% EC (Insecticide)',
      activeIngredient: 'Emamectin Benzoate (Avermectin)',
      waterRatePerAcre: 5,
      dosageMlPerAcre: 200,
      targetIssue: 'Fall armyworm whorl feeding',
      weatherSnapshot: {
        windSpeedKmh: 19.8,
        windGustKmh: 27.4,
        rainProbPct: 68,
        tempC: 31.5,
        humidity: 74,
        description: 'moderate rain & gusty winds',
        cached: false,
      },
      decision: 'NO_GO',
      bestWindows: ['Tomorrow 06:00 – 08:30 PKT (after rain front clears)'],
      driftRisk: 'High — 19.8 km/h sustained winds with 27.4 km/h gusts will cause severe off-target spray drift.',
      washOffRisk: 'High — 68% rainfall risk within 3 hours will wash off insecticide before uptake.',
      tankMixPlan: {
        totalSprayVolumeLiters: 145.6,
        droneSortiesCount: 10,
        chemicalMlPerTank: 560,
        waterLitersPerTank: 14.0,
        totalChemicalMl: 5600,
        totalWaterLiters: 140,
      },
      rotationWarning: '',
      englishSummary:
        'Flight locked due to high wind gusts (27.4 km/h) and imminent rain wash-off risk. Postpone spraying until tomorrow dawn to protect chemical investment and neighboring crops.',
      urduSummary:
        'تیز ہوا کے جھونکوں اور بارش کے زیادہ امکان کی وجہ سے آج اسپرے ہرگز نہ کریں۔ کل صبح موسم صاف ہونے پر اسپرے کریں تاکہ دوا ضائع نہ ہو۔',
      status: 'cancelled',
      isSeeded: true,
      createdAt: new Date(now - 2 * dayMs),
    },
    {
      userId: user._id,
      fieldId: fields[1]._id,
      fieldName: fields[1].name,
      cropType: fields[1].cropType,
      areaAcres: fields[1].areaAcres,
      droneTankLiters: fields[1].droneTankLiters,
      chemicalName: 'Imidacloprid 20% SL (Insecticide)',
      activeIngredient: 'Imidacloprid (Neonicotinoid)',
      waterRatePerAcre: 5,
      dosageMlPerAcre: 150,
      targetIssue: 'Whitefly & jassid sucking pest suppression',
      weatherSnapshot: {
        windSpeedKmh: 13.6,
        windGustKmh: 17.8,
        rainProbPct: 12,
        tempC: 35.8,
        humidity: 34,
        description: 'hot dry afternoon breeze',
        cached: true,
      },
      decision: 'WAIT',
      bestWindows: ['Today 17:30 – 19:00 PKT', 'Tomorrow 05:45 – 08:45 PKT'],
      driftRisk: 'Moderate — afternoon thermal gusts (17.8 km/h) and 35.8°C temperature increase droplet evaporation.',
      washOffRisk: 'Low — dry forecast with only 12% rain chance.',
      tankMixPlan: {
        totalSprayVolumeLiters: 283.3,
        droneSortiesCount: 10,
        chemicalMlPerTank: 825,
        waterLitersPerTank: 27.5,
        totalChemicalMl: 8250,
        totalWaterLiters: 275,
      },
      rotationWarning:
        'Resistance Caution: Avoid consecutive Neonicotinoid sprays on Canal East Cotton Plot. Rotate next pass to Diamide or Pyrethroid class.',
      englishSummary:
        'Hold launch during midday heat and gusts. Wait for the cooler late-afternoon or dawn window when temperatures drop below 30°C and wind settles below 12 km/h.',
      urduSummary:
        'دوپہر کی شدید گرمی اور تیز ہوا کے جھونکوں کے باعث ابھی انتظار کریں۔ شام 5:30 کے بعد یا کل صبح ٹھنڈے وقت میں اسپرے کریں۔',
      status: 'planned',
      isSeeded: true,
      createdAt: new Date(now - 3 * dayMs),
    },
    {
      userId: user._id,
      fieldId: fields[1]._id,
      fieldName: fields[1].name,
      cropType: fields[1].cropType,
      areaAcres: fields[1].areaAcres,
      droneTankLiters: fields[1].droneTankLiters,
      chemicalName: 'Foliar NPK + Zinc Micronutrient',
      activeIngredient: 'Chelated Zn + NPK',
      waterRatePerAcre: 5,
      dosageMlPerAcre: 300,
      targetIssue: 'Pre-flowering canopy vigor boost',
      weatherSnapshot: {
        windSpeedKmh: 6.1,
        windGustKmh: 9.0,
        rainProbPct: 0,
        tempC: 26.0,
        humidity: 48,
        description: 'clear morning',
        cached: false,
      },
      decision: 'GO',
      bestWindows: ['06:15 – 09:45 PKT'],
      driftRisk: 'Low — calm 6.1 km/h morning air.',
      washOffRisk: 'None — 0% rain chance for 24 hours.',
      tankMixPlan: {
        totalSprayVolumeLiters: 291.5,
        droneSortiesCount: 10,
        chemicalMlPerTank: 1650,
        waterLitersPerTank: 27.5,
        totalChemicalMl: 16500,
        totalWaterLiters: 275,
      },
      rotationWarning: '',
      englishSummary:
        'Ideal morning conditions for foliar micronutrient application across 55 acres of cotton. Complete all 10 sorties before 10:00 AM.',
      urduSummary:
        'کپاس کی فصل پر زنک اور این پی کے کے فولیئر اسپرے کے لیے صبح کا وقت بہترین ہے۔ 10 بجے سے پہلے تمام 10 پروازیں مکمل کریں۔',
      status: 'completed',
      isSeeded: true,
      createdAt: new Date(now - 5 * dayMs),
    },
  ]);

  const scans = await CropScan.insertMany([
    {
      userId: user._id,
      fieldId: fields[0]._id,
      fieldName: fields[0].name,
      cropType: 'Wheat',
      imageUrl: '/sua-logo.jpeg',
      issueName: 'Wheat Leaf Rust (Puccinia triticina)',
      confidence: 0.94,
      severity: 'moderate',
      sprayStrategy: 'full_field',
      treatmentSteps: [
        'Apply a registered Triazole + Strobilurin fungicide per product label at 5 L/acre drone carrier volume.',
        'Set medium-fine droplet swath (180 µm) at 2.5 m canopy height and 5.5 m/s ground speed.',
        'Verify wind speed stays below 15 km/h in Pre-Flight Spray Planner and re-scout in 7 days.',
      ],
      urduAdvice:
        'گندم کے پتوں پر ابتدائی زنگ (رسٹ) کی علامات ہیں۔ فوری طور پر ماہر زراعت کے مشورے سے فنجی سائیڈ کا ڈرون اسپرے صبح کم ہوا میں کریں۔',
      wasAccurate: true,
      isSeeded: true,
      createdAt: new Date(now - 1 * dayMs),
    },
    {
      userId: user._id,
      fieldId: fields[1]._id,
      fieldName: fields[1].name,
      cropType: 'Cotton',
      imageUrl: '/sua-logo.jpeg',
      issueName: 'Cotton Leaf Curl & Whitefly Honeydew Stress',
      confidence: 0.87,
      severity: 'high',
      sprayStrategy: 'spot_spray',
      treatmentSteps: [
        'Conduct targeted spot-spray passes along downwind border rows where whitefly nymphs cluster.',
        'Use systemic insect growth regulator or rotated IRAC class to prevent resistance buildup.',
        'Remove severely curled volunteer weeds along field bunds to reduce viral inoculum.',
      ],
      urduAdvice:
        'کپاس کے پتوں پر سفید مکھی اور مڑوڑ کا دباؤ نمایاں ہے۔ متاثرہ قطاروں پر مخصوص اسپاٹ اسپرے کریں اور کیڑے مار دوا کا گروپ تبدیل کریں۔',
      wasAccurate: true,
      isSeeded: true,
      createdAt: new Date(now - 3 * dayMs),
    },
    {
      userId: user._id,
      fieldId: fields[2]._id,
      fieldName: fields[2].name,
      cropType: 'Maize (Corn)',
      imageUrl: '/sua-logo.jpeg',
      issueName: 'Healthy Canopy — Mild Nitrogen Variability',
      confidence: 0.82,
      severity: 'low',
      sprayStrategy: 'no_spray',
      treatmentSteps: [
        'No pesticide spray required; leaf tissue shows healthy chlorophyll density with no fungal lesions.',
        'Monitor lower leaves during next irrigation cycle for mild nitrogen top-dressing need.',
      ],
      urduAdvice:
        'مکئی کی فصل مجموعی طور پر صحت مند ہے اور فی الحال کسی کیمیائی اسپرے کی ضرورت نہیں۔ اگلے پانی کے ساتھ کھاد کی مقدار چیک کریں۔',
      wasAccurate: null,
      isSeeded: true,
      createdAt: new Date(now - 4 * dayMs),
    },
  ]);

  return {
    account: {
      email: demoEmail,
      name: user.name,
      farmName: user.farmName,
    },
    seededCounts: {
      fields: fields.length,
      sprayMissions: missions.length,
      cropScans: scans.length,
    },
  };
}

export async function POST() {
  try {
    const authError = await authorizeAdminSeed();
    if (authError) return authError;

    const result = await seedDemoData();
    return NextResponse.json({ ok: true, ...result }, { status: 201 });
  } catch (error) {
    console.error('POST /api/seed error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to seed demo data' },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const authError = await authorizeAdminSeed();
    if (authError) return authError;

    const result = await seedDemoData();
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error('GET /api/seed error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to seed demo data' },
      { status: 500 }
    );
  }
}
