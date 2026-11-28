# Horse Manager

Horse Manager is a small React and TypeScript admin app for viewing and maintaining horse
records from a REST API.

## Prerequisites

- Node.js 20.19 or newer within the Node 20 line, or Node.js 22.12 or newer
- npm
- Docker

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
npm install
npm run dev
```

Open the address printed by Vite, usually `http://localhost:5173`.

## Test

```bash
npm test
```

## API proxy

The app calls the same-origin `/api` path. Vite proxies `/api/*` to `http://localhost:3016` during
development and preview, and strips the `/api` prefix before forwarding the request. This avoids
the API server's cross-origin CORS limitation for browser requests.

See [docs/DESIGN.md](docs/DESIGN.md) for the design and [docs/ASSUMPTIONS.md](docs/ASSUMPTIONS.md)
for assumptions and technical decisions.
