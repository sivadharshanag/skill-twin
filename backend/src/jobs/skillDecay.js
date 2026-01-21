import cron from 'node-cron';
import Skill from '../models/Skill.model.js';
import User from '../models/User.model.js';
import Activity from '../models/Activity.model.js';

/**
 * Skill Decay System
 * 
 * This job runs daily at 3 AM to apply skill decay to skills that haven't been practiced.
 * 
 * Decay Rules:
 * - No decay for first 7 days
 * - After 7 days: gradual decay begins
 * - Retention decays fastest (2% per week)
 * - Stability decays moderately (1.5% per week)
 * - Mastery decays slowest (1% per week)
 * - Confidence decays with retention (1.8% per week)
 * 
 * After 30 days without practice: significant degradation
 * After 60 days: skill returns to weak status
 */

const DECAY_RATES = {
  mastery: 0.14,      // ~1% per week (0.14% per day)
  stability: 0.21,    // ~1.5% per week
  confidence: 0.26,   // ~1.8% per week
  retention: 0.28     // ~2% per week
};

const DECAY_GRACE_PERIOD = 7; // Days before decay starts

async function applySkillDecay() {
  try {
    console.log('🕐 Starting skill decay job...');
    const now = new Date();
    
    // Find all skills that haven't been practiced in over 7 days
    const skills = await Skill.find({
      $or: [
        { lastPracticed: { $lt: new Date(now - DECAY_GRACE_PERIOD * 24 * 60 * 60 * 1000) } },
        { lastPracticed: null }
      ]
    });
    
    console.log(`📊 Found ${skills.length} skills eligible for decay`);
    
    let decayedCount = 0;
    const bulkUpdates = [];
    const activitiesToCreate = [];
    
    for (const skill of skills) {
      const daysSinceLastPractice = skill.lastPracticed
        ? Math.floor((now - new Date(skill.lastPracticed)) / (1000 * 60 * 60 * 24))
        : 999; // Large number if never practiced
      
      // Skip if within grace period
      if (daysSinceLastPractice <= DECAY_GRACE_PERIOD) {
        continue;
      }
      
      // Calculate decay amount (exponential decay after 30 days)
      const decayMultiplier = daysSinceLastPractice > 30 
        ? 1.5 // Accelerated decay after 30 days
        : 1.0;
      
      const previousValues = {
        mastery: skill.mastery,
        stability: skill.stability,
        confidence: skill.confidence,
        retention: skill.retention
      };
      
      // Apply decay
      const masteryDecay = Math.min(skill.mastery, DECAY_RATES.mastery * decayMultiplier);
      const stabilityDecay = Math.min(skill.stability, DECAY_RATES.stability * decayMultiplier);
      const confidenceDecay = Math.min(skill.confidence, DECAY_RATES.confidence * decayMultiplier);
      const retentionDecay = Math.min(skill.retention, DECAY_RATES.retention * decayMultiplier);
      
      const newMastery = Math.max(0, skill.mastery - masteryDecay);
      const newStability = Math.max(0, skill.stability - stabilityDecay);
      const newConfidence = Math.max(0, skill.confidence - confidenceDecay);
      const newRetention = Math.max(0, skill.retention - retentionDecay);
      
      // Calculate new status
      const avgScore = (newMastery + newStability + newConfidence + newRetention) / 4;
      let newStatus = 'weak';
      if (avgScore >= 70) newStatus = 'strong';
      else if (avgScore >= 50) newStatus = 'developing';
      
      // Only update if there's meaningful decay (> 0.1)
      const totalDecay = masteryDecay + stabilityDecay + confidenceDecay + retentionDecay;
      if (totalDecay < 0.1) {
        continue;
      }
      
      // Prepare bulk update
      bulkUpdates.push({
        updateOne: {
          filter: { _id: skill._id },
          update: {
            $set: {
              mastery: Math.round(newMastery * 10) / 10,
              stability: Math.round(newStability * 10) / 10,
              confidence: Math.round(newConfidence * 10) / 10,
              retention: Math.round(newRetention * 10) / 10,
              status: newStatus,
              updatedAt: now
            }
          }
        }
      });
      
      // Log activity for significant decay (status change or > 5% total decay)
      const statusChanged = newStatus !== skill.status;
      if (statusChanged || totalDecay > 5) {
        activitiesToCreate.push({
          userId: skill.userId,
          type: 'decay',
          action: `${skill.name} skill decayed due to ${daysSinceLastPractice} days of inactivity`,
          details: {
            skillName: skill.name,
            daysSinceLastPractice,
            previousStatus: skill.status,
            newStatus: newStatus,
            decay: {
              mastery: Math.round(masteryDecay * 10) / 10,
              stability: Math.round(stabilityDecay * 10) / 10,
              confidence: Math.round(confidenceDecay * 10) / 10,
              retention: Math.round(retentionDecay * 10) / 10
            }
          },
          impact: statusChanged 
            ? `Status changed from ${skill.status} to ${newStatus}`
            : `Skill degraded by ${Math.round(totalDecay)}%`
        });
      }
      
      decayedCount++;
    }
    
    // Execute bulk updates
    if (bulkUpdates.length > 0) {
      await Skill.bulkWrite(bulkUpdates);
      console.log(`✅ Applied decay to ${decayedCount} skills`);
    } else {
      console.log(`✅ No skills needed decay today`);
    }
    
    // Create activity logs
    if (activitiesToCreate.length > 0) {
      await Activity.insertMany(activitiesToCreate);
      console.log(`📝 Logged ${activitiesToCreate.length} decay events`);
    }
    
    // Update user readiness scores for affected users
    const affectedUserIds = [...new Set(skills.map(s => s.userId.toString()))];
    for (const userId of affectedUserIds) {
      await recalculateUserReadiness(userId);
    }
    
    console.log('✅ Skill decay job completed successfully');
  } catch (error) {
    console.error('❌ Skill decay job failed:', error);
  }
}

