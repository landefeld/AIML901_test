const express = require('express');
const cors = require('cors');
const path = require('path');
const cron = require('node-cron');
const db = require('./db');
const jobFetcher = require('./job-fetcher');
const emailService = require('./email-service');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// API Routes

// Get all jobs with optional filtering
app.get('/api/jobs', (req, res) => {
  try {
    const { company, category, search, limit = 100, offset = 0 } = req.query;
    const jobs = db.getJobs({ company, category, search, limit: parseInt(limit), offset: parseInt(offset) });
    const total = db.getJobCount({ company, category, search });
    res.json({ jobs, total, limit: parseInt(limit), offset: parseInt(offset) });
  } catch (error) {
    console.error('Error fetching jobs:', error);
    res.status(500).json({ error: 'Failed to fetch jobs' });
  }
});

// Get list of companies
app.get('/api/companies', (req, res) => {
  try {
    const companies = db.getCompanies();
    res.json(companies);
  } catch (error) {
    console.error('Error fetching companies:', error);
    res.status(500).json({ error: 'Failed to fetch companies' });
  }
});

// Subscribe to email updates
app.post('/api/subscribe', (req, res) => {
  try {
    const { email, frequency = 'weekly' } = req.body;

    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'Valid email required' });
    }

    const result = db.addSubscriber(email, frequency);
    res.json({ success: true, message: 'Successfully subscribed!' });
  } catch (error) {
    if (error.message.includes('UNIQUE constraint')) {
      return res.json({ success: true, message: 'Email already subscribed!' });
    }
    console.error('Error subscribing:', error);
    res.status(500).json({ error: 'Failed to subscribe' });
  }
});

// Unsubscribe from email updates
app.post('/api/unsubscribe', (req, res) => {
  try {
    const { email } = req.body;
    db.removeSubscriber(email);
    res.json({ success: true, message: 'Successfully unsubscribed' });
  } catch (error) {
    console.error('Error unsubscribing:', error);
    res.status(500).json({ error: 'Failed to unsubscribe' });
  }
});

// Manually trigger job fetch (admin endpoint)
app.post('/api/admin/fetch-jobs', async (req, res) => {
  try {
    const result = await jobFetcher.fetchAllJobs();
    res.json({ success: true, ...result });
  } catch (error) {
    console.error('Error fetching jobs:', error);
    res.status(500).json({ error: 'Failed to fetch jobs' });
  }
});

// Get job stats
app.get('/api/stats', (req, res) => {
  try {
    const stats = db.getStats();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching stats:', error);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// Schedule job fetching every 6 hours
cron.schedule('0 */6 * * *', async () => {
  console.log('Running scheduled job fetch...');
  try {
    await jobFetcher.fetchAllJobs();
    console.log('Scheduled job fetch completed');
  } catch (error) {
    console.error('Scheduled job fetch failed:', error);
  }
});

// Schedule weekly email digest every Monday at 9 AM
cron.schedule('0 9 * * 1', async () => {
  console.log('Sending weekly email digest...');
  try {
    await emailService.sendWeeklyDigest();
    console.log('Weekly digest sent');
  } catch (error) {
    console.error('Weekly digest failed:', error);
  }
});

// Initialize database and start server
db.init();

app.listen(PORT, () => {
  console.log(`AI Jobs Board running at http://localhost:${PORT}`);

  // Fetch jobs on startup if database is empty
  const stats = db.getStats();
  if (stats.totalJobs === 0) {
    console.log('No jobs in database, fetching initial jobs...');
    jobFetcher.fetchAllJobs().then(() => {
      console.log('Initial job fetch completed');
    }).catch(err => {
      console.error('Initial job fetch failed:', err);
    });
  }
});
