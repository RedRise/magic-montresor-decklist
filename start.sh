#!/bin/sh
set -e

# Verify volume is mounted
if [ ! -d /persist ]; then
  echo "ERROR: /persist volume not mounted. Run with: fly volumes create montresor_data --region cdg --size 1" >&2
  exit 1
fi

# Create directories on volume (first-run safety)
mkdir -p /persist/decks /persist/data

# Remove any existing dirs/files from Docker image (handles .gitkeep conflict)
rm -rf /app/decks /app/data

# Symlink to persistent volume
ln -sfn /persist/decks /app/decks
ln -sfn /persist/data /app/data

# Start server (exec replaces shell for proper signal forwarding)
exec bun run src/server.ts
