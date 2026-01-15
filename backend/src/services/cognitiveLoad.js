/**
 * Cognitive Load Calculator
 * 
 * Intelligence layer that determines WHEN a student should learn something
 * Based on current roadmap commitment, SkillTwin stability, and available time
 */

/**
 * Calculate user's current weekly time commitment from roadmap
 * @param {Object} roadmap - User's current roadmap data
 * @returns {number} Total hours per week currently committed
 */
export const calculateCurrentLoad = (roadmap) => {
  if (!roadmap) return 0;
  
  let totalHoursPerWeek = 0;
  
  // Calculate from weeks structure (new roadmap format)
  if (roadmap.weeks && roadmap.weeks.length > 0) {
    // Sum up hours from incomplete tasks in current and next few weeks
    const currentWeekNumber = roadmap.weeks.find(w => w.progress < 100)?.number || 1;
    const relevantWeeks = roadmap.weeks.filter(w => 
      w.number >= currentWeekNumber && w.number < currentWeekNumber + 4
    );
    
    relevantWeeks.forEach(week => {
      week.tasks.forEach(task => {
        if (!task.completed) {
          // Extract hours from duration string (e.g., "2h" or "1.5h")
          const hours = parseFloat(task.duration) || 1;
          totalHoursPerWeek += hours / 4; // Spread across 4 weeks
        }
      });
    });
  }
  
  // Fallback to milestones structure (old roadmap format)
  if (roadmap.milestones && roadmap.milestones.length > 0) {
    const currentDate = new Date();
    const fourWeeksFromNow = new Date();
    fourWeeksFromNow.setDate(currentDate.getDate() + 28);
    
    roadmap.milestones.forEach(milestone => {
      const milestoneDate = new Date(milestone.targetDate);
      
      // Only count milestones that are upcoming/active
      if (milestoneDate >= currentDate && milestoneDate <= fourWeeksFromNow) {
        // Estimate 2 hours per skill on average
        const estimatedHours = (milestone.skills?.length || 1) * 2;
        totalHoursPerWeek += estimatedHours / 4; // Spread across 4 weeks
      }
    });
  }
  
  // Factor in practice schedule
  if (roadmap.practiceSchedule) {
    totalHoursPerWeek += roadmap.practiceSchedule.hoursPerWeek || 0;
  }
  
  return Math.round(totalHoursPerWeek * 10) / 10; // Round to 1 decimal
};

/**
 * Calculate SkillTwin stability score (0-100)
 * Lower score = more unstable = less capacity for new learning
 */
export const calculateStabilityScore = (skillTwin) => {
  if (!skillTwin) return 100; // Assume stable if no data
  
  let stabilityScore = 100;
  
  // Check for skill gaps (skills below threshold)
  const skills = skillTwin.skills || {};
  const skillValues = Object.values(skills);
  
  if (skillValues.length > 0) {
    const averageSkill = skillValues.reduce((a, b) => a + b, 0) / skillValues.length;
    const variance = skillValues.reduce((sum, val) => sum + Math.pow(val - averageSkill, 2), 0) / skillValues.length;
    
    // High variance = unstable skillset
    stabilityScore -= variance * 2;
  }
  
  // Check recent performance (if available)
  if (skillTwin.recentPerformance) {
    const avgPerformance = skillTwin.recentPerformance.averageScore || 70;
    if (avgPerformance < 60) {
      stabilityScore -= 20; // Poor recent performance
    } else if (avgPerformance < 70) {
      stabilityScore -= 10;
    }
  }
  
  // Check stress/overload indicators
  if (skillTwin.overloadRisk && skillTwin.overloadRisk > 0.7) {
    stabilityScore -= 30; // High overload risk
  } else if (skillTwin.overloadRisk && skillTwin.overloadRisk > 0.5) {
    stabilityScore -= 15;
  }
  
  return Math.max(0, Math.min(100, stabilityScore));
};

/**
 * Main cognitive load analysis function
 * Returns detailed analysis and recommendations
 */
