import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import { format } from 'date-fns';

dotenv.config();

// Create transporter
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: parseInt(process.env.EMAIL_PORT || '587'),
  secure: process.env.EMAIL_SECURE === 'true',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD
  }
});

// Verify email configuration on startup (non-blocking)
// Temporarily disabled to prevent startup crashes
// transporter.verify((error, success) => {
//   if (error) {
//     console.warn('⚠️  Email service unavailable (network blocked)');
//     console.warn('   Application will continue without email notifications');
//     console.warn('   Candidates can check status in their dashboard');
//   } else {
//     console.log('✅ Email service ready');
//   }
// });
console.log('✅ Email service initialized (verification disabled)');


// Send application status update email to candidate
export async function sendApplicationStatusEmail(application, candidate, job, recruiter) {
  try {
    const { status } = application;
    const candidateEmail = candidate?.email || application.applicantEmail;
    const candidateName = candidate?.name || application.applicantName || 'Candidate';
    
    if (!candidateEmail) {
      console.warn('⚠️ No email address for candidate');
      return { success: false, error: 'No email address' };
    }

    // Email content based on status
    const emailContent = getStatusEmailContent(status, candidateName, job, application, recruiter);
    
    await transporter.sendMail({
      from: `"${recruiter?.company || 'SkillTwin Recruitment'}" <${process.env.EMAIL_USER}>`,
      to: candidateEmail,
      subject: emailContent.subject,
      html: emailContent.html
    });

    console.log(`✅ Status email (${status}) sent to ${candidateEmail}`);
    return { success: true };
  } catch (error) {
    console.error('❌ Error sending status email:', error);
    return { success: false, error: error.message };
  }
}

