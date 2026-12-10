import { installerCadre, blocErreur } from '../cadre.js';
import {
  boutique as chargerBoutique, horloge as chargerHorloge, config as chargerConfig, verifierPromo, passerCommande, commandesBoutique,
} from '../api.js';
import { echapper, prix, heure, dateLongue } from '../format.js';
import { libelleHeure } from '../horaires.js';
import {
  panier, sousTotal, changerQuantite, supprimerLigne, viderPanier, QUANTITE_MAX,
  nombreBuches, BUCHES_MAX, seulementFetes, changerMessage, estBuche,
} from '../panier.js';
import { LONGUEUR_MAX_MESSAGE, erreurMessage } from '../message.js';
import { LIMITES_PAR_JOUR } from '../specialites.js';
import { compteConnecte } from '../session.js';
import {
  joursDeRetrait, versLocal, datesDeReference, delaiMinimum, PRECOMMANDE_JOURS, dateLimitePrecommande,
} from '../creneaux.js';

installerCadre('panier');

const zone = document.getElementById('commande');

// État de la commande en cours de saisie.
const etat = {
  boutique: null,
  horloge: null,
  jours: [],
  jour: null,
  creneau: null,
  promo: null, // { code, valide, remise_pourcent, message }
  config: { sprint: 1, commande_sans_compte: false },
  precommande: false,
  sansCompte: false,
  invite: { prenom: '', email: '', telephone: '', humain: false },
  // Quantités déjà commandées dans la boutique, par jour : { date: { buches, produits: { id: n } } }.
  reservations: {},
};

const MESSAGE_BIENVENUE_SANS_COMPTE = 'Ce code est réservé à la création d\'un compte. Créez votre compte pour en profiter.';
const MESSAGE_BUCHES = 'Plus de bûche disponible pour ce jour dans cette boutique. Choisissez un autre jour ou une autre boutique.';

const precommandePossible = (p) => etat.config.sprint >= 3 && seulementFetes(p);

/** Recalcule les jours et créneaux proposés selon le panier et le type de commande. */
function calculerJours() {
  const p = panier();
  if (!precommandePossible(p)) etat.precommande = false;
  etat.jours = joursDeRetrait(etat.boutique, etat.horloge, {
    delaiMinutes: delaiMinimum(p.lignes),
    nombreJours: etat.precommande ? PRECOMMANDE_JOURS + 1 : 2,
    dateMax: etat.precommande ? dateLimitePrecommande(etat.horloge) : null,
  });
  if (!etat.jours.some((j) => j.date === etat.jour)) {
    etat.jour = etat.jours[0]?.date ?? null;
    etat.creneau = null;
  }
  const jour = etat.jours.find((j) => j.date === etat.jour);
  if (!jour?.creneaux.some((c) => c.tgs === etat.creneau)) etat.creneau = null;
}

const messagesInvalides = (p) => p.lignes.some((l) => erreurMessage(l.message ?? ''));

/** Le panier contient-il des produits dont la quantité journalière est limitée ? */
const produitsLimites = (p) => p.lignes.some((l) => estBuche(l) || LIMITES_PAR_JOUR[l.produit]);

/** Quantité d'un produit dans le panier. */
const quantite = (p, id) => p.lignes.filter((l) => l.produit === id).reduce((s, l) => s + l.quantite, 0);

/** Bûches et produits limités déjà commandés dans la boutique, par jour de retrait (heure locale). */
async function chargerReservations() {
  const commandes = await commandesBoutique(etat.boutique.id);
  const parJour = {};
  for (const c of commandes) {
    const { date } = versLocal(c.retrait, etat.horloge.decalage_minutes);
    const jour = parJour[date] ?? (parJour[date] = { buches: 0, produits: {} });
    for (const l of c.lignes) {
      if (estBuche(l)) jour.buches += l.quantite;
      if (LIMITES_PAR_JOUR[l.produit]) jour.produits[l.produit] = (jour.produits[l.produit] ?? 0) + l.quantite;
    }
  }
  etat.reservations = parJour;
}

const reserve = () => (etat.jour && etat.reservations[etat.jour]) || { buches: 0, produits: {} };

/** Vrai si le panier dépasse les bûches encore disponibles le jour choisi. */
const tropDeBuches = (p) => {
  const n = nombreBuches(p);
  return n > 0 && reserve().buches + n > BUCHES_MAX;
};

/** Premier produit limité dont le panier dépasse la quantité encore disponible le jour choisi. */
const produitEpuise = (p) => p.lignes.find((l) => {
  const max = LIMITES_PAR_JOUR[l.produit];
  return max && (reserve().produits[l.produit] ?? 0) + quantite(p, l.produit) > max;
});

