import SprayMission from '@/models/SprayMission';
import CropScan from '@/models/CropScan';
import { DAILY_AI_LIMIT } from '@/lib/constants';

/**
 * Counts combined non-seeded AI calls (Spray Plans + Crop Scans) for the given user
 * since UTC midnight today and enforces the strict daily cap of 15.
 */
export async function getDailyAiUsage(userId) {
  const startOfDay = new Date();
  startOfDay.setUTCHours(0, 0, 0, 0);

  const [sprayCount, scanCount] = await Promise.all([
    SprayMission.countDocuments({
      userId,
      isSeeded: { $ne: true },
      createdAt: { $gte: startOfDay },
    }),
    CropScan.countDocuments({
      userId,
      isSeeded: { $ne: true },
      createdAt: { $gte: startOfDay },
    }),
  ]);

  const used = sprayCount + scanCount;
  const remaining = Math.max(0, DAILY_AI_LIMIT - used);

  return {
    limit: DAILY_AI_LIMIT,
    used,
    remaining,
    sprayCount,
    scanCount,
    exceeded: used >= DAILY_AI_LIMIT,
  };
}