// Send application received confirmation to candidate
export async function sendApplicationReceivedEmail(application, candidate, job, recruiter) {
  try {
    const candidateEmail = candidate?.email || application.applicantEmail;
    const candidateName = candidate?.name || application.applicantName || 'Candidate';
    
    if (!candidateEmail) {
      console.warn('⚠️ No email address for candidate');
      return { success: false, error: 'No email address' };
    }

    const html = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; background: #f5f5f5; }
    .container { background: white; margin: 20px; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; }
    .header h1 { margin: 0; font-size: 28px; }
    .content { padding: 30px; }
    .job-info { background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0; }
    .job-info h3 { margin-top: 0; color: #667eea; }
    .job-detail { margin: 10px 0; padding: 8px 0; border-bottom: 1px solid #e9ecef; }
    .job-detail:last-child { border-bottom: none; }
    .job-detail strong { color: #555; min-width: 120px; display: inline-block; }
    .score-box { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 8px; text-align: center; margin: 20px 0; }
    .score-box h2 { margin: 0; font-size: 48px; }
    .score-box p { margin: 10px 0 0; opacity: 0.9; }
    .next-steps { background: #fff3cd; padding: 20px; border-radius: 8px; border-left: 4px solid #ffc107; margin: 20px 0; }
    .next-steps h4 { margin-top: 0; color: #856404; }
    .next-steps ul { margin: 10px 0; padding-left: 20px; }
    .next-steps li { margin: 8px 0; }
    .cta-button { display: inline-block; background: #667eea; color: white; padding: 14px 32px; text-decoration: none; border-radius: 6px; margin: 20px 0; font-weight: 600; }
    .footer { text-align: center; padding: 20px; color: #999; font-size: 12px; background: #f8f9fa; }
    .icon { width: 48px; height: 48px; margin: 0 auto 15px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div style="font-size: 48px; margin-bottom: 10px;">✅</div>
      <h1>Application Received!</h1>
      <p style="margin: 10px 0 0; opacity: 0.9;">We've got your application</p>
    </div>
    
    <div class="content">
      <p>Hi <strong>${candidateName}</strong>,</p>
      
      <p>Thank you for applying! We've successfully received your application and our team is excited to review your profile.</p>
      
      <div class="job-info">
        <h3>📋 Application Details</h3>
        <div class="job-detail">
          <strong>Position:</strong> ${job?.title || 'N/A'}
        </div>
        <div class="job-detail">
          <strong>Company:</strong> ${recruiter?.company || job?.company?.name || 'N/A'}
        </div>
        <div class="job-detail">
          <strong>Location:</strong> ${job?.location || 'N/A'}
        </div>
        <div class="job-detail">
          <strong>Applied on:</strong> ${format(new Date(application.appliedAt || new Date()), 'MMMM d, yyyy')}
        </div>
      </div>
      
      ${application.aiInsights?.overallScore ? `
      <div class="score-box">
        <h2>${application.aiInsights.overallScore}%</h2>
        <p>AI Match Score</p>
        <p style="font-size: 14px; margin-top: 10px;">
          ${application.aiInsights.recommendation === 'select' ? '🎯 Strong Match!' : 
            application.aiInsights.recommendation === 'review' ? '✨ Good Potential' : 
            '📊 Under Review'}
        </p>
      </div>
      ` : ''}
      
      <div class="next-steps">
        <h4>📌 What Happens Next?</h4>
        <ul>
          <li>Our recruitment team will review your application within 3-5 business days</li>
          <li>We'll assess your skills and experience against the job requirements</li>
          <li>If your profile matches, we'll reach out to schedule an interview</li>
          <li>You'll receive email updates at every stage of the process</li>
        </ul>
      </div>
      
      <p style="margin-top: 30px;">In the meantime, you can:</p>
      <ul>
        <li>Check your application status in your SkillTwin dashboard</li>
        <li>Keep your profile updated with latest skills and experience</li>
        <li>Explore other opportunities that might interest you</li>
      </ul>
      
      <div style="text-align: center; margin-top: 30px;">
        <a href="${process.env.FRONTEND_URL || 'http://localhost:8081'}/opportunities" class="cta-button">
          View Your Applications
        </a>
      </div>
      
      <p style="margin-top: 30px; color: #666; font-size: 14px;">
        <strong>Good luck! 🍀</strong><br>
        We appreciate your interest and look forward to potentially working with you.
      </p>
    </div>
    
    <div class="footer">
      <p>This is an automated notification from SkillTwin</p>
      <p>© ${new Date().getFullYear()} SkillTwin. All rights reserved.</p>
      ${recruiter?.companyWebsite ? `<p><a href="${recruiter.companyWebsite}" style="color: #667eea;">Visit Company Website</a></p>` : ''}
    </div>
  </div>
</body>
</html>`;

    await transporter.sendMail({
      from: `"${recruiter?.company || 'SkillTwin Recruitment'}" <${process.env.EMAIL_USER}>`,
      to: candidateEmail,
      subject: `✅ Application Received - ${job?.title || 'Position'} at ${recruiter?.company || job?.company?.name || 'Company'}`,
      html
    });

    console.log(`✅ Application received email sent to ${candidateEmail}`);
    return { success: true };
  } catch (error) {
    console.error('❌ Error sending application received email:', error);
    return { success: false, error: error.message };
  }
}

// Get email content based on status
function getStatusEmailContent(status, candidateName, job, application, recruiter) {
  const jobTitle = job?.title || 'the position';
  const companyName = recruiter?.company || job?.company?.name || 'the company';
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:8081';
  
  const templates = {
    pending: {
      subject: `⏳ Application Under Review - ${jobTitle}`,
      html: createEmailTemplate({
        icon: '⏳',
        title: 'Application Under Review',
        subtitle: 'We\'re reviewing your application',
        candidateName,
        message: `Your application for <strong>${jobTitle}</strong> at <strong>${companyName}</strong> is currently being reviewed by our team.`,
        details: `
          <p>We're carefully evaluating your qualifications and experience. This process typically takes 3-5 business days.</p>
          <p><strong>Current Status:</strong> Pending Review</p>
        `,
        ctaText: 'Track Application Status',
        ctaLink: `${frontendUrl}/opportunities`,
        companyInfo: recruiter
      })
    },
    reviewing: {
      subject: `👀 Application Being Reviewed - ${jobTitle}`,
      html: createEmailTemplate({
        icon: '👀',
        title: 'Application In Review',
        subtitle: 'Your application caught our attention',
        candidateName,
        message: `Great news! Our team is actively reviewing your application for <strong>${jobTitle}</strong>.`,
        details: `
          <p>Your profile has passed our initial screening and is now being carefully evaluated by our hiring team.</p>
          <p><strong>Current Status:</strong> Active Review</p>
          ${application.aiInsights?.overallScore ? `<p><strong>Match Score:</strong> ${application.aiInsights.overallScore}%</p>` : ''}
        `,
        ctaText: 'View Application',
        ctaLink: `${frontendUrl}/opportunities`,
        companyInfo: recruiter
      })
    },
    shortlisted: {
      subject: `🎯 Shortlisted for ${jobTitle}!`,
      html: createEmailTemplate({
        icon: '🎯',
        title: 'You\'ve Been Shortlisted!',
        subtitle: 'Congratulations! You\'re one step closer',
        candidateName,
        message: `Excellent news! You've been shortlisted for <strong>${jobTitle}</strong> at <strong>${companyName}</strong>.`,
        details: `
          <p>Your profile stood out among many applicants. We're impressed with your skills and experience!</p>
          <p><strong>Current Status:</strong> Shortlisted</p>
          <p><strong>Next Steps:</strong> Our team will be reaching out soon to schedule an interview.</p>
          ${application.aiInsights?.strengths?.length ? `
            <div style="background: #e8f5e9; padding: 15px; border-radius: 8px; margin: 15px 0;">
              <strong>Key Strengths Identified:</strong>
              <ul style="margin: 10px 0;">${application.aiInsights.strengths.slice(0, 3).map(s => `<li>${s}</li>`).join('')}</ul>
            </div>
          ` : ''}
        `,
        ctaText: 'Prepare for Interview',
        ctaLink: `${frontendUrl}/opportunities`,
        companyInfo: recruiter
      })
    },
    interview: {
      subject: `📅 Interview Invitation - ${jobTitle}`,
      html: createEmailTemplate({
        icon: '📅',
        title: 'Interview Scheduled!',
        subtitle: 'We\'d love to meet you',
        candidateName,
        message: `Congratulations! You've been invited for an interview for <strong>${jobTitle}</strong> at <strong>${companyName}</strong>.`,
        details: `
          <p>We're excited to learn more about you and discuss this opportunity in detail.</p>
          <p><strong>Current Status:</strong> Interview Stage</p>
          <div style="background: #fff3cd; padding: 15px; border-radius: 8px; margin: 15px 0; border-left: 4px solid #ffc107;">
            <strong>📌 Interview Tips:</strong>
            <ul style="margin: 10px 0;">
              <li>Review the job description and requirements</li>
              <li>Prepare examples of your relevant work experience</li>
              <li>Research the company and role</li>
              <li>Test your internet connection if it's a virtual interview</li>
            </ul>
          </div>
          <p><em>Our team will contact you shortly with specific interview details and timing.</em></p>
        `,
        ctaText: 'View Details',
        ctaLink: `${frontendUrl}/opportunities`,
        companyInfo: recruiter
      })
    },
    selected: {
      subject: `🎉 Congratulations! Offer for ${jobTitle}`,
      html: createEmailTemplate({
        icon: '🎉',
        title: 'Congratulations!',
        subtitle: 'You\'ve been selected',
        candidateName,
        message: `We're thrilled to inform you that you've been selected for <strong>${jobTitle}</strong> at <strong>${companyName}</strong>!`,
        details: `
          <p>After careful consideration, we believe you're an excellent fit for our team.</p>
          <p><strong>Current Status:</strong> Selected ✅</p>
          <div style="background: #e8f5e9; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #4caf50;">
            <h3 style="margin-top: 0; color: #2e7d32;">🎊 Welcome to the Team!</h3>
            <p>Our HR team will reach out to you within 24-48 hours with:</p>
            <ul style="margin: 10px 0;">
              <li>Formal offer letter with compensation details</li>
              <li>Benefits and perks information</li>
              <li>Onboarding schedule and documentation</li>
              <li>Next steps to get started</li>
            </ul>
          </div>
          <p style="font-size: 16px; color: #2e7d32;"><strong>We look forward to having you on board!</strong></p>
        `,
        ctaText: 'View Offer Details',
        ctaLink: `${frontendUrl}/opportunities`,
        companyInfo: recruiter
      })
    },
    hired: {
      subject: `🚀 Welcome Aboard - ${jobTitle}`,
      html: createEmailTemplate({
        icon: '🚀',
        title: 'Welcome to the Team!',
        subtitle: 'Your journey begins',
        candidateName,
        message: `Welcome aboard! You're officially part of the <strong>${companyName}</strong> team as <strong>${jobTitle}</strong>.`,
        details: `
          <p>We're excited to have you join us!</p>
          <p><strong>Current Status:</strong> Hired 🎊</p>
          <div style="background: #e3f2fd; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #2196f3;">
            <h3 style="margin-top: 0; color: #1565c0;">🎯 What's Next?</h3>
            <ul style="margin: 10px 0;">
              <li>Check your email for onboarding documents</li>
              <li>Complete any required pre-employment paperwork</li>
              <li>Prepare for your first day</li>
              <li>Reach out if you have any questions</li>
            </ul>
          </div>
        `,
        ctaText: 'Access Onboarding Portal',
        ctaLink: `${frontendUrl}/opportunities`,
        companyInfo: recruiter
      })
    },
    rejected: {
      subject: `Application Update - ${jobTitle}`,
      html: createEmailTemplate({
        icon: '📧',
        title: 'Application Update',
        subtitle: 'Thank you for your interest',
        candidateName,
        message: `Thank you for your interest in <strong>${jobTitle}</strong> at <strong>${companyName}</strong>.`,
        details: `
          <p>After careful consideration, we've decided to move forward with other candidates whose qualifications more closely match our current needs.</p>
          <p><strong>Current Status:</strong> Not Selected</p>
          ${application.aiInsights?.gaps?.length ? `
            <div style="background: #fff3cd; padding: 15px; border-radius: 8px; margin: 15px 0; border-left: 4px solid #ffc107;">
              <strong>💡 Areas for Growth:</strong>
              <ul style="margin: 10px 0;">${application.aiInsights.gaps.slice(0, 3).map(g => `<li>${g}</li>`).join('')}</ul>
            </div>
          ` : ''}
          <div style="background: #e8f5e9; padding: 15px; border-radius: 8px; margin: 15px 0;">
            <strong>🌟 Keep Growing!</strong>
            <p style="margin: 10px 0;">We encourage you to:</p>
            <ul style="margin: 10px 0;">
              <li>Continue building your skills and experience</li>
              <li>Apply for other positions that match your profile</li>
              <li>Stay connected with us for future opportunities</li>
            </ul>
          </div>
          <p>We appreciate the time and effort you put into your application. We wish you the best in your job search and future endeavors.</p>
        `,
        ctaText: 'Explore More Opportunities',
        ctaLink: `${frontendUrl}/opportunities`,
        companyInfo: recruiter
      })
    },
    under_review: {
      subject: `📋 Application Status Update - ${jobTitle}`,
      html: createEmailTemplate({
        icon: '📋',
        title: 'Application Status Update',
        subtitle: 'We\'re evaluating your application',
        candidateName,
        message: `Your application for <strong>${jobTitle}</strong> at <strong>${companyName}</strong> is under detailed review.`,
        details: `
          <p>Our team is currently conducting a thorough evaluation of your qualifications and experience.</p>
          <p><strong>Current Status:</strong> Under Review</p>
          <p>We'll update you on the next steps soon. Thank you for your patience!</p>
        `,
        ctaText: 'Check Status',
        ctaLink: `${frontendUrl}/opportunities`,
        companyInfo: recruiter
      })
    }
  };
  
  return templates[status] || templates.pending;
}

// Email template helper
function createEmailTemplate({ icon, title, subtitle, candidateName, message, details, ctaText, ctaLink, companyInfo }) {
  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; background: #f5f5f5; }
    .container { background: white; margin: 20px; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; }
    .header h1 { margin: 10px 0 5px; font-size: 28px; }
    .header p { margin: 0; opacity: 0.9; font-size: 14px; }
    .content { padding: 30px; }
    .content p { margin: 15px 0; }
    .cta-button { display: inline-block; background: #667eea; color: white !important; padding: 14px 32px; text-decoration: none; border-radius: 6px; margin: 20px 0; font-weight: 600; }
    .footer { text-align: center; padding: 20px; color: #999; font-size: 12px; background: #f8f9fa; }
    .footer a { color: #667eea; text-decoration: none; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div style="font-size: 48px; margin-bottom: 10px;">${icon}</div>
      <h1>${title}</h1>
      <p>${subtitle}</p>
    </div>
    
    <div class="content">
      <p>Hi <strong>${candidateName}</strong>,</p>
      <p>${message}</p>
      ${details}
      <div style="text-align: center; margin-top: 30px;">
        <a href="${ctaLink}" class="cta-button">${ctaText}</a>
      </div>
    </div>
    
    <div class="footer">
      <p>This is an automated notification from SkillTwin</p>
      <p>© ${new Date().getFullYear()} SkillTwin. All rights reserved.</p>
      ${companyInfo?.companyWebsite ? `<p><a href="${companyInfo.companyWebsite}">Visit Company Website</a></p>` : ''}
    </div>
  </div>
</body>
</html>`;
}

export default {
  sendApplicationStatusEmail,
  sendApplicationReceivedEmail
};
