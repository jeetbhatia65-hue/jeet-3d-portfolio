// ============================================================
//  EDIT ME — all your personal details and project links live here.
//  To add a project (Vercel, Cloudflare, anything): copy one block
//  inside PROJECTS, change the values. The book adds pages itself.
// ============================================================

export const CONFIG = {
  name: 'Jeet',
  company: 'Micro Support Solutions Ltd',
  email: 'info@microsupportsolutions.co.uk',
  whatsapp: '918447084908',            // digits only, with country code. Leave '' to hide every WhatsApp button.
  whatsappDisplay: '+91 84470 84908',  // how the number is shown on the site
  whatsappMessage: "Hi Jeet! I saw your 3D portfolio and I'd like a website. Can we talk?",
  mainSite: 'https://microsupportsolutions.co.uk',
};

// WhatsApp click-to-chat link (wa.me): opens a chat with your number and a ready-made message
export const waLink = (text = CONFIG.whatsappMessage) =>
  `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(text)}`;

// art: 'cube' | 'shoe' | 'bowl' | 'heart' | 'community' | 'burger' | 'paw' | 'menu' | 'shop' | 'browser'  (the little picture drawn on the page)
// palette: [dark, light, accent]
export const PROJECTS = [
  {
    title: 'Micro Support Solutions',
    kind: '3D business website',
    blurb: 'A full 3D scrolling experience for a UK IT & web company, living at the /3d page of its main site.',
    url: 'https://microsupportsolutions.co.uk/3d',
    tags: ['Three.js', 'GSAP', 'Next.js', 'Vercel'],
    art: 'cube',
    palette: ['#0f2a5c', '#2f7bff', '#7ee8ff'],
  },
  {
    title: 'Singh Shoes',
    kind: 'Sneaker store concept',
    blurb: 'Premium animated sneaker store with a free in-browser AR virtual try-on, built to pitch to a client.',
    url: 'https://jeetbhatia65-hue.github.io/singh-shoes/',
    tags: ['Three.js', 'AR try-on', 'GitHub Pages'],
    art: 'shoe',
    palette: ['#1b1b2f', '#ff8a3d', '#fff1d6'],
  },
  {
    title: 'Easy Home Cooking Club',
    kind: 'Recipe website',
    blurb: 'Warm, easy slow-cooker and Instant Pot recipes for home cooks, with gentle 3D touches and fast pure-HTML pages.',
    url: 'https://easyhomecookingclub.online',
    tags: ['Pure HTML', 'SEO', 'AdSense-ready'],
    art: 'bowl',
    palette: ['#c8402b', '#ffd9a8', '#fff7e8'],
  },
  {
    title: 'BuzzLoveForever',
    kind: '50+ lifestyle community',
    blurb: 'An international lifestyle community for people aged 50+, built around interest groups, travel, events and learning, with English and German editions.',
    url: 'https://buzzloveforever.online',
    tags: ['Design', 'Multi-language', 'Performance'],
    art: 'community',
    palette: ['#a56cff', '#ff8fb8', '#ffffff'],
  },
  {
    title: 'Singhs Burger',
    kind: 'Burger ordering website',
    blurb: 'Build your own smash burger: pick the bun, patties, toppings and sauces, watch it stack up in a 3D takeaway box, add sides and order for pickup or delivery.',
    url: 'https://singhs-burger-demo.netlify.app/',
    tags: ['Next.js', 'Burger builder', 'GSAP', 'Netlify'],
    art: 'burger',
    palette: ['#3a2112', '#ffb627', '#fff1d6'],
  },
  {
    title: 'Paw & Care',
    kind: 'Pet grooming website',
    blurb: 'A premium dog grooming and pet spa site with a 151-frame scroll animation, services, pricing, mobile grooming, booking and FAQ.',
    url: 'https://jeetbhatia65-hue.github.io/paw-and-care/',
    tags: ['3D scroll', 'Tailwind', 'GitHub Pages'],
    art: 'paw',
    palette: ['#2f4f38', '#d4af37', '#e8dfd1'],
  },
  {
    title: 'Saffron & Sage',
    kind: '3D restaurant menu',
    blurb: 'A QR-code restaurant menu: guests open it at their table, spin real 3D models of each dish and switch languages. Comes with an admin panel to manage dishes.',
    url: 'https://jeetbhatia65-hue.github.io/saffron-sage-menu/',
    tags: ['Three.js', '3D dishes', 'QR menu', 'GitHub Pages'],
    art: 'menu',
    palette: ['#1f1915', '#a8834a', '#f4efe4'],
  },
  {
    title: 'Munchi Mart',
    kind: 'Walk-in 3D snack shop',
    blurb: 'A corner shop you can walk through in 3D: tap the floor arrows, spin any pack, fill a basket and pay a waving lucky cat. Shelves of chips, noodles, colas and ice cream.',
    url: 'https://jeetbhatia65-hue.github.io/jeet-3d-portfolio/munchi-mart/',
    tags: ['Three.js', 'GSAP', 'Walk-in 3D', 'GitHub Pages'],
    art: 'shop',
    palette: ['#a3231b', '#f7c548', '#fff4e2'],
  },
];
