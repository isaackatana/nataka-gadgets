// Runs on Cloudflare for product addresses only. It reads the product when the link is opened, so WhatsApp and
// Facebook previews are right for products added or repriced since the last deploy.
import config from './config.json'

const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const clip = s => { s = String(s).replace(/\s+/g, ' ').trim(); return s.length > 155 ? s.slice(0, 154).trimEnd() + '…' : s }

async function findProduct(id) {
  const column = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ? 'id' : 'slug'
  const r = await fetch(`${config.url}/rest/v1/products?select=*&active=eq.true&${column}=eq.${encodeURIComponent(id)}&limit=1`,
    { headers: { apikey: config.key }, signal: AbortSignal.timeout(3000) })
  return r.ok ? (await r.json())[0] : null
}

export default {
  async fetch(request, env) {
    const page = await env.ASSETS.fetch(request)
    const url = new URL(request.url)
    const id = url.pathname.match(/^\/shop\/([a-z0-9-]+)\/?$/i)?.[1]
    if (!id || !page.ok || !page.headers.get('content-type')?.includes('text/html')) return page
    let p
    try { p = await findProduct(id) } catch { return page } // database slow or down: serve the page as built
    if (!p) return page

    const site = config.site || url.origin
    const link = `${site}/shop/${p.slug || p.id}`
    const image = p.image_path ? `${config.url}/storage/v1/object/public/gallery/${p.image_path}` : `${site}/og/shop.jpg`
    const title = `${p.name} | Nataka Gadgets`
    const desc = clip([`KSh ${Number(p.price_kes).toLocaleString('en-US')}${p.in_stock ? '' : ' (out of stock)'}.`,
      p.compatible && `Fits ${p.compatible}.`, p.description || `${p.category} at Nataka Gadgets.`].filter(Boolean).join(' '))
    const meta = (attr, name, value) => `<meta ${attr}="${name}" content="${esc(value)}"/>`
    const tags = [
      `<link rel="canonical" href="${esc(link)}"/>`,
      meta('name', 'description', desc),
      meta('property', 'og:type', 'product'), meta('property', 'og:title', title), meta('property', 'og:description', desc),
      meta('property', 'og:url', link), meta('property', 'og:image', image), meta('property', 'og:image:alt', p.name),
      meta('name', 'twitter:title', title), meta('name', 'twitter:description', desc), meta('name', 'twitter:image', image),
    ].join('')
    const drop = { element: e => e.remove() }
    const rewritten = new HTMLRewriter()
      .on('link[rel="canonical"]', drop)
      .on('meta[name="description"]', drop)
      .on('meta[property^="og:"]:not([property="og:site_name"]):not([property="og:locale"])', drop)
      .on('meta[name^="twitter:"]:not([name="twitter:card"])', drop)
      .on('title', { element: e => e.setInnerContent(title) })
      .on('head', { element: e => e.append(tags, { html: true }) })
      .transform(page)
    const headers = new Headers(rewritten.headers)
    headers.delete('etag')
    headers.set('cache-control', 'public, max-age=60')
    return new Response(rewritten.body, { status: rewritten.status, headers })
  },
}
