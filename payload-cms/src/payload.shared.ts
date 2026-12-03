import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import type { Config } from 'payload'
import { Services } from './collections/Service'
import { Users } from './collections/Users'

const dirname = path.dirname(fileURLToPath(import.meta.url))

export const sharedConfig = {
  admin: {
    user: Users.slug,
    importMap: { baseDir: dirname },
  },
  collections: [Users, Services],
  editor: lexicalEditor(),
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
} satisfies Omit<Config, 'db' | 'secret'>
