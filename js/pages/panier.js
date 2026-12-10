import { installerCadre, blocErreur } from '../cadre.js';
import { boutique as chargerBoutique, horloge as chargerHorloge, verifierPromo, passerCommande } from '../api.js';
import { echapper, prix, heure, dateLongue } from '../format.js';
import { libelleHeure } from '../horaires.js';
import { panier, sousTotal, changerQuantite, supprimerLigne, viderPanier, QUANTITE_MAX } from '../panier.js';
import { compteConnecte } from '../session.js';
import { joursDeRetrait, versLocal, datesDeReference, delaiMinimum } from '../creneaux.js';

installerCadre('panier');

const zone = document.getElementById('commande');

// État de la commande en cours de saisie.
const etat = {
  boutique: null,
  horloge: null,
  jours: [],
  jour: null,
  creneau: null,
  promo: null, // { code, remise_pourcent, message }
};

// --- Panier ----------------------------------------------------------------

function ligneHtml(l, i) {
  const options = Array.from({ length: QUANTITE_MAX }, (_, k) =>
    `<option value="${k + 1}"${k + 1 === l.quantite ? ' selected' : ''}>${k + 1}</option>`).join('');
  return `
    <li class="ligne-panier">
      <div class="ligne-produit">
        <a href="produit.html?id=${encodeURIComponent(l.produit)}&boutique=${encodeURIComponent(panier().boutique.id)}">${echapper(l.nom)}</a>
        <span class="ligne-prix">${prix(l.prix)} l'unité</span>
      </div>
      <label class="visually-hidden" for="qte-${i}">Quantité de ${echapper(l.nom)}</label>
      <select class="form-select ligne-quantite" id="qte-${i}" data-index="${i}">${options}</select>
      <span class="ligne-montant">${prix(l.prix * l.quantite)}</span>
      <button type="button" class="btn-lien ligne-supprimer" data-index="${i}" aria-label="Retirer ${echapper(l.nom)}">Retirer</button>
    </li>`;
}

function blocPanier(p) {
  return `
    <section class="etape" aria-labelledby="titre-panier">
      <h2 id="titre-panier">1. Votre panier <span class="etape-boutique">· ${echapper(p.boutique.nom)}</span></h2>
      <ul class="lignes-panier">${p.lignes.map(ligneHtml).join('')}</ul>
      <p class="sous-total">Sous-total : <strong>${prix(sousTotal(p))}</strong></p>
    </section>`;
}

// --- Créneau ---------------------------------------------------------------

function libelleJour(j) {
  const { aujourdhui, demain } = datesDeReference(etat.horloge);
  if (j.date === aujourdhui) return `Aujourd'hui, ${dateLongue(j.date)}`;
  if (j.date === demain) return `Demain, ${dateLongue(j.date)}`;
  return dateLongue(j.date).replace(/^./, (c) => c.toUpperCase());
}

function blocCreneau() {
  const mention = libelleHeure(etat.boutique);
  if (etat.jours.length === 0) {
    return `
      <section class="etape" aria-labelledby="titre-creneau">
        <h2 id="titre-creneau">2. Retrait en boutique</h2>
        <p class="bloc-erreur">Aucun créneau de retrait n'est disponible aujourd'hui ni demain dans cette boutique.</p>
      </section>`;
  }
  const jours = etat.jours.map((j) => `
      <label class="choix-jour">
        <input type="radio" name="jour" value="${j.date}"${etat.jour === j.date ? ' checked' : ''}>
        <span>${libelleJour(j)}</span>
      </label>`).join('');
  const jour = etat.jours.find((j) => j.date === etat.jour);
  const creneaux = jour
    ? `<label class="form-label" for="creneau">Heure de retrait (${mention})</label>
       <select class="form-select" id="creneau">
         <option value="">Choisissez un créneau</option>
         ${jour.creneaux.map((c) => `<option value="${c.tgs}"${etat.creneau === c.tgs ? ' selected' : ''}>${heure(c.heure)}</option>`).join('')}
       </select>`
    : '';
  return `
    <section class="etape" aria-labelledby="titre-creneau">
      <h2 id="titre-creneau">2. Retrait en boutique</h2>
      <fieldset class="choix-jours"><legend class="form-label">Jour de retrait</legend>${jours}</fieldset>
      ${creneaux}
    </section>`;
}

