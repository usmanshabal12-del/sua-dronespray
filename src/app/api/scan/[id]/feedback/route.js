import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import CropScan from '@/models/CropScan';
import { getAuthUser } from '@/lib/auth';

const FeedbackSchema = z.object({
  wasAccurate: z.boolean(),
});

export async function PATCH(request, context) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await Promise.resolve(context.params);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid scan ID' }, { status: 400 });
    }

    const body = await request.json();
    const parsed = FeedbackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'wasAccurate boolean is required' }, { status: 400 });
    }

    await connectDB();
    const scan = await CropScan.findOneAndUpdate(
      { _id: id, userId: authUser.userId },
      { $set: { wasAccurate: parsed.data.wasAccurate } },
      { new: true }
    ).lean();

    if (!scan) {
      return NextResponse.json({ error: 'Crop scan not found' }, { status: 404 });
    }

    return NextResponse.json({ scan });
  } catch (error) {
    console.error('PATCH /api/scan/[id]/feedback error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to save feedback' },
      { status: 500 }
    );
  }
}
