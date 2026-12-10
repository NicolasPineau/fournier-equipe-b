// Message personnalisé à écrire sur un gâteau ou une bûche.

export const LONGUEUR_MAX_MESSAGE = 200;

// Caractères de contrôle (retours à la ligne, tabulations, etc.).
const CONTROLE = /[\u0000-\u001F\u007F-\u009F]/;

/** Renvoie un message d'erreur, ou '' si le message est acceptable. */
export function erreurMessage(texte) {
  if (texte.length > LONGUEUR_MAX_MESSAGE) {
    return `Le message doit faire au plus ${LONGUEUR_MAX_MESSAGE} caractères.`;
  }
  if (CONTROLE.test(texte)) {
    return 'Le message ne doit contenir ni retour à la ligne ni caractère spécial invisible.';
  }
  return '';
}

/** Champ de saisie avec compteur de caractères restants. */
export function champMessage(id, valeur = '') {
  return `
    <div class="champ-message">
      <label class="form-label" for="${id}">Message à écrire sur le gâteau <span class="aide">(facultatif)</span></label>
      <input class="form-control" type="text" id="${id}" maxlength="${LONGUEUR_MAX_MESSAGE}" autocomplete="off" value="${valeur.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')}">
      <p class="compteur-message" id="${id}-compteur" aria-live="polite">${LONGUEUR_MAX_MESSAGE - valeur.length} caractères restants</p>
      <p class="message-formulaire" id="${id}-erreur" role="alert"></p>
    </div>`;
}

/** Met à jour le compteur et l'erreur d'un champ créé par champMessage. */
export function suivreChampMessage(champ) {
  const compteur = document.getElementById(`${champ.id}-compteur`);
  const erreur = document.getElementById(`${champ.id}-erreur`);
  const maj = () => {
    const reste = LONGUEUR_MAX_MESSAGE - champ.value.length;
    compteur.textContent = `${reste} caractère${Math.abs(reste) > 1 ? 's' : ''} restant${Math.abs(reste) > 1 ? 's' : ''}`;
    erreur.textContent = erreurMessage(champ.value);
  };
  champ.addEventListener('input', maj);
  maj();
}
