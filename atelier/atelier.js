/*
 * Ecran atelier - Maison Fournier
 * Gerard, 2161
 *
 * Affiche les commandes a preparer pour une boutique,
 * regroupees par creneau de retrait.
 *
 * Adresse de la page :
 *   index.html?equipe=b&env=prod&boutique=lyon-croix-rousse
 */

// Adresse de base de l'API (sans "/" a la fin)
var API_URL = "https://maison-fournier-api.ni-pineau.workers.dev";

// Rafraichissement automatique (en millisecondes)
var DELAI_RAFRAICHISSEMENT = 30000;


// Lit un parametre dans l'adresse de la page (?nom=valeur)
function lireParametre(nom) {
  var morceaux = window.location.search.substring(1).split("&");
  for (var i = 0; i < morceaux.length; i++) {
    var paire = morceaux[i].split("=");
    if (paire[0] === nom) {
      return decodeURIComponent(paire[1] || "");
    }
  }
  return "";
}

// En local, on lit le fichier d'exemple ; sinon, on appelle l'API
function adresseDesCommandes() {
  var hote = window.location.hostname;
  if (hote === "localhost" || hote === "127.0.0.1") {
    return "commandes-exemple.json";
  }
  return API_URL + "/" + lireParametre("equipe") + "/" + lireParametre("env") +
    "/atelier/commandes?boutique=" + encodeURIComponent(lireParametre("boutique"));
}

// Ajoute un zero devant les nombres a un chiffre : 7 -> "07"
function deuxChiffres(n) {
  return n < 10 ? "0" + n : "" + n;
}

// Horloge en haut a droite
function mettreAJourHorloge() {
  var maintenant = new Date();
  document.getElementById("horloge").innerHTML =
    deuxChiffres(maintenant.getHours()) + ":" +
    deuxChiffres(maintenant.getMinutes()) + ":" +
    deuxChiffres(maintenant.getSeconds());
}

// Heure de retrait dans le fuseau de la boutique : "8 h 30"
function formaterHeure(instant, fuseau) {
  var texte;
  try {
    texte = new Date(instant).toLocaleTimeString("fr-FR",
      { timeZone: fuseau, hour: "2-digit", minute: "2-digit" });
  } catch (e) {
    texte = new Date(instant).toLocaleTimeString("fr-FR",
      { timeZone: "UTC", hour: "2-digit", minute: "2-digit" }) + " TGS";
  }
  return texte.replace(/^0/, "").replace(":", " h ");
}

// Remplace les caracteres speciaux HTML pour afficher un texte tel quel
function echapperTexte(texte) {
  return String(texte)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Construit le HTML d'une commande
function htmlCommande(commande, fuseau) {
  var html = '<div class="commande">';
  html += '<div class="numero">' + commande.numero;
  html += '<span class="heure">' + formaterHeure(commande.retrait, fuseau) + '</span></div>';
  html += '<ul>';
  for (var i = 0; i < commande.lignes.length; i++) {
    var ligne = commande.lignes[i];
    html += '<li><span class="quantite">' + ligne.quantite + ' x</span> ' + ligne.nom;
    if (ligne.personnalisable) {
      html += '<div class="message"><b>À écrire sur le gâteau :</b>' +
        (ligne.message ? echapperTexte(ligne.message) : '(pas de message)') + '</div>';
    }
    html += '</li>';
  }
  html += '</ul></div>';
  return html;
}

// Affiche toutes les commandes, un bloc par creneau de retrait
function afficherCommandes(donnees) {
  var boutique = donnees.boutique || {};
  var commandes = donnees.commandes || [];
  document.getElementById("titre").innerHTML = "Atelier — " + (boutique.nom || lireParametre("boutique"));

  // Tri par heure de retrait
  commandes.sort(function (a, b) {
    return a.retrait < b.retrait ? -1 : (a.retrait > b.retrait ? 1 : 0);
  });

  if (commandes.length === 0) {
    document.getElementById("commandes").innerHTML = '<div class="vide">Aucune commande à préparer.</div>';
    return;
  }

  var html = "";
  var creneauEnCours = "";
  for (var i = 0; i < commandes.length; i++) {
    if (commandes[i].retrait !== creneauEnCours) {
      if (creneauEnCours !== "") {
        html += '</div>';
      }
      creneauEnCours = commandes[i].retrait;
      html += '<div class="creneau"><h2>Retrait ' + formaterHeure(creneauEnCours, boutique.fuseau) + '</h2>';
    }
    html += htmlCommande(commandes[i], boutique.fuseau);
  }
  html += '</div>';
  document.getElementById("commandes").innerHTML = html;
}

// Va chercher les commandes et les affiche
function chargerCommandes() {
  var etat = document.getElementById("etat");
  var requete = new XMLHttpRequest();
  requete.open("GET", adresseDesCommandes());
  requete.onload = function () {
    if (requete.status === 200) {
      afficherCommandes(JSON.parse(requete.responseText));
      etat.className = "";
      etat.innerHTML = "Mis à jour à " + document.getElementById("horloge").innerHTML;
    } else {
      etat.className = "erreur";
      etat.innerHTML = "Impossible de charger les commandes (erreur " + requete.status + ").";
    }
  };
  requete.onerror = function () {
    etat.className = "erreur";
    etat.innerHTML = "Pas de connexion avec le serveur. Nouvel essai dans 30 secondes.";
  };
  requete.send();
}

// Demarrage
mettreAJourHorloge();
setInterval(mettreAJourHorloge, 1000);
chargerCommandes();
setInterval(chargerCommandes, DELAI_RAFRAICHISSEMENT);
