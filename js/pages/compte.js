import { installerCadre, toast } from '../cadre.js';
import { creerCompte, connexion } from '../api.js';
import { echapper, parametre } from '../format.js';
import { compteConnecte, ouvrirSession, fermerSession } from '../session.js';

installerCadre('compte');

const zone = document.getElementById('compte');

/** Page à retrouver après connexion (chemin relatif du site uniquement). */
function retour() {
  const r = parametre('retour');
  return r && /^[a-z0-9-]+\.html(\?[^#]*)?$/i.test(r) ? r : 'index.html';
}

function afficherConnecte(compte) {
  zone.innerHTML = `
    <div class="carte-formulaire">
      <h2>Bonjour ${echapper(compte.prenom)}</h2>
      <p>Vous êtes connecté avec l'adresse <strong>${echapper(compte.email)}</strong>.</p>
      <div class="actions-formulaire">
        <a class="btn btn-berry" href="mes-commandes.html">Mes commandes</a>
        <a class="btn btn-outline-crust" href="panier.html">Voir mon panier</a>
        <button type="button" class="btn btn-outline-crust" id="deconnexion">Me déconnecter</button>
      </div>
    </div>`;
  document.getElementById('deconnexion').addEventListener('click', () => {
    fermerSession();
    toast('Vous êtes déconnecté.');
    window.location.href = 'index.html';
  });
}

function afficherFormulaires(onglet = parametre('onglet') === 'creation' ? 'creation' : 'connexion') {
  zone.innerHTML = `
    <div class="menu-tabs onglets-compte" role="tablist">
      <button type="button" class="menu-tab" role="tab" data-onglet="connexion">Me connecter</button>
      <button type="button" class="menu-tab" role="tab" data-onglet="creation">Créer un compte</button>
    </div>

    <form class="carte-formulaire" id="form-connexion" novalidate>
      <h2>Me connecter</h2>
      <label class="form-label" for="cx-email">Adresse email</label>
      <input class="form-control" type="email" id="cx-email" autocomplete="email" required>
      <label class="form-label" for="cx-mdp">Mot de passe</label>
      <input class="form-control" type="password" id="cx-mdp" autocomplete="current-password" required>
      <p class="message-formulaire" role="alert"></p>
      <div class="actions-formulaire">
        <button type="submit" class="btn btn-berry">Me connecter</button>
        <button type="button" class="btn-lien" id="mdp-oublie">Mot de passe oublié ?</button>
      </div>
      <p class="note-formulaire" id="note-mdp" hidden>Rapprochez-vous de votre boutique ou du service client.</p>
    </form>

    <form class="carte-formulaire" id="form-creation" novalidate>
      <h2>Créer un compte</h2>
      <label class="form-label" for="cr-prenom">Prénom</label>
      <input class="form-control" type="text" id="cr-prenom" autocomplete="given-name" maxlength="60" required>
      <label class="form-label" for="cr-email">Adresse email</label>
      <input class="form-control" type="email" id="cr-email" autocomplete="email" required>
      <label class="form-label" for="cr-mdp">Mot de passe <span class="aide">(8 caractères minimum)</span></label>
      <input class="form-control" type="password" id="cr-mdp" autocomplete="new-password" minlength="8" required>
      <div class="form-check">
        <input class="form-check-input" type="checkbox" id="cr-cgv" required>
        <label class="form-check-label" for="cr-cgv">J'ai lu et j'accepte les <a href="cgv.html" target="_blank">conditions générales de vente</a>.</label>
      </div>
      <div class="form-check verification">
        <input class="form-check-input" type="checkbox" id="cr-humain" required>
        <label class="form-check-label" for="cr-humain">Je ne suis pas un robot</label>
      </div>
      <p class="message-formulaire" role="alert"></p>
      <div class="actions-formulaire">
        <button type="submit" class="btn btn-berry">Créer mon compte</button>
      </div>
    </form>`;

  const formulaires = { connexion: zone.querySelector('#form-connexion'), creation: zone.querySelector('#form-creation') };
  const montrer = (nom) => {
    Object.entries(formulaires).forEach(([cle, f]) => { f.hidden = cle !== nom; });
    zone.querySelectorAll('.menu-tab').forEach((o) => {
      const actif = o.dataset.onglet === nom;
      o.classList.toggle('active', actif);
      o.setAttribute('aria-selected', String(actif));
    });
  };
  zone.querySelector('.onglets-compte').addEventListener('click', (e) => {
    const o = e.target.closest('.menu-tab');
    if (o) montrer(o.dataset.onglet);
  });
  montrer(onglet);

  zone.querySelector('#mdp-oublie').addEventListener('click', () => {
    zone.querySelector('#note-mdp').hidden = false;
  });

  formulaires.connexion.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = formulaires.connexion;
    const message = f.querySelector('.message-formulaire');
    message.textContent = '';
    const bouton = f.querySelector('[type="submit"]');
    bouton.disabled = true;
    try {
      ouvrirSession(await connexion({ email: f.querySelector('#cx-email').value.trim(), motDePasse: f.querySelector('#cx-mdp').value }));
      window.location.href = retour();
    } catch (erreur) {
      message.textContent = erreur.code === 'identifiants_invalides' ? 'Adresse email ou mot de passe incorrect.' : erreur.message;
    } finally {
      bouton.disabled = false;
    }
  });

  formulaires.creation.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = formulaires.creation;
    const message = f.querySelector('.message-formulaire');
    const prenom = f.querySelector('#cr-prenom').value.trim();
    const email = f.querySelector('#cr-email').value.trim();
    const motDePasse = f.querySelector('#cr-mdp').value;
    message.textContent = '';
    if (!prenom || !email) { message.textContent = 'Veuillez renseigner votre prénom et votre adresse email.'; return; }
    if (motDePasse.length < 8) { message.textContent = 'Le mot de passe doit contenir au moins 8 caractères.'; return; }
    if (!f.querySelector('#cr-cgv').checked) { message.textContent = 'Veuillez accepter les conditions générales de vente.'; return; }
    if (!f.querySelector('#cr-humain').checked) { message.textContent = 'Veuillez confirmer que vous n\'êtes pas un robot.'; return; }
    const bouton = f.querySelector('[type="submit"]');
    bouton.disabled = true;
    try {
      await creerCompte({ email, motDePasse, prenom });
      ouvrirSession(await connexion({ email, motDePasse }));
      window.location.href = retour();
    } catch (erreur) {
      message.textContent = erreur.code === 'email_deja_utilise'
        ? 'Un compte existe déjà avec cette adresse. Connectez-vous ou réinitialisez votre mot de passe.'
        : erreur.message;
    } finally {
      bouton.disabled = false;
    }
  });
}

const compte = compteConnecte();
if (compte) afficherConnecte(compte);
else afficherFormulaires();
