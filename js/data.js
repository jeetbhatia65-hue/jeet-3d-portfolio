// ============================================================
//  EDIT ME — all your personal details and project links live here.
//  To add a project (Vercel, Cloudflare, anything): copy one block
//  inside PROJECTS, change the values. The book adds pages itself.
// ============================================================

export const CONFIG = {
  name: 'Jeet',
  company: 'Micro Support Solutions Ltd',
  email: 'info@microsupportsolutions.co.uk',
  whatsapp: '',            // digits only with country code, e.g. '919876543210'. Leave '' to hide the button.
  mainSite: 'https://microsupportsolutions.co.uk',
};

// art: 'cube' | 'shoe' | 'bowl' | 'heart' | 'browser'  (the little picture drawn on the page)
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
    kind: 'Dating platform',
    blurb: 'A playful, modern dating site with a German edition, designed for smooth scrolling and high conversion.',
    url: 'https://buzzloveforever.online',
    tags: ['Design', 'Multi-language', 'Performance'],
    art: 'heart',
    palette: ['#a56cff', '#ff8fb8', '#ffffff'],
  },
];
