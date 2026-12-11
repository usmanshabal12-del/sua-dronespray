import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Field from '@/models/Field';
import SprayMission from '@/models/SprayMission';
import CropScan from '@/models/CropScan';
import { getAuthUser } from '@/lib/auth';
import { getDailyAiUsage } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    await connectDB();

    const [fields, missions, scans, aiUsage] = await Promise.all([
      Field.find({ userId: authUser.userId }).sort({ createdAt: -1 }).lean(),
      SprayMission.find({ userId: authUser.userId }).sort({ createdAt: -1 }).lean(),
      CropScan.find({ userId: authUser.userId }).sort({ createdAt: -1 }).lean(),
      getDailyAiUsage(authUser.userId),
    ]);

    const totalAcresCovered = missions
      .filter((m) => m.status === 'completed' || m.decision === 'GO')
      .reduce((sum, m) => sum + Number(m.areaAcres || 0), 0);

    const droneSortiesLogged = missions
      .filter((m) => m.status !== 'cancelled')
      .reduce((sum, m) => sum + Number(m.tankMixPlan?.droneSortiesCount || 0), 0);

    const badWeatherAvoided = missions.filter(
      (m) => m.decision === 'NO_GO' || m.decision === 'WAIT'
    ).length;

    const estimatedSavingsPkr = badWeatherAvoided * 35000;
    const totalScans = scans.length;

    // Build chart data: last 7 days or mission breakdown
    const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const now = new Date();
    const dailyMap = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      dailyMap.push({
        key,
        day: i === 0 ? 'Today' : dayLabels[d.getDay()],
        sprayedAcres: 0,
        heldAcres: 0,
        sorties: 0,
      });
    }

    for (const m of missions) {
      const mKey = new Date(m.createdAt).toISOString().slice(0, 10);
      const bucket = dailyMap.find((b) => b.key === mKey);
      if (bucket) {
        if (m.decision === 'GO') {
          bucket.sprayedAcres += Number(m.areaAcres || 0);
          bucket.sorties += Number(m.tankMixPlan?.droneSortiesCount || 0);
        } else {
          bucket.heldAcres += Number(m.areaAcres || 0);
        }
      }
    }

    // Decision distribution
    const decisionBreakdown = [
      { name: 'GO (Safe)', value: missions.filter((m) => m.decision === 'GO').length, color: '#15803D' },
      { name: 'WAIT (Caution)', value: missions.filter((m) => m.decision === 'WAIT').length, color: '#B45309' },
      { name: 'NO-GO (Hold)', value: missions.filter((m) => m.decision === 'NO_GO').length, color: '#BA1A1A' },
    ];

    // Crop stress severity breakdown from scans
    const severityCounts = {
      none: scans.filter((s) => s.severity === 'none').length,
      low: scans.filter((s) => s.severity === 'low').length,
      moderate: scans.filter((s) => s.severity === 'moderate').length,
      high: scans.filter((s) => s.severity === 'high' || s.severity === 'critical').length,
    };

    const healthBreakdown = [
      {
        label: 'Healthy / Low Stress',
        count: severityCounts.none + severityCounts.low,
        pct: totalScans ? Math.round(((severityCounts.none + severityCounts.low) / totalScans) * 100) : 0,
        color: '#15803D',
      },
      {
        label: 'Moderate Stress (Spot Spray)',
        count: severityCounts.moderate,
        pct: totalScans ? Math.round((severityCounts.moderate / totalScans) * 100) : 0,
        color: '#B45309',
      },
      {
        label: 'High / Urgent Intervention',
        count: severityCounts.high,
        pct: totalScans ? Math.round((severityCounts.high / totalScans) * 100) : 0,
        color: '#BA1A1A',
      },
    ];

    const feedbackScans = scans.filter((s) => typeof s.wasAccurate === 'boolean');
    const accurateCount = feedbackScans.filter((s) => s.wasAccurate).length;
    const accuracyRate = feedbackScans.length
      ? Math.round((accurateCount / feedbackScans.length) * 100)
      : null;

    return NextResponse.json({
      kpis: {
        totalAcresCovered: Number(totalAcresCovered.toFixed(1)),
        droneSortiesLogged,
        badWeatherAvoided,
        estimatedSavingsPkr,
        totalScans,
        totalFields: fields.length,
        totalMissions: missions.length,
        accuracyRate,
      },
      weeklyActivity: dailyMap,
      decisionBreakdown,
      healthBreakdown,
      recentMissions: missions.slice(0, 5),
      recentScans: scans.slice(0, 4),
      aiUsage,
    });
  } catch (error) {
    console.error('GET /api/stats error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to compute dashboard statistics' },
      { status: 500 }
    );
  }
}
