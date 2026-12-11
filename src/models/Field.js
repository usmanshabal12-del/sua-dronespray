import mongoose from 'mongoose';

const WeatherSlotSchema = new mongoose.Schema(
  {
    dtTxt: String,
    timestamp: Number,
    tempC: Number,
    humidity: Number,
    windSpeedKmh: Number,
    windGustKmh: Number,
    windDeg: Number,
    rainProbPct: Number,
    rainMm3h: Number,
    description: String,
  },
  { _id: false }
);

const FieldSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    cropType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    growthStage: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    areaAcres: {
      type: Number,
      required: true,
      min: 0.5,
      max: 50000,
    },
    locationName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    coordinates: {
      lat: { type: Number, required: true, min: -90, max: 90 },
      lon: { type: Number, required: true, min: -180, max: 180 },
    },
    droneTankLiters: {
      type: Number,
      required: true,
      min: 5,
      max: 200,
      default: 16,
    },
    droneModel: {
      type: String,
      trim: true,
      default: 'DJI Agras T40',
      maxlength: 80,
    },
    weatherCache: {
      fetchedAt: { type: Date, default: null },
      locationLabel: { type: String, default: '' },
      slots: { type: [WeatherSlotSchema], default: [] },
    },
  },
  { timestamps: true }
);

FieldSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.models.Field || mongoose.model('Field', FieldSchema);
