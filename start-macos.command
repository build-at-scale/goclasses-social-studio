#!/bin/bash
# GO Classes Social Studio (macOS Browser-Only Edition) - Created by Mrinal
cd "$(dirname "$0")"

# Include Homebrew (Apple Silicon & Intel, including keg-only node@22), Volta, fnm, and nvm
EXTRA_PATHS="/opt/homebrew/opt/node@22/bin:/usr/local/opt/node@22/bin:/opt/homebrew/bin:/usr/local/bin:$HOME/.volta/bin"
if [ -d "$HOME/.nvm/versions/node" ]; then
  LATEST_NVM="$(ls -1 "$HOME/.nvm/versions/node" 2>/dev/null | sort -V | tail -n 1)"
  if [ -n "$LATEST_NVM" ]; then
    EXTRA_PATHS="$HOME/.nvm/versions/node/$LATEST_NVM/bin:$EXTRA_PATHS"
  fi
fi
export PATH="$EXTRA_PATHS:$PATH"

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js 22 or newer is required."
  echo "Install via Homebrew:  brew install node@22"
  echo "Or download from:      https://nodejs.org/"
  read -r -p "Press Enter to close."
  exit 1
fi

NODE_MAJOR=$(node -p "process.versions.node.split('.')[0]")
if [ "$NODE_MAJOR" -lt 22 ]; then
  echo "Found Node.js $(node -v), but Node.js 22 or newer is required."
  echo "Upgrade via Homebrew:  brew install node@22"
  read -r -p "Press Enter to close."
  exit 1
fi

PORT="${PORT:-3000}"
echo "Starting GO Classes Social Studio (macOS Browser-Only Edition)..."
echo "Opening http://localhost:${PORT} once the server is ready. Keep this window open."

# Open browser automatically once the local server responds
(
  for _ in $(seq 1 30); do
    if curl -fsS "http://127.0.0.1:${PORT}/api/session" >/dev/null 2>&1; then
      open "http://localhost:${PORT}"
      break
    fi
    sleep 1
  done
) &

node studio.mjs
