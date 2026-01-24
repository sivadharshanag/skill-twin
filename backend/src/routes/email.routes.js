import express from 'express';
import nodemailer from 'nodemailer';
import emailService from '../services/email.service.js';
import applicationNotificationService from '../services/applicationNotification.service.js';
import { format } from 'date-fns';

const router = express.Router();

// Create transporter
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

/**
 * @route   POST /api/email/test-all
 * @desc    Send all types of test emails to a specified address
 * @access  Admin/Dev only
 */
router.post('/test-all', async (req, res) => {
  const testEmail = req.body.email || 'ivipin17@gmail.com';
  const results = {};

  console.log(`📧 Starting comprehensive email test to: ${testEmail}`);

  // Test user object
  const testUser = {
    _id: 'test123',
    name: 'Vipin (Test User)',
    email: testEmail
  };

  // Test job object
  const testJob = {
    _id: 'job123',
    title: 'Senior Frontend Developer',
    company: { name: 'SkillTwin Technologies' },
    location: 'Bangalore, India',
    requiredSkills: ['React', 'TypeScript', 'Node.js']
  };

  // Test recruiter object
  const testRecruiter = {
    company: 'SkillTwin Technologies',
    companyWebsite: 'https://skilltwin.com'
  };

  // Test application object
  const testApplication = {
    _id: 'app123',
    applicantId: 'test123',
    applicantName: 'Vipin',
    applicantEmail: testEmail,
    jobId: 'job123',
    status: 'pending',
    appliedAt: new Date(),
    aiInsights: {
      overallScore: 82,
      skillMatch: 85,
      strengths: ['Strong React skills', 'Good problem solving', 'Clean code practices'],
      gaps: ['Need more TypeScript experience', 'Could improve testing skills'],
      recommendation: 'select'
    }
  };

  try {
    // 1. Welcome Email
    console.log('📧 Sending: Welcome Email');
    try {
      await sendWelcomeEmail(testUser, testEmail);
      results.welcome = { success: true };
    } catch (e) {
      results.welcome = { success: false, error: e.message };
    }

    // 2. Daily Reminder Email
    console.log('📧 Sending: Daily Reminder');
    try {
      await sendTestDailyReminder(testUser, testEmail);
      results.dailyReminder = { success: true };
    } catch (e) {
      results.dailyReminder = { success: false, error: e.message };
    }

    // 3. Course Enrollment Email
    console.log('📧 Sending: Course Enrollment');
    try {
      await sendCourseEnrollmentEmail(testUser, {
        title: 'Advanced React & TypeScript',
        duration: '8 weeks',
        startDate: new Date()
      }, testEmail);
      results.courseEnrollment = { success: true };
    } catch (e) {
      results.courseEnrollment = { success: false, error: e.message };
    }

    // 4. Course Completion Email
    console.log('📧 Sending: Course Completion');
    try {
      await sendCourseCompletionEmail(testUser, {
        title: 'Advanced React & TypeScript',
        skillsAdded: ['React', 'TypeScript', 'Testing'],
        certificateUrl: 'https://skilltwin.com/certificate/123'
      }, testEmail);
      results.courseCompletion = { success: true };
    } catch (e) {
      results.courseCompletion = { success: false, error: e.message };
    }

    // 5. Roadmap Task Completion Email
    console.log('📧 Sending: Task Completion');
    try {
      await sendTaskCompletionEmail(testUser, {
        taskTitle: 'Complete React Hooks Tutorial',
        weekNumber: 2,
        skillImproved: 'React',
        masteryBoost: 8
      }, testEmail);
      results.taskCompletion = { success: true };
    } catch (e) {
      results.taskCompletion = { success: false, error: e.message };
    }

    // 6. Milestone Achievement Email
    console.log('📧 Sending: Milestone Achievement');
    try {
      await emailService.sendMilestoneEmail({
        ...testUser,
        email: testEmail
      }, {
        icon: '🏆',
        title: '10 Day Learning Streak!',
        description: 'You\'ve been consistent for 10 days straight!',
        personalNote: 'Your dedication is paying off. Keep this momentum going!',
        stats: [
          { value: '10', label: 'Day Streak' },
          { value: '45h', label: 'Total Learning' },
          { value: '5', label: 'Skills Improved' }
        ]
      });
      results.milestone = { success: true };
    } catch (e) {
      results.milestone = { success: false, error: e.message };
    }

    // 7. Weekly Report Email
    console.log('📧 Sending: Weekly Report');
    try {
      await emailService.sendWeeklyReport({
        ...testUser,
        email: testEmail
      }, {
        weekNumber: 3,
        totalHours: 14,
        targetHours: 15,
        goalTrackHours: 10,
        personalTrackHours: 4,
        skillsLearned: 4,
        sessionsCompleted: 12,
        achievements: [
          'Completed React Hooks module',
          'Practiced 5 LeetCode problems',
          'Maintained 7-day streak'
        ],
        nextWeekPlan: 'Focus on TypeScript advanced types and Node.js API development'
      });
      results.weeklyReport = { success: true };
    } catch (e) {
      results.weeklyReport = { success: false, error: e.message };
    }

    // 8. Skill Decay Warning Email
    console.log('📧 Sending: Skill Decay Warning');
    try {
      await emailService.sendSkillDecayWarning({
        ...testUser,
        email: testEmail
      }, [
        { name: 'Python', daysSince: 14 },
        { name: 'SQL', daysSince: 21 },
        { name: 'Docker', daysSince: 30 }
      ]);
      results.skillDecay = { success: true };
    } catch (e) {
      results.skillDecay = { success: false, error: e.message };
    }

    // 9. Job Application Received Email
    console.log('📧 Sending: Application Received');
    try {
      await applicationNotificationService.sendApplicationReceivedEmail(
        { ...testApplication, applicantEmail: testEmail },
        { ...testUser, email: testEmail },
        testJob,
        testRecruiter
      );
      results.applicationReceived = { success: true };
    } catch (e) {
      results.applicationReceived = { success: false, error: e.message };
    }

    // 10. Application Shortlisted Email
    console.log('📧 Sending: Application Shortlisted');
    try {
      await applicationNotificationService.sendApplicationStatusEmail(
        { ...testApplication, status: 'shortlisted', applicantEmail: testEmail },
        { ...testUser, email: testEmail },
        testJob,
        testRecruiter
      );
      results.applicationShortlisted = { success: true };
    } catch (e) {
      results.applicationShortlisted = { success: false, error: e.message };
    }

    // 11. Interview Invitation Email
    console.log('📧 Sending: Interview Invitation');
    try {
      await applicationNotificationService.sendApplicationStatusEmail(
        { ...testApplication, status: 'interview', applicantEmail: testEmail },
        { ...testUser, email: testEmail },
        testJob,
        testRecruiter
      );
      results.interviewInvitation = { success: true };
    } catch (e) {
      results.interviewInvitation = { success: false, error: e.message };
    }

    // 12. Job Offer Email
    console.log('📧 Sending: Job Offer');
    try {
      await applicationNotificationService.sendApplicationStatusEmail(
        { ...testApplication, status: 'selected', applicantEmail: testEmail },
        { ...testUser, email: testEmail },
        testJob,
        testRecruiter
      );
      results.jobOffer = { success: true };
    } catch (e) {
      results.jobOffer = { success: false, error: e.message };
    }

    // 13. Interview Prep Reminder
    console.log('📧 Sending: Interview Prep Reminder');
    try {
      await emailService.sendInterviewPrepReminder({
        ...testUser,
        email: testEmail
      }, 7);
      results.interviewPrep = { success: true };
    } catch (e) {
      results.interviewPrep = { success: false, error: e.message };
    }

    // 14. Encouragement Email
    console.log('📧 Sending: Encouragement Email');
    try {
      await sendEncouragementTestEmail(testUser, testEmail);
      results.encouragement = { success: true };
    } catch (e) {
      results.encouragement = { success: false, error: e.message };
    }

    // 15. Skill Added Email
    console.log('📧 Sending: Skill Added Email');
    try {
      await sendSkillAddedEmail(testUser, {
        skillName: 'React',
        mastery: 65,
        source: 'Course Completion'
      }, testEmail);
      results.skillAdded = { success: true };
    } catch (e) {
      results.skillAdded = { success: false, error: e.message };
    }

    // Count successes
    const successCount = Object.values(results).filter(r => r.success).length;
    const totalCount = Object.keys(results).length;

    console.log(`✅ Email test complete: ${successCount}/${totalCount} emails sent successfully`);

    res.json({
      success: true,
      message: `${successCount}/${totalCount} test emails sent to ${testEmail}`,
      results
    });

  } catch (error) {
    console.error('❌ Email test failed:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      results
    });
  }
});

