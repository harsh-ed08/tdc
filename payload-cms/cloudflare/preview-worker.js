import { timingSafeEqual } from 'node:crypto'
import worker from './.open-next/worker.js'

export default {
  fetch(request, env, ctx) {
    const expectedKey = Buffer.from(env.PREVIEW_ACCESS_KEY || '')
    const suppliedKey = Buffer.from(request.headers.get('x-payload-preview-key') || '')

    if (
      !expectedKey.length ||
      suppliedKey.length !== expectedKey.length ||
      !timingSafeEqual(suppliedKey, expectedKey)
    ) {
      return new Response('Not found', { status: 404 })
    }

    const headers = new Headers(request.headers)
    headers.delete('x-payload-preview-key')
    return worker.fetch(new Request(request, { headers }), env, ctx)
  },
}