const messageEpuise = (l) => `Plus de ${l.nom.charAt(0).toLowerCase()}${l.nom.slice(1)} disponible pour ce jour dans cette boutique. Choisissez un autre jour ou une autre boutique.`;

/** Message de capacité à afficher pour le jour choisi, ou ''. */
function messageCapacite(p) {
  if (tropDeBuches(p)) return MESSAGE_BUCHES;
  const l = produitEpuise(p);
  return l ? messageEpuise(l) : '';
}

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
      ${l.personnalisable ? champMessageLigne(l, i) : ''}
    </li>`;
}

function champMessageLigne(l, i) {
  const erreur = erreurMessage(l.message ?? '');
  return `
      <div class="ligne-message">
        <label class="form-label" for="msg-${i}">Message à écrire sur le gâteau <span class="aide">(facultatif, ${LONGUEUR_MAX_MESSAGE} caractères maximum)</span></label>
        <input class="form-control ligne-message-champ" id="msg-${i}" data-index="${i}" maxlength="${LONGUEUR_MAX_MESSAGE}" autocomplete="off" value="${echapper(l.message ?? '')}">
        <p class="compteur-message">${LONGUEUR_MAX_MESSAGE - (l.message ?? '').length} caractères restants</p>
        ${erreur ? `<p class="message-formulaire" role="alert">${echapper(erreur)}</p>` : ''}
      </div>`;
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

function casePrecommande() {
  if (!precommandePossible(panier())) return '';
  return `
      <div class="form-check case-precommande">
        <input class="form-check-input" type="checkbox" id="precommande"${etat.precommande ? ' checked' : ''}>
        <label class="form-check-label" for="precommande">Précommande de fêtes
          <span class="aide">: retrait jusqu'à ${PRECOMMANDE_JOURS} jours à l'avance, au plus tard le 24 décembre</span></label>
      </div>`;
}

function blocCreneau() {
  const mention = libelleHeure(etat.boutique);
  if (etat.jours.length === 0) {
    return `
      <section class="etape" aria-labelledby="titre-creneau">
        <h2 id="titre-creneau">2. Retrait en boutique</h2>
        ${casePrecommande()}
        <p class="bloc-erreur">Aucun créneau de retrait n'est disponible ${etat.precommande ? 'sur les jours autorisés' : 'aujourd\'hui ni demain'} dans cette boutique.</p>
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
      ${casePrecommande()}
      <fieldset class="choix-jours"><legend class="form-label">Jour de retrait</legend>${jours}</fieldset>
      ${creneaux}
      ${messageCapacite(panier()) ? `<p class="bloc-erreur message-buches" role="alert">${echapper(messageCapacite(panier()))}</p>` : ''}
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
  const pret = !!etat.creneau && !messageCapacite(p) && !messagesInvalides(p);
  return `
    <section class="etape recap" aria-labelledby="titre-recap">
      <h2 id="titre-recap">4. Récapitulatif</h2>
      <dl class="recap-infos">
        <dt>Boutique</dt><dd>${echapper(etat.boutique.nom)}, ${echapper(etat.boutique.adresse)}, ${echapper(etat.boutique.ville)}</dd>
        <dt>Retrait</dt><dd>${etat.creneau ? retraitLisible(etat.creneau) : '<em>à choisir</em>'}</dd>
        ${etat.precommande ? '<dt>Type</dt><dd><span class="badge-precommande">Précommande</span></dd>' : ''}
      </dl>
      <ul class="recap-lignes">
        ${p.lignes.map((l) => `<li><span>${l.quantite} × ${echapper(l.nom)}${l.message ? `<span class="recap-message">« ${echapper(l.message)} »</span>` : ''}</span><span>${prix(l.prix * l.quantite)}</span></li>`).join('')}
      </ul>
      <dl class="recap-montants">
        <dt>Sous-total</dt><dd>${prix(m.sousTotal)}</dd>
        ${m.remise ? `<dt>Remise ${echapper(etat.promo.code)} (−${etat.promo.remise_pourcent} %)</dt><dd>−${prix(m.remise)}</dd>` : ''}
        <dt class="total">Total à régler en boutique</dt><dd class="total">${prix(m.total)}</dd>
      </dl>
      ${blocValidation(pret)}
    </section>`;
}

