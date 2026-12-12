import mongoose from 'mongoose';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getAuthUser, resolveUserRole } from '@/lib/auth';
import Booking from '@/models/Booking';
import '@/models/User';

export const dynamic = 'force-dynamic';

const UpdateBookingStatusSchema = z.object({
  status: z.enum(['confirmed', 'completed', 'cancelled']),
});

export async function PATCH(request, { params }) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await Promise.resolve(params);
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ error: 'Invalid booking ID' }, { status: 400 });
    }

    const body = await request.json();
    const parsed = UpdateBookingStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid booking status' },
        { status: 400 }
      );
    }

    await connectDB();

    const booking = await Booking.findById(id);
    if (!booking) {
      return NextResponse.json({ error: 'Booking not found' }, { status: 404 });
    }

    const isAdmin = resolveUserRole(authUser.email, authUser.role) === 'admin';
    const nextStatus = parsed.data.status;

    if (!isAdmin) {
      if (booking.userId.toString() !== authUser.userId) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
      }
      if (nextStatus !== 'cancelled') {
        return NextResponse.json(
          { error: 'Only administrators can confirm or complete bookings.' },
          { status: 403 }
        );
      }
      if (booking.status !== 'pending') {
        return NextResponse.json(
          { error: 'Only pending bookings can be cancelled by the farmer.' },
          { status: 400 }
        );
      }
    }

    booking.status = nextStatus;
    await booking.save();

    if (isAdmin) {
      await booking.populate('userId', 'name email farmName');
    }

    return NextResponse.json({ booking });
  } catch (error) {
    console.error('PATCH /api/bookings/[id] error:', error);
    return NextResponse.json(
      { error: 'Failed to update booking status' },
      { status: 500 }
    );
  }
}