// Helper functions for test emails

async function sendWelcomeEmail(user, toEmail) {
  const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; background: #f5f5f5; }
    .container { background: white; margin: 20px; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 40px; text-align: center; }
    .header h1 { margin: 10px 0; font-size: 32px; }
    .content { padding: 30px; }
    .feature { display: flex; align-items: flex-start; margin: 20px 0; }
    .feature-icon { font-size: 28px; margin-right: 15px; }
    .feature-text h3 { margin: 0 0 5px; color: #667eea; }
    .feature-text p { margin: 0; color: #666; }
    .cta-button { display: inline-block; background: #667eea; color: white !important; padding: 14px 32px; text-decoration: none; border-radius: 6px; margin: 20px 0; font-weight: 600; }
    .footer { text-align: center; padding: 20px; color: #999; font-size: 12px; background: #f8f9fa; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div style="font-size: 64px;">🎯</div>
      <h1>Welcome to SkillTwin!</h1>
      <p>Your AI-Powered Career Companion</p>
    </div>
    
    <div class="content">
      <p>Hi <strong>${user.name}</strong>,</p>
      <p>Welcome to SkillTwin! We're thrilled to have you on board. Your journey to career success starts now.</p>
      
      <h2 style="color: #667eea;">🚀 What You Can Do With SkillTwin:</h2>
      
      <div class="feature">
        <span class="feature-icon">📊</span>
        <div class="feature-text">
          <h3>Track Your Skills</h3>
          <p>Monitor your skill mastery, stability, and confidence in real-time</p>
        </div>
      </div>
      
      <div class="feature">
        <span class="feature-icon">🎯</span>
        <div class="feature-text">
          <h3>Personalized Roadmap</h3>
          <p>Get AI-generated learning paths tailored to your career goals</p>
        </div>
      </div>
      
      <div class="feature">
        <span class="feature-icon">💼</span>
        <div class="feature-text">
          <h3>Job Opportunities</h3>
          <p>Find jobs with AI-calculated readiness scores and risk assessment</p>
        </div>
      </div>
      
      <div class="feature">
        <span class="feature-icon">📚</span>
        <div class="feature-text">
          <h3>Curated Courses</h3>
          <p>Learn from hand-picked courses that directly impact your skills</p>
        </div>
      </div>
      
      <div style="text-align: center; margin-top: 30px;">
        <a href="https://skill-twin-nu.vercel.app/overview" class="cta-button">
          Start Your Journey
        </a>
      </div>
      
      <p style="margin-top: 30px; color: #666;">
        <strong>Pro Tip:</strong> Complete your onboarding to get a personalized learning roadmap!
      </p>
    </div>
    
    <div class="footer">
      <p>Welcome to the SkillTwin family!</p>
      <p>© ${new Date().getFullYear()} SkillTwin. All rights reserved.</p>
    </div>
  </div>
</body>
</html>`;

  await transporter.sendMail({
    from: `"SkillTwin" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: '🎯 Welcome to SkillTwin - Your AI Career Companion!',
    html
  });
}

async function sendTestDailyReminder(user, toEmail) {
  const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; text-align: center; }
    .content { padding: 20px; }
    .section { margin: 20px 0; padding: 15px; background: #f8f9fa; border-radius: 8px; }
    .track h4 { color: #667eea; margin-bottom: 10px; }
    .cta-button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; }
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
      <p><em>"Every expert was once a beginner. Your consistency will compound into excellence!"</em></p>
    </div>
    
    <div class="section">
      <h3>📋 Today's Schedule (120 minutes)</h3>
      
      <div class="track">
        <h4>🎯 Goal Track (70%)</h4>
        <ul>
          <li><strong>React Hooks</strong> - 45 mins (Practice)</li>
          <li><strong>TypeScript</strong> - 40 mins (Tutorial)</li>
        </ul>
      </div>
      
      <div class="track">
        <h4>🌟 Personal Exploration (30%)</h4>
        <ul>
          <li><strong>System Design</strong> - 35 mins (Reading)</li>
        </ul>
      </div>
    </div>
    
    <div class="section">
      <h3>💡 Quick Tip</h3>
      <p>Focus on understanding, not just completing. Quality over quantity!</p>
    </div>
    
    <div style="text-align: center;">
      <a href="https://skill-twin-nu.vercel.app/overview" class="cta-button">Start Learning Now</a>
    </div>
  </div>
  
  <div class="footer">
    <p>You're receiving this because you opted in for daily reminders.</p>
  </div>
</body>
</html>`;

  await transporter.sendMail({
    from: `"SkillTwin" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: `🚀 Your Learning Plan for ${format(new Date(), 'EEEE')}`,
    html
  });
}

