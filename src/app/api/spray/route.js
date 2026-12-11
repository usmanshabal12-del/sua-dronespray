import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import Field from '@/models/Field';
import SprayMission from '@/models/SprayMission';
import { getAuthUser } from '@/lib/auth';
import { getFieldForecast48h } from '@/lib/weather';
import { generateSprayDecision } from '@/lib/ai';
import { getDailyAiUsage } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

const SprayRequestSchema = z.object({
  fieldId: z.string().min(1, 'Field selection is required'),
  chemicalName: z.string().trim().min(2, 'Chemical name is required').max(140),
  activeIngredient: z.string().trim().min(2, 'Active ingredient is required').max(140),
  waterRatePerAcre: z.coerce.number().min(1).max(100).default(5),
  dosageMlPerAcre: z.coerce.number().min(1).max(5000).default(250),
  targetIssue: z.string().trim().max(200).optional(),
});

export async function GET(request) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    await connectDB();

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '10', 10)));
    const search = (searchParams.get('search') || '').trim();
    const decision = (searchParams.get('decision') || '').trim();
    const status = (searchParams.get('status') || '').trim();
    const fieldId = (searchParams.get('fieldId') || '').trim();

    const query = { userId: authUser.userId };
    if (decision && ['GO', 'WAIT', 'NO_GO'].includes(decision)) {
      query.decision = decision;
    }
    if (status && ['planned', 'completed', 'cancelled'].includes(status)) {
      query.status = status;
    }
    if (fieldId && mongoose.Types.ObjectId.isValid(fieldId)) {
      query.fieldId = fieldId;
    }
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { fieldName: regex },
        { cropType: regex },
        { chemicalName: regex },
        { activeIngredient: regex },
        { targetIssue: regex },
      ];
    }

    const [missions, total] = await Promise.all([
      SprayMission.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      SprayMission.countDocuments(query),
    ]);

    return NextResponse.json({
      missions,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    console.error('GET /api/spray error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to load spray missions' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = SprayRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid spray planner input' },
        { status: 400 }
      );
    }

    const { fieldId, chemicalName, activeIngredient, waterRatePerAcre, dosageMlPerAcre, targetIssue } =
      parsed.data;

    if (!mongoose.Types.ObjectId.isValid(fieldId)) {
      return NextResponse.json({ error: 'Invalid field ID' }, { status: 400 });
    }

    await connectDB();

    // Enforce strict per-user daily cap of 15 combined AI calls
    const usage = await getDailyAiUsage(authUser.userId);
    if (usage.exceeded) {
      return NextResponse.json(
        {
          error: `Daily AI limit reached (${usage.used}/${usage.limit} combined Spray Plans + Crop Scans today). Limit resets at 00:00 UTC.`,
          aiUsage: usage,
        },
        { status: 429 }
      );
    }

    // Strict ownership verification
    const field = await Field.findOne({ _id: fieldId, userId: authUser.userId });
    if (!field) {
      return NextResponse.json({ error: 'Field not found' }, { status: 404 });
    }

    // Fetch 48-hour forecast (with 60-minute MongoDB cache on Field doc)
    const forecast = await getFieldForecast48h(field);

    // Check last 3 SprayMission records for pesticide resistance / repeated active ingredients
    const recentMissions = await SprayMission.find({
      userId: authUser.userId,
      fieldId: field._id,
    })
      .sort({ createdAt: -1 })
      .limit(3)
      .select('chemicalName activeIngredient decision status createdAt')
      .lean();

    const aiResult = await generateSprayDecision({
      field,
      chemicalName,
      activeIngredient,
      waterRatePerAcre,
      dosageMlPerAcre,
      targetIssue: targetIssue || 'Preventive canopy protection',
      forecastSlots: forecast.slots,
      recentMissions,
    });

    // Server-side resistance check fallback safeguard in case LLM missed an exact repeat
    const repeatedMatch = recentMissions.find(
      (m) =>
        m.activeIngredient &&
        activeIngredient &&
        (m.activeIngredient.toLowerCase().includes(activeIngredient.toLowerCase()) ||
          activeIngredient.toLowerCase().includes(m.activeIngredient.toLowerCase()))
    );
    let rotationWarning = aiResult.rotationWarning || '';
    if (repeatedMatch && !rotationWarning) {
      rotationWarning = `Resistance Alert: "${activeIngredient}" was recently used on ${field.name} (${new Date(
        repeatedMatch.createdAt
      ).toLocaleDateString()}). Rotate to a different FRAC/IRAC mode of action to prevent pest/fungal resistance.`;
    }

    const firstSlot = forecast.slots[0] || {
      windSpeedKmh: 0,
      windGustKmh: 0,
      rainProbPct: 0,
      tempC: 25,
      humidity: 50,
      description: 'unavailable',
    };

    const mission = await SprayMission.create({
      userId: authUser.userId,
      fieldId: field._id,
      fieldName: field.name,
      cropType: field.cropType,
      areaAcres: field.areaAcres,
      droneTankLiters: field.droneTankLiters,
      chemicalName,
      activeIngredient,
      waterRatePerAcre,
      dosageMlPerAcre,
      targetIssue: targetIssue || 'Preventive canopy protection',
      weatherSnapshot: {
        windSpeedKmh: firstSlot.windSpeedKmh,
        windGustKmh: firstSlot.windGustKmh,
        rainProbPct: firstSlot.rainProbPct,
        tempC: firstSlot.tempC,
        humidity: firstSlot.humidity,
        description: firstSlot.description,
        cached: forecast.cached,
      },
      decision: aiResult.decision,
      bestWindows: aiResult.bestWindows,
      driftRisk: aiResult.driftRisk,
      washOffRisk: aiResult.washOffRisk,
      tankMixPlan: aiResult.tankMixPlan,
      rotationWarning,
      englishSummary: aiResult.englishSummary,
      urduSummary: aiResult.urduSummary,
      status: 'planned',
      isSeeded: false,
    });

    const updatedUsage = await getDailyAiUsage(authUser.userId);

    return NextResponse.json(
      {
        mission,
        forecast: {
          cached: forecast.cached,
          fetchedAt: forecast.fetchedAt,
          locationLabel: forecast.locationLabel,
          slots: forecast.slots.slice(0, 8),
        },
        recentMissionsCount: recentMissions.length,
        aiUsage: updatedUsage,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/spray error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to generate pre-flight spray plan' },
      { status: 500 }
    );
  }
}
