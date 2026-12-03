#!/usr/bin/env bash
set -euo pipefail

if [[ "$(uname -s)" != Linux || "${CI:-}" != true ]]; then
  echo 'The Payload Workers build runs in Linux CI.' >&2
  exit 1
fi

cd "$(dirname "${BASH_SOURCE[0]}")/.."

# The GitHub runner checkout is disposable. Keep the local config out of the
# Workers bundle so native SQLite does not enter the Workers module graph.
cp cloudflare/payload.config.ts src/payload.config.ts
cp cloudflare/open-next.config.ts open-next.config.ts
cp cloudflare/wrangler.json wrangler.json

export PAYLOAD_SECRET=ci-build-placeholder
export NEXT_RUNTIME=nodejs
export CLOUDFLARE_LOAD_DEV_VARS_FROM_DOT_ENV=false
pnpm exec opennextjs-cloudflare build

cp cloudflare/preview-worker.js preview-worker.js
cp cloudflare/public-services.mjs public-services.mjs
node --input-type=module <<'JS'
import { readFileSync, writeFileSync } from 'node:fs'

const config = JSON.parse(readFileSync('wrangler.json', 'utf8'))
config.main = 'preview-worker.js'
config.assets.run_worker_first = true
config.workers_dev = true
config.preview_urls = false
writeFileSync('wrangler.json', JSON.stringify(config, null, 2))
JS

pnpm exec wrangler deploy --config wrangler.json --dry-run --outdir .worker-preview
tar -czf payload-preview.tar.gz .worker-preview .open-next/assets wrangler.json
