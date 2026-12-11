// Anonymous shop insights: one tiny record per product view, order-button tap or search that found nothing.
// Nothing personal is stored (no name, phone, IP address or cookie). Staff and search-engine robots are not counted.
const URL_ = (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? ''
const KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ?? ''
const robot = /bot|crawl|spider|headless|lighthouse|preview|pingdom/i

export function track(kind: 'view' | 'order' | 'ask' | 'search_miss', v: { product_id?: string; term?: string }) {
  try {
    if (!URL_ || !KEY || navigator.webdriver || robot.test(navigator.userAgent)) return
    if (Object.keys(localStorage).some(k => /^sb-.*-auth-token$/.test(k))) return // a staff member is logged in on this browser
    const once = `t:${kind}:${v.product_id ?? v.term ?? ''}` // count a view or a missed search once per visit, not on every refresh
    if (kind === 'view' || kind === 'search_miss') { if (sessionStorage.getItem(once)) return; sessionStorage.setItem(once, '1') }
    fetch(`${URL_.replace(/\/$/, '')}/rest/v1/events`, { method: 'POST', keepalive: true, // keepalive lets the request finish even as WhatsApp opens
      headers: { apikey: KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify({ kind, product_id: v.product_id ?? null, term: v.term ? v.term.trim().toLowerCase().slice(0, 60) : null }) }).catch(() => {})
  } catch { /* tracking must never break the page */ }
}
