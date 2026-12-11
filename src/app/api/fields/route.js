import { NextResponse } from 'next/server';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import Field from '@/models/Field';
import { getAuthUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const FieldInputSchema = z.object({
  name: z.string().trim().min(2, 'Field name is required').max(100),
  cropType: z.string().trim().min(2, 'Crop type is required').max(60),
  growthStage: z.string().trim().min(2, 'Growth stage is required').max(80),
  areaAcres: z.coerce.number().min(0.5, 'Area must be at least 0.5 acres').max(50000),
  locationName: z.string().trim().min(2, 'Location name is required').max(120),
  coordinates: z.object({
    lat: z.coerce.number().min(-90).max(90),
    lon: z.coerce.number().min(-180).max(180),
  }),
  droneTankLiters: z.coerce.number().min(5, 'Drone tank must be at least 5L').max(200),
  droneModel: z.string().trim().max(80).optional(),
});

export async function GET() {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    await connectDB();
    const fields = await Field.find({ userId: authUser.userId })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ fields });
  } catch (error) {
    console.error('GET /api/fields error:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch fields' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = FieldInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid field payload' },
        { status: 400 }
      );
    }

    await connectDB();
    const field = await Field.create({
      ...parsed.data,
      userId: authUser.userId,
      droneModel: parsed.data.droneModel || 'DJI Agras T40',
    });

    return NextResponse.json({ field }, { status: 201 });
  } catch (error) {
    console.error('POST /api/fields error:', error);
    return NextResponse.json({ error: error.message || 'Failed to create field' }, { status: 500 });
  }
}
