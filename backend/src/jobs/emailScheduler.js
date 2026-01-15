import cron from 'node-cron';
import User from '../models/User.model.js';
import Skill from '../models/Skill.model.js';
import emailService from '../services/email.service.js';
import geminiService from '../services/gemini.service.js';
import { differenceInDays, format, startOfWeek, endOfWeek } from 'date-fns';

// Daily Reminder Job - Runs every hour to check for users needing reminders
export function startDailyReminderJob() {
  cron.schedule('0 * * * *', async () => {
    try {
      console.log('🔔 Running daily reminder check...');
      const currentHour = new Date().getHours();
      const currentDay = format(new Date(), 'EEE');

      // Find users who want reminders at this time on this day
      const users = await User.find({
        'emailPreferences.dailyReminder': true,
        'onboarding.completed': true,
        'emailPreferences.reminderDays': currentDay
      });

      for (const user of users) {
        const [hour, minute] = (user.emailPreferences.reminderTime || '18:45').split(':');
        const reminderHour = parseInt(hour);

        if (currentHour === reminderHour) {
          // Generate today's learning plan
          const todaysPlan = await generateDailyPlan(user);
          await emailService.sendDailyReminder(user, todaysPlan, geminiService);
        }
      }

      console.log(`✅ Daily reminder check complete - ${users.length} users checked`);
    } catch (error) {
      console.error('Error in daily reminder job:', error);
    }
  });

  console.log('✅ Daily reminder job started (runs every hour)');
}

// Weekly Report Job - Runs every Sunday at 8 PM
export function startWeeklyReportJob() {
  cron.schedule('0 20 * * 0', async () => {
    try {
      console.log('📊 Running weekly report generation...');

      const users = await User.find({
        'emailPreferences.weeklyReport': true,
        'onboarding.completed': true
      });

      for (const user of users) {
        const weekStats = await calculateWeekStats(user);
        await emailService.sendWeeklyReport(user, weekStats);
        
        // Reset weekly progress
        user.weeklyProgress.currentWeek += 1;
        user.weeklyProgress.goalTrackHours = 0;
        user.weeklyProgress.personalTrackHours = 0;
        user.weeklyProgress.sessionsCompleted = 0;
        user.weeklyProgress.lastReset = new Date();
        await user.save();
      }

      console.log(`✅ Weekly reports sent to ${users.length} users`);
    } catch (error) {
      console.error('Error in weekly report job:', error);
    }
  });

  console.log('✅ Weekly report job started (runs every Sunday at 8 PM)');
}

// Skill Decay Check Job - Runs daily at 9 AM
export function startSkillDecayCheckJob() {
  cron.schedule('0 9 * * *', async () => {
    try {
      console.log('⚠️ Running skill decay check...');

      const users = await User.find({
        'emailPreferences.decayWarnings': true,
        'onboarding.completed': true
      });

      for (const user of users) {
        const decayedSkills = await findDecayedSkills(user._id);
        
        if (decayedSkills.length > 0) {
          await emailService.sendSkillDecayWarning(user, decayedSkills);
        }
      }

      console.log('✅ Skill decay check complete');
    } catch (error) {
      console.error('Error in skill decay check job:', error);
    }
  });

  console.log('✅ Skill decay check job started (runs daily at 9 AM)');
}

// Motivation Check Job - Runs daily at noon to check for inactive users
export function startMotivationCheckJob() {
  cron.schedule('0 12 * * *', async () => {
    try {
      console.log('💪 Running motivation check...');

      const threeDaysAgo = new Date();
      threeDaysAgo.setDate(threeDaysAgo.getDate() - 3);

      const users = await User.find({
        'emailPreferences.motivationalEmails': true,
        'onboarding.completed': true,
        'updatedAt': { $lt: threeDaysAgo }
      });

      for (const user of users) {
        const daysSinceActive = differenceInDays(new Date(), user.updatedAt);
        
        if (daysSinceActive >= 3) {
          const pattern = {
            description: `Inactive for ${daysSinceActive} days`,
            message: `We haven't seen you in ${daysSinceActive} days. We miss you!`
          };
          await emailService.sendEncouragementEmail(user, pattern, geminiService);
        }
      }

      console.log(`✅ Motivation check complete - ${users.length} users checked`);
    } catch (error) {
      console.error('Error in motivation check job:', error);
    }
  });

  console.log('✅ Motivation check job started (runs daily at noon)');
}

// Interview Prep Reminder - Runs daily to check target dates
export function startInterviewPrepReminderJob() {
  cron.schedule('0 10 * * *', async () => {
    try {
      console.log('🎯 Running interview prep reminder check...');

      const users = await User.find({
        'onboarding.completed': true,
        'onboarding.targetDate': { $exists: true, $ne: null }
      });

      for (const user of users) {
        const daysLeft = differenceInDays(user.onboarding.targetDate, new Date());
        
        // Send reminders at 30, 14, 7, 3, and 1 day milestones
        if ([30, 14, 7, 3, 1].includes(daysLeft)) {
          await emailService.sendInterviewPrepReminder(user, daysLeft);
        }
      }

      console.log('✅ Interview prep reminder check complete');
    } catch (error) {
      console.error('Error in interview prep reminder job:', error);
    }
  });

  console.log('✅ Interview prep reminder job started (runs daily at 10 AM)');
}

