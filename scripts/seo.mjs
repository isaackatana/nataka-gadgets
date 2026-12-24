// Runs after `vite build`. Writes a static HTML page for the home page, the shop, every service and every visible
// product, each with its own title, description, canonical link, share-preview tags (WhatsApp, Facebook, X) and
// Google structured data, plus sitemap.xml and robots.txt. Google and WhatsApp read these without running JavaScript.
// Products are read from the database at build time: redeploy after adding products to refresh their pages.
import './settings.mjs'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
const data = JSON.parse(readFileSync('src/services.json', 'utf8'))
const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || '' // Vercel supplies this, so no setting is needed on Vercel
const SITE = (process.env.VITE_SITE_URL || (vercelHost ? 'https://' + vercelHost : '')).replace(/\/$/, '')
const AREA = process.env.VITE_AREA || '', WA = process.env.VITE_WHATSAPP || ''
const SB = (process.env.VITE_SUPABASE_URL || '').replace(/\/$/, ''), KEY = process.env.VITE_SUPABASE_ANON_KEY || ''
const NAME = 'Nataka Gadgets - Tech Care'
const GV = process.env.VITE_GOOGLE_VERIFY || '' // Google Search Console HTML-tag token (the only method that works on a *.vercel.app address)
const SOCIAL = (process.env.VITE_SOCIAL || '').split(',').map(s => s.trim()).filter(Boolean) // Facebook, Instagram, Google Business links
const slug = c => c.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const clip = (s, n = 155) => { s = String(s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s }
const kes = n => 'KSh ' + Number(n).toLocaleString('en-US')
const inArea = AREA ? ' in ' + AREA : ''
const base = readFileSync('dist/index.html', 'utf8').replace(/<!--seo-->[\s\S]*?<!--\/seo-->/g, '')
const DEFAULT_IMG = SITE ? `${SITE}/og-card.png` : ''
const ctx = { '@context': 'https://schema.org' }
const biz = { '@type': ['LocalBusiness', 'ElectronicsStore'], name: NAME, ...(SITE && { url: SITE, image: DEFAULT_IMG }), ...(WA && { telephone: '+' + WA }), ...(AREA && { areaServed: AREA }), ...(SOCIAL.length && { sameAs: SOCIAL }) }
const crumbs = items => SITE ? [{ ...ctx, '@type': 'BreadcrumbList', itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })) }] : []

