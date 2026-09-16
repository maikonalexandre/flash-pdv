# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Working rules

- Treat the existing code as the source of truth. Do not refactor, modernize, or change established patterns on your own initiative — including ones you consider problematic (e.g. the backend's uniform 500-on-any-error handling, untyped context keys).
- If you find a problematic pattern, report it and explain the impact first. Only change it after explicit authorization from the user.
- When implementing a new feature, follow the conventions already documented in this file rather than introducing "better" patterns.
- When a change touches domain logic shared across clients, check whether an equivalent implementation exists in mobile, frontend (desktop), and backend before considering the work done — see the parallel-clients note below.

## Repository overview

FlashPDV is a point-of-sale system made of three independent apps sharing one backend API:

- `backend/` — Go REST API (chi router + GORM/Postgres). Module `flash-pdv`.
- `frontend/` — Desktop app built with Wails v2 (Go shell embedding a Vite/React web UI in `frontend/web/`). This is a separate Go module from `backend/`. The Go side (`app.go`/`main.go`) is just the Wails shell; the React UI talks to the backend over HTTP via axios, not via Wails-bound Go methods.
- `mobile/` — React Native (0.85) app for handheld order-taking, using `uniwind` (Tailwind for RN) and MMKV for local storage.

The desktop and mobile clients are structured as parallel implementations of the same domain (auth, tables, commands, orders, categories, products) — when changing one client's API/store/hook pattern, check whether the equivalent exists in the other client.

## Common commands

### Backend (`backend/`)
```bash
cd backend
docker-compose up -d        # start local Postgres (user/pass/db: flash/flash/flashpdv)
go run main.go               # run the API server (reads backend/.env)
go test ./src/e2e            # run all e2e tests (spins up postgres via testcontainers per test)
go test ./src/e2e -run TestTable_E2E   # run a single e2e test
go fmt ./... && go vet ./...
go mod tidy
```
E2E tests (`backend/src/e2e/*_test.go`) are full HTTP-handler-to-database tests: each test wires its own chi router with real handler/service/repository instances and hits a throwaway Postgres container from `setupTestDB` in `main_test.go`. There are no unit tests with mocks — correctness is verified end-to-end.

A `lefthook.yml` pre-commit hook runs (in order): `go mod tidy`, `go test ./src/e2e`, `go fmt`/`go vet`, then `git add .`. Expect commits to fail if e2e tests don't pass or formatting is off.

### Frontend desktop (`frontend/`)
```bash
cd frontend
wails dev                    # run the desktop app in dev mode (hot reload)
wails build                  # produce a production binary

cd frontend/web
npm install
npm run dev                  # vite dev server (web UI only, no Wails shell)
npm run build                # tsc typecheck + vite build
npx biome check .            # lint/format check (biome, tabs, single quotes)
npx biome check --write .    # lint/format and fix
```

### Mobile (`mobile/`)
```bash
cd mobile
npm install
npm run start                 # metro bundler
npm run android                # build & run on Android
npm run ios                    # build & run on iOS
npx biome check .              # lint/format check
npx biome check --write .      # lint/format and fix
```

## Backend architecture

Layered, per-resource, with an explicit dependency chain wired by hand in `backend/main.go`:

```
repository -> service -> handler
```

- `src/model` — GORM models, auto-migrated in `src/config/db.go` (`ConnectDB`), which also seeds initial data (`Seed`).
- `src/repository` — one repository per resource, plus `uow.go` implementing a Unit of Work (`repository.UnitOfWork`) for multi-repository transactions.
- `src/service` — business logic, one interface+impl per resource, depends on repository interfaces (not concrete GORM code) so services are testable/composable.
- `src/decorator` — wraps a service to add cross-cutting behavior without changing its interface. Currently `ProductTransactionDecorator` wraps `ProductService.Create` in a UoW transaction (product creation touches products, modifier groups, and options together). Use this pattern rather than putting transaction logic inside the service itself when an operation must span multiple repositories atomically.
- `src/handler` — HTTP handlers (chi), translate `dto` structs to/from JSON and call services.
- `src/dto` — request/response shapes, decoupled from `model`.
- `src/middleware` — `auth.AuthMiddleware` (JWT) and `role.go`'s `CheckRole("ADMIN")` for route-level authorization gates.
- `src/utils` — shared helpers.

Route wiring in `main.go` follows a consistent pattern: all `/api/*` routes except login require `AuthMiddleware`; admin-only mutations (create/delete tables, commands, categories, operators) are additionally gated by `CheckRole("ADMIN")` inside a nested route group.

When adding a new resource, follow the existing five-file pattern (model → repository → service → handler → dto), wire it in `main.go`, and add an `*_e2e_test.go` under `src/e2e` following the existing tests' shape (spin up router with real dependencies via `setupTestDB`, exercise HTTP endpoints, assert via `testify`).

## Frontend/mobile client architecture

Both `frontend/web/src` and `mobile/src` follow the same conventions:

- `api/` — axios-based service functions per resource, using a shared configured client from `config/axios.ts`.
- `store/` — Zustand stores (e.g. `auth-store.ts`, `settings-store.ts`) for global/client state; MMKV (mobile) or browser storage (desktop) for persistence.
- `hooks/api/` — data-fetching hooks (React Query on desktop, SWR on mobile) wrapping the `api/` service calls.
- `_types/` — shared TypeScript types for API payloads, mirrored loosely against backend `dto`/`model`.
- `components/` and `screens/` (mobile) or `pages/` (desktop) — UI, with desktop using Tailwind v4 + Radix UI primitives (`components/ui`) and mobile using `uniwind` (Tailwind-in-RN) with its own `components/ui`.

Desktop uses `react-router-dom` for navigation (`router/index.tsx`); mobile uses `@react-navigation/native` (`navigation/routes.ts`, `navigation/types.ts`).

Both projects use Biome (not ESLint/Prettier) for linting and formatting — tabs, single quotes, `noExplicitAny`/`noArrayIndexKey` disabled.