// --- Code promo ------------------------------------------------------------

function blocPromo() {
  const message = etat.promo
    ? `<p class="message-promo ${etat.promo.valide ? 'ok' : 'refus'}" role="status">${echapper(etat.promo.message)}</p>`
    : '';
  return `
    <section class="etape" aria-labelledby="titre-promo">
      <h2 id="titre-promo">3. Code promo <span class="aide">(facultatif)</span></h2>
      <form class="ligne-promo" id="form-promo">
        <label class="visually-hidden" for="code-promo">Code promo</label>
        <input class="form-control" id="code-promo" maxlength="40" autocomplete="off" value="${echapper(etat.promo?.code ?? '')}">
        <button type="submit" class="btn btn-outline-crust">Appliquer</button>
        ${etat.promo ? '<button type="button" class="btn-lien" id="retirer-promo">Retirer</button>' : ''}
      </form>
      ${message}
    </section>`;
}

// --- Récapitulatif ---------------------------------------------------------

function montants(p) {
  const st = sousTotal(p);
  const pourcent = etat.promo?.valide ? etat.promo.remise_pourcent : 0;
  const remise = Math.round(st * pourcent) / 100;
  return { sousTotal: st, remise, total: st - remise };
}

function retraitLisible(tgs) {
  const l = versLocal(tgs, etat.horloge.decalage_minutes);
  return `${dateLongue(l.date)} à ${heure(l.heure)} (${libelleHeure(etat.boutique)})`;
}

function blocRecap(p) {
  const m = montants(p);
  const pret = !!etat.creneau;
  return `
    <section class="etape recap" aria-labelledby="titre-recap">
      <h2 id="titre-recap">4. Récapitulatif</h2>
      <dl class="recap-infos">
        <dt>Boutique</dt><dd>${echapper(etat.boutique.nom)}, ${echapper(etat.boutique.adresse)}, ${echapper(etat.boutique.ville)}</dd>
        <dt>Retrait</dt><dd>${pret ? retraitLisible(etat.creneau) : '<em>à choisir</em>'}</dd>
      </dl>
      <ul class="recap-lignes">
        ${p.lignes.map((l) => `<li><span>${l.quantite} × ${echapper(l.nom)}</span><span>${prix(l.prix * l.quantite)}</span></li>`).join('')}
      </ul>
      <dl class="recap-montants">
        <dt>Sous-total</dt><dd>${prix(m.sousTotal)}</dd>
        ${m.remise ? `<dt>Remise ${echapper(etat.promo.code)} (−${etat.promo.remise_pourcent} %)</dt><dd>−${prix(m.remise)}</dd>` : ''}
        <dt class="total">Total à régler en boutique</dt><dd class="total">${prix(m.total)}</dd>
      </dl>
      ${blocValidation(pret)}
    </section>`;
}

function blocValidation(pret) {
  if (!compteConnecte()) {
    return `
      <div class="choix-client">
        <p>Pour valider votre commande, connectez-vous ou créez votre compte.</p>
        <a class="btn btn-berry" href="compte.html?retour=panier.html">Me connecter</a>
        <a class="btn btn-outline-crust" href="compte.html?onglet=creation&amp;retour=panier.html">Créer un compte</a>
      </div>`;
  }
  return `
    <p class="message-formulaire" id="erreur-commande" role="alert"></p>
    <button type="button" class="btn btn-berry btn-lg" id="valider"${pret ? '' : ' disabled'}>Valider la commande</button>`;
}

// --- Affichage et événements -------------------------------------------------

/** Recalcule les créneaux proposés selon le contenu du panier. */
function calculerCreneaux(p) {
  etat.jours = joursDeRetrait(etat.boutique, etat.horloge, { delaiMinutes: delaiMinimum(p.lignes) });
  if (!etat.jours.some((j) => j.date === etat.jour)) etat.jour = etat.jours[0]?.date ?? null;
  const jour = etat.jours.find((j) => j.date === etat.jour);
  if (!jour?.creneaux.some((c) => c.tgs === etat.creneau)) etat.creneau = null;
}