function formulaireInvite() {
  return `
      <form class="carte-invite" id="form-invite" novalidate>
        <h3>Vos coordonnées</h3>
        <label class="form-label" for="inv-prenom">Prénom</label>
        <input class="form-control" id="inv-prenom" autocomplete="given-name" maxlength="60" required value="${echapper(etat.invite.prenom)}">
        <label class="form-label" for="inv-email">Adresse email</label>
        <input class="form-control" type="email" id="inv-email" autocomplete="email" required value="${echapper(etat.invite.email)}">
        <label class="form-label" for="inv-tel">Téléphone <span class="aide">(facultatif)</span></label>
        <input class="form-control" type="tel" id="inv-tel" autocomplete="tel" value="${echapper(etat.invite.telephone)}">
        <div class="form-check verification">
          <input class="form-check-input" type="checkbox" id="inv-humain" required${etat.invite.humain ? ' checked' : ''}>
          <label class="form-check-label" for="inv-humain">Je ne suis pas un robot</label>
        </div>
      </form>`;
}

function blocValidation(pret) {
  if (!compteConnecte() && !etat.sansCompte) {
    const sansCompte = etat.config.commande_sans_compte
      ? '<button type="button" class="btn btn-outline-crust" id="sans-compte">Commander sans compte</button>'
      : '';
    return `
      <div class="choix-client">
        <p>Pour valider votre commande, connectez-vous ou créez votre compte${sansCompte ? ', ou commandez sans compte' : ''}.</p>
        <a class="btn btn-berry" href="compte.html?retour=panier.html">Me connecter</a>
        <a class="btn btn-outline-crust" href="compte.html?onglet=creation&amp;retour=panier.html">Créer un compte</a>
        ${sansCompte}
      </div>`;
  }
  return `
    ${etat.sansCompte && !compteConnecte() ? formulaireInvite() : ''}
    <p class="message-formulaire" id="erreur-commande" role="alert"></p>
    <button type="button" class="btn btn-berry btn-lg" id="valider"${pret ? '' : ' disabled'}>Valider la commande</button>`;
}

// --- Affichage et événements -------------------------------------------------

