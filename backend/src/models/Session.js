import mongoose from 'mongoose';

// One document per logged-in device. Only the SHA-256 of the refresh token is stored.
const sessionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    // 🔒 Grace window fields (Q14/Q16 fix)
    previousTokenHash: { type: String, index: true },
    previousTokenExpiresAt: { type: Date },
  },
  { timestamps: true }
);

// MongoDB removes expired sessions automatically
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model('Session', sessionSchema);
