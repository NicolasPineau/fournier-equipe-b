// Génère un échantillon de pages de référencement (SFD v3 §7, cahier Périhélie)
// pour quelques boutiques et les produits de leur carte réelle :
// page monde, page ville, page boutique et page produit en boutique,
// avec titre, description, données structurées et fil d'Ariane,
// ainsi qu'un sitemap de l'échantillon (non déclaré aux moteurs).
//
// Les données sont lues dans l'API Maison Fournier (lecture seule).
// Le bloc « Boutiques à proximité » utilise la liste des boutiques du monde
// (/boutiques?monde=), jamais le moteur de recherche.
//
// Usage :
//   node outils/generer-echantillon-seo.mjs --api <url de l'espace> --site <url du site> \
//        [--noindex] boutique1 boutique2 …

import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..');
const VOISINES = 4;

// --- Paramètres -------------------------------------------------------------

const args = process.argv.slice(2);
const option = (nom) => {
  const i = args.indexOf(nom);
  if (i < 0) return null;
  const [, valeur] = args.splice(i, 2);
  return valeur;
};
const API = option('--api');
const SITE = option('--site')?.replace(/\/?$/, '/');
const iNoindex = args.indexOf('--noindex');
const NOINDEX = iNoindex >= 0;
if (NOINDEX) args.splice(iNoindex, 1);
const BOUTIQUES = args;
if (!API || !SITE || BOUTIQUES.length === 0) {
  console.error('Usage : generer-echantillon-seo.mjs --api <url> --site <url> [--noindex] boutique…');
  process.exit(1);
}

// --- Outils -----------------------------------------------------------------

const lire = (chemin) => JSON.parse(execFileSync('curl', ['-sf', API + chemin]).toString());

/** Adresse lisible : minuscules, sans accents, mots séparés par des tirets. */
const slug = (texte) => texte.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const echapper = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Coupe un texte à `max` caractères au plus, sur un mot. */
function couper(texte, max) {
  if (texte.length <= max) return texte;
  return texte.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
}

const prix = (n) => `${n.toFixed(2).replace('.', ',')} ₡`;

const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const JOURS_SCHEMA = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

// --- Données ----------------------------------------------------------------

const mondes = Object.fromEntries(lire('/mondes').mondes.map((m) => [m.id, m]));
const listesParMonde = {};
function boutiquesDuMonde(monde) {
  if (!listesParMonde[monde]) listesParMonde[monde] = lire(`/boutiques?monde=${encodeURIComponent(monde)}`).boutiques;
  return listesParMonde[monde];
}

// Seuls les produits dont les allergènes sont renseignés sont publiés.
const estPublie = (p) => Array.isArray(p.allergenes);

// --- Adresses ---------------------------------------------------------------

const urlMonde = (b) => `${slug(mondes[b.monde].nom)}/`;
const urlVille = (b) => `${urlMonde(b)}${slug(b.ville)}/`;
const urlBoutique = (b) => `${urlVille(b)}${b.id}/`;
const urlProduitBoutique = (b, p) => `${urlBoutique(b)}${p.id}/`;

// --- Gabarit commun ---------------------------------------------------------

