import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import { format } from 'date-fns';

dotenv.config();

// Create transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

// Helper: Generate motivational content using Gemini
async function generateMotivationalContent(user, context, geminiService) {
  try {
    const prompt = `Generate a motivational message for ${user.name} who is learning ${context.skills?.join(', ') || 'programming'}. 
Context: ${context.type || 'daily reminder'}
Recent progress: ${context.progress || 'starting journey'}
Tone: Encouraging, personal, brief (2-3 sentences max).
Return only the message text.`;
    
    const response = await geminiService.analyzeWithGemini(prompt);
    return response || "Keep pushing forward! Every hour you invest brings you closer to your goals.";
  } catch (error) {
    console.error('Error generating motivational content:', error);
    return "Stay consistent and focused. Your future self will thank you!";
  }
}

// Daily Reminder Email
export async function sendDailyReminder(user, todaysPlan, geminiService) {
  try {
    const motivationalMsg = await generateMotivationalContent(user, {
      type: 'daily reminder',
      skills: todaysPlan.skills,
      progress: `Week ${user.weeklyProgress.currentWeek}`
    }, geminiService);

    const goalTrackHtml = todaysPlan.goalTrack?.map(item => 
      `<li><strong>${item.skill}</strong> - ${item.duration} mins (${item.activity})</li>`
    ).join('') || '<li>No goal track items today</li>';

    const personalTrackHtml = todaysPlan.personalTrack?.map(item => 
      `<li><strong>${item.skill}</strong> - ${item.duration} mins (${item.activity})</li>`
    ).join('') || '<li>No personal exploration today</li>';

    const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; }
    .content { padding: 20px; }
    .section { margin: 20px 0; padding: 15px; background: #f8f9fa; border-radius: 8px; }
    .section h3 { margin-top: 0; color: #667eea; }
    .track { margin: 10px 0; }
    .track h4 { color: #555; margin-bottom: 10px; }
    ul { padding-left: 20px; }
    li { margin: 8px 0; }
    .cta-button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 15px 0; }
    .footer { text-align: center; padding: 20px; color: #999; font-size: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>🚀 Your Daily Learning Plan</h1>
    <p>${format(new Date(), 'EEEE, MMMM d, yyyy')}</p>
  </div>
  
  <div class="content">
    <div class="section">
      <p><em>"${motivationalMsg}"</em></p>
    </div>
    
    <div class="section">
      <h3>📋 Today's Schedule (${todaysPlan.totalMinutes || 120} minutes)</h3>
      
      <div class="track">
        <h4>🎯 Goal Track (70%)</h4>
        <ul>${goalTrackHtml}</ul>
      </div>
      
      <div class="track">
        <h4>🌟 Personal Exploration (30%)</h4>
        <ul>${personalTrackHtml}</ul>
      </div>
    </div>
    
    <div class="section">
      <h3>💡 Quick Tip</h3>
      <p>${todaysPlan.tip || 'Focus on understanding, not just completing. Quality over quantity!'}</p>
    </div>
    
    <div style="text-align: center;">
      <a href="https://skill-twin-nu.vercel.app/overview" class="cta-button">Start Learning Now</a>
    </div>
  </div>
  
  <div class="footer">
    <p>You're receiving this because you opted in for daily reminders.</p>
    <p><a href="https://skill-twin-nu.vercel.app/settings?tab=notifications">Update preferences</a></p>
  </div>
</body>
</html>`;

    await transporter.sendMail({
      from: `"SkillTwin" <${process.env.EMAIL_USER}>`,
      to: user.email,
      subject: `🚀 Your Learning Plan for ${format(new Date(), 'EEEE')}`,
      html
    });

    console.log(`✅ Daily reminder sent to ${user.email}`);
    return { success: true };
  } catch (error) {
    console.error('Error sending daily reminder:', error);
    return { success: false, error: error.message };
  }
}

// Milestone Celebration Email
export async function sendMilestoneEmail(user, achievement) {
  try {
    const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto; }
    .header { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; padding: 30px; text-align: center; }
    .content { padding: 30px; }
    .achievement { text-align: center; padding: 20px; background: #fff3cd; border-radius: 10px; margin: 20px 0; }
    .achievement h2 { font-size: 32px; margin: 10px 0; }
    .stats { display: flex; justify-content: space-around; margin: 20px 0; }
    .stat { text-align: center; }
    .stat-value { font-size: 24px; font-weight: bold; color: #667eea; }
    .cta-button { display: inline-block; background: #f5576c; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>🎉 Congratulations!</h1>
  </div>
  
  <div class="content">
    <div class="achievement">
      <h2>${achievement.icon || '🏆'} ${achievement.title}</h2>
      <p style="font-size: 18px;">${achievement.description}</p>
    </div>
    
    <p>Hi ${user.name},</p>
    <p>You've just achieved something amazing! ${achievement.personalNote || 'Keep up the excellent work!'}</p>
    
    <div class="stats">
      ${achievement.stats?.map(stat => `
        <div class="stat">
          <div class="stat-value">${stat.value}</div>
          <div>${stat.label}</div>
        </div>
      `).join('') || ''}
    </div>
    
    <p style="text-align: center;">
      <a href="https://skill-twin-nu.vercel.app/overview" class="cta-button">View Your Progress</a>
    </p>
  </div>
</body>
</html>`;

    await transporter.sendMail({
      from: `"SkillTwin" <${process.env.EMAIL_USER}>`,
      to: user.email,
      subject: `🎉 ${achievement.title}`,
      html
    });

    console.log(`✅ Milestone email sent to ${user.email}`);
    return { success: true };
  } catch (error) {
    console.error('Error sending milestone email:', error);
    return { success: false, error: error.message };
  }
}

// Skill Decay Warning Email
export async function sendSkillDecayWarning(user, decayedSkills) {
  try {
    const skillsHtml = decayedSkills.map(skill => 
      `<li><strong>${skill.name}</strong> - Last practiced ${skill.daysSince} days ago</li>`
    ).join('');

    const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto; }
    .header { background: linear-gradient(135deg, #fa709a 0%, #fee140 100%); color: white; padding: 20px; text-align: center; }
    .content { padding: 20px; }
    .warning { background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; }
    .skills-list { background: #f8f9fa; padding: 15px; border-radius: 8px; }
    ul { padding-left: 20px; }
    li { margin: 8px 0; }
    .cta-button { display: inline-block; background: #ffc107; color: #333; padding: 12px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; }
  </style>
</head>
<body>
  <div class="header">
    <h1>⚠️ Skill Decay Alert</h1>
  </div>
  
  <div class="content">
    <p>Hi ${user.name},</p>
    
    <div class="warning">
      <p><strong>Some of your skills need attention!</strong></p>
      <p>Skills that aren't practiced regularly tend to fade. Let's refresh them before they get rusty.</p>
    </div>
    
    <div class="skills-list">
      <h3>Skills needing practice:</h3>
      <ul>${skillsHtml}</ul>
    </div>
    
    <p>Just 15-20 minutes of practice can help reinforce these skills. Consider adding one to your personal exploration track!</p>
    
    <p style="text-align: center;">
      <a href="https://skill-twin-nu.vercel.app/overview" class="cta-button">Practice Now</a>
    </p>
  </div>
</body>
</html>`;

    await transporter.sendMail({
      from: `"SkillTwin" <${process.env.EMAIL_USER}>`,
      to: user.email,
      subject: '⚠️ Time to refresh some skills!',
      html
    });

    console.log(`✅ Skill decay warning sent to ${user.email}`);
    return { success: true };
  } catch (error) {
    console.error('Error sending decay warning:', error);
    return { success: false, error: error.message };
  }
}

// Weekly Report Email
export async function sendWeeklyReport(user, weekStats) {
  try {
    const progressPercent = Math.min(100, (weekStats.totalHours / weekStats.targetHours) * 100);
    
    const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; }
    .content { padding: 20px; }
    .stats-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin: 20px 0; }
    .stat-card { background: #f8f9fa; padding: 15px; border-radius: 8px; text-align: center; }
    .stat-value { font-size: 32px; font-weight: bold; color: #667eea; }
    .stat-label { color: #666; margin-top: 5px; }
    .progress-bar { background: #e9ecef; height: 30px; border-radius: 15px; overflow: hidden; margin: 20px 0; }
    .progress-fill { background: linear-gradient(90deg, #667eea 0%, #764ba2 100%); height: 100%; display: flex; align-items: center; justify-content: center; color: white; font-weight: bold; }
    .achievements { background: #fff3cd; padding: 15px; border-radius: 8px; margin: 20px 0; }
    .cta-button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>📊 Your Weekly Report</h1>
    <p>Week ${weekStats.weekNumber} - ${format(new Date(), 'MMM d, yyyy')}</p>
  </div>
  
  <div class="content">
    <p>Hi ${user.name},</p>
    <p>Here's a summary of your learning journey this week:</p>
    
    <div class="progress-bar">
      <div class="progress-fill" style="width: ${progressPercent}%">${progressPercent.toFixed(0)}%</div>
    </div>
    <p style="text-align: center; color: #666;">${weekStats.totalHours}h / ${weekStats.targetHours}h completed</p>
    
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-value">${weekStats.goalTrackHours}h</div>
        <div class="stat-label">Goal Track</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${weekStats.personalTrackHours}h</div>
        <div class="stat-label">Personal Track</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${weekStats.skillsLearned}</div>
        <div class="stat-label">Skills Practiced</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">${weekStats.sessionsCompleted}</div>
        <div class="stat-label">Sessions</div>
      </div>
    </div>
    
    ${weekStats.achievements?.length > 0 ? `
    <div class="achievements">
      <h3>🏆 This Week's Achievements</h3>
      <ul>
        ${weekStats.achievements.map(a => `<li>${a}</li>`).join('')}
      </ul>
    </div>
    ` : ''}
    
    <h3>🎯 Next Week's Focus</h3>
    <p>${weekStats.nextWeekPlan || 'Continue building momentum on your goal track!'}</p>
    
    <p style="text-align: center;">
      <a href="https://skill-twin-nu.vercel.app/overview" class="cta-button">View Full Analytics</a>
    </p>
  </div>
</body>
</html>`;

    await transporter.sendMail({
      from: `"SkillTwin" <${process.env.EMAIL_USER}>`,
      to: user.email,
      subject: `📊 Your Weekly Progress Report - Week ${weekStats.weekNumber}`,
      html
    });

    console.log(`✅ Weekly report sent to ${user.email}`);
    return { success: true };
  } catch (error) {
    console.error('Error sending weekly report:', error);
    return { success: false, error: error.message };
  }
}

// Motivational Email (for users falling behind)
export async function sendEncouragementEmail(user, pattern, geminiService) {
  try {
    const motivationalMsg = await generateMotivationalContent(user, {
      type: 'encouragement',
      progress: pattern.description
    }, geminiService);

    const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto; }
    .header { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; padding: 20px; text-align: center; }
    .content { padding: 20px; }
    .quote { background: #f8f9fa; border-left: 4px solid #667eea; padding: 15px; margin: 20px 0; font-style: italic; }
    .cta-button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>💪 Keep Going!</h1>
  </div>
  
  <div class="content">
    <p>Hi ${user.name},</p>
    
    <div class="quote">
      <p>${motivationalMsg}</p>
    </div>
    
    <p>${pattern.message || 'We noticed you\'ve been less active lately. That\'s okay - everyone has off days!'}</p>
    
    <p>Remember:</p>
    <ul>
      <li>Progress isn't always linear</li>
      <li>Small consistent steps beat sporadic bursts</li>
      <li>Your goals are still waiting for you</li>
    </ul>
    
    <p>How about just 15 minutes today? Small wins build momentum.</p>
    
    <p style="text-align: center;">
      <a href="https://skill-twin-nu.vercel.app/overview" class="cta-button">Get Back on Track</a>
    </p>
  </div>
</body>
</html>`;

    await transporter.sendMail({
      from: `"SkillTwin" <${process.env.EMAIL_USER}>`,
      to: user.email,
      subject: '💪 We believe in you!',
      html
    });

    console.log(`✅ Encouragement email sent to ${user.email}`);
    return { success: true };
  } catch (error) {
    console.error('Error sending encouragement email:', error);
    return { success: false, error: error.message };
  }
}

// Interview Prep Reminder
export async function sendInterviewPrepReminder(user, daysLeft) {
  try {
    const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; color: #333; max-width: 600px; margin: 0 auto; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; }
    .content { padding: 20px; }
    .countdown { background: #fff3cd; padding: 20px; border-radius: 10px; text-align: center; margin: 20px 0; }
    .days { font-size: 48px; font-weight: bold; color: #667eea; }
    .checklist { background: #f8f9fa; padding: 15px; border-radius: 8px; }
    .cta-button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; }
  </style>
</head>
<body>
  <div class="header">
    <h1>🎯 Interview Prep Reminder</h1>
  </div>
  
  <div class="content">
    <p>Hi ${user.name},</p>
    
    <div class="countdown">
      <div class="days">${daysLeft}</div>
      <p>days until your target date</p>
    </div>
    
    <div class="checklist">
      <h3>✅ Are you ready?</h3>
      <ul>
        <li>Review your goal track skills</li>
        <li>Practice coding problems</li>
        <li>Mock interviews on SkillTwin</li>
        <li>Update your resume/portfolio</li>
      </ul>
    </div>
    
    <p>Focus on your strengths while addressing weak areas. You've got this!</p>
    
    <p style="text-align: center;">
      <a href="https://skill-twin-nu.vercel.app/simulations" class="cta-button">Start Mock Interview</a>
    </p>
  </div>
</body>
</html>`;

    await transporter.sendMail({
      from: `"SkillTwin" <${process.env.EMAIL_USER}>`,
      to: user.email,
      subject: `🎯 ${daysLeft} days to your target date!`,
      html
    });

    console.log(`✅ Interview prep reminder sent to ${user.email}`);
    return { success: true };
  } catch (error) {
    console.error('Error sending interview reminder:', error);
    return { success: false, error: error.message };
  }
}

export default {
  sendDailyReminder,
  sendMilestoneEmail,
  sendSkillDecayWarning,
  sendWeeklyReport,
  sendEncouragementEmail,
  sendInterviewPrepReminder
};
