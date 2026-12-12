import mongoose from 'mongoose';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { connectDB } from '@/lib/db';
import { getAuthUser, resolveUserRole } from '@/lib/auth';
import Booking from '@/models/Booking';
import '@/models/User';

export const dynamic = 'force-dynamic';

const CreateBookingSchema = z.object({
  fieldId: z.string().trim().optional(),
  fieldName: z.string().trim().min(1, 'Field name is required').max(120),
  cropType: z.string().trim().min(1, 'Crop type is required').max(80),
  acres: z.coerce.number().min(0.1, 'Area must be at least 0.1 acres').max(50000),
  preferredDate: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Preferred date must be YYYY-MM-DD'),
  timeSlot: z.enum(['Morning (6 AM - 10 AM)', 'Evening (4 PM - 7 PM)']),
  contactPhone: z
    .string()
    .trim()
    .min(7, 'Enter a valid phone number')
    .max(40),
  ratePerAcre: z.coerce.number().min(100).max(50000).optional(),
  notes: z.string().trim().max(600).optional().default(''),
});

export async function GET(request) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connectDB();

    const isAdmin = resolveUserRole(authUser.email, authUser.role) === 'admin';
    const { searchParams } = new URL(request.url);
    const statusFilter = searchParams.get('status')?.trim();
    const search = searchParams.get('search')?.trim();

    const query = isAdmin ? {} : { userId: authUser.userId };
    if (statusFilter && ['pending', 'confirmed', 'completed', 'cancelled'].includes(statusFilter)) {
      query.status = statusFilter;
    }
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      query.$or = [
        { fieldName: regex },
        { cropType: regex },
        { contactPhone: regex },
        { preferredDate: regex },
        { notes: regex },
      ];
    }

    let dbQuery = Booking.find(query).sort({ createdAt: -1 });
    if (isAdmin) {
      dbQuery = dbQuery.populate('userId', 'name email farmName');
    }

    const bookings = await dbQuery.lean();
    return NextResponse.json({ bookings, isAdmin });
  } catch (error) {
    console.error('GET /api/bookings error:', error);
    return NextResponse.json(
      { error: 'Failed to load drone spray bookings' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = CreateBookingSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid booking details' },
        { status: 400 }
      );
    }

    await connectDB();

    const {
      fieldId,
      fieldName,
      cropType,
      acres,
      preferredDate,
      timeSlot,
      contactPhone,
      ratePerAcre,
      notes,
    } = parsed.data;

    const effectiveRate = ratePerAcre || 2000;
    const estimatedCost = Math.round(acres * effectiveRate);

    const payload = {
      userId: authUser.userId,
      fieldName,
      cropType,
      acres,
      preferredDate,
      timeSlot,
      contactPhone,
      ratePerAcre: effectiveRate,
      estimatedCost,
      notes: notes || '',
      status: 'pending',
    };

    if (fieldId && mongoose.Types.ObjectId.isValid(fieldId)) {
      payload.fieldId = fieldId;
    }

    const booking = await Booking.create(payload);

    return NextResponse.json({ booking }, { status: 201 });
  } catch (error) {
    console.error('POST /api/bookings error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create booking' },
      { status: 500 }
    );
  }
}