function afficher() {
  const p = panier();
  if (etat.horloge) calculerCreneaux(p);
  if (!p.boutique || p.lignes.length === 0) {
    zone.innerHTML = `
      <div class="panier-vide">
        <p>Votre panier est vide.</p>
        <a class="btn btn-berry" href="boutique.html">Voir la carte</a>
      </div>`;
    return;
  }
  zone.innerHTML = `<div class="tunnel">${blocPanier(p)}${blocCreneau()}${blocPromo()}${blocRecap(p)}</div>`;
}

zone.addEventListener('change', (e) => {
  const t = e.target;
  if (t.matches('.ligne-quantite')) {
    changerQuantite(Number(t.dataset.index), Number(t.value));
    afficher();
  } else if (t.name === 'jour') {
    etat.jour = t.value;
    etat.creneau = null;
    afficher();
  } else if (t.id === 'creneau') {
    etat.creneau = t.value || null;
    afficher();
  }
});

zone.addEventListener('click', async (e) => {
  const t = e.target;
  if (t.matches('.ligne-supprimer')) {
    supprimerLigne(Number(t.dataset.index));
    afficher();
  } else if (t.id === 'retirer-promo') {
    etat.promo = null;
    afficher();
  } else if (t.id === 'valider') {
    await valider(t);
  }
});

zone.addEventListener('submit', async (e) => {
  if (e.target.id !== 'form-promo') return;
  e.preventDefault();
  const code = e.target.querySelector('#code-promo').value.trim().toUpperCase();
  if (!code) return;
  etat.promo = await examinerCode(code);
  afficher();
});

/** Vérifie un code promo auprès du serveur. */
async function examinerCode(code) {
  try {
    const r = await verifierPromo(code);
    return { code, ...r };
  } catch (erreur) {
    return { code, valide: false, remise_pourcent: 0, message: erreur.message };
  }
}

function corpsCommande(p) {
  return {
    boutique: p.boutique.id,
    retrait: etat.creneau,
    lignes: p.lignes.map((l) => ({ produit: l.produit, quantite: l.quantite })),
    code_promo: etat.promo?.valide ? etat.promo.code : undefined,
  };
}

async function valider(bouton) {
  const p = panier();
  const erreur = document.getElementById('erreur-commande');
  erreur.textContent = '';
  bouton.disabled = true;
  try {
    const commande = await passerCommande(corpsCommande(p));
    window.gtag?.('event', 'purchase', {
      transaction_id: commande.numero,
      value: commande.total,
      items: p.lignes.map((l) => ({ item_id: l.produit, item_name: l.nom, price: l.prix, quantity: l.quantite })),
    });
    viderPanier();
    afficherConfirmation(commande);
  } catch (e) {
    erreur.textContent = e.message;
    bouton.disabled = false;
  }
}

function afficherConfirmation(commande) {
  zone.innerHTML = `
    <div class="confirmation">
      <span class="eyebrow">Commande confirmée</span>
      <h2>Commande n° ${echapper(commande.numero)}</h2>
      <p>Merci ! Votre commande sera prête à l'heure indiquée. Règlement en boutique au moment du retrait.</p>
      <dl class="recap-infos">
        <dt>Boutique</dt><dd>${echapper(etat.boutique.nom)}</dd>
        <dt>Retrait</dt><dd>${retraitLisible(commande.retrait)}</dd>
        <dt>Total à régler</dt><dd>${prix(commande.total)}</dd>
      </dl>
      <a class="btn btn-outline-crust" href="index.html">Retour à l'accueil</a>
    </div>`;
  window.scrollTo({ top: 0 });
}

async function demarrer() {
  const p = panier();
  if (!p.boutique || p.lignes.length === 0) {
    afficher();
    return;
  }
  try {
    const [b, h] = await Promise.all([chargerBoutique(p.boutique.id), chargerHorloge(p.boutique.id)]);
    etat.boutique = b;
    etat.horloge = h;
    afficher();
  } catch (erreur) {
    zone.innerHTML = blocErreur(erreur, 'Le panier n\'a pas pu être chargé.');
  }
}

demarrer();
