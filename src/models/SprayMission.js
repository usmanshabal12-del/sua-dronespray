import mongoose from 'mongoose';

const SprayMissionSchema = new mongoose.Schema(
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
      required: true,
      index: true,
    },
    fieldName: {
      type: String,
      required: true,
      trim: true,
    },
    cropType: {
      type: String,
      required: true,
      trim: true,
    },
    areaAcres: {
      type: Number,
      required: true,
    },
    droneTankLiters: {
      type: Number,
      required: true,
    },
    chemicalName: {
      type: String,
      required: true,
      trim: true,
    },
    activeIngredient: {
      type: String,
      required: true,
      trim: true,
    },
    waterRatePerAcre: {
      type: Number,
      required: true,
      default: 5,
    },
    dosageMlPerAcre: {
      type: Number,
      required: true,
      default: 250,
    },
    targetIssue: {
      type: String,
      trim: true,
      default: 'Preventive canopy protection',
    },
    weatherSnapshot: {
      windSpeedKmh: Number,
      windGustKmh: Number,
      rainProbPct: Number,
      tempC: Number,
      humidity: Number,
      description: String,
      cached: Boolean,
    },
    decision: {
      type: String,
      enum: ['GO', 'WAIT', 'NO_GO'],
      required: true,
    },
    bestWindows: {
      type: [String],
      default: [],
    },
    driftRisk: {
      type: String,
      required: true,
    },
    washOffRisk: {
      type: String,
      required: true,
    },
    tankMixPlan: {
      totalSprayVolumeLiters: { type: Number, required: true },
      droneSortiesCount: { type: Number, required: true },
      chemicalMlPerTank: { type: Number, required: true },
      waterLitersPerTank: { type: Number, required: true },
      totalChemicalMl: { type: Number, default: 0 },
      totalWaterLiters: { type: Number, default: 0 },
    },
    rotationWarning: {
      type: String,
      default: '',
    },
    englishSummary: {
      type: String,
      required: true,
    },
    urduSummary: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['planned', 'completed', 'cancelled'],
      default: 'planned',
    },
    isSeeded: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

SprayMissionSchema.index({ userId: 1, createdAt: -1 });
SprayMissionSchema.index({ userId: 1, fieldId: 1, createdAt: -1 });

export default mongoose.models.SprayMission ||
  mongoose.model('SprayMission', SprayMissionSchema);
