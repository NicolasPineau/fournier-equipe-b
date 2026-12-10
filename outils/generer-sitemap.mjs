// Génère sitemap.xml à partir de l'API (pages qui existent réellement :
// accueil, mondes, boutiques, produits).
// Usage : node outils/generer-sitemap.mjs > sitemap.xml

const API = 'https://maison-fournier-api.ni-pineau.workers.dev/b/prod';
const SITE = 'https://nicolaspineau.github.io/fournier-equipe-b/';

const lire = async (chemin) => (await fetch(API + chemin)).json();
const echapper = (t) => t.replace(/&/g, '&amp;');

const urls = [SITE, `${SITE}boutiques.html`];

const { mondes } = await lire('/mondes');
for (const m of mondes) urls.push(`${SITE}boutiques.html?monde=${encodeURIComponent(m.id)}`);

let page = 1;
let pages = 1;
do {
  const r = await lire(`/boutiques?page=${page}`);
  pages = r.pages;
  for (const b of r.boutiques) urls.push(`${SITE}boutique.html?id=${encodeURIComponent(b.id)}`);
  page += 1;
} while (page <= pages);

const { produits } = await lire('/produits');
for (const p of produits) urls.push(`${SITE}produit.html?id=${encodeURIComponent(p.id)}`);

process.stdout.write(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${echapper(u)}</loc></url>`).join('\n')}
</urlset>
`);
