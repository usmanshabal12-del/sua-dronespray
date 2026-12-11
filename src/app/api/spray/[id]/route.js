import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import SprayMission from '@/models/SprayMission';
import { getAuthUser } from '@/lib/auth';

const StatusSchema = z.object({
  status: z.enum(['planned', 'completed', 'cancelled']),
});

export async function PATCH(request, context) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await Promise.resolve(context.params);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid mission ID' }, { status: 400 });
    }

    const body = await request.json();
    const parsed = StatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid status value' }, { status: 400 });
    }

    await connectDB();
    const mission = await SprayMission.findOneAndUpdate(
      { _id: id, userId: authUser.userId },
      { $set: { status: parsed.data.status } },
      { new: true }
    ).lean();

    if (!mission) {
      return NextResponse.json({ error: 'Spray mission not found' }, { status: 404 });
    }

    return NextResponse.json({ mission });
  } catch (error) {
    console.error('PATCH /api/spray/[id] error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update mission status' },
      { status: 500 }
    );
  }
}

export async function DELETE(_request, context) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    const { id } = await Promise.resolve(context.params);
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid mission ID' }, { status: 400 });
    }

    await connectDB();
    const deleted = await SprayMission.findOneAndDelete({
      _id: id,
      userId: authUser.userId,
    }).lean();

    if (!deleted) {
      return NextResponse.json({ error: 'Spray mission not found' }, { status: 404 });
    }

    return NextResponse.json({ ok: true, id });
  } catch (error) {
    console.error('DELETE /api/spray/[id] error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete mission' },
      { status: 500 }
    );
  }
}