async function sendCourseEnrollmentEmail(user, course, toEmail) {
  const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; }
    .content { padding: 30px; }
    .course-card { background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #667eea; }
    .cta-button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; }
    .footer { text-align: center; padding: 20px; color: #999; font-size: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <div style="font-size: 48px;">📚</div>
    <h1>Course Enrolled!</h1>
  </div>
  
  <div class="content">
    <p>Hi <strong>${user.name}</strong>,</p>
    <p>You've successfully enrolled in a new course. Let's start learning!</p>
    
    <div class="course-card">
      <h2 style="margin-top: 0; color: #667eea;">${course.title}</h2>
      <p><strong>Duration:</strong> ${course.duration}</p>
      <p><strong>Start Date:</strong> ${format(course.startDate, 'MMMM d, yyyy')}</p>
    </div>
    
    <h3>📌 What to Expect:</h3>
    <ul>
      <li>Structured learning modules</li>
      <li>Hands-on projects and exercises</li>
      <li>Progress tracking and milestones</li>
      <li>Skills automatically added to your profile upon completion</li>
    </ul>
    
    <div style="text-align: center; margin-top: 30px;">
      <a href="https://skill-twin-nu.vercel.app/courses" class="cta-button">Start Learning</a>
    </div>
  </div>
  
  <div class="footer">
    <p>© ${new Date().getFullYear()} SkillTwin. All rights reserved.</p>
  </div>
</body>
</html>`;

  await transporter.sendMail({
    from: `"SkillTwin" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: `📚 Enrolled: ${course.title}`,
    html
  });
}

