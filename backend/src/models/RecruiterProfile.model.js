import mongoose from 'mongoose';

const RecruiterProfileSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true
  },
  company: {
    type: String,
    required: [true, 'Company name is required'],
    trim: true
  },
  companyDescription: {
    type: String,
    default: ''
  },
  companyWebsite: {
    type: String,
    default: ''
  },
  companyLocation: {
    type: String,
    default: ''
  },
  companySize: {
    type: String,
    enum: ['1-10', '11-50', '51-200', '201-500', '500+'],
    default: '11-50'
  },
  industry: {
    type: String,
    default: 'Technology'
  },
  position: {
    type: String,
    default: ''
  },
  department: {
    type: String,
    default: ''
  },
  linkedinUrl: {
    type: String,
    default: ''
  },
  phone: {
    type: String,
    default: ''
  },
  profileComplete: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

export default mongoose.model('RecruiterProfile', RecruiterProfileSchema);
