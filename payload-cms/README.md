# Decimal Capital Payload CMS

This app runs on the standard Next.js Node.js server. Run the commands from
`payload-cms`. On Windows PowerShell, use `pnpm.cmd`.

## Local development

1. Run `pnpm.cmd install --ignore-workspace`.
2. Copy `.env.example` to `.env` and set `PAYLOAD_SECRET` to a random secret:

   ```powershell
   node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
   ```

3. Run `pnpm.cmd dev` and open <http://localhost:3000/admin>.

Keep Payload running on port 3000 while developing the Astro site. The Astro
`/services` page reads the services collection from that server. If Payload runs
on a different port or host, set `PAYLOAD_CMS_URL` in the Astro project's root
`.env` and restart Astro. Production Astro builds use this URL at build time.

`DATABASE_URL` defaults to `file:./payload.db`. Keep the same database URL
when restarting to retain your content. A new database starts empty. If you
have records in a hosted D1 database, export and import them before switching
your application to the new database.

## Production

Set `PAYLOAD_SECRET` and point `DATABASE_URL` to a SQLite file on persistent,
writable storage. For a new production database, run the migrations before
building and starting the server:

```powershell
pnpm.cmd run deploy:database
pnpm.cmd run build
pnpm.cmd start
```

Use a separate database for local development. Before running migrations
against an imported database, check its schema and migration history.

## Cloudflare Linux CI

The Payload Cloudflare build workflow runs OpenNext in a disposable Linux
checkout. It swaps in the Workers-only Payload configuration, builds the
bundle, and validates it with Wrangler in dry-run mode. The config uses a
local D1 binding during the build. The workflow has no production
deployment or database migration step.

### Cloudflare preview

Extract the workflow's `payload-preview.tar.gz` artifact into an ignored
directory such as the repository's `.tmp/payload-preview-artifact`. From the
repository root, prepare the preview config and deploy the Linux-built bundle:

```powershell
node payload-cms/cloudflare/prepare-preview.mjs .tmp/payload-preview-artifact
npx.cmd --no-install wrangler deploy --config .tmp/payload-preview-artifact/wrangler.preview.json --no-bundle --secrets-file .tmp/payload-preview-artifact/preview-secrets.json
```

The generated configuration targets `tdc-payload-preview` and
`tdc-payload-preview-db`. Preserve the generated secrets file in the ignored
directory across preview deploys. Requests to the preview need the
`x-payload-preview-key` header, including requests for admin assets. Set
`PAYLOAD_PREVIEW_URL`, `PAYLOAD_PREVIEW_ACCESS_KEY`, and
`PAYLOAD_PREVIEW_ADMIN_PASSWORD` in the shell to run
`node payload-cms/cloudflare/preview-smoke.mjs`. Reuse the same test password
for repeat runs against the same preview database.

### Astro rebuild hook

For a Workers Builds project connected to Astro's repository, create a Deploy
Hook for its production branch. Set the generated URL as
`ASTRO_DEPLOY_HOOK_URL` in the production **Payload Worker** secrets when
production promotion is approved. Set `PAYLOAD_CMS_URL` in the **Astro build**
environment to the production Payload origin. Keep the deploy hook URL out of
Git and of the public frontend.

Payload compares the public version of a service before and after a write.
It sends a POST when publishing, changing, unpublishing, or deleting public
content. Draft-only changes do not trigger a rebuild. Hook delivery errors
are logged without printing the hook URL.
