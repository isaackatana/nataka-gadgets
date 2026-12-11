import { useEffect, useState } from 'react'
import { supabase } from './supabase'

type Ev = { kind: 'view' | 'order' | 'ask' | 'search_miss'; product_id: string | null; term: string | null }
const DAYS = [7, 30, 90] as const

// What customers do in the shop. Counts are anonymous; staff visits and search-engine robots are not included.
export default function Insights() {
  const [days, setDays] = useState<(typeof DAYS)[number]>(30)
  const [ev, setEv] = useState<Ev[] | null>(null); const [names, setNames] = useState<Record<string, string>>({}); const [err, setErr] = useState('')
  useEffect(() => { supabase.rpc('prune_events').then(() => {}) }, []) // deletes records older than 90 days
  useEffect(() => {
    setEv(null); setErr('')
    ;(async () => {
      const since = new Date(Date.now() - days * 864e5).toISOString()
      const [e, p] = await Promise.all([
        supabase.from('events').select('kind,product_id,term').gte('created_at', since).limit(10000),
        supabase.from('products').select('id,name'),
      ])
      if (e.error) { setErr(e.error.message); setEv([]); return }
      setNames(Object.fromEntries(((p.data ?? []) as { id: string; name: string }[]).map(x => [x.id, x.name])))
      setEv((e.data as Ev[]) ?? [])
    })()
  }, [days])
  const box = 'border-2 border-ink bg-white p-4'
  if (ev === null) return <p className="mt-6">Loading...</p>
  const count = (k: Ev['kind']) => ev.filter(x => x.kind === k).length
  const per = new Map<string, { views: number; orders: number; asks: number }>()
  for (const x of ev) if (x.product_id) { const r = per.get(x.product_id) ?? { views: 0, orders: 0, asks: 0 }; if (x.kind === 'view') r.views++; else if (x.kind === 'order') r.orders++; else r.asks++; per.set(x.product_id, r) }
  const rows = [...per.entries()].map(([id, r]) => ({ id, name: names[id] ?? 'Removed product', ...r })).sort((a, b) => b.views + b.orders * 3 + b.asks * 2 - (a.views + a.orders * 3 + a.asks * 2)).slice(0, 10)
  const miss = new Map<string, number>(); for (const x of ev) if (x.kind === 'search_miss' && x.term) miss.set(x.term, (miss.get(x.term) ?? 0) + 1)
  const missRows = [...miss.entries()].sort((a, b) => b[1] - a[1]).slice(0, 15)
  return <div className="mt-6 space-y-4">
    <div className="flex flex-wrap items-center gap-2"><b>Show the last</b>{DAYS.map(d => <button key={d} aria-pressed={days === d} onClick={() => setDays(d)} className={'border-2 border-ink px-3 py-1 font-bold ' + (days === d ? 'bg-ink text-white' : 'bg-white')}>{d} days</button>)}</div>
    {err && <p role="alert" className="text-mag">Could not load insights: {err}. Run supabase/017_insights.sql in Supabase first.</p>}
    <div className="grid gap-3 sm:grid-cols-4">
      {([['Product views', count('view')], ['Order taps', count('order')], ['Questions asked', count('ask')], ['Searches with no match', count('search_miss')]] as const).map(([l, n]) => <div key={l} className={box}><div className="text-3xl font-black">{n}</div><div className="text-sm">{l}</div></div>)}</div>
    <section className={box}><h2 className="text-lg font-bold">Most popular products</h2><p className="text-sm text-ink/70">Views, order taps and questions on WhatsApp. An order tap means the customer opened WhatsApp, not that they paid. Keep these in stock.</p>
      {rows.length === 0 ? <p className="mt-2">Nothing yet. Product views appear here once customers browse the shop.</p> :
        <div className="mt-2 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b-2 border-ink"><th className="p-2">Product</th><th className="p-2">Views</th><th className="p-2">Orders</th><th className="p-2">Questions</th></tr></thead>
          <tbody>{rows.map(r => <tr key={r.id} className="border-b border-ink/20"><td className="p-2 font-semibold">{r.name}</td><td className="p-2">{r.views}</td><td className="p-2">{r.orders}</td><td className="p-2">{r.asks}</td></tr>)}</tbody></table></div>}</section>
    <section className={box}><h2 className="text-lg font-bold">Searches that found nothing</h2><p className="text-sm text-ink/70">Things customers looked for that you do not list. Consider stocking the ones that repeat.</p>
      {missRows.length === 0 ? <p className="mt-2">None. Everything customers searched for was found.</p> : <ul className="mt-2 space-y-1">{missRows.map(([t, n]) => <li key={t}><b>{t}</b> <span className="text-ink/70">({n} {n === 1 ? 'search' : 'searches'})</span></li>)}</ul>}</section>
  </div>
}