const pageHead = (title, desc, path, ld, o = {}) => {
  // Each page has its own 1200x630 card in public/og; products and categories use their photo when they have one.
  const key = path === '/' ? 'home' : path.startsWith('/services/') ? path.slice(10) : 'shop'
  const card = SITE && !o.image ? `${SITE}/og/${key}.jpg` : ''
  const d = clip(desc), image = o.image || card, m = (p, v) => `<meta property="${p}" content="${esc(v)}"/>`
  const tags = [
    snapScript,
    GV && `<meta name="google-site-verification" content="${esc(GV)}"/>`,
    SB && `<link rel="preconnect" href="${esc(SB)}" crossorigin/>`,
    SITE && `<link rel="canonical" href="${SITE}${path}"/>`,
    m('og:title', title), m('og:description', d), m('og:type', o.type || 'website'), SITE && m('og:url', SITE + path),
    image && m('og:image', image), image === DEFAULT_IMG && image && m('og:image:type', 'image/png') + m('og:image:width', '1200') + m('og:image:height', '630'), image && m('og:image:alt', o.imageAlt || title),
    card && m('og:image:width', 1200), card && m('og:image:height', 630),
    `<meta name="twitter:title" content="${esc(title)}"/>`, `<meta name="twitter:description" content="${esc(d)}"/>`, image && `<meta name="twitter:image" content="${esc(image)}"/>`,
    ...(o.meta || []),
    `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
  ].filter(Boolean).join('')
  const marked = `<!--seo-->${tags}<!--/seo-->`
  return base.replace(/<title>.*?<\/title>/, `<title>${esc(title)}</title>`).replace(/(<meta name="description" content=")[^"]*"/, `$1${esc(d)}"`).replace('</head>', marked + '</head>')
}
// Titles stay short enough for Google (about 60 characters): the brand is shortened and the long ones are rewritten.
const tidyTitle = (t, path) => path === '/' ? `Phone & laptop repair${inArea} | Nataka Gadgets` : path === '/shop' ? `Phone & laptop parts and tools${inArea} | Nataka Gadgets` : t.replace(` | ${NAME}`, ' | Nataka Gadgets')
// A plain-text copy of each page goes inside <div id="root">. Visitors never see it (the app replaces it the moment it loads),
// but search engines and link scanners that do not run JavaScript read it, and it carries the internal links.
const hidden = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap'
const a = (href, text) => `<a href="${esc(href)}">${esc(text)}</a>`
const items = list => `<ul>${list.map(p => `<li>${a(`/shop/${p.slug || p.id}`, p.name)} ${esc(kes(p.price_kes))}${p.in_stock ? '' : ' (out of stock)'}</li>`).join('')}</ul>`
const cats = () => [...new Set(products.map(p => p.category))]
const bodyFor = (path, title, desc) => {
  const svc = data.services.find(s => path === `/services/${s.slug}`), prod = products.find(p => path === `/shop/${p.slug || p.id}`)
  const cat = path.startsWith('/shop/category/') ? cats().find(c => path === `/shop/category/${slug(c)}`) : null
  if (svc) return `<h1>${esc(svc.title + inArea)}</h1><p>${esc(svc.intro)}</p><h2>What we handle</h2><ul>${svc.covers.map(c => `<li>${esc(c)}</li>`).join('')}</ul><h2>Questions</h2>${data.faq.repair.map(([q, an]) => `<h3>${esc(q)}</h3><p>${esc(an)}</p>`).join('')}`
  if (prod) return `<h1>${esc(prod.name)}</h1><p>${esc(kes(prod.price_kes))}, ${prod.in_stock ? 'in stock' : 'out of stock'}. ${esc(prod.description || '')}</p>${prod.compatible ? `<p>Compatible with: ${esc(prod.compatible)}</p>` : ''}<p>${a(`/shop/category/${slug(prod.category)}`, prod.category)}</p>`
  if (cat) return `<h1>${esc(cat + inArea)}</h1><p>${esc(desc)}</p>${items(products.filter(p => p.category === cat))}`
  if (path === '/shop') return `<h1>Repair parts and tools</h1><p>${esc(desc)}</p>${items(products)}`
  if (path === '/') return `<h1>${esc('Phone, laptop and electronics repair' + inArea)}</h1><p>${esc(desc)}</p><h2>Repair services</h2><ul>${data.services.map(s => `<li>${a(`/services/${s.slug}`, s.title)}: ${esc(s.desc)}</li>`).join('')}</ul>`
  return `<h1>${esc(title)}</h1><p>${esc(desc)}</p>`
}
const siteNav = () => `<nav aria-label="Site"><ul>${[a('/', 'Home'), ...data.services.map(s => a(`/services/${s.slug}`, s.title)), a('/shop', 'Repair parts and tools'), ...cats().map(c => a(`/shop/category/${slug(c)}`, c))].map(x => `<li>${x}</li>`).join('')}</ul></nav>`
const page = (title, desc, path, ld, o = {}) => pageHead(tidyTitle(title, path), desc, path, ld, o)
  .replace('<div id="root"></div>', () => `<div id="root"><!--seo--><div style="${hidden}">${bodyFor(path, tidyTitle(title, path), desc)}${siteNav()}</div><!--/seo--></div>`)
const write = (dir, html) => { mkdirSync(dir, { recursive: true }); writeFileSync(`${dir}/index.html`, html) }

// One page per visible product, read from the database.
let products = [], productsOk = false
try {
  if (SB && KEY) {
    const r = await fetch(`${SB}/rest/v1/products?select=*&active=eq.true&order=created_at.desc`, { headers: { apikey: KEY } })
    if (r.ok) { products = await r.json(); productsOk = true } else console.warn('Could not read products for SEO pages (HTTP ' + r.status + '). Run the database setup file, then redeploy.')
  }
} catch (e) { console.warn('Could not read products for SEO pages:', e.message) }
// Snapshot of the public shop data, placed inside every page so the first screen needs no wait for the database (see src/live.ts).
const get = async path => { try { const r = await fetch(`${SB}/rest/v1/${path}`, { headers: { apikey: KEY } }); return r.ok ? await r.json() : null } catch { return null } }
const snap = {}
if (SB && KEY) {
  if (productsOk) snap.products = products
  const [prices, gallery, reviews, settings] = await Promise.all([get('prices?select=*&category=eq.tech&order=created_at.asc'), get('gallery?select=*&category=eq.tech&order=created_at.desc'), get('reviews?select=*&approved=eq.true&order=created_at.desc&limit=12'), get('site_settings?select=key,value')])
  if (prices) snap.prices = prices; if (gallery) snap.gallery = gallery; if (reviews) snap.reviews = reviews; if (settings) snap.settings = settings
}
const snapScript = Object.keys(snap).length ? `<script>window.__SNAP__=${JSON.stringify(snap).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, '')}</script>` : ''
// Home page (overwrites dist/index.html).
writeFileSync('dist/index.html', page(`${NAME} | Phone, Laptop & Electronics Repair${inArea}`,
  `Reliable smartphone, laptop and electronics repairs${inArea}, plus repair parts and tools. Message us for a fast quote.`, '/',
  [{ ...ctx, ...biz }, { ...ctx, '@type': 'WebSite', name: NAME, ...(SITE && { url: SITE }) }]))

for (const s of data.services) {
  write(`dist/services/${s.slug}`, page(`${s.title}${inArea} | ${NAME}`, `${s.intro} ${s.desc}`, `/services/${s.slug}`,
    [{ ...ctx, '@type': 'Service', name: s.title, description: s.intro, provider: biz, ...(AREA && { areaServed: AREA }) }, ...crumbs([['Home', '/'], [s.title, `/services/${s.slug}`]])]))
}

write('dist/shop', page(`Repair parts and tools: phone and laptop parts, batteries, chargers${inArea} | ${NAME}`,
  'Phone screens, batteries, chargers, laptop parts, repair tools and accessories. Order on WhatsApp.', '/shop',
  [{ ...ctx, '@type': 'CollectionPage', name: 'Repair parts and tools', publisher: biz }, ...crumbs([['Home', '/'], ['Repair parts and tools', '/shop']])]))

for (const p of products) {
  const path = `/shop/${p.slug || p.id}`, img = p.image_path ? `${SB}/storage/v1/object/public/gallery/${p.image_path}` : ''
  const desc = [`${p.name}, ${kes(p.price_kes)}${p.in_stock ? '' : ' (out of stock)'}.`, p.compatible && `Fits ${p.compatible}.`, p.description || `${p.category} at ${NAME}.`].filter(Boolean).join(' ')
  const ld = [{ ...ctx, '@type': 'Product', name: p.name, description: p.description || p.name, category: p.category, sku: p.id, ...(img && { image: img }),
    offers: { '@type': 'Offer', priceCurrency: 'KES', price: p.price_kes, availability: p.in_stock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', ...(SITE && { url: SITE + path }), seller: { '@type': 'Organization', name: NAME } } },
    ...crumbs([['Home', '/'], ['Repair parts and tools', '/shop'], [p.category, `/shop/category/${slug(p.category)}`], [p.name, path]])]
  write(`dist/shop/${p.slug || p.id}`, page(`${p.name} | ${NAME}`, desc, path, ld, { type: 'product', image: img, imageAlt: p.name,
    meta: [`<meta property="product:price:amount" content="${p.price_kes}"/>`, `<meta property="product:price:currency" content="KES"/>`, `<meta property="product:availability" content="${p.in_stock ? 'in stock' : 'out of stock'}"/>`] }))
  if (p.slug && p.slug !== p.id) write(`dist/shop/${p.id}`, page(`${p.name} | ${NAME}`, desc, path, ld, { type: 'product', image: img, imageAlt: p.name,
    meta: [`<meta property="product:price:amount" content="${p.price_kes}"/>`, `<meta property="product:price:currency" content="KES"/>`, `<meta property="product:availability" content="${p.in_stock ? 'in stock' : 'out of stock'}"/>`] })) // old id address: same page, canonical points to the readable one
}

// One page per product category that has products: these match searches like "phone screens" or "laptop batteries".
const byCat = new Map(); for (const p of products) { if (!byCat.has(p.category)) byCat.set(p.category, []); byCat.get(p.category).push(p) }
const catPaths = []
for (const [cat, items] of byCat) {
  const path = `/shop/category/${slug(cat)}`, first = items.find(p => p.image_path); catPaths.push(path)
  write(`dist${path}`, page(`${cat}${inArea} | ${NAME}`, `${cat}: ${items.slice(0, 3).map(p => p.name).join(', ')}${items.length > 3 ? ' and more' : ''}. Order on WhatsApp and we confirm the fit.`, path,
    [{ ...ctx, '@type': 'CollectionPage', name: cat, publisher: biz, mainEntity: { '@type': 'ItemList', itemListElement: items.slice(0, 30).map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, ...(SITE && { url: `${SITE}/shop/${p.slug || p.id}` }) })) } },
      ...crumbs([['Home', '/'], ['Repair parts and tools', '/shop'], [cat, path]])],
    first ? { image: `${SB}/storage/v1/object/public/gallery/${first.image_path}`, imageAlt: cat } : {}))
}

// Used by worker/index.js to build product previews at the moment a link is shared.
writeFileSync('worker/config.json', JSON.stringify({ url: SB, key: KEY, site: SITE }))

// Unknown addresses get a real 404 (vercel.json serves this file), so Google drops them instead of indexing empty pages.
writeFileSync('dist/404.html', base.replace(/<title>.*?<\/title>/, '<title>Page not found | Nataka Gadgets</title>').replace('</head>', '<meta name="robots" content="noindex"/></head>'))
if (SITE) {
  const urls = ['/', '/shop', ...data.services.map(s => `/services/${s.slug}`), ...catPaths, ...products.map(p => `/shop/${p.slug || p.id}`)]
  writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE}${u}</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod></url>`).join('\n')}\n</urlset>\n`)
  writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`)
} else console.warn('No site address found (set VITE_SITE_URL): skipped sitemap.xml, robots.txt, canonical links and share images.')
console.log(`SEO pages written: ${data.services.length + 2} site pages + ${catPaths.length} category pages + ${products.length} product pages. Site address: ${SITE || 'none'}`)
