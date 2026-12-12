import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import { getAuthUser, resolveUserRole } from '@/lib/auth';
import User from '@/models/User';
import Field from '@/models/Field';
import SprayMission from '@/models/SprayMission';
import CropScan from '@/models/CropScan';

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

        const [users, totalFields, totalMissions, totalScans] = await Promise.all([
            User.find({}, 'name email farmName role createdAt').sort({ createdAt: -1 }).lean(),
            Field.countDocuments(),
            SprayMission.countDocuments(),
            CropScan.countDocuments(),
        ]);

        return NextResponse.json({
            stats: {
                totalUsers: users.length,
                totalFields,
                totalMissions,
                totalScans,
            },
            users: users.map((u) => ({
                id: u._id.toString(),
                name: u.name,
                email: u.email,
                farmName: u.farmName,
                role: resolveUserRole(u.email, u.role),
                createdAt: u.createdAt,
            })),
        });
    } catch (error) {
        console.error('Admin overview error:', error);
        return NextResponse.json({ error: 'Failed to load admin data' }, { status: 500 });
    }
}