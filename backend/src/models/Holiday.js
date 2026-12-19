import mongoose from 'mongoose';

const holidaySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    date: { type: Date, required: true, index: true },
    description: { type: String, maxlength: 500 },
  },
  { timestamps: true }
);

export default mongoose.model('Holiday', holidaySchema);