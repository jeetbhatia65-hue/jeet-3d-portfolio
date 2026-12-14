# Jeet — 3D Desk-Book Portfolio

**Live:** https://jeetbhatia65-hue.github.io/jeet-3d-portfolio/

A bright, happy 3D portfolio: a sunlit desk, a portfolio book that flips its pages as you scroll,
a friendly robot mascot, and hover animations on everything.

## Run it
ES modules need a web server (double-clicking index.html will not work).
- `python -m http.server 8080` in this folder, then open http://localhost:8080
- or deploy the folder as-is to Vercel, Cloudflare Pages, GitHub Pages or any static host.

## Edit your content — `js/data.js`
- `CONFIG`: email, company name, and WhatsApp — `whatsapp` (digits with country code; empty hides every WhatsApp button), `whatsappDisplay` (how the number is shown) and `whatsappMessage` (the ready-made chat text). WhatsApp uses the click-to-chat link `wa.me`.
- `PROJECTS`: add a block per project (Vercel, Cloudflare, etc.). The book adds pages by itself.
  Fields: title, kind, blurb, url, tags, art (`cube|shoe|bowl|heart|community|burger|paw|menu|shop|browser`), palette.

## Files
- `index.html`, `css/style.css` — page, sections and hover animations
- `js/main.js` — scene, camera, scroll story, picking
- `js/book.js` — page-flip book · `js/textures.js` — every page drawn on canvas
- `js/mascot.js` — robot mascot · `js/props.js` — desk, coffee, plant, laptop, notes, clouds
- `js/vendor/` — Three.js and GSAP (local, no CDN needed)
- `munchi-mart/` — Munchi Mart, the walk-in 3D snack shop (its page in the book links here)

## Updating the live site
- After changing CSS/JS, bump the `?v=` number on `css/style.css` and `js/main.js` in index.html (and on the `data.js`, `textures.js`, `ui.js` imports) so visitors get the new files straight away.

## Before going live
- `og:url` / `og:image` in index.html point at the GitHub Pages link. Change them (and add `sitemap.xml` + a canonical link) if you move to your own domain.
- Replace `assets/og-image.png` if you want a custom share image.
