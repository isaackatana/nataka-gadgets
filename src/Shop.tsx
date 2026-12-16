import { useEffect, useState } from 'react'
import { db, WA, thumbUrl, fullIfMissing } from './db'
import { url } from './Gallery'
import { kes, slug, catPath, productPath, type Product } from './shopData'
import SiteFooter from './Footer'
import { track } from './analytics'
import Notice from './Notice'
import Callback from './Callback'

export const wa = (p: Product) => `https://wa.me/${WA}?text=${encodeURIComponent((p.in_stock ? `Hi Nataka, I would like to order: ${p.name} (${kes(p.price_kes)}).` : `Hi Nataka, when will you have ${p.name} back in stock?`) + ' ' + location.origin + productPath(p))}`

export function Shop({ limit, catSlug }: { limit?: number; catSlug?: string }) {
  const [rows, setRows] = useState<Product[] | null>(null); const [q, setQ] = useState(''); const [failed, setFailed] = useState(false)
  useEffect(() => { db.from('products').select('*').eq('active', true).order('created_at', { ascending: false }).then(({ data, error }) => { if (error) setFailed(true); setRows((data as Product[]) ?? []) }) }, [])
  useEffect(() => { // a category address with no products must not be indexed
    if (rows && catSlug && !rows.some(r => slug(r.category) === catSlug)) { const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex'; document.head.appendChild(m); return () => m.remove() }
  }, [rows, catSlug])
  useEffect(() => { // a search that matches nothing in the whole catalogue tells staff what customers want
    const t = q.trim(); if (!rows || t.length < 3) return
    const id = setTimeout(() => { if (!rows.some(r => (r.name + ' ' + r.description + ' ' + (r.compatible ?? '')).toLowerCase().includes(t.toLowerCase()))) track('search_miss', { term: t }) }, 1200)
    return () => clearTimeout(id)
  }, [q, rows])
  if (rows === null) return limit ? null : <p className="mx-auto max-w-6xl px-5 py-10">Loading products...</p>
  if (failed) return limit ? null : <p role="alert" className="mx-auto max-w-6xl px-5 py-10 font-semibold">We could not load the products just now. <a className="underline" href="">Reload the page</a>, or message us on WhatsApp and we will help you.</p>
  if (rows.length === 0) return limit ? null : <p className="mx-auto max-w-6xl px-5 py-10">Our repair parts and tools list is coming soon. Message us on WhatsApp to ask for what you need.</p>
  const cats = [...new Set(rows.map(r => r.category))]
  const wanted = catSlug ?? slug(new URLSearchParams(location.search).get('cat') ?? '') // the old ?cat= links still work
  const act = cats.find(c => slug(c) === wanted) ?? ''
  const noCat = !limit && !!catSlug && !act
  const list = rows.filter(r => !noCat && (!act || r.category === act) && (!q || (r.name + ' ' + r.description + ' ' + (r.compatible ?? '')).toLowerCase().includes(q.toLowerCase()))).slice(0, limit)
  return <section id="shop" className="mx-auto max-w-6xl px-5 py-14">
    {limit ? <h2 className="text-3xl font-black">Repair parts and tools</h2> : <h1 className="text-3xl font-black">{act || 'Repair parts and tools'}</h1>}
    {noCat && <p className="mt-3 font-semibold">We have no products in that category right now. <a className="underline" href="/shop">See all repair parts and tools</a>.</p>}
    <p className="mt-2 max-w-xl">Phone and laptop parts, batteries, chargers, repair tools and more. Order on WhatsApp and we will confirm and arrange collection.</p>
    {!limit && <div className="mt-5 flex flex-wrap items-center gap-2">
      <input aria-label="Search products" placeholder="Search or type your phone model" className="border-2 border-ink bg-white p-2" value={q} onChange={e => setQ(e.target.value)} />
      {['', ...cats].map(c => <a key={c} href={c ? catPath(c) : '/shop'} aria-current={act === c ? 'page' : undefined} className={'border-2 border-ink px-3 py-2 font-semibold ' + (act === c ? 'bg-ink text-white' : 'bg-white')}>{c || 'All'}</a>)}</div>}
    <ul className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">{list.map(p => <li key={p.id} className="flex flex-col bg-white">
      <a href={productPath(p)} aria-label={`View details: ${p.name}`}>{p.image_path ? <img src={thumbUrl(p.image_path)} onError={fullIfMissing(p.image_path)} alt={p.name} loading="lazy" className="aspect-square w-full object-cover" /> : <div className="flex aspect-square items-center justify-center bg-sheet text-sm text-ink/50">No photo</div>}</a>
      <div className="flex flex-1 flex-col p-3"><h3 className="font-bold"><a href={productPath(p)} className="hover:underline">{p.name}</a></h3><p className="text-sm text-ink/70">{p.category}</p>
        {p.description && <p className="mt-1 line-clamp-2 text-sm">{p.description}</p>}
        <p className="mt-2 text-lg font-black">{kes(p.price_kes)}</p>
        <div className="mt-auto pt-3">{p.in_stock ? <a href={wa(p)} onClick={() => track('order', { product_id: p.id })} className="block bg-mag px-3 py-2 text-center font-bold text-white">Order on WhatsApp</a>
          : <><p className="font-bold text-mag">Out of stock</p><a href={wa(p)} onClick={() => track('ask', { product_id: p.id })} className="underline">Ask when it is back</a></>}</div></div></li>)}</ul>
    {!limit && list.length === 0 && <p className="mt-6">Nothing matches that. <a className="underline" href={`https://wa.me/${WA}?text=${encodeURIComponent('Hi Nataka, do you have this part: ' + q)}`}>Message us on WhatsApp</a> and we will find it for you.</p>}
    {limit && rows.length > limit && <p className="mt-6"><a href="/shop" className="inline-block border-2 border-ink px-5 py-3 font-bold">See all products</a></p>}
    {limit && cats.includes('Tools and kits') && <a href={catPath('Tools and kits')} className="mt-8 flex flex-wrap items-center justify-between gap-3 border-2 border-ink bg-yel p-5"><span><b className="text-lg">Repairing devices yourself?</b> Browse our repair tools and kits.</span><span className="font-bold underline">Shop tools and kits</span></a>}
  </section>
}

export function ShopPage({ catSlug }: { catSlug?: string }) {
  useEffect(() => { if (!catSlug) document.title = `Phone & laptop parts and tools${import.meta.env.VITE_AREA ? ' in ' + import.meta.env.VITE_AREA : ''} | Nataka Gadgets` }, [catSlug]) // category pages keep the title built for them
  return <><Notice /><header className="border-b-2 border-ink bg-sheet"><nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
    <a href="/" className="text-lg font-black" style={{ fontStretch: '115%' }}>Nataka <span className="text-cyan">Gadgets</span> <span className="whitespace-nowrap text-mag">Tech Care</span></a>
    <a href="/#quote" className="bg-ink px-4 py-2 font-bold text-white">Get a quote</a></nav></header>
    <main><Shop catSlug={catSlug} /></main><Callback /><SiteFooter /></>
}
