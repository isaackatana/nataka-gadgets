import { useEffect, useState } from 'react'
import { db } from './db'
import { useLive } from './live'
export type S = Record<string, string>
export const safeUrl = (u?: string) => (u && /^https:\/\//i.test(u) ? u : '')
const toMap = (rows: { key: string; value: string }[]): S => Object.fromEntries(rows.map(r => [r.key, r.value]))
export const useSettings = (fresh = false) => { // fresh = the staff editor, which must never start from an older copy
  const rows = useLive<{ key: string; value: string }[]>('settings', () => db.from('site_settings').select('key,value'), fresh)
  const [s, setS] = useState<S>({}); const [edited, setEdited] = useState(false)
  useEffect(() => { if (rows && !edited) setS(toMap(rows)) }, [rows])
  return { s: edited || !rows ? s : toMap(rows), setS: (v: S | ((p: S) => S)) => { setEdited(true); setS(v) }, ready: rows !== null }
}

export default function FindUs() {
  const { s } = useSettings()
  if (!s.address && !s.hours && !s.phone) return null
  const map = safeUrl(s.map_url), tel = (s.phone ?? '').replace(/[^\d+]/g, '')
  return <section id="find-us" className="mx-auto max-w-6xl px-5 py-14">
    <h2 className="text-3xl font-black">Find us</h2>
    <div className="mt-6 grid gap-4 md:grid-cols-2">
      <div className="border-t-8 bg-white p-5" style={{ borderColor: '#00A6D6' }}>
        {s.address && <><h3 className="font-bold">Visit the shop</h3><address className="mt-1 whitespace-pre-line not-italic">{s.address}</address></>}
        {tel && <p className="mt-3"><b>Call:</b> <a className="underline" href={`tel:${tel}`}>{s.phone}</a></p>}
        {map && <a href={map} target="_blank" rel="noreferrer" className="mt-4 inline-block bg-ink px-5 py-3 font-bold text-white">Open in Google Maps</a>}
      </div>
      {s.hours && <div className="border-t-8 bg-white p-5" style={{ borderColor: '#FFC400' }}><h3 className="font-bold">Opening hours</h3><p className="mt-1 whitespace-pre-line">{s.hours}</p></div>}
    </div></section>
}
