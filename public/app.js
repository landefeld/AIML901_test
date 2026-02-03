// State
let state = {
  jobs: [],
  companies: [],
  filters: {
    search: '',
    company: '',
    category: '',
    sort: 'date-desc'
  },
  pagination: {
    page: 1,
    limit: 20,
    total: 0
  }
};

// API base URL
const API_URL = window.location.origin;

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
  initializeApp();
});

async function initializeApp() {
  // Set up event listeners
  setupEventListeners();

  // Load initial data
  await Promise.all([
    loadStats(),
    loadCompanies(),
    loadJobs()
  ]);
}

function setupEventListeners() {
  // Search input with debounce
  const searchInput = document.getElementById('search-input');
  let searchTimeout;
  searchInput.addEventListener('input', (e) => {
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => {
      state.filters.search = e.target.value;
      state.pagination.page = 1;
      loadJobs();
    }, 300);
  });

  // Company filter
  document.getElementById('company-filter').addEventListener('change', (e) => {
    state.filters.company = e.target.value;
    state.pagination.page = 1;
    loadJobs();
  });

  // Category filter
  document.getElementById('category-filter').addEventListener('change', (e) => {
    state.filters.category = e.target.value;
    state.pagination.page = 1;
    loadJobs();
  });

  // Sort filter
  document.getElementById('sort-filter').addEventListener('change', (e) => {
    state.filters.sort = e.target.value;
    loadJobs();
  });

  // Pagination
  document.getElementById('prev-btn').addEventListener('click', () => {
    if (state.pagination.page > 1) {
      state.pagination.page--;
      loadJobs();
    }
  });

  document.getElementById('next-btn').addEventListener('click', () => {
    const maxPage = Math.ceil(state.pagination.total / state.pagination.limit);
    if (state.pagination.page < maxPage) {
      state.pagination.page++;
      loadJobs();
    }
  });

  // Subscribe form
  document.getElementById('subscribe-form').addEventListener('submit', handleSubscribe);
}

// Load stats
async function loadStats() {
  try {
    const response = await fetch(`${API_URL}/api/stats`);
    const stats = await response.json();

    document.getElementById('total-jobs').textContent = stats.totalJobs.toLocaleString();
    document.getElementById('total-companies').textContent = stats.totalCompanies || '50';

    if (stats.lastFetch) {
      const date = new Date(stats.lastFetch);
      document.getElementById('last-updated').textContent = formatRelativeTime(date);
    }
  } catch (error) {
    console.error('Error loading stats:', error);
  }
}

// Load companies
async function loadCompanies() {
  try {
    const response = await fetch(`${API_URL}/api/companies`);
    state.companies = await response.json();

    // Populate company filter dropdown
    const companyFilter = document.getElementById('company-filter');
    state.companies.forEach(company => {
      const option = document.createElement('option');
      option.value = company.name;
      option.textContent = `#${company.rank} ${company.name}`;
      companyFilter.appendChild(option);
    });

    // Populate companies grid
    renderCompaniesGrid();
  } catch (error) {
    console.error('Error loading companies:', error);
  }
}

// Render companies grid
function renderCompaniesGrid() {
  const grid = document.getElementById('companies-grid');
  grid.innerHTML = state.companies.map(company => `
    <div class="company-chip" onclick="filterByCompany('${company.name}')">
      <span class="company-rank">${company.rank}</span>
      <span class="company-name">${company.name}</span>
    </div>
  `).join('');
}

// Filter by company (from grid click)
function filterByCompany(companyName) {
  state.filters.company = companyName;
  document.getElementById('company-filter').value = companyName;
  state.pagination.page = 1;
  loadJobs();

  // Scroll to jobs
  document.querySelector('.jobs-container').scrollIntoView({ behavior: 'smooth' });
}

// Load jobs
async function loadJobs() {
  const jobsList = document.getElementById('jobs-list');

  // Show loading state
  jobsList.innerHTML = `
    <div class="loading">
      <div class="spinner"></div>
      <p>Loading jobs...</p>
    </div>
  `;

  try {
    const params = new URLSearchParams({
      limit: state.pagination.limit,
      offset: (state.pagination.page - 1) * state.pagination.limit
    });

    if (state.filters.search) params.append('search', state.filters.search);
    if (state.filters.company) params.append('company', state.filters.company);
    if (state.filters.category) params.append('category', state.filters.category);

    const response = await fetch(`${API_URL}/api/jobs?${params}`);
    const data = await response.json();

    state.jobs = data.jobs;
    state.pagination.total = data.total;

    // Sort jobs client-side based on sort filter
    sortJobs();

    // Render jobs
    renderJobs();
    updatePagination();
  } catch (error) {
    console.error('Error loading jobs:', error);
    jobsList.innerHTML = `
      <div class="empty-state">
        <h3>Error loading jobs</h3>
        <p>Please try again later or check if the server is running.</p>
      </div>
    `;
  }
}

