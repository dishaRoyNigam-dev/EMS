import mongoose from 'mongoose';

const announcementSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    content: { type: String, required: true, maxlength: 2000 },
    priority: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    targetDepartment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Department',
      default: null, // null = all
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    expiresAt: { type: Date },
  },
  { timestamps: true }
);

export default mongoose.model('Announcement', announcementSchema);