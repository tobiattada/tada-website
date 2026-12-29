# TADA! website (local prototype)

Astro site with a built-in admin (Keystatic) and a Ketubah shop.

## Run it

```bash
cd tada-website
npm run dev
```

- Site: http://localhost:4321
- Admin: http://localhost:4321/keystatic (add or edit projects, ketubahs, pages)

## How content works

Everything you edit in the admin is saved as plain files in `src/content/` and `public/images/`.
The site reads those files, so a change shows up immediately while running locally.

- **Projects:** name, category line, tile colour, tile image, headline (put `*asterisks*` around the highlighted words), description, industry, services, a layout builder for the images: add rows of "One image" (full width) or "Two images side by side", each with its own background colour, and drag rows to reorder.
- **Home page → "Projects on the home page":** drag to reorder the tiles.
- **Ketubahs:** photos, sizes and prices, languages, lead time. **Ketubah shop page** controls order and the quote-request text.
- Content was imported from the live site (tadagraphicdesign.com): 28 projects with their text and images, the About and Services pages, and the 4 Ketubahs from the wedding showcase site.

## Orders and payments

Buying: product page -> `/checkout` (order form) -> `POST /api/checkout` -> Stripe's payment page.
The price is rebuilt on the server from the site content (size + language + personalization, plus the
shipping fee from Admin > Ketubah shop page), so the browser cannot change what is charged.

Discount codes are made in Stripe (Product catalog > Coupons, then add a promotion code to the coupon). Buyers enter
them on Stripe's payment page. They come off the ketubah, not the shipping fee.

After payment Stripe calls `POST /api/stripe-webhook` (signature checked). That forwards the order to the
`new-order` Supabase function (supabase/functions/new-order in the freelance-tracker folder), which adds a
paid Ketubah project to the Freelance Tracker (once per order) and emails you and the buyer.
Quote requests go `POST /api/quote` -> the same function -> an email to you.

Settings (Cloudflare > Workers & Pages > tada-website > Settings > Variables and Secrets; for local testing put them in `.env`):

| Name | What it is |
|---|---|
| `STRIPE_SECRET_KEY` | Stripe secret key (`sk_test_...` while testing, `sk_live_...` to go live) |
| `STRIPE_WEBHOOK_SECRET` | The signing secret (`whsec_...`) of the Stripe webhook endpoint |
| `RESEND_API_KEY` | Resend API key. With `ORDER_FROM_EMAIL`, the site emails you (and the buyer) about paid orders and quote requests itself |
| `ORDER_FROM_EMAIL` | The sender, e.g. `TADA! <orders@yourdomain.com>`; the domain must be verified in Resend |
| `ORDER_NOTIFY_EMAIL` | Optional. Where order and quote notices go (default `tobi@tadagraphicdesign.com`) |
| `ORDER_FUNCTION_URL` | Optional, only for the Freelance Tracker link: `https://<project>.supabase.co/functions/v1/new-order`. When set (with the secret) it is used instead of the direct emails |
| `ORDER_FUNCTION_SECRET` | Optional (tracker link). A long random value; must equal the Supabase secret of the same name |
| `SUPABASE_ANON_KEY` | Optional (tracker link). The project's public (publishable) key |
| `SITE_URL` | Optional. The site's address, used for Stripe's return links |
| `STRIPE_AUTOMATIC_TAX` | Optional. `true` turns on Stripe Tax (set up in Stripe first) |

Tracker link only: Supabase secrets: `ORDER_FUNCTION_SECRET` (above), optional `ORDER_NOTIFY_EMAIL`; the function also uses
`RESEND_API_KEY` and `INVOICE_FROM_EMAIL` from the invoice emailer.

## Still to do before real sales

- Set the shipping fee and countries (Admin > Ketubah shop page) and decide on sales tax.
- Ketubah prices are samples (the old site has no prices), and the shop disclaimer is sample text.
- Wedding invitations are not imported yet (skipped on purpose).

## Hosting (Cloudflare)

The site is built and hosted on Cloudflare Workers (static pages plus the admin, checkout and Stripe webhook routes).
Each push to GitHub triggers a build. Build settings: build command `npm run build`, deploy command `npx wrangler deploy`,
variable `NODE_VERSION=22`. Server routes cannot read files on Cloudflare, so the build writes `/snapshot.json`
(prices, options, shipping, palette) and the checkout and admin swatches read that. Locally, `astro dev` runs as plain Node.