// Sort jobs based on current sort filter
function sortJobs() {
  switch (state.filters.sort) {
    case 'date-asc':
      state.jobs.sort((a, b) => new Date(a.posted_at) - new Date(b.posted_at));
      break;
    case 'company-rank':
      state.jobs.sort((a, b) => a.company_rank - b.company_rank);
      break;
    case 'date-desc':
    default:
      state.jobs.sort((a, b) => new Date(b.posted_at) - new Date(a.posted_at));
  }
}

// Render jobs list
function renderJobs() {
  const jobsList = document.getElementById('jobs-list');
  const jobCount = document.getElementById('job-count');

  jobCount.textContent = `${state.pagination.total.toLocaleString()} jobs found`;

  if (state.jobs.length === 0) {
    jobsList.innerHTML = `
      <div class="empty-state">
        <h3>No jobs found</h3>
        <p>Try adjusting your filters or check back later for new listings.</p>
      </div>
    `;
    return;
  }

  jobsList.innerHTML = state.jobs.map(job => `
    <div class="job-card">
      <div class="job-company-logo">
        ${getCompanyInitials(job.company_name)}
      </div>
      <div class="job-details">
        <h3 class="job-title">${escapeHtml(job.title)}</h3>
        <div class="job-company">
          <span class="job-company-name">${escapeHtml(job.company_name)}</span>
          <span class="job-company-rank">#${job.company_rank}</span>
          <span class="category-badge">${escapeHtml(job.company_category)}</span>
        </div>
        <div class="job-meta">
          <span>📍 ${escapeHtml(job.location || 'Remote')}</span>
          ${job.department ? `<span>🏢 ${escapeHtml(job.department)}</span>` : ''}
        </div>
      </div>
      <div class="job-actions">
        <span class="job-date">${formatDate(job.posted_at)}</span>
        <a href="${job.url}" target="_blank" rel="noopener noreferrer" class="job-apply-btn">
          Apply
        </a>
      </div>
    </div>
  `).join('');
}

// Update pagination controls
function updatePagination() {
  const prevBtn = document.getElementById('prev-btn');
  const nextBtn = document.getElementById('next-btn');
  const pageInfo = document.getElementById('page-info');

  const maxPage = Math.ceil(state.pagination.total / state.pagination.limit);

  prevBtn.disabled = state.pagination.page <= 1;
  nextBtn.disabled = state.pagination.page >= maxPage;

  pageInfo.textContent = `Page ${state.pagination.page} of ${maxPage || 1}`;
}

// Handle subscribe form
async function handleSubscribe(e) {
  e.preventDefault();

  const emailInput = document.getElementById('email-input');
  const messageDiv = document.getElementById('subscribe-message');
  const submitBtn = e.target.querySelector('button');

  const email = emailInput.value.trim();

  if (!email) {
    showMessage(messageDiv, 'Please enter a valid email address', 'error');
    return;
  }

  submitBtn.disabled = true;
  submitBtn.textContent = 'Subscribing...';

  try {
    const response = await fetch(`${API_URL}/api/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, frequency: 'weekly' })
    });

    const data = await response.json();

    if (data.success) {
      showMessage(messageDiv, '✓ ' + data.message, 'success');
      emailInput.value = '';
    } else {
      showMessage(messageDiv, data.error || 'Subscription failed', 'error');
    }
  } catch (error) {
    console.error('Subscription error:', error);
    showMessage(messageDiv, 'Failed to subscribe. Please try again.', 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = 'Subscribe';
  }
}

// Show message helper
function showMessage(element, text, type) {
  element.textContent = text;
  element.className = `subscribe-message ${type}`;

  // Clear message after 5 seconds
  setTimeout(() => {
    element.textContent = '';
    element.className = 'subscribe-message';
  }, 5000);
}

// Utility functions
function getCompanyInitials(name) {
  return name
    .split(/\s+/)
    .map(word => word[0])
    .join('')
    .substring(0, 2)
    .toUpperCase();
}

function formatDate(dateString) {
  if (!dateString) return 'Recently';

  const date = new Date(dateString);
  const now = new Date();
  const diffTime = Math.abs(now - date);
  const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;

  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatRelativeTime(date) {
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;

  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Expose filterByCompany to global scope for onclick handlers
window.filterByCompany = filterByCompany;
