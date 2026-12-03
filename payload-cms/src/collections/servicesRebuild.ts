import type {
  CollectionAfterChangeHook,
  CollectionAfterDeleteHook,
  CollectionBeforeChangeHook,
  CollectionBeforeDeleteHook,
  PayloadRequest,
  RequestContext,
} from 'payload'

const hookOrigin = 'https://api.cloudflare.com'
const hookPath = /^\/client\/v4\/workers\/builds\/deploy_hooks\/[a-f0-9-]+$/i

function rebuildHook(req: PayloadRequest) {
  const value = process.env.ASTRO_DEPLOY_HOOK_URL
  if (!value) return

  try {
    const url = new URL(value)
    if (
      url.origin === hookOrigin &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      hookPath.test(url.pathname)
    ) {
      return url
    }
  } catch {
    // Report configuration errors without exposing the hook credential.
  }
  req.payload.logger.error('Invalid ASTRO_DEPLOY_HOOK_URL')
}

async function publishedService(req: PayloadRequest, id: number | string) {
  const doc = await req.payload.findByID({
    collection: 'services',
    id,
    depth: 0,
    draft: false,
    disableErrors: true,
    overrideAccess: true,
    req,
  })
  if (doc?._status !== 'published') return undefined

  const { createdAt, updatedAt, ...content } = doc
  return JSON.stringify(content)
}

async function triggerRebuild(req: PayloadRequest, url: URL) {
  try {
    const response = await fetch(url, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(5_000),
    })
    if (!response.ok) {
      req.payload.logger.error(`Astro rebuild hook returned HTTP ${response.status}`)
    }
  } catch {
    req.payload.logger.error('Astro rebuild hook request failed')
  }
}

function snapshots(context: RequestContext) {
  return (context.publishedServices ??= new Map<number | string, string | undefined>()) as Map<
    number | string,
    string | undefined
  >
}

export const rememberPublishedService: CollectionBeforeChangeHook = async ({
  context,
  originalDoc,
  req,
}) => {
  if (rebuildHook(req) && originalDoc?.id != null) {
    snapshots(context).set(originalDoc.id, await publishedService(req, originalDoc.id))
  }
}

export const rebuildAfterServiceChange: CollectionAfterChangeHook = async ({ context, doc, req }) => {
  const url = rebuildHook(req)
  if (url && (await publishedService(req, doc.id)) !== snapshots(context).get(doc.id)) {
    await triggerRebuild(req, url)
  }
}

export const rememberDeletedService: CollectionBeforeDeleteHook = async ({ context, id, req }) => {
  if (rebuildHook(req)) {
    snapshots(context).set(id, await publishedService(req, id))
  }
}

export const rebuildAfterServiceDelete: CollectionAfterDeleteHook = async ({ context, id, req }) => {
  const url = rebuildHook(req)
  if (url && snapshots(context).get(id) !== undefined) {
    await triggerRebuild(req, url)
  }
}
