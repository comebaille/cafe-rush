# Café Rush

Jeu de gestion de café conçu pour téléphone, jouable entièrement par taps et sans audio. La campagne suit sept journées de plus en plus intenses avec recettes à mémoriser, patience des clients, combos, objectifs, étoiles et améliorations persistantes.

## Jouer en local

```bash
npm test
python3 -m http.server 4173
```

Ouvrir ensuite `http://127.0.0.1:4173/`.

## Règles

1. Toucher une fiche client pour sélectionner sa commande.
2. Toucher les ingrédients dans l’ordre affiché.
3. Toucher **Servir** avant que la patience tombe à zéro.
4. Atteindre l’objectif du jour sans perdre les trois points de réputation.

Un service rapide maintient le combo et rapporte davantage. Entre les journées, les pièces gagnées améliorent la patience, les revenus ou la tolérance aux erreurs. Le mode détente ajoute du temps sans retirer l’accès à la campagne.

## Mobile et installation

Le projet est une PWA statique : manifeste, icônes, mode plein écran et cache hors connexion sont inclus.

- iOS / iPadOS : Safari → Partager → **Sur l’écran d’accueil**.
- Android : Chrome → menu → **Installer l’application** ou **Ajouter à l’écran d’accueil**.

## Structure

- `js/game.js` : boucle de service, clients, patience, score et résultat.
- `js/config.js` : campagne, recettes, ingrédients et améliorations.
- `js/ui.js` : écrans, HUD, tutoriel, boutique et accessibilité.
- `js/storage.js` : sauvegarde locale robuste.
- `sw.js` et `manifest.webmanifest` : installation et jeu hors connexion.

Les sources et licences des illustrations sont détaillées dans [CREDITS.md](./CREDITS.md).
