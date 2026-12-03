import { timingSafeEqual } from 'node:crypto'
import { publicServices } from './public-services.mjs'

export default {
  fetch(request, env) {
    const expectedKey = Buffer.from(env.PREVIEW_ACCESS_KEY || '')
    const suppliedKey = Buffer.from(request.headers.get('x-payload-preview-key') || '')
    if (
      new URL(request.url).pathname !== '/api/public-services' ||
      !expectedKey.length ||
      suppliedKey.length !== expectedKey.length ||
      !timingSafeEqual(suppliedKey, expectedKey)
    ) {
      return new Response('Not found', { status: 404 })
    }
    return publicServices(request, env.D1)
  },
}
