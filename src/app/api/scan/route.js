import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import { connectDB } from '@/lib/db';
import CropScan from '@/models/CropScan';
import Field from '@/models/Field';
import { getAuthUser } from '@/lib/auth';
import { uploadCropImageToCloudinary } from '@/lib/cloudinary';
import { analyzeCropLeafImage } from '@/lib/ai';
import { getDailyAiUsage } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB strict server limit

export async function GET(request) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    await connectDB();

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '10', 10)));
    const search = (searchParams.get('search') || '').trim();
    const severity = (searchParams.get('severity') || '').trim();

    const query = { userId: authUser.userId };
    if (severity && ['none', 'low', 'moderate', 'high', 'critical'].includes(severity)) {
      query.severity = severity;
    }
    if (search) {
      const regex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { fieldName: regex },
        { cropType: regex },
        { issueName: regex },
        { sprayStrategy: regex },
      ];
    }

    const [scans, total] = await Promise.all([
      CropScan.find(query)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      CropScan.countDocuments(query),
    ]);

    return NextResponse.json({
      scans,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    console.error('GET /api/scan error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to load crop scans' },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const authUser = await getAuthUser();
    if (!authUser) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    await connectDB();

    // Enforce strict per-user daily cap of 15 combined AI calls
    const usage = await getDailyAiUsage(authUser.userId);
    if (usage.exceeded) {
      return NextResponse.json(
        {
          error: `Daily AI limit reached (${usage.used}/${usage.limit} combined Spray Plans + Crop Scans today). Limit resets at 00:00 UTC.`,
          aiUsage: usage,
        },
        { status: 429 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('image');
    const fieldId = String(formData.get('fieldId') || '').trim();
    let cropType = String(formData.get('cropType') || '').trim();
    let fieldName = String(formData.get('fieldName') || '').trim();

    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'Please upload a crop leaf image.' }, { status: 400 });
    }

    const mimeType = file.type || '';
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return NextResponse.json(
        { error: 'Unsupported image type. Please upload JPG, PNG, or WEBP.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: 'Image exceeds the 2MB server size limit. Please compress or retake the photo.' },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: 'Invalid image payload size (must be between 1 byte and 2MB).' },
        { status: 400 }
      );
    }

    let resolvedFieldId = null;
    if (fieldId && mongoose.Types.ObjectId.isValid(fieldId)) {
      const field = await Field.findOne({ _id: fieldId, userId: authUser.userId }).lean();
      if (field) {
        resolvedFieldId = field._id;
        fieldName = field.name;
        cropType = cropType || field.cropType;
      }
    }

    // Upload image to Cloudinary + analyze with Gemini 3.5 Flash Lite Vision
    const [cloudinaryAsset, visionResult] = await Promise.all([
      uploadCropImageToCloudinary(buffer, mimeType, authUser.userId),
      analyzeCropLeafImage({
        imageBuffer: buffer,
        mimeType,
        cropType: cropType || 'Crop leaf',
        fieldName: fieldName || 'Field sample',
      }),
    ]);

    const scan = await CropScan.create({
      userId: authUser.userId,
      fieldId: resolvedFieldId,
      fieldName: fieldName || 'General Field Sample',
      cropType: cropType || 'Unspecified Crop',
      imageUrl: cloudinaryAsset.secureUrl,
      cloudinaryPublicId: cloudinaryAsset.publicId,
      issueName: visionResult.issueName,
      confidence: visionResult.confidence,
      severity: visionResult.severity,
      sprayStrategy: visionResult.sprayStrategy,
      treatmentSteps: visionResult.treatmentSteps,
      urduAdvice: visionResult.urduAdvice,
      wasAccurate: null,
      isSeeded: false,
    });

    const updatedUsage = await getDailyAiUsage(authUser.userId);

    return NextResponse.json(
      {
        scan,
        lowConfidence: scan.confidence < 0.6,
        aiUsage: updatedUsage,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('POST /api/scan error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to analyze crop leaf image' },
      { status: 500 }
    );
  }
}
