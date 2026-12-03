import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import test from 'node:test'
import { publicServices } from './public-services.mjs'

test('the public feed returns only published titles in newest-first order', async (t) => {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  db.exec(`
    CREATE TABLE services (id INTEGER, title TEXT, _status TEXT, created_at TEXT, content TEXT);
    INSERT INTO services VALUES
      (1, 'First', 'published', '2026-11-01', 'Long text'),
      (2, 'Draft', 'draft', '2026-11-03', 'Private text'),
      (3, 'Latest', 'published', '2026-11-02', 'Long text');
  `)
  const d1 = { prepare: (query) => ({ all: async () => ({ results: db.prepare(query).all() }) }) }
  const url = 'https://example.com/api/public-services'
  assert.deepEqual(await (await publicServices(new Request(url), d1)).json(), {
    docs: [{ id: 3, title: 'Latest' }, { id: 1, title: 'First' }],
  })
  const post = await publicServices(new Request(url, { method: 'POST' }), d1)
  assert.equal(post.status, 405)
  assert.equal(post.headers.get('Allow'), 'GET')
})
