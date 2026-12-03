import { getCloudflareContext } from '@opennextjs/cloudflare'
import { sqliteD1Adapter } from '@payloadcms/db-d1-sqlite'
import { buildConfig } from 'payload'
import { sharedConfig } from './payload.shared'

type D1Binding = Parameters<typeof sqliteD1Adapter>[0]['binding']

const { env } = await getCloudflareContext({ async: true })
const { D1, PAYLOAD_SECRET } = env as typeof env & {
  D1?: D1Binding
  PAYLOAD_SECRET?: string
}

const secret = PAYLOAD_SECRET || process.env.PAYLOAD_SECRET
if (!D1 || !secret) {
  throw new Error('Payload requires the D1 binding and PAYLOAD_SECRET')
}

export default buildConfig({
  ...sharedConfig,
  auth: { passwordHashIterations: 100_000 },
  secret,
  db: sqliteD1Adapter({ binding: D1, push: false }),
  logger: {
    options: { level: process.env.PAYLOAD_LOG_LEVEL || 'info' },
    destination: { write: (line: string) => console.log(line.trimEnd()) },
  },
})
