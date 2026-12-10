import { useEffect, useState } from 'react'
import { supabase, WA } from './supabase'
import data from './services.json'
import { catPath } from './shopData'

// Categories that currently have visible products, loaded once and shared by every footer and link list.
let cache: Promise<string[]> | null = null
const load = async () => { const { data: rows } = await supabase.from('products').select('category').eq('active', true); return [...new Set((rows ?? []).map(r => r.category as string))] }
export function useCategories() {
  const [c, setC] = useState<string[]>([])
  useEffect(() => { cache ??= load().catch(() => []); cache.then(setC) }, [])
  return c
}
const SOCIAL = ((import.meta.env.VITE_SOCIAL as string | undefined) ?? '').split(',').map(s => s.trim()).filter(Boolean)
const nameOf = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, '').split('.')[0] } catch { return u } }

export default function SiteFooter() {
  const cats = useCategories()
  const a = 'underline'
  return <footer className="border-t-2 border-ink bg-sheet"><div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 text-sm sm:grid-cols-2 md:grid-cols-4">
    <div><b className="text-base">Nataka Gadgets - Tech Care</b><p className="mt-2">Phone, laptop and electronics repairs, plus repair parts and tools.</p>
      {WA && <p className="mt-3"><a className={a} href={`https://wa.me/${WA}`}>Message us on WhatsApp</a><br /><a className={a} href={`tel:+${WA}`}>Call +{WA}</a></p>}</div>
    <nav aria-label="Repair services"><b>Repair services</b><ul className="mt-2 space-y-1">{data.services.map(s => <li key={s.slug}><a className={a} href={`/services/${s.slug}`}>{s.title}</a></li>)}</ul></nav>
    <nav aria-label="Repair parts and tools"><b>Repair parts and tools</b><ul className="mt-2 space-y-1"><li><a className={a} href="/shop">All products</a></li>{cats.map(c => <li key={c}><a className={a} href={catPath(c)}>{c}</a></li>)}</ul></nav>
    <nav aria-label="More"><b>More</b><ul className="mt-2 space-y-1"><li><a className={a} href="/#track">Track your repair</a></li><li><a className={a} href="/#quote">Get a quote</a></li>
      {SOCIAL.map(u => <li key={u}><a className={a + ' capitalize'} rel="noopener me" href={u}>{nameOf(u)}</a></li>)}<li><a className={a} rel="nofollow" href="/#/admin">Staff login</a></li></ul></nav>
  </div><p className="mx-auto max-w-6xl px-5 pb-8 text-xs">&copy; {new Date().getFullYear()} Nataka Gadgets - Tech Care</p></footer>
}
