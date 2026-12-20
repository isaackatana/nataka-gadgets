// Runs first in `npm run build`. Prints which site settings this build can see (names only, never values),
// and on Vercel or Cloudflare stops the build if the database settings are missing, so you never deploy a site with no data.
import './settings.mjs'
import { existsSync } from 'node:fs'
import { loadEnv } from 'vite'
const env = loadEnv('production', process.cwd(), 'VITE_')
const need = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'], want = ['VITE_WHATSAPP', 'VITE_SITE_URL']
const has = k => !!(env[k] && env[k].trim())
console.log(`Build check v3. site-settings.env in repo: ${existsSync(new URL('../site-settings.env', import.meta.url)) ? 'YES' : 'NO (upload it to the main folder)'}\nSite settings seen by this build:`)
for (const k of [...need, ...want]) console.log(`  ${has(k) ? 'set    ' : k === 'VITE_SITE_URL' && process.env.VERCEL_PROJECT_PRODUCTION_URL ? 'auto   ' : 'MISSING'}  ${k}${k === 'VITE_SITE_URL' && !has(k) && process.env.VERCEL_PROJECT_PRODUCTION_URL ? ' (using your Vercel address)' : ''}`)
const missing = need.filter(k => !has(k))
const host = process.env.VERCEL ? 'Vercel' : (process.env.WORKERS_CI || process.env.CF_PAGES) ? 'Cloudflare' : ''
if (missing.length && host) {
  console.error(host === 'Cloudflare'
    ? `\nBUILD STOPPED: ${missing.join(' and ')} not found.\nIn Cloudflare open your project > Settings > Build > Variables and secrets (the BUILD section, not the runtime Variables), add them with names exactly as shown, then Retry build.`
    : `\nBUILD STOPPED: ${missing.join(' and ')} not found.\nIn Vercel open Settings > Environment Variables, add them (names exactly as shown, tick Production), then Redeploy.`)
  process.exit(1)
}
if (missing.length) console.warn(`\nWarning: ${missing.join(' and ')} missing, so this build will not show any data.`)
