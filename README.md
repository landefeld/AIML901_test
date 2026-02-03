# AI Jobs Board

A job listings aggregator for the **Top 50 AI Companies** from the [a16z AI Application Spending Report](https://a16z.com/the-ai-application-spending-report-where-startup-dollars-really-go/).

## Features

- Job listings from 50 top AI companies (OpenAI, Anthropic, Cursor, Replit, ElevenLabs, etc.)
- Real-time job fetching from company career pages (Greenhouse, Lever, Ashby APIs)
- Jobs sorted by posting date (newest first)
- Filter by company, category, or search keywords
- Weekly email digest subscription
- Auto-updates every 6 hours

## Companies Included

Based on the a16z report analyzing spending data from 200,000+ startups:

| Rank | Company | Category |
|------|---------|----------|
| 1 | OpenAI | LLM/AI Assistant |
| 2 | Anthropic | LLM/AI Assistant |
| 3 | Replit | Coding |
| 4 | Freepik | Creative/Design |
| 5 | ElevenLabs | Creative Audio |
| 6 | Cursor | Coding |
| 7 | Canva | Creative/Design |
| ... | ... | ... |
| 50 | Tavus | Avatars |

See `db.js` for the complete list of all 50 companies.

## Quick Start

### Prerequisites

- Node.js 18+
- npm

### Installation

```bash
# Install dependencies
npm install

# Start the server
npm start
```

The app will be available at `http://localhost:3000`

### Environment Variables (Optional)

For email subscriptions to work, create a `.env` file:

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM="AI Jobs Board" <your-email@gmail.com>
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/jobs` | GET | Get job listings (supports `company`, `category`, `search`, `limit`, `offset` params) |
| `/api/companies` | GET | Get list of all companies |
| `/api/stats` | GET | Get job board statistics |
| `/api/subscribe` | POST | Subscribe to weekly email digest |
| `/api/unsubscribe` | POST | Unsubscribe from emails |
| `/api/admin/fetch-jobs` | POST | Manually trigger job fetch |

## How It Works

1. **Job Fetching**: The server fetches jobs from company career pages using their ATS APIs:
   - Greenhouse API
   - Lever API
   - Ashby API

2. **Scheduling**: Jobs are automatically fetched every 6 hours via cron

3. **Email Digest**: Subscribers receive a weekly email (Mondays at 9 AM) with new job listings

## Tech Stack

- **Backend**: Node.js, Express
- **Database**: SQLite (better-sqlite3)
- **Frontend**: Vanilla HTML/CSS/JavaScript
- **Email**: Nodemailer
- **Scheduling**: node-cron

## License

MIT
