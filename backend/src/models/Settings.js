import mongoose from 'mongoose';

const settingsSchema = new mongoose.Schema(
  {
    companyName: { type: String, default: 'My Company' },
    workStartTime: { type: String, default: '09:00' },
    workEndTime: { type: String, default: '18:00' },
    workingDays: { type: [Number], default: [1, 2, 3, 4, 5] }, // Mon-Fri
    leavePolicy: {
      casual: { type: Number, default: 12 },
      sick: { type: Number, default: 10 },
      earned: { type: Number, default: 15 },
    },
  },
  { timestamps: true }
);

export default mongoose.model('Settings', settingsSchema);