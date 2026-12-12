import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { getAuthUser, resolveUserRole } from '@/lib/auth';
import User from '@/models/User';
import Field from '@/models/Field';
import SprayMission from '@/models/SprayMission';
import CropScan from '@/models/CropScan';
import Booking from '@/models/Booking';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const role = resolveUserRole(authUser.email, authUser.role);
    if (role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    await connectDB();

    const [users, totalFields, totalMissions, totalScans, bookings] = await Promise.all([
      User.find({}, 'name email farmName role createdAt').sort({ createdAt: -1 }).lean(),
      Field.countDocuments(),
      SprayMission.countDocuments(),
      CropScan.countDocuments(),
      Booking.find({})
        .populate('userId', 'name email farmName')
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    const pendingBookings = bookings.filter((b) => b.status === 'pending').length;

    return NextResponse.json({
      stats: {
        totalUsers: users.length,
        totalFields,
        totalMissions,
        totalScans,
        totalBookings: bookings.length,
        pendingBookings,
      },
      users: users.map((u) => ({
        id: u._id.toString(),
        name: u.name,
        email: u.email,
        farmName: u.farmName,
        role: resolveUserRole(u.email, u.role),
        createdAt: u.createdAt,
      })),
      bookings: bookings.map((b) => ({
        id: b._id.toString(),
        farmerName: b.userId?.name || 'Unknown Farmer',
        farmerEmail: b.userId?.email || '—',
        farmName: b.userId?.farmName || '',
        fieldName: b.fieldName,
        cropType: b.cropType,
        acres: b.acres,
        preferredDate: b.preferredDate,
        timeSlot: b.timeSlot,
        contactPhone: b.contactPhone,
        ratePerAcre: b.ratePerAcre,
        estimatedCost: b.estimatedCost,
        notes: b.notes || '',
        status: b.status,
        createdAt: b.createdAt,
      })),
    });
  } catch (error) {
    console.error('Admin overview error:', error);
    return NextResponse.json({ error: 'Failed to load admin data' }, { status: 500 });
  }
}