/**
 * Recalculate user's overall readiness score
 */
async function recalculateUserReadiness(userId) {
  try {
    const skills = await Skill.find({ userId });
    
    if (skills.length === 0) {
      return;
    }
    
    // Calculate average across all skills
    const avgMastery = skills.reduce((sum, s) => sum + s.mastery, 0) / skills.length;
    const avgConfidence = skills.reduce((sum, s) => sum + s.confidence, 0) / skills.length;
    const avgStability = skills.reduce((sum, s) => sum + s.stability, 0) / skills.length;
    
    // Weighted readiness score: Mastery 40%, Confidence 35%, Stability 25%
    const readinessScore = Math.round(
      (avgMastery * 0.40) + (avgConfidence * 0.35) + (avgStability * 0.25)
    );
    
    // Determine risk level
    let riskLevel = 'high';
    if (readinessScore >= 70) riskLevel = 'low';
    else if (readinessScore >= 50) riskLevel = 'medium';
    
    // Update user
    await User.findByIdAndUpdate(userId, {
      readinessScore,
      riskLevel
    });
  } catch (error) {
    console.error(`Failed to recalculate readiness for user ${userId}:`, error);
  }
}

/**
 * Start the skill decay cron job
 * Runs every day at 3:00 AM
 */
export function startSkillDecayJob() {
  // Run daily at 3 AM (00 3 * * *)
  cron.schedule('0 3 * * *', applySkillDecay, {
    timezone: 'UTC'
  });
  
  console.log('⏰ Skill decay job scheduled (daily at 3:00 AM UTC)');
  
  // Optional: Run immediately on startup for testing (comment out in production)
  // Disabled temporarily for debugging
  // if (process.env.NODE_ENV === 'development') {
  //   console.log('🧪 Running skill decay job immediately (development mode)...');
  //   setTimeout(applySkillDecay, 5000); // Run after 5 seconds
  // }
}

// Export for manual testing
export { applySkillDecay };
