import { useEffect, useState } from 'react'
import { db } from './db'
import data from './services.json'

// Open your site address followed by /#/status to see whether this deployed copy can reach the database.
// It shows only whether settings exist and the database address, never the key itself.
// Measures what this phone or computer actually experiences, so slow spots can be seen instead of guessed.
function Speed() {
  const [rows, setRows] = useState<string[][] | null>(null)
  useEffect(() => {
    let alive = true
    ;(async () => {
      const out: string[][] = []; const ms = (n: number) => `${Math.round(n)} ms`
      const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
      if (nav) out.push(['Site: first reply from Vercel', ms(nav.responseStart)], ['Site: page fully loaded', ms(nav.loadEventEnd > 0 ? nav.loadEventEnd : nav.duration)])
      const fcp = performance.getEntriesByName('first-contentful-paint')[0]; if (fcp) out.push(['First thing drawn on screen', ms(fcp.startTime)])
      const c = (navigator as Navigator & { connection?: { effectiveType?: string; rtt?: number; downlink?: number } }).connection
      if (c) out.push(['Your connection', `${c.effectiveType ?? '?'}, about ${c.rtt ?? '?'} ms round trip, ${c.downlink ?? '?'} Mbps`])
      const t: number[] = []
      for (let i = 0; i < 3; i++) { const a = performance.now(); await db.from('products').select('id', { count: 'exact', head: true }).eq('active', true); t.push(performance.now() - a) }
      out.push(['Database: first request', ms(t[0])], ['Database: next two requests', `${ms(t[1])} and ${ms(t[2])}`])
      const res = (performance.getEntriesByType('resource') as PerformanceResourceTiming[]).filter(r => r.duration > 0).sort((a, b) => b.duration - a.duration).slice(0, 5)
      res.forEach(r => out.push(['Slowest download: ' + r.name.replace(/^https?:\/\/[^/]+/, '').split('?')[0].slice(-34), `${ms(r.duration)}, ${Math.round((r.transferSize || r.encodedBodySize || 0) / 1024)} KB`]))
      if (alive) setRows(out)
    })().catch(() => alive && setRows([['Speed check', 'could not run']]))
    return () => { alive = false }
  }, [])
  return <section className="mt-8"><h2 className="text-xl font-black">Speed check</h2>
    <p className="text-sm text-ink/70">Run on the device you are testing with. Send a screenshot of this table if the site feels slow.</p>
    {rows === null ? <p className="mt-2">Measuring...</p> : <table className="mt-3 w-full border-2 border-ink bg-white text-left text-sm"><tbody>{rows.map(([k, v], i) => <tr key={i} className="border-b border-ink/30"><th className="p-2">{k}</th><td className="p-2">{v}</td></tr>)}</tbody></table>}</section>
}

export default function Status() {
  const env = import.meta.env
  const url = (env.VITE_SUPABASE_URL as string | undefined) ?? ''
  const host = (() => { try { return new URL(url).host } catch { return '' } })()
  const [res, setRes] = useState('Checking...')
  useEffect(() => {
    if (!host || host === 'localhost') { setRes('FAILED: skipped, there is no database address in this build'); return }
    db.from('products').select('id', { count: 'exact', head: true }).eq('active', true)
      .then(({ count, error, status }) => setRes(error ? `FAILED (code ${status}): ${error.message || 'could not reach the database'}` : `OK: ${count ?? 0} visible products`), () => setRes('FAILED: could not reach the database'))
  }, [host])
  // Do Google and WhatsApp get the pre-built page (with its own title, description and share image) rather than the generic one?
  const [pre, setPre] = useState('Checking...')
  useEffect(() => { fetch(`/services/${data.services[0].slug}`, { cache: 'no-store' }).then(r => r.text()).then(t => setPre(t.includes('"@type":"Service"') ? 'Working: search engines and WhatsApp get the full page details' : 'NOT WORKING: search engines and WhatsApp get a generic page. Tell Claude.')).catch(() => setPre('Could not check')) }, [])
  const row = (k: string, v: string, bad = false) => <tr key={k} className="border-b-2 border-ink"><th className="p-3 text-left">{k}</th><td className={'p-3 ' + (bad ? 'font-bold text-mag' : '')}>{v}</td></tr>
  const keyLen = ((env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? '').length
  return <main className="mx-auto max-w-2xl px-5 py-10">
    <h1 className="text-3xl font-black">Site status</h1>
    <p className="mt-2 text-ink/70">Checks this deployed copy of the site. Settings are read when Vercel builds the site, so after changing them in Vercel you must redeploy.</p>
    <table className="mt-6 w-full border-2 border-ink bg-white"><tbody>
      {row('Database address', host && host !== 'localhost' ? host : 'NOT SET: add VITE_SUPABASE_URL in Vercel and redeploy', !host || host === 'localhost')}
      {row('Database key', keyLen > 20 ? 'set' : 'NOT SET: add VITE_SUPABASE_ANON_KEY in Vercel and redeploy', keyLen <= 20)}
      {row('WhatsApp number', env.VITE_WHATSAPP ? 'set' : 'NOT SET: add VITE_WHATSAPP in Vercel and redeploy', !env.VITE_WHATSAPP)}
      {row('Products from the database', res, res.startsWith('FAILED'))}
      {row('Search and share previews', pre, pre.startsWith('NOT'))}
      {row('This page', location.origin)}
    </tbody></table>
    <Speed />
    <p className="mt-6"><a className="underline" href="/shop">Go to the shop</a></p>
  </main>
}
