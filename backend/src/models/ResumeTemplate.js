import mongoose from 'mongoose';

const resumeTemplateSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
  },
  originalName: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: ['single', 'double'],
    required: true,
  },
  cloudinaryUrl: {
    type: String,
    required: true,
  },
  cloudinaryPublicId: {
    type: String,
    required: true,
    unique: true,
  },
  thumbnailUrl: {
    type: String,
  },
  fileSize: {
    type: Number,
  },
  downloads: {
    type: Number,
    default: 0,
  },
  uploadedAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
});

// Index for faster queries
resumeTemplateSchema.index({ type: 1 });
resumeTemplateSchema.index({ name: 'text' });

const ResumeTemplate = mongoose.model('ResumeTemplate', resumeTemplateSchema);

export default ResumeTemplate;
