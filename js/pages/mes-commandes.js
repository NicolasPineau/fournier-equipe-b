import { installerCadre, blocErreur } from '../cadre.js';
import { moi, boutique as chargerBoutique, horloge as chargerHorloge } from '../api.js';
import { echapper, prix, heure, dateLongue } from '../format.js';
import { libelleHeure } from '../horaires.js';
import { versLocal } from '../creneaux.js';
import { compteConnecte, fermerSession } from '../session.js';

installerCadre('mes-commandes');

const zone = document.getElementById('mes-commandes');

/** Fuseau et décalage de chaque boutique concernée, pour afficher l'heure locale. */
async function heuresLocales(commandes) {
  const ids = [...new Set(commandes.map((c) => c.boutique.id))];
  const infos = await Promise.all(ids.map(async (id) => {
    try {
      const [b, h] = await Promise.all([chargerBoutique(id), chargerHorloge(id)]);
      return [id, { boutique: b, decalage: h.decalage_minutes }];
    } catch {
      return [id, null];
    }
  }));
  return Object.fromEntries(infos);
}

function retrait(c, info) {
  if (!info) return `${c.retrait.replace('T', ' à ').replace(/:00Z$/, '')} (TGS)`;
  const l = versLocal(c.retrait, info.decalage);
  return `${dateLongue(l.date)} à ${heure(l.heure)} (${libelleHeure(info.boutique)})`;
}

function carteCommande(c, info) {
  const lignes = c.lignes.map((l) => `
      <li>
        <span>${l.quantite} × ${echapper(l.nom)}${l.message ? `<span class="recap-message">« ${echapper(l.message)} »</span>` : ''}</span>
        <span>${prix(l.montant ?? l.prix_unitaire * l.quantite)}</span>
      </li>`).join('');
  return `
    <article class="commande-client">
      <header class="commande-entete">
        <h2>Commande n° ${echapper(c.numero)}</h2>
        ${c.precommande ? '<span class="badge-precommande">Précommande</span>' : ''}
      </header>
      <dl class="recap-infos">
        <dt>Boutique</dt><dd>${echapper(c.boutique.nom)}</dd>
        <dt>Retrait</dt><dd>${retrait(c, info)}</dd>
      </dl>
      <ul class="recap-lignes">${lignes}</ul>
      <dl class="recap-montants">
        ${c.remise ? `<dt>Remise ${echapper(c.code_promo ?? '')}</dt><dd>−${prix(c.remise)}</dd>` : ''}
        <dt class="total">Total à régler en boutique</dt><dd class="total">${prix(c.total)}</dd>
      </dl>
    </article>`;
}

async function demarrer() {
  if (!compteConnecte()) {
    zone.innerHTML = `
      <div class="panier-vide">
        <p>Connectez-vous pour retrouver vos commandes.</p>
        <a class="btn btn-berry" href="compte.html?retour=mes-commandes.html">Me connecter</a>
      </div>`;
    return;
  }
  try {
    const { commandes } = await moi();
    if (commandes.length === 0) {
      zone.innerHTML = `
        <div class="panier-vide">
          <p>Vous n'avez pas encore passé de commande.</p>
          <a class="btn btn-berry" href="boutique.html">Voir la carte</a>
        </div>`;
      return;
    }
    // De la plus récente à la plus ancienne.
    const triees = [...commandes].sort((a, b) => (b.cree_le ?? '').localeCompare(a.cree_le ?? '') || b.numero.localeCompare(a.numero));
    const infos = await heuresLocales(triees);
    zone.innerHTML = `
      ${triees.map((c) => carteCommande(c, infos[c.boutique.id])).join('')}
      <p class="note-formulaire">Pour annuler ou modifier une commande, adressez-vous directement à votre boutique.</p>`;
  } catch (erreur) {
    if (erreur.statut === 401) {
      fermerSession();
      window.location.href = 'compte.html?retour=mes-commandes.html';
      return;
    }
    zone.innerHTML = blocErreur(erreur, 'Vos commandes n\'ont pas pu être chargées.');
  }
}

demarrer();
