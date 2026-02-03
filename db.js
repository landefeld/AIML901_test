const Database = require('better-sqlite3');
const path = require('path');

const dbPath = path.join(__dirname, 'jobs.db');
let db;

function init() {
  db = new Database(dbPath);

  // Create tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS companies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      rank INTEGER,
      category TEXT,
      careers_url TEXT,
      ats_type TEXT,
      ats_id TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS jobs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER NOT NULL,
      external_id TEXT,
      title TEXT NOT NULL,
      location TEXT,
      department TEXT,
      description TEXT,
      url TEXT NOT NULL,
      posted_at DATETIME,
      fetched_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (company_id) REFERENCES companies(id),
      UNIQUE(company_id, external_id)
    );

    CREATE TABLE IF NOT EXISTS subscribers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE NOT NULL,
      frequency TEXT DEFAULT 'weekly',
      subscribed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      last_sent_at DATETIME
    );

    CREATE INDEX IF NOT EXISTS idx_jobs_posted_at ON jobs(posted_at DESC);
    CREATE INDEX IF NOT EXISTS idx_jobs_company ON jobs(company_id);
  `);

  // Seed companies from a16z report
  seedCompanies();
}

function seedCompanies() {
  const companies = [
    { rank: 1, name: 'OpenAI', category: 'LLM/AI Assistant', ats_type: 'greenhouse', ats_id: 'openai' },
    { rank: 2, name: 'Anthropic', category: 'LLM/AI Assistant', ats_type: 'ashby', ats_id: 'anthropic' },
    { rank: 3, name: 'Replit', category: 'Coding', ats_type: 'ashby', ats_id: 'replit' },
    { rank: 4, name: 'Freepik', category: 'Creative/Design', ats_type: 'lever', ats_id: 'freepik' },
    { rank: 5, name: 'ElevenLabs', category: 'Creative Audio', ats_type: 'ashby', ats_id: 'elevenlabs' },
    { rank: 6, name: 'Cursor', category: 'Coding', ats_type: 'ashby', ats_id: 'anysphere' },
    { rank: 7, name: 'Canva', category: 'Creative/Design', ats_type: 'greenhouse', ats_id: 'canva' },
    { rank: 8, name: 'Lorikeet', category: 'Customer Service', ats_type: 'ashby', ats_id: 'lorikeet' },
    { rank: 9, name: 'Micro1', category: 'Recruiting/HR', ats_type: 'lever', ats_id: 'micro1' },
    { rank: 10, name: 'Notion', category: 'Workspace', ats_type: 'greenhouse', ats_id: 'notion' },
    { rank: 11, name: 'Delve', category: 'Compliance', ats_type: 'lever', ats_id: 'delve' },
    { rank: 12, name: 'Perplexity', category: 'LLM/AI Assistant', ats_type: 'ashby', ats_id: 'perplexity' },
    { rank: 13, name: 'Instantly', category: 'Sales/GTM', ats_type: 'lever', ats_id: 'instantly' },
    { rank: 14, name: 'Customer.io', category: 'Customer Service', ats_type: 'greenhouse', ats_id: 'customerio' },
    { rank: 15, name: 'Photoroom', category: 'Creative/Design', ats_type: 'ashby', ats_id: 'photoroom' },
    { rank: 16, name: 'Descript', category: 'Creative/Video', ats_type: 'greenhouse', ats_id: 'descript' },
    { rank: 17, name: 'Opus Clip', category: 'Creative/Video', ats_type: 'lever', ats_id: 'opusclip' },
    { rank: 18, name: 'Lovable', category: 'Coding', ats_type: 'ashby', ats_id: 'lovable' },
    { rank: 19, name: 'Metaview', category: 'Recruiting/HR', ats_type: 'ashby', ats_id: 'metaview' },
    { rank: 20, name: 'CapCut', category: 'Creative/Video', ats_type: 'lever', ats_id: 'capcut' },
    { rank: 21, name: 'Runway', category: 'Creative/Video', ats_type: 'greenhouse', ats_id: 'runwayml' },
    { rank: 22, name: 'Jasper', category: 'Content/Marketing', ats_type: 'greenhouse', ats_id: 'jasper' },
    { rank: 23, name: 'Copy.ai', category: 'Content/Marketing', ats_type: 'lever', ats_id: 'copyai' },
    { rank: 24, name: 'Writer', category: 'Content/Marketing', ats_type: 'greenhouse', ats_id: 'writer' },
    { rank: 25, name: 'Clay', category: 'Sales/GTM', ats_type: 'ashby', ats_id: 'clay' },
    { rank: 26, name: 'Cluely', category: 'AI Assistant', ats_type: 'lever', ats_id: 'cluely' },
    { rank: 27, name: 'Synthesia', category: 'Creative/Video', ats_type: 'greenhouse', ats_id: 'synthesia' },
    { rank: 28, name: 'Midjourney', category: 'Image Generation', ats_type: 'custom', ats_id: 'midjourney' },
    { rank: 29, name: 'Combinely', category: 'Accounting', ats_type: 'lever', ats_id: 'combinely' },
    { rank: 30, name: 'Merlin AI', category: 'LLM/AI Assistant', ats_type: 'lever', ats_id: 'merlinai' },
    { rank: 31, name: 'Luma AI', category: 'Image Generation', ats_type: 'ashby', ats_id: 'lumalabs' },
    { rank: 32, name: 'Pika', category: 'Creative/Video', ats_type: 'ashby', ats_id: 'pika' },
    { rank: 33, name: 'Manus', category: 'Workspace', ats_type: 'lever', ats_id: 'manus' },
    { rank: 34, name: 'Cognition', category: 'Coding', ats_type: 'ashby', ats_id: 'cognition' },
    { rank: 35, name: 'Hugging Face', category: 'ML Platform', ats_type: 'greenhouse', ats_id: 'huggingface' },
    { rank: 36, name: 'Stability AI', category: 'Image Generation', ats_type: 'lever', ats_id: 'stability' },
    { rank: 37, name: '11x', category: 'Sales/GTM', ats_type: 'ashby', ats_id: '11x' },
    { rank: 38, name: 'Glean', category: 'Enterprise Search', ats_type: 'greenhouse', ats_id: 'glaboratories' },
    { rank: 39, name: 'Harvey', category: 'Legal', ats_type: 'ashby', ats_id: 'harvey' },
    { rank: 40, name: 'Ada', category: 'Customer Service', ats_type: 'greenhouse', ats_id: 'ada' },
    { rank: 41, name: 'Cohere', category: 'LLM/AI Assistant', ats_type: 'lever', ats_id: 'cohere' },
    { rank: 42, name: 'Ramp', category: 'Finance', ats_type: 'greenhouse', ats_id: 'ramp' },
    { rank: 43, name: 'Applaud', category: 'Recruiting/HR', ats_type: 'lever', ats_id: 'applaud' },
    { rank: 44, name: 'Tome', category: 'Creative/Presentations', ats_type: 'greenhouse', ats_id: 'tome' },
    { rank: 45, name: 'Gamma', category: 'Creative/Presentations', ats_type: 'ashby', ats_id: 'gamma' },
    { rank: 46, name: 'Crisp', category: 'Customer Service', ats_type: 'lever', ats_id: 'crisp' },
    { rank: 47, name: 'Arcads', category: 'Avatars/Ads', ats_type: 'lever', ats_id: 'arcads' },
    { rank: 48, name: 'Emergent', category: 'Coding', ats_type: 'ashby', ats_id: 'emergent' },
    { rank: 49, name: 'Character.AI', category: 'LLM/AI Assistant', ats_type: 'greenhouse', ats_id: 'character' },
    { rank: 50, name: 'Tavus', category: 'Avatars', ats_type: 'ashby', ats_id: 'tavus' }
  ];

  const insert = db.prepare(`
    INSERT OR IGNORE INTO companies (name, rank, category, ats_type, ats_id)
    VALUES (@name, @rank, @category, @ats_type, @ats_id)
  `);

  const insertMany = db.transaction((items) => {
    for (const item of items) {
      insert.run(item);
    }
  });

  insertMany(companies);
}

function getCompanies() {
  return db.prepare('SELECT * FROM companies ORDER BY rank').all();
}

function getCompanyById(id) {
  return db.prepare('SELECT * FROM companies WHERE id = ?').get(id);
}

function getJobs({ company, category, search, limit = 100, offset = 0 }) {
  let sql = `
    SELECT j.*, c.name as company_name, c.rank as company_rank, c.category as company_category
    FROM jobs j
    JOIN companies c ON j.company_id = c.id
    WHERE 1=1
  `;
  const params = [];

  if (company) {
    sql += ' AND c.name = ?';
    params.push(company);
  }

  if (category) {
    sql += ' AND c.category = ?';
    params.push(category);
  }

  if (search) {
    sql += ' AND (j.title LIKE ? OR j.description LIKE ? OR c.name LIKE ?)';
    const searchParam = `%${search}%`;
    params.push(searchParam, searchParam, searchParam);
  }

  sql += ' ORDER BY j.posted_at DESC, j.fetched_at DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  return db.prepare(sql).all(...params);
}

function getJobCount({ company, category, search }) {
  let sql = `
    SELECT COUNT(*) as count
    FROM jobs j
    JOIN companies c ON j.company_id = c.id
    WHERE 1=1
  `;
  const params = [];

  if (company) {
    sql += ' AND c.name = ?';
    params.push(company);
  }

  if (category) {
    sql += ' AND c.category = ?';
    params.push(category);
  }

  if (search) {
    sql += ' AND (j.title LIKE ? OR j.description LIKE ? OR c.name LIKE ?)';
    const searchParam = `%${search}%`;
    params.push(searchParam, searchParam, searchParam);
  }

  return db.prepare(sql).get(...params).count;
}

function upsertJob(job) {
  const stmt = db.prepare(`
    INSERT INTO jobs (company_id, external_id, title, location, department, description, url, posted_at, fetched_at)
    VALUES (@company_id, @external_id, @title, @location, @department, @description, @url, @posted_at, CURRENT_TIMESTAMP)
    ON CONFLICT(company_id, external_id) DO UPDATE SET
      title = @title,
      location = @location,
      department = @department,
      description = @description,
      url = @url,
      posted_at = @posted_at,
      fetched_at = CURRENT_TIMESTAMP
  `);
  return stmt.run(job);
}

function addSubscriber(email, frequency = 'weekly') {
  const stmt = db.prepare(`
    INSERT INTO subscribers (email, frequency)
    VALUES (?, ?)
  `);
  return stmt.run(email, frequency);
}

function removeSubscriber(email) {
  const stmt = db.prepare('DELETE FROM subscribers WHERE email = ?');
  return stmt.run(email);
}

function getSubscribers(frequency = 'weekly') {
  return db.prepare('SELECT * FROM subscribers WHERE frequency = ?').all(frequency);
}

function updateLastSent(email) {
  const stmt = db.prepare('UPDATE subscribers SET last_sent_at = CURRENT_TIMESTAMP WHERE email = ?');
  return stmt.run(email);
}

function getNewJobsSince(date) {
  return db.prepare(`
    SELECT j.*, c.name as company_name, c.rank as company_rank, c.category as company_category
    FROM jobs j
    JOIN companies c ON j.company_id = c.id
    WHERE j.fetched_at > ?
    ORDER BY j.posted_at DESC
  `).all(date);
}

function getStats() {
  const totalJobs = db.prepare('SELECT COUNT(*) as count FROM jobs').get().count;
  const totalCompanies = db.prepare('SELECT COUNT(DISTINCT company_id) as count FROM jobs').get().count;
  const totalSubscribers = db.prepare('SELECT COUNT(*) as count FROM subscribers').get().count;
  const lastFetch = db.prepare('SELECT MAX(fetched_at) as last FROM jobs').get().last;

  return { totalJobs, totalCompanies, totalSubscribers, lastFetch };
}

module.exports = {
  init,
  getCompanies,
  getCompanyById,
  getJobs,
  getJobCount,
  upsertJob,
  addSubscriber,
  removeSubscriber,
  getSubscribers,
  updateLastSent,
  getNewJobsSince,
  getStats
};
