const fetch = require('node-fetch');
const db = require('./db');

// ATS API endpoints
const ATS_ENDPOINTS = {
  greenhouse: (id) => `https://boards-api.greenhouse.io/v1/boards/${id}/jobs`,
  lever: (id) => `https://api.lever.co/v0/postings/${id}`,
  ashby: (id) => `https://api.ashbyhq.com/posting-api/job-board/${id}`,
};

// Fetch jobs from Greenhouse
async function fetchGreenhouseJobs(company) {
  try {
    const url = ATS_ENDPOINTS.greenhouse(company.ats_id);
    const response = await fetch(url);

    if (!response.ok) {
      console.log(`Greenhouse API returned ${response.status} for ${company.name}`);
      return [];
    }

    const data = await response.json();
    const jobs = data.jobs || [];

    return jobs.map(job => ({
      company_id: company.id,
      external_id: String(job.id),
      title: job.title,
      location: job.location?.name || 'Remote',
      department: job.departments?.[0]?.name || null,
      description: job.content || null,
      url: job.absolute_url,
      posted_at: job.updated_at || job.created_at || new Date().toISOString()
    }));
  } catch (error) {
    console.error(`Error fetching Greenhouse jobs for ${company.name}:`, error.message);
    return [];
  }
}

// Fetch jobs from Lever
async function fetchLeverJobs(company) {
  try {
    const url = ATS_ENDPOINTS.lever(company.ats_id);
    const response = await fetch(url);

    if (!response.ok) {
      console.log(`Lever API returned ${response.status} for ${company.name}`);
      return [];
    }

    const jobs = await response.json();

    return jobs.map(job => ({
      company_id: company.id,
      external_id: job.id,
      title: job.text,
      location: job.categories?.location || 'Remote',
      department: job.categories?.team || job.categories?.department || null,
      description: job.descriptionPlain || null,
      url: job.hostedUrl,
      posted_at: new Date(job.createdAt).toISOString()
    }));
  } catch (error) {
    console.error(`Error fetching Lever jobs for ${company.name}:`, error.message);
    return [];
  }
}

// Fetch jobs from Ashby
async function fetchAshbyJobs(company) {
  try {
    const url = ATS_ENDPOINTS.ashby(company.ats_id);
    const response = await fetch(url);

    if (!response.ok) {
      console.log(`Ashby API returned ${response.status} for ${company.name}`);
      return [];
    }

    const data = await response.json();
    const jobs = data.jobs || [];

    return jobs.map(job => ({
      company_id: company.id,
      external_id: job.id,
      title: job.title,
      location: job.location || job.locationName || 'Remote',
      department: job.department || job.departmentName || null,
      description: job.descriptionPlain || job.description || null,
      url: job.jobUrl || `https://jobs.ashbyhq.com/${company.ats_id}/${job.id}`,
      posted_at: job.publishedAt || job.updatedAt || new Date().toISOString()
    }));
  } catch (error) {
    console.error(`Error fetching Ashby jobs for ${company.name}:`, error.message);
    return [];
  }
}

// Fetch jobs for a single company
async function fetchCompanyJobs(company) {
  let jobs = [];

  switch (company.ats_type) {
    case 'greenhouse':
      jobs = await fetchGreenhouseJobs(company);
      break;
    case 'lever':
      jobs = await fetchLeverJobs(company);
      break;
    case 'ashby':
      jobs = await fetchAshbyJobs(company);
      break;
    case 'custom':
      // Custom integrations for companies without standard ATS
      jobs = await fetchCustomJobs(company);
      break;
    default:
      console.log(`Unknown ATS type for ${company.name}: ${company.ats_type}`);
  }

  return jobs;
}

// Placeholder for custom job fetching (companies without standard ATS)
async function fetchCustomJobs(company) {
  // Midjourney and other companies without public APIs
  // Would need to scrape their careers pages or use other methods
  console.log(`Custom job fetching not implemented for ${company.name}`);
  return [];
}

// Fetch all jobs from all companies
async function fetchAllJobs() {
  const companies = db.getCompanies();
  let totalNewJobs = 0;
  let totalUpdatedJobs = 0;
  const errors = [];

  console.log(`Fetching jobs from ${companies.length} companies...`);

  // Process companies in batches to avoid rate limiting
  const batchSize = 5;
  for (let i = 0; i < companies.length; i += batchSize) {
    const batch = companies.slice(i, i + batchSize);

    const results = await Promise.all(
      batch.map(async (company) => {
        try {
          const jobs = await fetchCompanyJobs(company);
          let newCount = 0;
          let updatedCount = 0;

          for (const job of jobs) {
            try {
              const result = db.upsertJob(job);
              if (result.changes > 0) {
                if (result.lastInsertRowid) {
                  newCount++;
                } else {
                  updatedCount++;
                }
              }
            } catch (err) {
              console.error(`Error saving job for ${company.name}:`, err.message);
            }
          }

          console.log(`${company.name}: ${jobs.length} jobs found, ${newCount} new`);
          return { company: company.name, found: jobs.length, new: newCount, updated: updatedCount };
        } catch (err) {
          console.error(`Error processing ${company.name}:`, err.message);
          errors.push({ company: company.name, error: err.message });
          return { company: company.name, found: 0, new: 0, updated: 0, error: err.message };
        }
      })
    );

    results.forEach(r => {
      totalNewJobs += r.new || 0;
      totalUpdatedJobs += r.updated || 0;
    });

    // Small delay between batches to be nice to APIs
    if (i + batchSize < companies.length) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  console.log(`Job fetch complete: ${totalNewJobs} new jobs, ${totalUpdatedJobs} updated`);

  return {
    totalNewJobs,
    totalUpdatedJobs,
    errors,
    fetchedAt: new Date().toISOString()
  };
}

module.exports = {
  fetchAllJobs,
  fetchCompanyJobs
};
