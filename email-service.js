const nodemailer = require('nodemailer');
const db = require('./db');

// Configure email transport
// In production, use actual SMTP credentials via environment variables
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: process.env.SMTP_PORT || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS
  }
});

// Generate HTML email content for job digest
function generateDigestHTML(jobs, subscriberEmail) {
  const jobsByCompany = {};

  // Group jobs by company
  jobs.forEach(job => {
    if (!jobsByCompany[job.company_name]) {
      jobsByCompany[job.company_name] = [];
    }
    jobsByCompany[job.company_name].push(job);
  });

  const companyCount = Object.keys(jobsByCompany).length;

  let html = `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
        h1 { color: #1a1a2e; border-bottom: 3px solid #6366f1; padding-bottom: 10px; }
        h2 { color: #4f46e5; margin-top: 30px; }
        .job { background: #f8fafc; padding: 15px; margin: 10px 0; border-radius: 8px; border-left: 4px solid #6366f1; }
        .job-title { font-weight: bold; color: #1e293b; margin-bottom: 5px; }
        .job-meta { font-size: 14px; color: #64748b; }
        .job-link { display: inline-block; margin-top: 10px; color: #4f46e5; text-decoration: none; }
        .job-link:hover { text-decoration: underline; }
        .stats { background: #6366f1; color: white; padding: 20px; border-radius: 8px; margin-bottom: 20px; }
        .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0; font-size: 12px; color: #94a3b8; }
        .unsubscribe { color: #94a3b8; }
      </style>
    </head>
    <body>
      <h1>🚀 AI Jobs Weekly Digest</h1>

      <div class="stats">
        <strong>${jobs.length} new jobs</strong> from <strong>${companyCount} companies</strong> this week!
      </div>
  `;

  // Add jobs grouped by company
  Object.entries(jobsByCompany)
    .sort((a, b) => b[1].length - a[1].length)
    .forEach(([company, companyJobs]) => {
      html += `<h2>${company} (${companyJobs.length} jobs)</h2>`;

      companyJobs.slice(0, 10).forEach(job => {
        html += `
          <div class="job">
            <div class="job-title">${job.title}</div>
            <div class="job-meta">
              📍 ${job.location || 'Remote'} ${job.department ? `• ${job.department}` : ''}
            </div>
            <a href="${job.url}" class="job-link">Apply Now →</a>
          </div>
        `;
      });

      if (companyJobs.length > 10) {
        html += `<p><em>... and ${companyJobs.length - 10} more jobs at ${company}</em></p>`;
      }
    });

  html += `
      <div class="footer">
        <p>You're receiving this because you subscribed to AI Jobs Weekly updates.</p>
        <p><a href="http://localhost:3000/unsubscribe?email=${encodeURIComponent(subscriberEmail)}" class="unsubscribe">Unsubscribe</a></p>
      </div>
    </body>
    </html>
  `;

  return html;
}

// Generate plain text version
function generateDigestText(jobs) {
  let text = `AI Jobs Weekly Digest\n${'='.repeat(50)}\n\n`;
  text += `${jobs.length} new jobs this week!\n\n`;

  const jobsByCompany = {};
  jobs.forEach(job => {
    if (!jobsByCompany[job.company_name]) {
      jobsByCompany[job.company_name] = [];
    }
    jobsByCompany[job.company_name].push(job);
  });

  Object.entries(jobsByCompany).forEach(([company, companyJobs]) => {
    text += `\n${company} (${companyJobs.length} jobs)\n${'-'.repeat(30)}\n`;
    companyJobs.slice(0, 10).forEach(job => {
      text += `• ${job.title} - ${job.location || 'Remote'}\n  ${job.url}\n`;
    });
  });

  return text;
}

// Send weekly digest to all subscribers
async function sendWeeklyDigest() {
  const subscribers = db.getSubscribers('weekly');

  if (subscribers.length === 0) {
    console.log('No subscribers to send digest to');
    return { sent: 0 };
  }

  // Get jobs from the last 7 days
  const oneWeekAgo = new Date();
  oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
  const newJobs = db.getNewJobsSince(oneWeekAgo.toISOString());

  if (newJobs.length === 0) {
    console.log('No new jobs to send');
    return { sent: 0, jobs: 0 };
  }

  console.log(`Sending digest with ${newJobs.length} jobs to ${subscribers.length} subscribers`);

  let sentCount = 0;
  const errors = [];

  for (const subscriber of subscribers) {
    try {
      await transporter.sendMail({
        from: process.env.SMTP_FROM || '"AI Jobs Board" <jobs@example.com>',
        to: subscriber.email,
        subject: `🚀 AI Jobs Weekly: ${newJobs.length} New Positions at Top AI Companies`,
        text: generateDigestText(newJobs),
        html: generateDigestHTML(newJobs, subscriber.email)
      });

      db.updateLastSent(subscriber.email);
      sentCount++;
      console.log(`Sent digest to ${subscriber.email}`);
    } catch (error) {
      console.error(`Failed to send to ${subscriber.email}:`, error.message);
      errors.push({ email: subscriber.email, error: error.message });
    }
  }

  return { sent: sentCount, jobs: newJobs.length, errors };
}

// Send a test email
async function sendTestEmail(to) {
  const jobs = db.getJobs({ limit: 10 });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || '"AI Jobs Board" <jobs@example.com>',
    to,
    subject: '🧪 Test: AI Jobs Weekly Digest',
    text: generateDigestText(jobs),
    html: generateDigestHTML(jobs, to)
  });

  return { success: true };
}

module.exports = {
  sendWeeklyDigest,
  sendTestEmail
};