export const analyzeCognitiveLoad = (user, course, roadmap, skillTwin) => {
  // 1. Calculate current load
  const currentLoad = calculateCurrentLoad(roadmap);
  
  // 2. Calculate new total load
  const newCourseLoad = course.weeklyCommitment || 5;
  const totalLoad = currentLoad + newCourseLoad;
  
  // 3. Determine available capacity (assume 15 hours/week max for sustainable learning)
  const maxSustainableHours = 15;
  const loadPercentage = Math.round((totalLoad / maxSustainableHours) * 100);
  
  // 4. Calculate stability
  const stabilityScore = calculateStabilityScore(skillTwin);
  
  // 5. Calculate success probability
  // Based on load and stability
  let successProbability = 100;
  
  // Load impact
  if (totalLoad > 20) {
    successProbability -= 60; // Extreme overload
  } else if (totalLoad > 15) {
    successProbability -= 40; // High overload
  } else if (totalLoad > 12) {
    successProbability -= 20; // Moderate overload
  } else if (totalLoad > 10) {
    successProbability -= 10; // Slight overload
  }
  
  // Stability impact
  if (stabilityScore < 50) {
    successProbability -= 30;
  } else if (stabilityScore < 70) {
    successProbability -= 15;
  }
  
  // Course difficulty impact
  if (course.difficulty === 'advanced' && stabilityScore < 70) {
    successProbability -= 10;
  }
  
  successProbability = Math.max(0, Math.min(100, successProbability));
  
  // 6. Generate recommendation
  let recommendation = 'good';
  let warningLevel = 'none';
  let message = '';
  
  if (totalLoad > 15) {
    recommendation = 'delay';
    warningLevel = 'high';
    message = `⚠️ High overload risk! Adding this course will create ${totalLoad}hrs/week commitment (${loadPercentage}% of capacity). Success probability: ${successProbability}%. Recommend delaying 4-6 weeks.`;
  } else if (totalLoad > 12) {
    recommendation = 'caution';
    warningLevel = 'medium';
    message = `⚠️ Moderate overload risk. Total commitment: ${totalLoad}hrs/week. Success probability: ${successProbability}%. Consider starting after current milestones.`;
  } else if (totalLoad > 10) {
    recommendation = 'acceptable';
    warningLevel = 'low';
    message = `✓ Acceptable load. Total: ${totalLoad}hrs/week. Success probability: ${successProbability}%. Monitor your progress closely.`;
  } else {
    recommendation = 'optimal';
    warningLevel = 'none';
    message = `✓ Optimal timing! Current load: ${currentLoad}hrs/week + Course: ${newCourseLoad}hrs/week = ${totalLoad}hrs/week. Success probability: ${successProbability}%.`;
  }
  
  // 7. Calculate suggested start date
  let suggestedStartWeek = 0; // 0 = now
  if (recommendation === 'delay') {
    suggestedStartWeek = 6;
  } else if (recommendation === 'caution') {
    suggestedStartWeek = 4;
  }
  
  return {
    currentLoad,
    newCourseLoad,
    totalLoad,
    loadPercentage,
    stabilityScore,
    successProbability,
    recommendation,
    warningLevel,
    message,
    suggestedStartWeek,
    details: {
      maxSustainableHours,
      courseImpact: course.skillTwinImpact,
      estimatedCompletionWeeks: course.durationWeeks
    }
  };
};

/**
 * Check if course prerequisites are met
 */
export const checkPrerequisites = (course, userSkills) => {
  if (!course.prerequisites || course.prerequisites.length === 0) {
    return { met: true, missing: [] };
  }
  
  const missing = [];
  
  course.prerequisites.forEach(prereq => {
    // Check if user has completed this course or has the skill
    const hasSkill = userSkills && userSkills[prereq] && userSkills[prereq] > 50;
    if (!hasSkill) {
      missing.push(prereq);
    }
  });
  
  return {
    met: missing.length === 0,
    missing
  };
};

/**
 * Calculate optimal insertion point in roadmap
 * Returns suggested week number to start the course
 */
export const calculateOptimalStartWeek = (roadmap, course, cognitiveAnalysis) => {
  if (!roadmap || cognitiveAnalysis.recommendation === 'optimal') {
    return 1; // Start next week
  }
  
  // Find the lightest period in the roadmap
  const weeklyLoads = [];
  
  for (let week = 1; week <= 12; week++) {
    // Calculate load for this specific week
    const weekLoad = calculateLoadForWeek(roadmap, week);
    weeklyLoads.push({ week, load: weekLoad });
  }
  
  // Sort by load (ascending)
  weeklyLoads.sort((a, b) => a.load - b.load);
  
  // Find first week where adding course doesn't cause overload
  for (const weekData of weeklyLoads) {
    if (weekData.load + course.weeklyCommitment <= 12) {
      return weekData.week;
    }
  }
  
  // If all weeks are heavy, suggest after roadmap
  return 12;
};

/**
 * Helper: Calculate load for a specific week
 */
const calculateLoadForWeek = (roadmap, weekNumber) => {
  let load = 0;
  const targetDate = new Date();
  targetDate.setDate(targetDate.getDate() + (weekNumber * 7));
  
  if (roadmap.milestones) {
    roadmap.milestones.forEach(milestone => {
      const milestoneDate = new Date(milestone.targetDate);
      const weeksDiff = Math.abs((milestoneDate - targetDate) / (7 * 24 * 60 * 60 * 1000));
      
      if (weeksDiff < 1) {
        load += (milestone.skills?.length || 1) * 2;
      }
    });
  }
  
  return load;
};

/**
 * Generate timeline integration plan
 * Shows how course modules will be inserted into roadmap
 */
export const generateTimelineIntegration = (roadmap, course, startWeek) => {
  const integration = [];
  
  course.modules.forEach((module, index) => {
    integration.push({
      week: startWeek + index,
      courseWeek: module.week,
      topic: module.topic,
      hours: module.hours,
      type: 'course-module',
      courseTitle: course.title
    });
  });
  
  return integration;
};
