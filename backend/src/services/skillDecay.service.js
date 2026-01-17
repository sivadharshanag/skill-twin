import Skill from '../models/Skill.model.js';

/**
 * Skill Decay Detection Service (Phase 2.2)
 * Identifies skills at risk and calculates decay
 */

/**
 * Get all decaying skills for a user
 * @param {string} userId - User ID
 * @returns {Array} - Skills at risk with decay info
 */
export const getDecayingSkills = async (userId) => {
  try {
    // Find skills that have been practiced before (lastPracticed exists)
    const skills = await Skill.find({ 
      userId, 
      lastPracticed: { $exists: true, $ne: null }
    })
    .sort({ lastPracticed: 1 }) // Oldest first
    .lean();
    
    // Calculate decay for each skill
    const decayingSkills = skills
      .map(skill => {
        const skillDoc = new Skill(skill);
        const decay = skillDoc.calculateDecay();
        
        return {
          ...skill,
          decay: {
            daysSincePractice: decay.daysSincePractice,
            decayPercentage: decay.decayPercentage,
            severity: decay.severity,
            isDecaying: decay.isDecaying
          }
        };
      })
      .filter(skill => skill.decay.isDecaying) // Only decaying skills
      .sort((a, b) => b.decay.daysSincePractice - a.decay.daysSincePractice); // Most neglected first
    
    return decayingSkills;
  } catch (error) {
    console.error('Error getting decaying skills:', error);
    throw error;
  }
};

/**
 * Apply decay to all user's skills (run by cron)
 * @param {string} userId - User ID (optional, if null applies to all users)
 * @returns {Object} - Decay statistics
 */
export const applyDecayToSkills = async (userId = null) => {
  try {
    const query = userId ? { userId } : {};
    const skills = await Skill.find({
      ...query,
      lastPracticed: { $exists: true, $ne: null }
    });
    
    let decayApplied = 0;
    let totalDecayAmount = 0;
    
    for (const skill of skills) {
      const result = skill.applyDecay();
      if (result.applied) {
        await skill.save();
        decayApplied++;
        totalDecayAmount += result.decayAmount;
      }
    }
    
    return {
      skillsProcessed: skills.length,
      decayApplied,
      totalDecayAmount: Math.round(totalDecayAmount * 10) / 10,
      averageDecay: decayApplied > 0 ? Math.round((totalDecayAmount / decayApplied) * 10) / 10 : 0
    };
  } catch (error) {
    console.error('Error applying decay:', error);
    throw error;
  }
};

/**
 * Get decay summary statistics for a user
 * @param {string} userId - User ID
 * @returns {Object} - Decay summary
 */
export const getDecaySummary = async (userId) => {
  try {
    const decayingSkills = await getDecayingSkills(userId);
    
    const highRisk = decayingSkills.filter(s => s.decay.severity === 'high').length;
    const mediumRisk = decayingSkills.filter(s => s.decay.severity === 'medium').length;
    
    return {
      total: decayingSkills.length,
      highRisk,
      mediumRisk,
      mostNeglected: decayingSkills.slice(0, 3).map(s => ({
        name: s.name,
        daysSincePractice: s.decay.daysSincePractice,
        mastery: s.mastery
      }))
    };
  } catch (error) {
    console.error('Error getting decay summary:', error);
    throw error;
  }
};

export default {
  getDecayingSkills,
  applyDecayToSkills,
  getDecaySummary
};
