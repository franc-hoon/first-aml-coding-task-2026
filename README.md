# Horse Manager

Horse Manager is a React and TypeScript app for viewing, editing and adding horse records from
a REST API.

## ## Prerequisites

- - Node.js 20.19 or newer within the Node 20 line, or Node.js 22.12 or newer
- npm
- Docker, if using the supplied API container

## Start the API

```bash
docker pull firstaml/horse-test:latest
docker run -p 3016:3016 firstaml/horse-test:latest
```

On Apple Silicon, use the ARM64 image tag:

```bash
docker pull firstaml/horse-test:arm64
docker run -p 3016:3016 firstaml/horse-test:arm64
```

## Install and run

```bash
npm ci
npm run dev
```

Open the address printed by Vite, usually `http://localhost:5173`.

## Verify

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

## Run the tests

Run the complete test suite:

```bash
npm test
```

For watch mode:

```bash
npm run test:watch
```

## API proxy

The app calls the same-origin `/api` path. Vite proxies `/api/*` to `http://localhost:3016`
during development and preview, and strips the `/api` prefix before forwarding the request.

## Project structure

```text
src/
  api/                 # HTTP wrapper and API parsing
  app/                 # Top-level application infrastructure
  domain/              # Pure classification, formatting and payload logic
  features/horses/     # Horse list, form and TanStack Query hooks
  test/                # Test setup, MSW server and render helpers
  App.tsx
  main.tsx
  theme.ts
docs/
  DESIGN.md
```

See [docs/DESIGN.md](docs/DESIGN.md) for the design.
