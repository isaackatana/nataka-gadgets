import { useEffect, useState } from 'react'
import { db } from './db'
import type { Product } from './shopData'

// "Show what we already know, then refresh". Each page carries a snapshot of the shop data taken when the site was built, and the
// browser remembers the last data it received. Both show instantly, with no wait for the database (which is far from Kenya),
// then the live data replaces them a moment later. Staff changes show up as soon as the refresh arrives.
declare global { interface Window { __SNAP__?: Record<string, unknown> } }
const inflight = new Map<string, Promise<unknown>>()
const known = <T,>(key: string): T | null => {
  try {
    const s = window.__SNAP__?.[key]; if (s != null) return s as T
    const c = localStorage.getItem('live:' + key); if (c) return JSON.parse(c) as T
  } catch { /* private mode or damaged copy: just load normally */ }
  return null
}
export function useLive<T>(key: string, load: () => PromiseLike<{ data: unknown }>, fresh = false): T | null {
  const [v, setV] = useState<T | null>(() => (fresh ? null : known<T>(key)))
  useEffect(() => {
    let alive = true
    let p = inflight.get(key)
    if (!p) { p = Promise.resolve(load()).then(r => r.data); inflight.set(key, p); setTimeout(() => inflight.delete(key), 3000) } // two components asking at once share one request
    p.then(d => { if (alive && d) { setV(d as T); if (!fresh) try { localStorage.setItem('live:' + key, JSON.stringify(d)) } catch { /* storage full: fine */ } } }).catch(() => {})
    return () => { alive = false }
  }, [key])
  return v
}
export const snapProducts = (): Product[] => known<Product[]>('products') ?? []
export const productsQuery = () => db.from('products').select('*').eq('active', true).order('created_at', { ascending: false })
