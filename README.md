# CinemaTCG-Studio

Laboratoire autonome de direction artistique, phase 01. Le nom de travail **Cinétype** est défini dans `art/tokens.ts`. Le projet ne dépend ni du dépôt Windows, ni d’une base de données, ni d’un hébergeur.

## Démarrer sur macOS ou Windows

Installer Node.js 22.13+ ou 24 LTS et Git. Dans le dossier du projet, exécuter les commandes suivantes.

```sh
npm ci
npm run dev
```

Ouvrir [/studio](http://localhost:3000/studio). Les polices et les textures sont locales. Les images des films nécessitent une connexion à image.tmdb.org. Le laboratoire reste navigable sans jeton.

Pour activer l’API officielle, copier `.env.example` dans `.env.local` avec l’éditeur, renseigner `TMDB_API_TOKEN` avec le jeton de lecture API TMDB sans le préfixe Bearer, puis redémarrer. Ne jamais utiliser un nom de variable commençant par NEXT_PUBLIC. Dans **Film Data**, vérifier la mention « API TMDB · fr-FR ». Les erreurs de configuration ou de film déclenchent un retour explicite aux données locales.

## Examiner les créations

- **Brand** présente les trois signatures, les couleurs, les caractères et les motifs. Les textures se comparent aussi dans **Materials**.
- **Boosters** montre les six séries. Utiliser Matière pour isoler le film métallisé. Les commandes sous chaque pièce permettent de la retourner ou de l’agrandir. Le sachet lui-même ne prend pas le focus. Utiliser la flèche pour retourner la pièce agrandie. Échap ferme la vue.
- **Cards** compare les cinq traitements du film choisi. En mode automatique, Full Art utilise la seconde affiche si elle existe. Sélectionner une affiche impose le même visuel aux cinq cartes. Le bouton de fiche ouvre **Film Data**, avec les liens externes et les images sources. Cliquer sur une image ouvre sa résolution originale.
- **Responsive** permet de comparer les formats de 140 à 550 pixels, limités par la largeur disponible. Le bouton bicolore change le fond. Le zoom, le retournement et les sélections restent accessibles sans survol.

## Transférer les composants

Copier `art/`, `data/` et le contenu de `public/` en conservant les chemins. Importer les polices et `art/materials.css` comme dans `app/layout.tsx`. Le composant `Inspect` est facultatif. En dehors du studio, fournir les styles de ses boutons et de son dialogue depuis `app/studio.css`. Dans un projet sans React, réutiliser directement les SVG, les textures WebP, les couleurs et les données JSON. Pour un hébergement dans un sous-dossier, adapter les chemins absolus des ressources.

La couche `server/tmdb.ts` reste exclusivement sur le serveur. Elle utilise fetch et la revalidation Next.js sur 24 h. La configuration détermine les résolutions de srcset. Chaque appel film inclut images, crédits et identifiants externes. La sélection couvre le français, l’anglais, la langue originale et les images sans langue. Une divergence d’identifiants empêche l’import de la fiche concernée.

## Vérifier

```sh
npm run build
npx playwright install chromium webkit
npm test
```

Les tests démarrent le serveur de production sur le port 3210 avec l’échantillon local. Sous Linux, les bibliothèques WebKit peuvent nécessiter `npx playwright install --with-deps webkit`. Les captures aux largeurs 390 et 1440 sont réécrites dans `captures/`. Les tests couvrent les six vues à 320, 375, 390, 430, 768, 1024, 1440, 1920 et 2560 pixels, les proportions, le défilement horizontal, des gestes tactiles, les versos et les 100 combinaisons. WebKit sous Linux donne une indication pour Safari. Une validation sur Mac et iPhone physiques reste utile. Le test du serveur simule TMDB. Une vérification authentifiée reste à effectuer avec un jeton valide.

## Reprendre avec Git

L’archive contient un dépôt Git local sur main. Après extraction, vérifier avec `git status`. Pour créer un dépôt privé depuis une machine dont GitHub CLI possède les droits, exécuter les commandes suivantes dans ce dossier.

```sh
gh auth login
gh repo create CinemaTCG-Studio --private --source=. --remote=origin --push
```

Sauter la connexion si le bon compte est déjà actif. Sur l’autre machine, cloner l’URL renvoyée, lancer `npm ci` et recréer le fichier local du jeton. Les secrets ne sont pas suivis dans Git.

## Sources et limites

L’échantillon de 20 films vient des exports de données TMDB [Asaniczka](https://www.kaggle.com/datasets/asaniczka/tmdb-movies-dataset-2023-930k-movies) et [Rounak Banik](https://www.kaggle.com/datasets/rounakbanik/the-movies-dataset). Les réalisateurs et les titres français de secours sont renseignés manuellement. La fiche de Dune: Part Two a été actualisée. Les synopsis de secours sont en anglais. Le jeu local référence 23 affiches et 20 fonds. Il propose des alternatives pour Dune: Part Two, The Godfather et Spirited Away. L’API donne accès aux autres variantes disponibles.

Les correspondances IMDb ont été recoupées avec les titres et les années du service de suggestions IMDb. Les requêtes directes automatisées sur les pages IMDb ont reçu HTTP 403. Les 20 routes de films TMDB ont répondu et les 20 URL Letterboxd par identifiant TMDB ont renvoyé une redirection HTTP 302 vers la fiche attendue. Le champ letterboxd conserve la destination observée pour contrôle. Les liens utilisés par le studio passent toujours par /tmdb/{id}/. Aucun contenu Letterboxd n’est collecté.

This product uses the TMDB API but is not endorsed or certified by TMDB.

Les affiches, fonds, marques et films appartiennent à leurs ayants droit. Le logo officiel figure dans Film Data. Les captures servent à la revue interne. Vérifier les [conditions TMDB](https://www.themoviedb.org/api-terms-of-use) et obtenir les licences nécessaires avant diffusion publique, impression ou exploitation commerciale. Aucune affiche n’est générée ou retouchée par IA.

Consulter aussi le [cahier de fabrication](DIRECTION.md), le [relevé des liens](LIENS.md) et la [planche des 100 rectos](captures/Planche-100.jpg).

## Simulation d’ouverture

Dans Boosters, sélectionner **Ouvrir** sous une série, puis **Ouvrir le booster**. Cliquer sur la carte ou utiliser le bouton suivant pour avancer. Échap ferme la simulation. Les cinq cartes restent consultables ensemble à la fin du tirage.

Pour le transfert, passer à `Opening` les propriétés `index` (série à partir de zéro), `films` et `config` (résultat de `catalogue()`). Le composant importe sa feuille de style. Conserver les variables de thème de `.studio` et les styles de base du dialogue. Les 16 références supplémentaires de `data/opening.json` fournissent les rectos réservés au simulateur. Les affiches nécessitent un accès réseau à TMDB. La composition des séries se règle dans `data/draw.ts`.
