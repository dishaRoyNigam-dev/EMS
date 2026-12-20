import mongoose from 'mongoose';

const attachmentSchema = new mongoose.Schema(
  {
    name: String,
    storedName: String, // file name on disk
    url: String, // API path used to download (auth required)
    size: Number,
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const commentSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', required: true },
    text: { type: String, required: true, maxlength: 1000 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    description: { type: String, required: true, maxlength: 2000 },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
      index: true,
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Employee',
      required: true,
      index: true,
    },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department' },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
    },
    status: {
      type: String,
      enum: ['pending', 'in-progress', 'submitted', 'approved', 'rejected', 'cancelled'],
      default: 'pending',
      index: true,
    },
    startDate: { type: Date, default: Date.now },
    deadline: { type: Date, required: true, index: true },
    estimatedHours: { type: Number, min: 0 },
    actualHours: { type: Number, min: 0 },

    attachments: [attachmentSchema],

    submission: {
      note: String,
      submittedAt: Date,
      attachments: [attachmentSchema],
    },

    review: {
      reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee' },
      reviewedAt: Date,
      note: String,
      rating: { type: Number, min: 1, max: 5 },
    },

    comments: [commentSchema],
    completedAt: Date,

    // Admin assigned to self → nobody above to review → auto-approved on submit
    selfAssigned: { type: Boolean, default: false },
    autoApprove: { type: Boolean, default: false },

    // cron tracking — don't spam emails
    notifiedDueSoon: { type: Boolean, default: false },
    notifiedOverdue: { type: Boolean, default: false },
  },
  { timestamps: true, optimisticConcurrency: true }
);

taskSchema.index({ assignedTo: 1, status: 1 });
taskSchema.index({ assignedBy: 1, status: 1 });

// Overdue flag is computed, not stored
taskSchema.virtual('isOverdue').get(function () {
  if (['approved', 'cancelled'].includes(this.status)) return false;
  return this.deadline && this.deadline < new Date();
});

taskSchema.set('toJSON', { virtuals: true });
taskSchema.set('toObject', { virtuals: true });

export default mongoose.model('Task', taskSchema);