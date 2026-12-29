# Brasaland Backoffice

Internal operations dashboard for the Brasaland restaurant chain.

## Tech Stack

- **Next.js 16** (App Router) with TypeScript
- **Tailwind CSS v4** via Turbopack
- **React 19**

## Getting Started

```bash
# Install dependencies
npm install

# Start the dev server (default: http://localhost:3000)
npm run dev

# Production build
npm run build
npm start
```

## Environment

Create a `.env.local` file (or edit the existing one):

```
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## Pages

| Route | Description |
|---|---|
| `/` | Redirects to `/incidents` |
| `/incidents` | Incident Analyzer — upload a CSV, view validation and metrics |

## API

The backoffice communicates with the Brasaland Incident Analyzer API (`services/api`).
Ensure the backend is running before uploading files:

```bash
cd services/api
python main.py
# → http://localhost:8000
```

## Project Structure

```
uis/backoffice/
├── app/
│   ├── globals.css          # Tailwind + Brasaland palette
│   ├── layout.tsx           # Root layout with header/footer
│   ├── page.tsx             # Home → redirect to /incidents
│   └── incidents/
│       └── page.tsx         # Main incident analysis page
├── components/
│   ├── file-upload.tsx      # Drag & drop CSV upload
│   ├── summary-cards.tsx    # Total / valid / invalid cards
│   ├── invalid-breakdown.tsx# Invalid records table
│   ├── category-breakdown.tsx # Bar chart by category
│   ├── status-breakdown.tsx # Bar chart by status
│   ├── satisfaction-index.tsx # Satisfaction score distribution
│   └── download-button.tsx  # Export CSV download
├── lib/
│   └── api.ts               # API client (upload + download)
├── types/
│   └── api.ts               # TypeScript types matching API schemas
├── .env.local               # API URL (gitignored)
├── next.config.ts
├── package.json
└── tsconfig.json
```
