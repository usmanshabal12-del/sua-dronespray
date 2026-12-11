import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import Field from '@/models/Field';
import { getAuthUser } from '@/lib/auth';

const FieldUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  cropType: z.string().trim().min(2).max(60).optional(),
  growthStage: z.string().trim().min(2).max(80).optional(),
  areaAcres: z.coerce.number().min(0.5).max(50000).optional(),
  locationName: z.string().trim().min(2).max(120).optional(),
  coordinates: z
    .object({
      lat: z.coerce.number().min(-90).max(90),
      lon: z.coerce.number().min(-180).max(180),
    })
    .optional(),
  droneTankLiters: z.coerce.number().min(5).max(200).optional(),
  droneModel: z.string().trim().max(80).optional(),
});

function isValidId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

export async function GET(_request, context) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await Promise.resolve(context.params);
    if (!isValidId(id)) {
      return NextResponse.json({ error: 'Invalid field ID' }, { status: 400 });
    }

    await connectDB();
    const field = await Field.findOne({ _id: id, userId: authUser.userId }).lean();
    if (!field) {
      return NextResponse.json({ error: 'Field not found' }, { status: 404 });
    }

    return NextResponse.json({ field });
  } catch (error) {
    console.error('GET /api/fields/[id] error:', error);
    return NextResponse.json({ error: error.message || 'Failed to fetch field' }, { status: 500 });
  }
}

async function handleUpdate(request, context) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await Promise.resolve(context.params);
    if (!isValidId(id)) {
      return NextResponse.json({ error: 'Invalid field ID' }, { status: 400 });
    }

    const body = await request.json();
    const parsed = FieldUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid update data' },
        { status: 400 }
      );
    }

    await connectDB();

    const updatePayload = { ...parsed.data };
    // Reset weather cache if coordinates changed so next forecast is fresh
    if (parsed.data.coordinates) {
      updatePayload.weatherCache = { fetchedAt: null, locationLabel: '', slots: [] };
    }

    const field = await Field.findOneAndUpdate(
      { _id: id, userId: authUser.userId },
      { $set: updatePayload },
      { new: true, runValidators: true }
    ).lean();

    if (!field) {
      return NextResponse.json({ error: 'Field not found' }, { status: 404 });
    }

    return NextResponse.json({ field });
  } catch (error) {
    console.error('UPDATE /api/fields/[id] error:', error);
    return NextResponse.json({ error: error.message || 'Failed to update field' }, { status: 500 });
  }
}

export async function PUT(request, context) {
  return handleUpdate(request, context);
}

export async function PATCH(request, context) {
  return handleUpdate(request, context);
}

export async function DELETE(_request, context) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await Promise.resolve(context.params);
    if (!isValidId(id)) {
      return NextResponse.json({ error: 'Invalid field ID' }, { status: 400 });
    }

    await connectDB();
    const deleted = await Field.findOneAndDelete({
      _id: id,
      userId: authUser.userId,
    }).lean();

    if (!deleted) {
      return NextResponse.json({ error: 'Field not found' }, { status: 404 });
    }

    return NextResponse.json({ ok: true, id });
  } catch (error) {
    console.error('DELETE /api/fields/[id] error:', error);
    return NextResponse.json({ error: error.message || 'Failed to delete field' }, { status: 500 });
  }
}