function afficher() {
  const p = panier();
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

// Les coordonnées saisies survivent au réaffichage du tunnel.
zone.addEventListener('input', (e) => {
  if (e.target.closest('#form-invite')) etat.invite = lireInvite();
  if (e.target.matches('.ligne-message-champ')) {
    const reste = LONGUEUR_MAX_MESSAGE - e.target.value.length;
    e.target.parentElement.querySelector('.compteur-message').textContent = `${reste} caractères restants`;
  }
});

zone.addEventListener('change', (e) => {
  const t = e.target;
  if (t.closest('#form-invite')) {
    etat.invite = lireInvite();
    return;
  }
  if (t.matches('.ligne-message-champ')) {
    changerMessage(Number(t.dataset.index), t.value.trim());
    afficher();
    return;
  }
  if (t.matches('.ligne-quantite')) {
    changerQuantite(Number(t.dataset.index), Number(t.value));
    calculerJours();
    afficher();
  } else if (t.name === 'jour') {
    etat.jour = t.value;
    etat.creneau = null;
    afficher();
  } else if (t.id === 'creneau') {
    etat.creneau = t.value || null;
    afficher();
  } else if (t.id === 'precommande') {
    etat.precommande = t.checked;
    calculerJours();
    afficher();
  }
});

zone.addEventListener('click', async (e) => {
  const t = e.target;
  if (t.matches('.ligne-supprimer')) {
    supprimerLigne(Number(t.dataset.index));
    if (panier().lignes.length) calculerJours();
    afficher();
  } else if (t.id === 'sans-compte') {
    etat.sansCompte = true;
    if (etat.promo) etat.promo = await examinerCode(etat.promo.code);
    afficher();
    document.getElementById('inv-prenom')?.focus();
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
  const connecte = !!compteConnecte();
  if (!connecte && code === 'BIENVENUE') {
    return { code, valide: false, remise_pourcent: 0, message: MESSAGE_BIENVENUE_SANS_COMPTE };
  }
  try {
    const r = await verifierPromo(code, connecte ? undefined : lireInvite()?.email);
    return { code, ...r };
  } catch (erreur) {
    return { code, valide: false, remise_pourcent: 0, message: erreur.message };
  }
}

/** Coordonnées saisies pour une commande sans compte. */
function lireInvite() {
  const f = document.getElementById('form-invite');
  if (!f) return null;
  return {
    prenom: f.querySelector('#inv-prenom').value.trim(),
    email: f.querySelector('#inv-email').value.trim(),
    telephone: f.querySelector('#inv-tel').value.trim(),
    humain: f.querySelector('#inv-humain').checked,
  };
}

function corpsCommande(p) {
  const corps = {
    boutique: p.boutique.id,
    retrait: etat.creneau,
    lignes: p.lignes.map((l) => ({
      produit: l.produit,
      quantite: l.quantite,
      ...(l.personnalisable && l.message ? { message: l.message } : {}),
    })),
    code_promo: etat.promo?.valide ? etat.promo.code : undefined,
    precommande: etat.precommande,
  };
  if (!compteConnecte()) {
    const { prenom, email, telephone } = lireInvite();
    corps.invite = { prenom, email, telephone: telephone || undefined };
  }
  return corps;
}

/** Contrôle des coordonnées d'une commande sans compte ; renvoie un message d'erreur ou ''. */
function erreurInvite() {
  if (compteConnecte()) return '';
  const inv = lireInvite();
  if (!inv) return 'Veuillez vous connecter pour passer commande.';
  if (!inv.prenom || !inv.email) return 'Veuillez renseigner votre prénom et votre adresse email.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inv.email)) return 'Veuillez saisir une adresse email valide.';
  if (!inv.humain) return 'Veuillez confirmer que vous n\'êtes pas un robot.';
  if (etat.promo?.valide && etat.promo.code === 'BIENVENUE') return MESSAGE_BIENVENUE_SANS_COMPTE;
  return '';
}

async function valider(bouton) {
  const p = panier();
  const erreur = document.getElementById('erreur-commande');
  erreur.textContent = erreurInvite();
  if (erreur.textContent) return;
  if (produitsLimites(p)) {
    try {
      await chargerReservations();
    } catch {
      // Sans réponse, le serveur reste seul juge.
    }
  }
  if (messageCapacite(p)) { erreur.textContent = messageCapacite(p); afficher(); return; }
  const invalide = p.lignes.map((l) => erreurMessage(l.message ?? '')).find(Boolean);
  if (invalide) { erreur.textContent = invalide; return; }
  bouton.disabled = true;
  try {
    const commande = await passerCommande(corpsCommande(p));
    window.gtag?.('event', 'purchase', {
      transaction_id: commande.numero,
      value: commande.total,
      items: p.lignes.map((l) => ({ item_id: l.produit, item_name: l.nom, price: l.prix, quantity: l.quantite })),
    });
    viderPanier();
    afficherConfirmation(commande, !compteConnecte());
  } catch (e) {
    erreur.textContent = e.message;
    bouton.disabled = false;
  }
}

function afficherConfirmation(commande, sansCompte = false) {
  zone.innerHTML = `
    <div class="confirmation">
      <span class="eyebrow">Commande confirmée</span>
      <h2>Commande n° ${echapper(commande.numero)}</h2>
      <p>Merci ! Votre commande sera prête à l'heure indiquée. Règlement en boutique au moment du retrait.</p>
      <dl class="recap-infos">
        <dt>Boutique</dt><dd>${echapper(etat.boutique.nom)}</dd>
        <dt>Retrait</dt><dd>${retraitLisible(commande.retrait)}</dd>
        ${commande.precommande ? '<dt>Type</dt><dd><span class="badge-precommande">Précommande</span></dd>' : ''}
        <dt>Total à régler</dt><dd>${prix(commande.total)}</dd>
      </dl>
      <ul class="recap-lignes confirmation-lignes">
        ${(commande.lignes ?? []).map((l) => `<li><span>${l.quantite} × ${echapper(l.nom)}${l.message ? `<span class="recap-message">« ${echapper(l.message)} »</span>` : ''}</span></li>`).join('')}
      </ul>
      ${sansCompte ? `
      <p class="invitation-compte">Créez votre compte pour suivre vos prochaines commandes.</p>
      <a class="btn btn-berry" href="compte.html?onglet=creation">Créer mon compte</a>` : ''}
      ${sansCompte ? '' : '<a class="btn btn-berry" href="mes-commandes.html">Mes commandes</a>'}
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
    const [b, h, c] = await Promise.all([
      chargerBoutique(p.boutique.id), chargerHorloge(p.boutique.id), chargerConfig().catch(() => etat.config),
    ]);
    etat.boutique = b;
    etat.horloge = h;
    etat.config = c;
    calculerJours();
    if (produitsLimites(p)) await chargerReservations().catch(() => {});
    afficher();
  } catch (erreur) {
    zone.innerHTML = blocErreur(erreur, 'Le panier n\'a pas pu être chargé.');
  }
}

demarrer();
