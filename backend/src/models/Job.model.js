import mongoose from 'mongoose';

const JobSchema = new mongoose.Schema({
  recruiterId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: [true, 'Job title is required'],
    trim: true
  },
  description: {
    type: String,
    required: [true, 'Job description is required']
  },
  department: {
    type: String,
    trim: true,
    default: 'Engineering'
  },
  requiredSkills: {
    type: [String],
    default: []
  },
  experienceLevel: {
    type: String,
    enum: ['fresher', 'junior', 'mid', 'senior'],
    required: true
  },
  jobCategory: {
    type: String,
    enum: ['software', 'data-science', 'qa-automation', 'non-technical', 'business'],
    default: 'software'
  },
  location: {
    type: String,
    trim: true,
    default: 'Remote'
  },
  employmentType: {
    type: String,
    enum: ['Full-time', 'Contract', 'Part-time', 'Internship'],
    default: 'Full-time'
  },
  salaryMin: {
    type: Number,
    min: 0
  },
  salaryMax: {
    type: Number,
    min: 0
  },
  status: {
    type: String,
    enum: ['active', 'closed', 'draft'],
    default: 'active'
  },
  applicantCount: {
    type: Number,
    default: 0
  },
  openings: {
    type: Number,
    default: 1,
    min: 1
  },
  hiredCount: {
    type: Number,
    default: 0
  },
  applicationDeadline: {
    type: Date,
    required: false
  },
  // Company details
  company: {
    type: String,
    trim: true,
    default: ''
  },
  companyDescription: {
    type: String,
    trim: true,
    default: ''
  },
  companyWebsite: {
    type: String,
    trim: true,
    default: ''
  },
  companyLocation: {
    type: String,
    trim: true,
    default: ''
  }
}, {
  timestamps: true
});

// Index for efficient queries
JobSchema.index({ recruiterId: 1, status: 1 });
JobSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('Job', JobSchema);
