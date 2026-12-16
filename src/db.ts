// The small database client used by every public page (about 6 KB). It can only read and add the things visitors are allowed to.
// The full Supabase client (about 60 KB) is only used in the staff area, see supabase.ts.
import { PostgrestClient } from '@supabase/postgrest-js'
import type { SyntheticEvent } from 'react'
const BASE = ((import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? 'http://localhost').replace(/\/$/, '')
// Every database call gives up after 10 seconds, so a slow or paused database shows a message instead of loading forever.
// The library's own automatic retries are off for the same reason (they could stretch one call to over 30 seconds).
const timedFetch: typeof fetch = (input, init) => {
  const c = new AbortController(); const id = setTimeout(() => c.abort(), 10000)
  init?.signal?.addEventListener('abort', () => c.abort())
  return fetch(input, { ...init, signal: c.signal }).finally(() => clearTimeout(id))
}
export const db = new PostgrestClient(`${BASE}/rest/v1`, { headers: { apikey: (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? 'missing' }, fetch: timedFetch, retry: false })
export const WA = (import.meta.env.VITE_WHATSAPP as string | undefined) ?? ''
export const publicUrl = (path: string) => `${BASE}/storage/v1/object/public/gallery/${path}`
// Every photo also gets a small copy (about 400px, ending in _t.jpg) made when it is uploaded. Lists and cards show the small
// copy so pages open much faster on mobile data. If a photo has no small copy yet, the full photo is shown instead.
export const thumbPath = (path: string) => path.replace(/\.jpg$/i, '_t.jpg')
export const thumbUrl = (path: string) => publicUrl(thumbPath(path))
export const fullIfMissing = (path: string) => (e: SyntheticEvent<HTMLImageElement>) => { const i = e.currentTarget; if (!i.dataset.full) { i.dataset.full = '1'; i.src = publicUrl(path) } }
