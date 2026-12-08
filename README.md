# Electrical Ecommerce

Foundational monorepo for the Electrical Ecommerce platform, consisting of a Next.js (App Router + TypeScript + Tailwind CSS) frontend and an Express.js (TypeScript) backend API.

## Architecture

```
.
├── frontend/   # Next.js App Router (http://localhost:3000)
├── backend/    # Express.js REST API (http://localhost:5000/api/v1)
├── docs/       # Project setup, database, API, and deployment docs
└── .gitignore
```

## Quick Start

1. Configure environment variables:
   - Copy `frontend/.env.example` to `frontend/.env.local`
   - Copy `backend/.env.example` to `backend/.env`
2. Install dependencies:
   - `cd backend && npm install`
   - `cd frontend && npm install`
3. Run development servers:
   - Backend: `cd backend && npm run dev` (`http://localhost:5000/api/v1/health`)
   - Frontend: `cd frontend && npm run dev` (`http://localhost:3000`)

## Documentation

- [Project Setup](docs/PROJECT_SETUP.md)
- [Database Design](docs/DATABASE_DESIGN.md)
- [Category Architecture](docs/CATEGORY_ARCHITECTURE.md)
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
