import { useState } from 'react'
import { supabase } from './supabase'
import { publicUrl, thumbPath, thumbUrl } from './db'
import { shrinkTo } from './GalleryAdmin'

// One-time helper: makes the small fast-loading copy of photos that were uploaded before small copies existed.
// New photos get their small copy automatically. Safe to press again: photos that already have one are skipped.
export default function Thumbs() {
  const [msg, setMsg] = useState(''); const [busy, setBusy] = useState(false)
  async function run() {
    setBusy(true); setMsg('Looking for photos...')
    try {
      const [a, b, c] = await Promise.all([supabase.from('product_images').select('path'), supabase.from('products').select('image_path'), supabase.from('gallery').select('path')])
      const all = [...new Set([...(a.data ?? []).map(r => r.path as string), ...(b.data ?? []).map(r => r.image_path as string | null).filter((x): x is string => !!x), ...(c.data ?? []).map(r => r.path as string)])].filter(p => /\.jpg$/i.test(p))
      let made = 0, done = 0
      for (const path of all) {
        setMsg(`Checking photo ${++done} of ${all.length}...`)
        const has = await fetch(thumbUrl(path), { method: 'HEAD' }).then(r => r.ok).catch(() => false)
        if (has) continue
        const blob = await fetch(publicUrl(path)).then(r => (r.ok ? r.blob() : null)).catch(() => null); if (!blob) continue
        const up = await supabase.storage.from('gallery').upload(thumbPath(path), await shrinkTo(blob, 400, 0.75), { contentType: 'image/jpeg' })
        if (!up.error) made++
      }
      setMsg(made === 0 ? `All ${all.length} photos already load fast.` : `Done. Made ${made} small ${made === 1 ? 'copy' : 'copies'}. Your shop and gallery now load faster.`)
    } catch (x) { setMsg('Could not finish: ' + (x as Error).message) }
    setBusy(false)
  }
  return <div className="mt-4 border-2 border-ink bg-white p-4">
    <b>Make photos load faster</b>
    <p className="text-sm text-ink/70">Press once if you uploaded photos before this feature existed. It makes a small copy of each photo for the shop and gallery lists. It can take a minute.</p>
    <button disabled={busy} onClick={run} className="mt-2 border-2 border-ink bg-yel px-4 py-2 font-bold disabled:opacity-60">{busy ? 'Working...' : 'Make photos load faster'}</button>
    {msg && <p role="status" className="mt-2 font-semibold">{msg}</p>}
  </div>
}
