# Getting found on Google: what the site does and what you do

## Already done by the site (nothing for you to do)
- Every page has its own title, description and address, so Google can tell your pages apart.
- Every service, the shop and every visible product has a pre-built page that Google and WhatsApp can read instantly.
- Product pages carry price and stock details in the form Google uses for shopping results.
- Every product category that has products (Phone screens, Batteries, Laptop parts and so on) has its own page, so you can show up for searches like "phone screens". Customers and Google reach them from the shop, product pages, service pages and the footer.
- Every page links to the others: a footer on every page lists your services, your shop categories, WhatsApp and a call link, and each service page points to the matching parts.
- Addresses that do not exist show a "page not found" page and are kept out of Google.
- A sitemap and robots file are created at every build. On Vercel the site address is picked up automatically.
- When anyone shares a product link on WhatsApp, the chat shows the product photo, name and price.
- The staff area is not loaded for visitors, so the public site opens faster on phones.

## Do these once (about 30 minutes, biggest effect first)
1. **Google Business Profile** (business.google.com): create or claim your shop, add your address, phone, hours, services and photos, and add your website. This is what puts you on Google Maps and in "phone repair near me". Use exactly the same business name, address and phone number everywhere.
2. **Google Search Console** (search.google.com/search-console): choose **URL prefix**, enter your site address, then pick the **HTML tag** method. Copy only the code inside `content="..."`, add it in Vercel as `VITE_GOOGLE_VERIFY`, redeploy, then press Verify. (The DNS method does not work on a vercel.app address.) After that, open Sitemaps and submit `sitemap.xml`. Later, open URL Inspection and press Request indexing for the home page and shop.
3. **Add your social links.** In Vercel add `VITE_SOCIAL` with your Facebook, Instagram and Google Business Profile links separated by commas, then redeploy. They appear in the footer and tell Google these pages are really yours.
4. **Set your town.** In Vercel, Environment Variables, add `VITE_AREA` with your town (for example `Mombasa`), then redeploy. It adds the town to page titles and to Google's business data, so you match searches like "phone repair in Mombasa".
5. **Open `/#/status`** on your live site and check the "Search and share previews" row says Working.

## Keep doing
- **Redeploy after adding or changing products.** Product pages are built from your database during a deploy. New products work straight away for visitors, but get their own search and WhatsApp preview only after the next redeploy.
- **Photos and descriptions.** For each product, add 2 to 4 photos, a description that says what it fits, and fill in Compatible with. People search for phone models.
- **Reviews.** Ask happy customers to review you on Google, and approve genuine reviews on the site. Reviews matter more than anything else for local results.
- **Share product links** on WhatsApp status, Facebook and Instagram. Links from real places help Google trust the site.
- Be patient: new sites usually take a few weeks to appear in results.
