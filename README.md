# TADA! website (local prototype)

Astro site with a built-in admin (Keystatic) and a Ketubah shop.

## Run it

```bash
cd tada-website
npm run dev
```

- Site: http://localhost:4321
- Admin: http://localhost:4321/keystatic (add or edit projects, ketubahs, pages)
- Orders and quote requests (local only): http://localhost:4321/requests

## How content works

Everything you edit in the admin is saved as plain files in `src/content/` and `public/images/`.
The site reads those files, so a change shows up immediately while running locally.

- **Projects:** name, category line, tile colour, tile image, headline (put `*asterisks*` around the highlighted words), description, industry, services, a layout builder for the images: add rows of "One image" (full width) or "Two images side by side", each with its own background colour, and drag rows to reorder.
- **Home page → "Projects on the home page":** drag to reorder the tiles.
- **Ketubahs:** photos, sizes and prices, languages, lead time. **Ketubah shop page** controls order and the quote-request text.
- Content was imported from the live site (tadagraphicdesign.com): 28 projects with their text and images, the About and Services pages, and the 4 Ketubahs from the wedding showcase site.

## What is a stand-in right now

- Wedding invitations are not imported yet (skipped on purpose).
- "Buy now" goes to a demo checkout. No payment is taken; Stripe Checkout replaces it.
- Orders and quote requests are saved to `data/orders.json`. In production they become an email from your domain and a new project in the Freelance Tracker.
- Ketubah prices are samples (the old site has no prices), and the shop disclaimer is sample text.
- The admin runs only on this computer. Going live means switching Keystatic to GitHub storage (so edits work from the iPad) and picking a host.
