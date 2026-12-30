# House of Jewels

A jewellery & gifting store with a full admin panel. The layout follows an FNP-style gifting store.
Catalogue: 95 products from houseofjewelsbyshreeji.com (`seed/raw/catalog.json`)
(images load from the Shopify CDN). **Online payments are disabled**: checkout ends in a "Place Test Order"
button and every payment button is inactive.

All pages render on request from MongoDB (`dynamic = "force-dynamic"` in `app/layout.js`), so whatever
is in the database (including admin edits) is what the site shows. Nothing is baked in at build time.

Stack: Next.js 15 (App Router) + Node API routes + MongoDB (Mongoose).

## Run it

```bash
# 1. MongoDB (Docker Desktop must be running)
docker start hoj-mongo || npm run db

# 2. Reset data (do this before every RL episode)
npm run seed

# 3. Start
npm run dev            # http://localhost:3000
# or: npm run build && npm start
```

Test accounts are created by the seed. Their emails and passwords are in `.env.local`
(`ADMIN_EMAIL` / `ADMIN_PASSWORD`, `TEST_CUSTOMER_EMAIL` / `TEST_CUSTOMER_PASSWORD`).

## What works

Storefront
- Home: announcement bar, category icon row, hero slider, occasion cards, tabbed bestsellers,
  product carousels, offer/coupon cards (all driven by the admin "Home Sections").
- Mega menu, live search suggestions, search results page.
- Collection pages: price filters, in-stock filter, 6 sort orders, pagination, category bubbles.
- Product page: gallery, variants (size/colour), pincode delivery estimate, personalisation
  (required for personalised items), gift message, quantity, add to cart, buy now, reviews.
- Cart (guest or logged in; guest cart merges on login), coupons, delivery fee rules.
- Checkout: saved/new address, delivery date + slot, payment section disabled, Place Test Order.
- Account: profile, password change, saved addresses, orders with status timeline and cancel,
  wishlist, occasion reminders, contact form, newsletter, info pages.

Admin (`/admin`)
- Dashboard (test revenue, orders by status, low stock).
- Full create / edit / delete for products (images, variants, collections, stock, badges),
  collections/menu, banners, home sections, offers & coupons, pages.
- Orders (change status; cancelling restocks), customers (role / block), reviews (approve / delete),
  messages, subscribers.
- Settings: store name, announcement messages, sandbox notice, delivery fee and free-delivery
  threshold, contact details, testimonials.

## Deploy (e.g. Vercel + MongoDB Atlas)

1. Create a MongoDB Atlas cluster and copy its connection string.
2. Load the data into it once, from your machine:
   ```bash
   MONGODB_URI="mongodb+srv://..." ADMIN_EMAIL="you@example.com" ADMIN_PASSWORD="a-strong-password" npm run seed
   ```
   (PowerShell: `$env:MONGODB_URI="..."; $env:ADMIN_EMAIL="..."; $env:ADMIN_PASSWORD="..."; npm run seed`)
   Running seed again WIPES the database and reloads it, so do not re-run it after real orders exist.
3. In your host's project settings add the environment variables from `.env.example`:
   `MONGODB_URI` (same Atlas string) and `AUTH_SECRET` (32+ random characters).
   In Atlas, allow network access from your host (Network Access → 0.0.0.0/0 for Vercel).
4. Deploy. Log in at `/admin/login` with the admin email/password you used in step 2.

## Tests

```bash
npm run seed && node scripts/e2e.mjs     # 64 end-to-end API checks
npm run seed                             # reset again afterwards
```

## Notes
- `npm run import-catalog` reloads products, categories, banners and home sections only (it overwrites admin edits to
  those) and keeps users, orders, carts, offers, pages and settings.
- The catalogue source file is `seed/raw/catalog.json`.
- Keep this on localhost. It is a test environment, not a real store.
