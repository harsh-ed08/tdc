import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'

const url = new URL(process.env.PAYLOAD_PREVIEW_URL)
const key = process.env.PAYLOAD_PREVIEW_ACCESS_KEY
const password = process.env.PAYLOAD_PREVIEW_ADMIN_PASSWORD
assert.equal(url.protocol, 'https:')
assert.match(url.hostname, /^tdc-payload-preview\.[a-z0-9-]+\.workers\.dev$/)
assert.ok(key && password, 'Preview test credentials are required')

const headers = { 'x-payload-preview-key': key }
const email = 'preview-admin@example.invalid'
const admin = { email, password }

async function request(path, { method = 'GET', data, token } = {}) {
  const response = await fetch(new URL(path, url), {
    method,
    headers: {
      ...headers,
      ...(data ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `JWT ${token}` } : {}),
    },
    body: data ? JSON.stringify(data) : undefined,
    signal: AbortSignal.timeout(30_000),
  })
  assert.ok(response.ok, `${method} ${path} returned ${response.status}`)
  return response
}

const denied = await fetch(new URL('/admin', url), { redirect: 'manual' })
assert.equal(denied.status, 404, 'Preview must require its access key')

const login = await fetch(new URL('/api/users/login', url), {
  method: 'POST',
  headers: { ...headers, 'Content-Type': 'application/json' },
  body: JSON.stringify(admin),
  signal: AbortSignal.timeout(30_000),
})
const session = login.ok
  ? await login.json()
  : await (await request('/api/users/first-register', { method: 'POST', data: admin })).json()
assert.ok(session.token, 'Expected a preview admin session')

const cookie = { ...headers, Cookie: `payload-token=${session.token}` }
const adminPage = await fetch(new URL('/admin', url), {
  headers: cookie,
  redirect: 'manual',
  signal: AbortSignal.timeout(30_000),
})
console.log(`Authenticated admin dashboard returned HTTP ${adminPage.status}.`)

const slug = `preview-smoke-${randomUUID()}`
const services = '/api/services'
const list = async () => (await (await request(
  `${services}?where[slug][equals]=${slug}`,
)).json()).totalDocs
const { doc } = await (await request(`${services}?draft=true`, {
  method: 'POST',
  data: { title: 'Preview draft', slug, _status: 'draft' },
  token: session.token,
})).json()
const service = `${services}/${doc.id}`

async function update(data) {
  return request(service, { method: 'PATCH', data, token: session.token })
}

try {
  assert.equal(await list(), 0, 'A draft must not appear in the public API')
  await update({ title: 'Preview published', _status: 'published' })
  assert.equal(await list(), 1, 'Publishing makes the service public')
  await update({ title: 'Preview revised', _status: 'published' })
  assert.equal((await (await request(service)).json()).title, 'Preview revised')
  await request(`${service}?draft=true`, {
    method: 'PATCH',
    data: { title: 'Preview draft changes' },
    token: session.token,
  })
  assert.equal((await (await request(service)).json()).title, 'Preview revised')
  await update({ _status: 'draft' })
  assert.equal(await list(), 0, 'Unpublishing hides the service')
  await update({ _status: 'published' })
  assert.equal(await list(), 1, 'A service can be republished')
} finally {
  await request(service, { method: 'DELETE', token: session.token })
}
assert.equal(await list(), 0)
console.log('Preview access, login API, draft visibility, publish, update, unpublish and delete passed.')
assert.equal(adminPage.status, 200, 'Authenticated admin dashboard should render')