function page({ chemin, titre, description, h1, contenu, donnees, ariane }) {
  const profondeur = chemin.split('/').filter(Boolean).length;
  const base = '../'.repeat(profondeur);
  const liste = ariane.map((a, i) => ({ '@type': 'ListItem', position: i + 1, name: a.nom, item: SITE + a.url }));
  const jsonLd = [...donnees, { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: liste }];
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <script>document.documentElement.classList.add('js')</script>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <base href="${base}">
  <title>${echapper(titre)}</title>
  <meta name="description" content="${echapper(description)}">
${NOINDEX ? '  <meta name="robots" content="noindex, nofollow">\n' : ''}  <link rel="canonical" href="${echapper(SITE + chemin)}">
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'%3E%3Ctext y='.9em' font-size='90'%3E%F0%9F%A5%90%3C/text%3E%3C/svg%3E">

  <!-- Mesure d'audience -->
  <script async src="js/vendor/gtag.js?id=G-MF2187NBL4"></script>
  <script>
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', 'G-MF2187NBL4');
  </script>

  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;0,9..144,600;1,9..144,400;1,9..144,500&family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,700;1,9..40,400&display=swap" rel="stylesheet">

  <link rel="stylesheet" href="css/vendor/bootstrap.min.css">
  <link rel="stylesheet" href="css/style.css">
  <link rel="stylesheet" href="css/maison.css">
  <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>
</head>
<body>
  <div id="entete"></div>

  <main id="main">
    <section class="section-tight">
      <div class="container">
        <nav aria-label="Fil d'Ariane" class="fil-ariane">
          <ol>${ariane.map((a, i) => (i === ariane.length - 1
    ? `<li aria-current="page">${echapper(a.nom)}</li>`
    : `<li><a href="${echapper(a.url)}">${echapper(a.nom)}</a></li>`)).join('')}</ol>
        </nav>
        <h1>${echapper(h1)}</h1>
${contenu}
      </div>
    </section>
  </main>

  <div id="pied"></div>

  <script src="js/vendor/bootstrap.bundle.min.js"></script>
  <script type="module" src="js/pages/seo.js"></script>
</body>
</html>
`;
}

// --- Données structurées ----------------------------------------------------

function schemaBoulangerie(b) {
  const horaires = JOURS.map((j, i) => (b.horaires?.[j]
    ? { '@type': 'OpeningHoursSpecification', dayOfWeek: JOURS_SCHEMA[i], opens: b.horaires[j][0], closes: b.horaires[j][1] }
    : null)).filter(Boolean);
  const fermetures = (b.fermetures ?? []).map((d) => ({
    '@type': 'OpeningHoursSpecification', validFrom: d, validThrough: d, opens: '00:00', closes: '00:00',
  }));
  return {
    '@context': 'https://schema.org',
    '@type': 'Bakery',
    name: `Maison Fournier ${b.nom}`,
    url: SITE + urlBoutique(b),
    address: { '@type': 'PostalAddress', streetAddress: b.adresse, addressLocality: b.ville, addressRegion: mondes[b.monde].nom },
    openingHoursSpecification: horaires,
    ...(fermetures.length ? { specialOpeningHoursSpecification: fermetures } : {}),
  };
}

function schemaProduit(p, b) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.nom,
    description: p.description,
    image: SITE + `img/produits/${p.id}.jpg`,
    offers: {
      '@type': 'Offer',
      price: p.prix.toFixed(2),
      priceCurrency: 'XCR', // crédits (₡)
      availability: 'https://schema.org/InStock',
      url: SITE + urlProduitBoutique(b, p),
      seller: { '@type': 'Bakery', name: `Maison Fournier ${b.nom}` },
    },
  };
}

// --- Blocs ------------------------------------------------------------------

function blocHoraires(b) {
  const lignes = JOURS.map((j) => {
    const plage = b.horaires?.[j];
    return `<li><span>${j.charAt(0).toUpperCase() + j.slice(1)}</span><span>${plage ? `${plage[0]} – ${plage[1]}` : 'Fermé'}</span></li>`;
  }).join('');
  return `<ul class="hours">${lignes}</ul>
        <p class="hours-note">Horaires en heure locale.${(b.fermetures ?? []).length ? ` Fermetures exceptionnelles : ${b.fermetures.join(', ')}.` : ''}</p>`;
}

/** Boutiques à proximité : même ville d'abord, puis même monde. */
function voisines(b) {
  const autres = boutiquesDuMonde(b.monde).filter((x) => x.id !== b.id);
  const memeVille = autres.filter((x) => x.ville === b.ville);
  return [...memeVille, ...autres.filter((x) => x.ville !== b.ville)].slice(0, VOISINES);
}

function blocVoisines(b, p) {
  const liens = voisines(b).map((v) => {
    // Le lien vise la page du même produit dans la boutique voisine si elle
    // fait partie de l'échantillon, sinon la page de la boutique.
    const cible = pagesProduits.has(`${v.id}/${p?.id}`) ? urlProduitBoutique(v, p)
      : pagesBoutiques.has(v.id) ? urlBoutique(v)
        : `boutique.html?id=${encodeURIComponent(v.id)}`;
    return `<li><a href="${echapper(cible)}">${echapper(v.nom)}</a> <span class="aide">${echapper(v.adresse)}, ${echapper(v.ville)}</span></li>`;
  }).join('');
  return liens ? `<section aria-labelledby="titre-voisines"><h2 id="titre-voisines">Boutiques à proximité</h2><ul>${liens}</ul></section>` : '';
}

// --- Génération ---------------------------------------------------------------

const boutiques = BOUTIQUES.map((id) => lire(`/boutiques/${encodeURIComponent(id)}`));
const cartes = Object.fromEntries(boutiques.map((b) => [b.id,
  lire(`/produits?boutique=${encodeURIComponent(b.id)}`).produits.filter(estPublie)]));
const pagesBoutiques = new Set(boutiques.map((b) => b.id));
const pagesProduits = new Set(boutiques.flatMap((b) => cartes[b.id].map((p) => `${b.id}/${p.id}`)));

const pages = [];
const ecrire = (chemin, html) => {
  const fichier = join(RACINE, chemin, 'index.html');
  mkdirSync(dirname(fichier), { recursive: true });
  writeFileSync(fichier, html);
  pages.push(chemin);
};

const vus = new Set();
for (const b of boutiques) {
  const monde = mondes[b.monde];
  const arianeMonde = [{ nom: 'Accueil', url: '' }, { nom: monde.nom, url: urlMonde(b) }];
  const arianeVille = [...arianeMonde, { nom: b.ville, url: urlVille(b) }];
  const arianeBoutique = [...arianeVille, { nom: b.nom, url: urlBoutique(b) }];
  const echantillon = boutiques.filter((x) => x.monde === b.monde);

  // Page monde
  if (!vus.has(urlMonde(b))) {
    vus.add(urlMonde(b));
    ecrire(urlMonde(b), page({
      chemin: urlMonde(b),
      titre: couper(`Boulangeries Maison Fournier sur ${monde.nom}`, 60),
      description: couper(`Toutes les boulangeries Maison Fournier sur ${monde.nom}. Commandez en ligne, retrait en boutique.`, 155),
      h1: `Boulangeries Maison Fournier sur ${monde.nom}`,
      contenu: `        <ul>${[...new Set(echantillon.map((x) => x.ville))].map((v) => {
        const x = echantillon.find((y) => y.ville === v);
        return `<li><a href="${echapper(urlVille(x))}">${echapper(v)}</a></li>`;
      }).join('')}</ul>`,
      donnees: [],
      ariane: arianeMonde,
    }));
  }

  // Page ville
  if (!vus.has(urlVille(b))) {
    vus.add(urlVille(b));
    ecrire(urlVille(b), page({
      chemin: urlVille(b),
      titre: couper(`Boulangerie à ${b.ville} — Maison Fournier`, 60),
      description: couper(`Les boulangeries Maison Fournier à ${b.ville} (${monde.nom}) : adresses, horaires et carte. Commandez en ligne, retrait en boutique.`, 155),
      h1: `Boulangerie à ${b.ville}`,
      contenu: `        <ul>${echantillon.filter((x) => x.ville === b.ville).map((x) => `<li><a href="${echapper(urlBoutique(x))}">${echapper(x.nom)}</a> <span class="aide">${echapper(x.adresse)}</span></li>`).join('')}</ul>`,
      donnees: [],
      ariane: arianeVille,
    }));
  }

  // Page boutique
  ecrire(urlBoutique(b), page({
    chemin: urlBoutique(b),
    titre: couper(`Maison Fournier ${b.nom} — horaires et commande`, 60),
    description: couper(`Maison Fournier ${b.nom}, ${b.adresse}, ${b.ville} : horaires et carte. Commandez en ligne, retrait en boutique.`, 155),
    h1: `Maison Fournier ${b.nom}`,
    contenu: `        <p>${echapper(b.adresse)}, ${echapper(b.ville)} · ${echapper(monde.nom)}</p>
        ${blocHoraires(b)}
        <section aria-labelledby="titre-carte"><h2 id="titre-carte">La carte</h2>
        <ul>${cartes[b.id].map((p) => `<li><a href="${echapper(urlProduitBoutique(b, p))}">${echapper(p.nom)}</a> · ${prix(p.prix)}</li>`).join('')}</ul></section>
        ${blocVoisines(b, null)}
        <p><a class="btn btn-berry" href="boutique.html?id=${encodeURIComponent(b.id)}">Commander dans cette boutique</a></p>`,
    donnees: [schemaBoulangerie(b)],
    ariane: arianeBoutique,
  }));

  // Pages produit en boutique
  for (const p of cartes[b.id]) {
    ecrire(urlProduitBoutique(b, p), page({
      chemin: urlProduitBoutique(b, p),
      titre: couper(`${p.nom} à ${b.ville} — Maison Fournier`, 60),
      description: couper(`${p.nom} chez Maison Fournier ${b.nom} : ${p.description} Commandez en ligne, retrait en boutique.`, 155),
      h1: `${p.nom} à ${b.ville}`,
      contenu: `        <div class="fiche">
          <div class="fiche-media"><img src="img/produits/${encodeURIComponent(p.id)}.jpg" width="900" height="675" alt="${echapper(p.nom)}"></div>
          <div class="fiche-infos">
            <p class="fiche-desc">${echapper(p.description)}</p>
            <p class="fiche-prix">${prix(p.prix)}</p>
            <p><a class="btn btn-berry" href="produit.html?id=${encodeURIComponent(p.id)}&amp;boutique=${encodeURIComponent(b.id)}">Commander</a></p>
          </div>
        </div>
        <section aria-labelledby="titre-boutique"><h2 id="titre-boutique">Maison Fournier ${echapper(b.nom)}</h2>
        <p>${echapper(b.adresse)}, ${echapper(b.ville)} · ${echapper(monde.nom)}</p>
        ${blocHoraires(b)}</section>
        ${blocVoisines(b, p)}`,
      donnees: [schemaProduit(p, b), schemaBoulangerie(b)],
      ariane: [...arianeBoutique, { nom: p.nom, url: urlProduitBoutique(b, p) }],
    }));
  }
}

// Sitemap de l'échantillon
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((c) => `  <url><loc>${echapper(SITE + c)}</loc></url>`).join('\n')}
</urlset>
`;
writeFileSync(join(RACINE, 'sitemap-echantillon.xml'), sitemap);
console.log(`${pages.length} pages générées, sitemap-echantillon.xml écrit.`);
