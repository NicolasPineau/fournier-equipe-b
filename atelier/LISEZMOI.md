# Écran atelier — Maison Fournier

Écran affiché sur la tablette de l'atelier de pâtisserie : les commandes à préparer, par créneau de retrait, avec le message à écrire sur les gâteaux.

## Lancer l'écran en local

Il faut Node.js. Dans ce dossier (`atelier/`) :

```
npx serve .
```

Puis ouvrez dans votre navigateur l'adresse affichée (en général <http://localhost:3000>).

En local, l'écran ne contacte aucun serveur : il lit le fichier `commandes-exemple.json` placé à côté de lui.

## En production

L'écran appelle l'API de Maison Fournier. L'équipe, l'environnement et la boutique se passent dans l'adresse de la page :

```
index.html?equipe=b&env=prod&boutique=lyon-croix-rousse
```

La liste se met à jour toute seule toutes les 30 secondes.

## Fichiers

- `index.html` : la page
- `atelier.js` : le chargement et l'affichage des commandes
- `atelier.css` : la mise en forme
- `commandes-exemple.json` : des commandes d'exemple (boutique Lyon · Croix-Rousse, 23/12/2187)
