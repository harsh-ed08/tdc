import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'

assert.ok(process.argv[2], 'Pass the directory containing the extracted CI artifact')
const dir = path.resolve(process.argv[2])
const config = JSON.parse(readFileSync(path.join(dir, 'wrangler.json'), 'utf8'))
const binding = config.d1_databases?.[0]

assert.equal(config.name, 'tdc-payload-preview')
assert.equal(config.d1_databases.length, 1)
assert.equal(binding.binding, 'D1')
assert.equal(binding.database_name, 'tdc-payload-preview-db')
assert.equal(binding.database_id, '00000000-0000-0000-0000-000000000000')
assert.equal(config.assets.run_worker_first, true)
assert.equal(config.preview_urls, false)
assert.ok(!config.routes && !config.env, 'Expected a single, isolated preview Worker')

config.main = '.worker-preview/preview-worker.js'
binding.database_id = 'e00c77ba-876e-4b70-985d-31dde3d1c70d'
writeFileSync(path.join(dir, 'wrangler.preview.json'), JSON.stringify(config, null, 2) + '\n')

const secretFile = path.join(dir, 'preview-secrets.json')
if (!existsSync(secretFile)) {
  const secrets = {
    PAYLOAD_SECRET: randomBytes(32).toString('hex'),
    PREVIEW_ACCESS_KEY: randomBytes(32).toString('hex'),
  }
  writeFileSync(secretFile, JSON.stringify(secrets), { flag: 'wx', mode: 0o600 })
}
