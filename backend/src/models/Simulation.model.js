import mongoose from 'mongoose';

const simulationSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  type: {
    type: String,
    enum: ['internship', 'interview', 'project', 'assessment'],
    default: 'internship'
  },
  targetRole: {
    type: String
  },
  // Results
  successProbability: {
    type: Number,
    min: 0,
    max: 100
  },
  riskLevel: {
    type: String,
    enum: ['low', 'medium', 'high']
  },
  confidenceUnderPressure: {
    type: Number,
    min: 0,
    max: 100
  },
  // Detailed analysis
  failureAreas: [{
    area: { type: String },
    probability: { type: Number },
    reason: { type: String }
  }],
  strengths: [{
    area: { type: String },
    confidence: { type: Number }
  }],
  // AI Recommendations
  aiInsight: {
    observation: { type: String },
    impact: { type: String },
    advice: { type: String }
  },
  // Skill snapshot at time of simulation
  skillSnapshot: [{
    name: { type: String },
    mastery: { type: Number },
    stability: { type: Number },
    confidence: { type: Number },
    retention: { type: Number }
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Index for user's simulation history
simulationSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.model('Simulation', simulationSchema);
