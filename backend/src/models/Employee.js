import mongoose from 'mongoose';

const employeeSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    employeeId: { type: String, required: true, unique: true, trim: true },
    firstName: { type: String, required: true, trim: true, maxlength: 60 },
    lastName: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, maxlength: 20 },
    dob: { type: Date },
    gender: { type: String, enum: ['male', 'female', 'other'] },
    address: {
      street: String,
      city: String,
      state: String,
      pincode: String,
      country: { type: String, default: 'India' },
    },
    designation: { type: String, trim: true, maxlength: 100 },
    departmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', index: true },
    // Direct manager. Only set for role=employee; team leads/admins report upward implicitly.
    teamLeadId: { type: mongoose.Schema.Types.ObjectId, ref: 'Employee', index: true },
    joiningDate: { type: Date, default: Date.now },
    employmentType: {
      type: String,
      enum: ['full-time', 'part-time', 'contract', 'intern'],
      default: 'full-time',
    },
    salary: {
      basic: { type: Number, default: 0 },
      hra: { type: Number, default: 0 },
      allowances: { type: Number, default: 0 },
      deductions: { type: Number, default: 0 },
      netSalary: { type: Number, default: 0 },
    },
    bankDetails: {
      accountNumber: String,
      ifsc: String,
      bankName: String,
    },
    profilePic: String,
    status: {
      type: String,
      enum: ['active', 'inactive', 'resigned', 'terminated'],
      default: 'active',
      index: true,
    },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

employeeSchema.virtual('fullName').get(function () {
  return `${this.firstName} ${this.lastName}`;
});

// Auto-compute netSalary
employeeSchema.pre('save', function () {
  if (this.salary) {
    const { basic = 0, hra = 0, allowances = 0, deductions = 0 } = this.salary;
    this.salary.netSalary = Math.max(0, basic + hra + allowances - deductions);
  }
});

export default mongoose.model('Employee', employeeSchema);