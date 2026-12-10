// Configuration du front Maison Fournier.
//
// L'équipe est fixée pour chaque dépôt. L'environnement se déduit de
// l'adresse du site : une copie servie sous /recette/ parle à l'espace
// de recette, toutes les autres à la production.

export const API_BASE = 'https://maison-fournier-api.ni-pineau.workers.dev';

export const EQUIPE = 'b';

export const ENV = /\/recette\//.test(window.location.pathname) ? 'recette' : 'prod';

export const API_URL = `${API_BASE}/${EQUIPE}/${ENV}`;