// Helper Functions

async function generateDailyPlan(user) {
  try {
    const totalMinutes = (user.onboarding.hoursPerDay || 2) * 60;
    const goalMinutes = Math.floor(totalMinutes * 0.7);
    const personalMinutes = totalMinutes - goalMinutes;

    const goalSkills = user.learningTracks.goalTrack.skills || [];
    const personalSkills = user.learningTracks.personalTrack.skills || [];

    // Simple distribution of time across skills
    const goalTrack = goalSkills.slice(0, 3).map((skill, index) => ({
      skill,
      duration: Math.floor(goalMinutes / Math.min(goalSkills.length, 3)),
      activity: index === 0 ? 'Practice problems' : index === 1 ? 'Watch tutorial' : 'Build mini-project'
    }));

    const personalTrack = personalSkills.slice(0, 2).map((skill, index) => ({
      skill,
      duration: Math.floor(personalMinutes / Math.min(personalSkills.length, 2)),
      activity: index === 0 ? 'Explore concept' : 'Read documentation'
    }));

    return {
      totalMinutes,
      goalTrack,
      personalTrack,
      skills: [...goalSkills, ...personalSkills],
      tip: getRandomTip()
    };
  } catch (error) {
    console.error('Error generating daily plan:', error);
    return {
      totalMinutes: 120,
      goalTrack: [],
      personalTrack: [],
      skills: [],
      tip: 'Focus on one thing at a time!'
    };
  }
}

async function calculateWeekStats(user) {
  try {
    const weekStart = startOfWeek(new Date());
    const weekEnd = endOfWeek(new Date());

    // Get skills practiced this week (from Activity model if available)
    const userSkills = await Skill.find({ user: user._id });
    const skillsLearned = userSkills.length;

    const totalHours = user.weeklyProgress.goalTrackHours + user.weeklyProgress.personalTrackHours;
    const targetHours = user.weeklyProgress.targetGoalHours + user.weeklyProgress.targetPersonalHours;

    const achievements = [];
    if (totalHours >= targetHours) achievements.push('🎯 Met weekly goal!');
    if (user.weeklyProgress.sessionsCompleted >= 5) achievements.push('🔥 5+ learning sessions!');
    if (skillsLearned >= 3) achievements.push('⭐ Practiced 3+ skills!');

    return {
      weekNumber: user.weeklyProgress.currentWeek || 1,
      totalHours,
      targetHours: targetHours || (user.onboarding.hoursPerDay * 7),
      goalTrackHours: user.weeklyProgress.goalTrackHours,
      personalTrackHours: user.weeklyProgress.personalTrackHours,
      skillsLearned,
      sessionsCompleted: user.weeklyProgress.sessionsCompleted,
      achievements,
      nextWeekPlan: `Continue focusing on ${user.learningTracks.goalTrack.currentFocus || 'your goals'}!`
    };
  } catch (error) {
    console.error('Error calculating week stats:', error);
    return {
      weekNumber: 1,
      totalHours: 0,
      targetHours: 14,
      goalTrackHours: 0,
      personalTrackHours: 0,
      skillsLearned: 0,
      sessionsCompleted: 0,
      achievements: [],
      nextWeekPlan: 'Start strong!'
    };
  }
}

async function findDecayedSkills(userId) {
  try {
    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

    const skills = await Skill.find({
      user: userId,
      lastPracticed: { $lt: fourteenDaysAgo }
    }).limit(5);

    return skills.map(skill => ({
      name: skill.name,
      daysSince: differenceInDays(new Date(), skill.lastPracticed || skill.createdAt)
    }));
  } catch (error) {
    console.error('Error finding decayed skills:', error);
    return [];
  }
}

function getRandomTip() {
  const tips = [
    'Focus on understanding, not just completing. Quality over quantity!',
    'Take short breaks every 25 minutes (Pomodoro technique).',
    'Explain concepts to yourself out loud - it reinforces learning.',
    'Build something with what you learn, no matter how small.',
    'Don\'t compare your progress to others - focus on your journey.',
    'Struggle is part of learning. Embrace the challenge!',
    'Review what you learned yesterday before starting something new.',
    'Keep a learning journal - write down what you learned today.'
  ];
  return tips[Math.floor(Math.random() * tips.length)];
}

// Initialize all jobs
export function startAllEmailJobs() {
  startDailyReminderJob();
  startWeeklyReportJob();
  startSkillDecayCheckJob();
  startMotivationCheckJob();
  startInterviewPrepReminderJob();
  console.log('✅ All email scheduling jobs started');
}

export default {
  startAllEmailJobs,
  startDailyReminderJob,
  startWeeklyReportJob,
  startSkillDecayCheckJob,
  startMotivationCheckJob,
  startInterviewPrepReminderJob
};
