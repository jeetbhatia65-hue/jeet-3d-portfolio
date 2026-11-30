# Jeet — 3D Desk-Book Portfolio

**Live:** https://jeetbhatia65-hue.github.io/jeet-3d-portfolio/

A bright, happy 3D portfolio: a sunlit desk, a portfolio book that flips its pages as you scroll,
a friendly robot mascot, and hover animations on everything.

## Run it
ES modules need a web server (double-clicking index.html will not work).
- `python -m http.server 8080` in this folder, then open http://localhost:8080
- or deploy the folder as-is to Vercel, Cloudflare Pages, GitHub Pages or any static host.

## Edit your content — `js/data.js`
- `CONFIG`: email, WhatsApp number (digits only; empty hides the button), company name.
- `PROJECTS`: add a block per project (Vercel, Cloudflare, etc.). The book adds pages by itself.
  Fields: title, kind, blurb, url, tags, art (`cube|shoe|bowl|heart|browser`), palette.

## Files
- `index.html`, `css/style.css` — page, sections and hover animations
- `js/main.js` — scene, camera, scroll story, picking
- `js/book.js` — page-flip book · `js/textures.js` — every page drawn on canvas
- `js/mascot.js` — robot mascot · `js/props.js` — desk, coffee, plant, laptop, notes, clouds
- `js/vendor/` — Three.js and GSAP (local, no CDN needed)

## Before going live
- `og:url` / `og:image` in index.html point at the GitHub Pages link. Change them (and add `sitemap.xml` + a canonical link) if you move to your own domain.
- Replace `assets/og-image.png` if you want a custom share image.
