# Pol-F — Production-Ready Next.js Frontend

A modular, accessible, and secure **Next.js (App Router)** frontend boilerplate designed to pair with the `Pol-B` FastAPI backend.

## 1. Technology Stack

- **Next.js 15 (App Router)**, **React 19**, **TypeScript (strict mode)**
- **Tailwind CSS v4** + **shadcn/ui** (Radix UI primitives) + **Lucide React**
- **TanStack Query** (server state) & **Zustand** (global UI preferences)
- **Axios** (same-origin proxy client with single-flight refresh)
- **React Hook Form** + **Zod**
- **TanStack Table** (server-side pagination, sorting, filtering, selection)
- **Sonner** (toasts) & **date-fns**
- **Vitest**, **React Testing Library**, **Playwright**, **ESLint**, **Prettier**, **pnpm**

## 2. Architecture & Directory Structure

```text
Pol-F/
├── src/
│   ├── app/                   # App Router pages, layouts, and API proxy routes
│   │   ├── (auth)/            # Login & access-denied pages
│   │   ├── (dashboard)/       # Protected dashboard, users, profile, settings
│   │   └── api/               # Same-origin auth & /api/v1 proxy handlers
│   ├── components/
│   │   ├── layout/            # DashboardShell, Header, SidebarNav, Breadcrumbs
│   │   ├── shared/            # DataTable, PageHeader, StatCard, ConfirmDialog, etc.
│   │   └── ui/                # shadcn/ui primitives
│   ├── config/                # Zod-validated env config & central navigation
│   ├── constants/             # App constants
│   ├── features/              # Business feature modules (auth, users)
│   ├── hooks/                 # Shared React hooks (useDebounce)
│   ├── lib/                   # Axios client, error normalizer, cookie helpers
│   ├── providers/             # QueryClientProvider, ThemeSynchronizer, Toaster
│   ├── stores/                # Zustand UI store (sidebar, theme)
│   └── types/                 # Shared API response & error types
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
└── .github/workflows/ci.yml
```

## 3. Authentication & Security Architecture

- **HttpOnly Cookies + Same-Origin Proxy**: Login (`POST /api/auth/login`) exchanges credentials with FastAPI and stores `access_token` and `refresh_token` in `HttpOnly`, `SameSite=Lax` cookies (`Secure` in production). Tokens are never stored in `localStorage`, `sessionStorage`, or Zustand.
- **CSRF Protection**: State-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`) require a matching `X-CSRF-Token` header validated against the `pol_csrf_token` cookie.
- **Single-Flight Refresh**: Concurrent `401` responses share a single `POST /api/auth/refresh` promise so refresh token rotation never collides.
- **Authoritative Backend RBAC**: `PermissionGuard` controls UI visibility, while FastAPI enforces all permissions server-side.

## 4. Setup & Commands

```bash
# Install dependencies
pnpm install

# Copy environment template
cp .env.example .env.local

# Development server (hot reload)
pnpm dev

# Production build & start
pnpm build
pnpm start

# Quality checks
pnpm lint
pnpm format:check
pnpm typecheck
pnpm test
pnpm test:e2e
```

## 5. Adding a New Page or Feature Module

1. Create `src/features/<feature>/` with `components/`, `hooks/`, `schemas/`, `services/`, and `types/`.
2. Add a route under `src/app/(dashboard)/<feature>/page.tsx` keeping the page file lightweight.
3. Register the navigation entry in `src/config/navigation.ts` with `requiredPermissions` if applicable.

## 6. Production Deployment (Linux + systemd + Nginx)

Run `pnpm build` and start with `pnpm start` behind Nginx on port 80/443, managed by `systemd`. Ensure `AUTH_COOKIE_SECURE=true` and `NEXT_PUBLIC_APP_ENV=production` in `.env.local` over HTTPS.
