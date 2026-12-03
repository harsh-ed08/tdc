import { timingSafeEqual } from 'node:crypto'
import { publicServices } from './public-services.mjs'

export default {
  async fetch(request, env, ctx) {
    const expectedKey = Buffer.from(env.PREVIEW_ACCESS_KEY || '')
    const suppliedKey = Buffer.from(request.headers.get('x-payload-preview-key') || '')

    if (
      !expectedKey.length ||
      suppliedKey.length !== expectedKey.length ||
      !timingSafeEqual(suppliedKey, expectedKey)
    ) {
      return new Response('Not found', { status: 404 })
    }

    if (new URL(request.url).pathname === '/api/public-services') {
      return publicServices(request, env.D1)
    }

    const { default: worker } = await import('./.open-next/worker.js')
    const headers = new Headers(request.headers)
    headers.delete('x-payload-preview-key')
    return worker.fetch(new Request(request, { headers }), env, ctx)
  },
}
