import mongoose from 'mongoose';

const BookingSchema = new mongoose.Schema(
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
      required: false,
    },
    fieldName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    cropType: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    acres: {
      type: Number,
      required: true,
      min: 0.1,
      max: 50000,
    },
    preferredDate: {
      type: String,
      required: true,
      trim: true,
      maxlength: 40,
    },
    timeSlot: {
      type: String,
      enum: ['Morning (6 AM - 10 AM)', 'Evening (4 PM - 7 PM)'],
      required: true,
    },
    contactPhone: {
      type: String,
      required: true,
      trim: true,
      maxlength: 40,
    },
    ratePerAcre: {
      type: Number,
      default: 2000,
      min: 100,
    },
    estimatedCost: {
      type: Number,
      required: true,
      min: 0,
    },
    notes: {
      type: String,
      required: false,
      trim: true,
      default: '',
      maxlength: 600,
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'completed', 'cancelled'],
      default: 'pending',
      index: true,
    },
  },
  { timestamps: true }
);

BookingSchema.index({ userId: 1, createdAt: -1 });
BookingSchema.index({ status: 1, createdAt: -1 });

export default mongoose.models.Booking || mongoose.model('Booking', BookingSchema);