async function sendCourseCompletionEmail(user, course, toEmail) {
  const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; }
    .header { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; padding: 30px; text-align: center; }
    .content { padding: 30px; }
    .achievement { background: #fff3cd; padding: 20px; border-radius: 10px; text-align: center; margin: 20px 0; }
    .skills-added { background: #e8f5e9; padding: 15px; border-radius: 8px; margin: 20px 0; }
    .cta-button { display: inline-block; background: #f5576c; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; }
    .footer { text-align: center; padding: 20px; color: #999; font-size: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <div style="font-size: 64px;">🎓</div>
    <h1>Congratulations!</h1>
    <p>Course Completed</p>
  </div>
  
  <div class="content">
    <div class="achievement">
      <h2 style="color: #f5576c;">${course.title}</h2>
      <p>You've successfully completed this course!</p>
    </div>
    
    <p>Hi <strong>${user.name}</strong>,</p>
    <p>Amazing work! You've completed another milestone in your learning journey.</p>
    
    <div class="skills-added">
      <h3 style="color: #4caf50; margin-top: 0;">🎯 Skills Added to Your Profile:</h3>
      <ul>
        ${course.skillsAdded.map(skill => `<li><strong>${skill}</strong></li>`).join('')}
      </ul>
      <p><em>These skills are now part of your Skill Twin and will boost your job readiness!</em></p>
    </div>
    
    <h3>What's Next?</h3>
    <ul>
      <li>Check your updated skill profile</li>
      <li>Explore job opportunities with improved readiness</li>
      <li>Continue with your learning roadmap</li>
    </ul>
    
    <div style="text-align: center; margin-top: 30px;">
      <a href="https://skill-twin-nu.vercel.app/opportunities" class="cta-button">View Job Opportunities</a>
    </div>
  </div>
  
  <div class="footer">
    <p>Keep up the amazing work!</p>
    <p>© ${new Date().getFullYear()} SkillTwin. All rights reserved.</p>
  </div>
</body>
</html>`;

  await transporter.sendMail({
    from: `"SkillTwin" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: `🎓 Course Completed: ${course.title}`,
    html
  });
}

async function sendTaskCompletionEmail(user, task, toEmail) {
  const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 25px; text-align: center; }
    .content { padding: 25px; }
    .task-card { background: #e8f5e9; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #4caf50; }
    .skill-boost { background: #fff3cd; padding: 15px; border-radius: 8px; text-align: center; margin: 20px 0; }
    .boost-value { font-size: 36px; font-weight: bold; color: #4caf50; }
    .cta-button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; }
    .footer { text-align: center; padding: 20px; color: #999; font-size: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <div style="font-size: 48px;">✅</div>
    <h1>Task Completed!</h1>
  </div>
  
  <div class="content">
    <p>Hi <strong>${user.name}</strong>,</p>
    <p>Great job completing your roadmap task!</p>
    
    <div class="task-card">
      <h3 style="margin-top: 0;">📋 ${task.taskTitle}</h3>
      <p><strong>Week:</strong> ${task.weekNumber}</p>
      <p><strong>Skill:</strong> ${task.skillImproved}</p>
    </div>
    
    <div class="skill-boost">
      <p style="margin: 0;">Your <strong>${task.skillImproved}</strong> mastery increased by</p>
      <div class="boost-value">+${task.masteryBoost}%</div>
      <p style="margin: 0; color: #666;">Keep completing tasks to level up!</p>
    </div>
    
    <div style="text-align: center; margin-top: 30px;">
      <a href="https://skill-twin-nu.vercel.app/roadmap" class="cta-button">View Roadmap</a>
    </div>
  </div>
  
  <div class="footer">
    <p>© ${new Date().getFullYear()} SkillTwin. All rights reserved.</p>
  </div>
</body>
</html>`;

  await transporter.sendMail({
    from: `"SkillTwin" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: `✅ Task Completed: ${task.taskTitle}`,
    html
  });
}

async function sendSkillAddedEmail(user, skill, toEmail) {
  const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 25px; text-align: center; }
    .content { padding: 25px; }
    .skill-card { background: #e8f5e9; padding: 25px; border-radius: 12px; text-align: center; margin: 20px 0; }
    .skill-name { font-size: 28px; font-weight: bold; color: #4caf50; margin-bottom: 10px; }
    .mastery { font-size: 48px; font-weight: bold; color: #667eea; }
    .cta-button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; }
    .footer { text-align: center; padding: 20px; color: #999; font-size: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <div style="font-size: 48px;">🆕</div>
    <h1>New Skill Added!</h1>
  </div>
  
  <div class="content">
    <p>Hi <strong>${user.name}</strong>,</p>
    <p>A new skill has been added to your Skill Twin profile!</p>
    
    <div class="skill-card">
      <div class="skill-name">${skill.skillName}</div>
      <div class="mastery">${skill.mastery}%</div>
      <p style="color: #666;">Initial Mastery</p>
      <p><strong>Source:</strong> ${skill.source}</p>
    </div>
    
    <p>This skill will now factor into your job readiness calculations and personalized recommendations!</p>
    
    <div style="text-align: center; margin-top: 30px;">
      <a href="https://skill-twin-nu.vercel.app/overview" class="cta-button">View Your Skills</a>
    </div>
  </div>
  
  <div class="footer">
    <p>© ${new Date().getFullYear()} SkillTwin. All rights reserved.</p>
  </div>
</body>
</html>`;

  await transporter.sendMail({
    from: `"SkillTwin" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: `🆕 New Skill Added: ${skill.skillName}`,
    html
  });
}

async function sendEncouragementTestEmail(user, toEmail) {
  const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; }
    .header { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; padding: 25px; text-align: center; }
    .content { padding: 25px; }
    .quote { background: #f8f9fa; border-left: 4px solid #667eea; padding: 15px; margin: 20px 0; font-style: italic; }
    .cta-button { display: inline-block; background: #667eea; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; }
    .footer { text-align: center; padding: 20px; color: #999; font-size: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <div style="font-size: 48px;">💪</div>
    <h1>We Believe in You!</h1>
  </div>
  
  <div class="content">
    <p>Hi <strong>${user.name}</strong>,</p>
    
    <div class="quote">
      <p>"The only way to do great work is to love what you do. If you haven't found it yet, keep looking. Don't settle."</p>
      <p style="text-align: right; font-style: normal;"><strong>- Steve Jobs</strong></p>
    </div>
    
    <p>We noticed you've been less active lately. That's completely okay - everyone has off days!</p>
    
    <p>Remember:</p>
    <ul>
      <li>Progress isn't always linear</li>
      <li>Small consistent steps beat sporadic bursts</li>
      <li>Your goals are still waiting for you</li>
    </ul>
    
    <p><strong>How about just 15 minutes today?</strong> Small wins build momentum.</p>
    
    <div style="text-align: center; margin-top: 30px;">
      <a href="https://skill-twin-nu.vercel.app/overview" class="cta-button">Get Back on Track</a>
    </div>
  </div>
  
  <div class="footer">
    <p>We're rooting for you!</p>
    <p>© ${new Date().getFullYear()} SkillTwin. All rights reserved.</p>
  </div>
</body>
</html>`;

  await transporter.sendMail({
    from: `"SkillTwin" <${process.env.EMAIL_USER}>`,
    to: toEmail,
    subject: '💪 We believe in you! Get back on track',
    html
  });
}

export default router;
