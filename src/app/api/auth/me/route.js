import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import User from '@/models/User';
import { getAuthUser } from '@/lib/auth';
import { getDailyAiUsage } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    await connectDB();
    const user = await User.findById(authUser.userId)
      .select('_id name email farmName createdAt')
      .lean();

    if (!user) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    const aiUsage = await getDailyAiUsage(authUser.userId);

    return NextResponse.json({
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        farmName: user.farmName,
        createdAt: user.createdAt,
      },
      aiUsage,
    });
  } catch (error) {
    console.error('Auth me error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to load profile' },
      { status: 500 }
    );
  }
}
