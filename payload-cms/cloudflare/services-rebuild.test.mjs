import assert from 'node:assert/strict'
import test from 'node:test'
import {
  rebuildAfterServiceChange,
  rebuildAfterServiceDelete,
  rememberDeletedService,
  rememberPublishedService,
} from '../src/collections/servicesRebuild.ts'

test('only changes to the published snapshot trigger the authenticated build hook', async (t) => {
  const hookUrl = 'https://api.cloudflare.com/client/v4/workers/builds/deploy_hooks/00000000-1111-2222-3333-444444444444'
  const published = { id: 1, title: 'Published service', _status: 'published' }
  const draft = { id: 1, title: 'Draft service', _status: 'draft' }
  const docs = new Map()
  const errors = []
  const req = {
    payload: {
      findByID: async ({ id, draft }) => {
        assert.equal(draft, false)
        return docs.get(id)
      },
      logger: { error: (message) => errors.push(message) },
    },
  }
  const context = {}
  const calls = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url.href, hookUrl)
    assert.equal(options.method, 'POST')
    assert.equal(options.redirect, 'error')
    return new Response(null, { status: 202 })
  })
  const previousUrl = process.env.ASTRO_DEPLOY_HOOK_URL
  process.env.ASTRO_DEPLOY_HOOK_URL = hookUrl
  t.after(() => {
    if (previousUrl === undefined) delete process.env.ASTRO_DEPLOY_HOOK_URL
    else process.env.ASTRO_DEPLOY_HOOK_URL = previousUrl
  })

  await rememberPublishedService({ context, req })
  docs.set(1, draft)
  await rebuildAfterServiceChange({ context, doc: draft, req })
  assert.equal(calls.mock.callCount(), 0)

  await rememberPublishedService({ context, originalDoc: draft, req })
  docs.set(1, published)
  await rebuildAfterServiceChange({ context, doc: published, req })
  assert.equal(calls.mock.callCount(), 1)

  await rememberPublishedService({ context, originalDoc: published, req })
  docs.set(1, { ...published, updatedAt: 'changed' })
  await rebuildAfterServiceChange({ context, doc: draft, req })
  assert.equal(calls.mock.callCount(), 1)

  await rememberPublishedService({ context, originalDoc: published, req })
  const updated = { ...published, title: 'Updated published service' }
  docs.set(1, updated)
  await rebuildAfterServiceChange({ context, doc: updated, req })
  assert.equal(calls.mock.callCount(), 2)

  await rememberPublishedService({ context, originalDoc: updated, req })
  docs.set(1, draft)
  await rebuildAfterServiceChange({ context, doc: draft, req })
  assert.equal(calls.mock.callCount(), 3)

  docs.set(2, { ...published, id: 2 })
  await Promise.all([
    rememberDeletedService({ context, id: 1, req }),
    rememberDeletedService({ context, id: 2, req }),
  ])
  docs.clear()
  await rebuildAfterServiceDelete({ context, id: 1, req })
  await rebuildAfterServiceDelete({ context, id: 2, req })
  assert.equal(calls.mock.callCount(), 4)

  process.env.ASTRO_DEPLOY_HOOK_URL = 'https://example.com/private-key'
  await rebuildAfterServiceChange({ context, doc: published, req })
  assert.equal(calls.mock.callCount(), 4)
  assert.deepEqual(errors, ['Invalid ASTRO_DEPLOY_HOOK_URL'])
})
