# Montresor Decklist

TypeScript CLI tool and web app for MTG deck management — scraping, analysis, PDF export.

Built with Bun + Hono (backend) and React + Vite + Tailwind (frontend).

## Development

```bash
bun install
bun install --cwd web

bun run server          # API server on :3000
bun --cwd web vite      # Vite dev server with HMR

bun run typecheck       # TypeScript check
bun run test --run      # Run tests
```

## Deployment

Deployed on [Fly.io](https://fly.io) at **https://montresor-decklist.fly.dev**

### Prerequisites

- [Fly.io](https://fly.io) account
- [`flyctl`](https://fly.io/docs/flyctl/install/) CLI installed
- `FLY_API_TOKEN` set as a GitHub repository secret (for auto-deploy)

### First-time setup

```bash
fly apps create montresor-decklist
fly volumes create montresor_data --region cdg --size 1
fly deploy
```

On first startup, the server downloads Scryfall bulk card data (~2-5 min). Subsequent restarts use the cached data from the persistent volume.

### Auto-deploy

Pushing to `master` triggers a GitHub Actions workflow that deploys automatically.

### Manual deploy

```bash
fly deploy
```

### Monitoring

```bash
fly logs
fly status
fly ssh console     # SSH into the running machine
```

### Infrastructure

| Resource | Value |
|---|---|
| Region | cdg (Paris) |
| VM | shared-cpu-1x, 512MB RAM |
| Volume | 1GB at `/persist` (decks + Scryfall cache) |
| Cost | ~$2-3/month |
| Auto-stop | Disabled (always on) |
