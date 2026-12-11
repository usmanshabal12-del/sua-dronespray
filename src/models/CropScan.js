import mongoose from 'mongoose';

const CropScanSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    fieldId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Field',
      default: null,
    },
    fieldName: {
      type: String,
      trim: true,
      default: 'General Field Sample',
    },
    cropType: {
      type: String,
      trim: true,
      default: 'Unknown Crop',
    },
    imageUrl: {
      type: String,
      required: true,
    },
    cloudinaryPublicId: {
      type: String,
      default: '',
    },
    issueName: {
      type: String,
      required: true,
    },
    confidence: {
      type: Number,
      required: true,
      min: 0,
      max: 1,
    },
    severity: {
      type: String,
      enum: ['none', 'low', 'moderate', 'high', 'critical'],
      required: true,
    },
    sprayStrategy: {
      type: String,
      enum: ['spot_spray', 'full_field', 'no_spray'],
      required: true,
    },
    treatmentSteps: {
      type: [String],
      default: [],
    },
    urduAdvice: {
      type: String,
      required: true,
    },
    wasAccurate: {
      type: Boolean,
      default: null,
    },
    isSeeded: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

CropScanSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.models.CropScan || mongoose.model('CropScan', CropScanSchema);
