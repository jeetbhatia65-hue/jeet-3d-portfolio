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
  Optional video tour: `reel`, `poster`, `secs` (for example `reels/singhs-burger.mp4`). A project with a reel gets a play button on its book page,
  a "Watch the video tour" card in the side panel, and clicking its page opens the video. `CONFIG.showreel` (hero) and `CONFIG.tour` (About card) work the same way.

## Video tours — `reels/`
Web copies of the reels in `E:\Websites\Reels` (720×1280 H.264, fast start, about 3–5 MB each) plus a poster picture for each.
To add one: `ffmpeg -i "My Reel.mp4" -vf scale=720:1280 -c:v libx264 -preset veryfast -crf 25 -maxrate 2000k -bufsize 4000k -c:a aac -b:a 112k -movflags +faststart reels/my-site.mp4`,
save a frame as `reels/my-site.jpg`, then add `reel`, `poster` and `secs` to the project in `js/data.js`.

## Files
- `index.html`, `css/style.css` — page, sections and hover animations
- `js/main.js` — scene, camera, scroll story, picking
- `js/video.js` — the pop-up video player for the reels
- `js/book.js` — page-flip book · `js/textures.js` — every page drawn on canvas
- `js/mascot.js` — robot mascot · `js/props.js` — desk, coffee, plant, laptop, notes, clouds
- `js/vendor/` — Three.js and GSAP (local, no CDN needed)
- `munchi-mart/` — Munchi Mart, the walk-in 3D snack shop (its page in the book links here)
- `niveeta-pod-3d/` — Niveeta Ultra U-1 office pod, a 3D client sample. Built in a separate project; the file is scrambled and only runs at jeetbhatia65-hue.github.io, with a JEET 3D · SAMPLE ONLY watermark. Not linked from the book.

## Updating the live site
- After changing CSS/JS, bump the `?v=` number on `css/style.css` and `js/main.js` in index.html (and on the `data.js`, `textures.js`, `ui.js` imports) so visitors get the new files straight away.

## Before going live
- `og:url` / `og:image` in index.html point at the GitHub Pages link. Change them (and add `sitemap.xml` + a canonical link) if you move to your own domain.
- Replace `assets/og-image.png` if you want a custom share image.
