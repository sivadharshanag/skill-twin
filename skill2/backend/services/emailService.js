/**
 * SkillForge AI - Email Service
 * Automated email reminders using Nodemailer
 */

const nodemailer = require('nodemailer');

class EmailService {
  constructor() {
    this.transporter = null;
    this.initialized = false;
  }

  /**
   * Initialize the email transporter
   */
  initialize() {
    try {
      const provider = process.env.EMAIL_SERVICE_PROVIDER || 'gmail';

      const rawHost = process.env.EMAIL_HOST || 'smtp.gmail.com';
      const hostLooksLikeEmail = rawHost.includes('@');
      const host = hostLooksLikeEmail ? 'smtp.gmail.com' : rawHost;

      const rawUser = process.env.EMAIL_USERNAME || '';
      const authUser = rawUser.includes('@')
        ? rawUser
        : (hostLooksLikeEmail ? rawHost : rawUser);

      const port = parseInt(process.env.EMAIL_PORT) || 587;
      let secure = process.env.EMAIL_SECURE
        ? process.env.EMAIL_SECURE === 'true'
        : port === 465;

      if (port === 587) {
        secure = false;
      }

      if (port === 465) {
        secure = true;
      }

      this.transporter = nodemailer.createTransport({
        host,
        port,
        secure,
        auth: {
          user: authUser,
          pass: process.env.EMAIL_PASSWORD
        }
      });

      this.initialized = true;
      console.log('✅ Email service initialized');
    } catch (error) {
      console.error('❌ Email service initialization failed:', error.message);
      this.initialized = false;
    }
  }

  /**
   * Send an email
   */
  async sendEmail({ to, subject, html, text }) {
    if (!this.initialized || !this.transporter) {
      console.warn('Email service not initialized. Skipping email.');
      return { success: false, message: 'Email service not initialized' };
    }

    if (!process.env.EMAIL_PASSWORD) {
      return { success: false, error: 'Email password not configured' };
    }

    try {
      const mailOptions = {
        from: `"SkillForge AI" <${process.env.EMAIL_USERNAME}>`,
        to,
        subject,
        html,
        text: text || subject
      };

      const info = await this.transporter.sendMail(mailOptions);

      console.log('Email sent:', info.messageId);
      return { success: true, messageId: info.messageId };
    } catch (error) {
      console.error('Email send error:', error.message);
      return { success: false, error: error.message };
    }
  }


  /**
   * Send roadmap completion congratulation
   */
  async sendRoadmapCompletionEmail(user, roadmap) {
    const subject = '🎉 Congratulations! Roadmap Completed - SkillForge AI';

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
          .container { max-width: 600px; margin: 0 auto; padding: 20px; }
          .header { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; padding: 40px; text-align: center; border-radius: 10px 10px 0 0; }
          .content { background: #f9fafb; padding: 30px; border-radius: 0 0 10px 10px; }
          .achievement { background: white; padding: 20px; margin: 20px 0; border-radius: 10px; text-align: center; }
          .btn { display: inline-block; background: #f5576c; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 10px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🎉 Congratulations!</h1>
            <p>You've completed a roadmap!</p>
          </div>
          <div class="content">
            <h2>Amazing work, ${user.name}! 🌟</h2>

            <div class="achievement">
              <h3>🏆 Roadmap Completed</h3>
              <h2>${roadmap.title}</h2>
              <p>You've successfully completed all topics!</p>
            </div>

            <h3>What's Next?</h3>
            <ul>
              <li>🎯 Check out related roadmaps</li>
              <li>💼 Try a mock interview with our AI Interviewer</li>
              <li>📊 Analyze your career profile</li>
            </ul>

            <center>
              <a href="${process.env.CLIENT_URL}/roadmaps" class="btn">Explore More Roadmaps</a>
              <a href="${process.env.CLIENT_URL}/interview" class="btn">Take Mock Interview</a>
            </center>
          </div>
        </div>
      </body>
      </html>
    `;

    return await this.sendEmail({
      to: user.email,
      subject,
      html
    });
  }

}

module.exports = new EmailService();
