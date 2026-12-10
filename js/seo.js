// Référencement : description de la page et données structurées (schema.org).

export function definirDescription(texte) {
  let meta = document.querySelector('meta[name="description"]');
  if (!meta) {
    meta = document.createElement('meta');
    meta.name = 'description';
    document.head.append(meta);
  }
  meta.content = texte;
}

export function donneesStructurees(objet) {
  let script = document.getElementById('donnees-structurees');
  if (!script) {
    script = document.createElement('script');
    script.type = 'application/ld+json';
    script.id = 'donnees-structurees';
    document.head.append(script);
  }
  script.textContent = JSON.stringify({ '@context': 'https://schema.org', ...objet });
}

const JOURS_SCHEMA = {
  lundi: 'Monday', mardi: 'Tuesday', mercredi: 'Wednesday', jeudi: 'Thursday',
  vendredi: 'Friday', samedi: 'Saturday', dimanche: 'Sunday',
};

/** Fiche boutique au format schema.org (Bakery). */
export function schemaBoutique(b, nomMonde, url) {
  return {
    '@type': 'Bakery',
    name: `Maison Fournier — ${b.nom}`,
    url,
    address: {
      '@type': 'PostalAddress',
      streetAddress: b.adresse,
      addressLocality: b.ville,
      addressRegion: nomMonde,
    },
    openingHoursSpecification: Object.entries(b.horaires ?? {})
      .filter(([, plage]) => plage)
      .map(([jour, [ouvre, ferme]]) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: JOURS_SCHEMA[jour], opens: ouvre, closes: ferme })),
  };
}

/** Fiche produit au format schema.org (Product). Le prix est exprimé en crédits. */
export function schemaProduit(p, url, image) {
  return {
    '@type': 'Product',
    name: p.nom,
    description: p.description,
    category: p.categorie,
    image,
    url,
    brand: { '@type': 'Brand', name: 'Maison Fournier' },
    offers: { '@type': 'Offer', price: p.prix.toFixed(2), priceCurrency: 'CRD', availability: 'https://schema.org/InStoreOnly' },
  };
}
