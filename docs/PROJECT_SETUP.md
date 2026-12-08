# Project Setup

## Prerequisites

- **Node.js**: v20.x or later
- **npm**: v10.x or later

## Repository Structure

### Frontend (`frontend/`)

- `src/app/` — Next.js App Router pages, root layout, and global CSS
- `src/components/` — Reusable UI components
- `src/services/` — API client and backend service modules
- `src/hooks/` — Custom React hooks
- `src/store/` — Client state management
- `src/types/` — Shared TypeScript interfaces and types
- `src/utils/` — Environment and utility helpers

### Backend (`backend/`)

- `src/config/` — Environment variable parsing and configuration
- `src/middlewares/` — `notFoundHandler` and centralized `errorHandler`
- `src/routes/` — Express routers mounted under `/api/v1`
- `src/app.ts` — Express application setup (Helmet, CORS, JSON parser, cookie-parser, routes, error middleware)
- `src/server.ts` — HTTP server entry point and graceful shutdown

## Environment Variables

### `frontend/.env.example`

```env
NEXT_PUBLIC_APP_NAME="Electrical Ecommerce"
NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_API_BASE_URL=http://localhost:5000/api/v1
```

### `backend/.env.example`

```env
NODE_ENV=development
PORT=5000
API_PREFIX=/api/v1
CORS_ORIGIN=http://localhost:3000
COOKIE_SECRET=change-me-in-production
```

## Available Scripts

### Backend (`backend/`)

- `npm run dev` — Start development server with `tsx watch`
- `npm run build` — Compile TypeScript to `dist/`
- `npm run start` — Run compiled production server
- `npm run typecheck` — Run `tsc --noEmit`

### Frontend (`frontend/`)

- `npm run dev` — Start Next.js dev server on port 3000
- `npm run build` — Create production build
- `npm run start` — Start production Next.js server on port 3000
- `npm run lint` — Run ESLint
- `npm run typecheck` — Run `tsc --noEmit`
