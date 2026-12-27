import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Invalid email format'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password min 8 chars'],
      select: false,
    },
    role: {
      type: String,
      enum: ['admin', 'team_lead', 'employee'],
      default: 'employee',
      index: true,
    },
    isActive: { type: Boolean, default: true },
    passwordChangedAt: { type: Date },
    lastLogin: { type: Date },

    // 🔒 Refresh token rotation + grace window (Q14/Q16 fix)
    // Current active refresh token
    refreshToken: { type: String, select: false, index: true },

    // Previous refresh token kept for 30s grace window — handles
    // React StrictMode double-mount and multi-tab concurrent refresh
    previousRefreshToken: { type: String, select: false, index: true },
    previousRefreshTokenExpiresAt: { type: Date, select: false },
  },
  { timestamps: true }
);

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
  if (!this.isNew) this.passwordChangedAt = new Date();
});

userSchema.methods.comparePassword = function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

// Optional helper — password change ke baad purane JWT ko invalid karne ke liye
userSchema.methods.isPasswordChangedAfter = function (jwtIssuedAt) {
  if (!this.passwordChangedAt || !jwtIssuedAt) return false;
  const changedAt = Math.floor(this.passwordChangedAt.getTime() / 1000);
  return changedAt > jwtIssuedAt;
};

export default mongoose.model('User', userSchema);