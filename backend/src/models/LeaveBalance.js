import mongoose from 'mongoose';

const balanceSchema = new mongoose.Schema(
  {
    total: { type: Number, default: 0, min: 0 },
    used: { type: Number, default: 0, min: 0 },
    remaining: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const leaveBalanceSchema = new mongoose.Schema(
  {
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
      index: true,
    },
    year: { type: Number, required: true, index: true },
    casual: { type: balanceSchema, default: () => ({ total: 12, used: 0, remaining: 12 }) },
    sick: { type: balanceSchema, default: () => ({ total: 10, used: 0, remaining: 10 }) },
    earned: { type: balanceSchema, default: () => ({ total: 15, used: 0, remaining: 15 }) },
    unpaid: { type: balanceSchema, default: () => ({ total: 999, used: 0, remaining: 999 }) },
  },
  { timestamps: true }
);

// One balance per employee per year
leaveBalanceSchema.index({ employeeId: 1, year: 1 }, { unique: true });

export default mongoose.model('LeaveBalance', leaveBalanceSchema);