export const CATS = ['Phone screens', 'Batteries', 'Chargers and cables', 'Laptop parts', 'Accessories', 'Tools and kits', 'Other']
export type Product = { id: string; created_at: string; name: string; category: string; description: string; price_kes: number; in_stock: boolean; active: boolean; image_path: string | null; quantity: number | null; compatible?: string; slug?: string | null }
export const kes = (n: number) => 'KSh ' + n.toLocaleString()
export type ProductImage = { id: string; product_id: string; path: string; position: number }
export const LOW_STOCK = 3 // products with this many or fewer left are listed under Low stock on the Today tab
export const slug = (c: string) => c.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
export const catPath = (c: string) => `/shop/category/${slug(c)}` // every category has its own page Google can find
export const SERVICE_FOR: Record<string, string> = { 'Phone screens': 'smartphone-repair', 'Batteries': 'smartphone-repair', 'Chargers and cables': 'smartphone-repair', 'Laptop parts': 'laptop-repair' }
export const PARTS_FOR: Record<string, string[]> = { 'smartphone-repair': ['Phone screens', 'Batteries', 'Chargers and cables'], 'laptop-repair': ['Laptop parts', 'Chargers and cables'], 'electronics-repair': ['Tools and kits', 'Accessories'], 'software-and-data': [] }
export const productPath = (p: { id: string; slug?: string | null }) => `/shop/${p.slug || p.id}` // readable address; falls back to the id until the slug column exists
