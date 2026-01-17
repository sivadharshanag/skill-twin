import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['practice', 'assessment', 'task_completed', 'simulation', 'milestone', 'skill_update'],
    required: true
  },
  action: {
    type: String,
    required: true
  },
  details: {
    skillName: { type: String },
    taskId: { type: mongoose.Schema.Types.ObjectId },
    previousValue: { type: Number },
    newValue: { type: Number },
    improvement: { type: Number }
  },
  impact: {
    type: String
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Indexes for faster queries (Phase 2.1 Performance)
activitySchema.index({ userId: 1, createdAt: -1 }); // Recent activities
activitySchema.index({ userId: 1, type: 1, createdAt: -1 }); // Filter by type
activitySchema.index({ 'details.skillName': 1, createdAt: -1 }); // Skill-specific activities

export default mongoose.model('Activity', activitySchema);
