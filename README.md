# CinemaTCG-Studio

Laboratoire autonome de direction artistique, phase 01. Le nom de travail **Cinétype** est défini dans `art/tokens.ts`. Le serveur Node utilise SQLite pour les comptes et les collections. Aucun service de base de données externe n’est nécessaire.

## Soutien du projet

Dans Profil → Compte, le bloc Buy Me a Coffee reste en attente tant que `NEXT_PUBLIC_COFFEE_HANDLE` est vide. Avant la compilation, définir cet identifiant public dans `.env.local` pour activer le lien vers la page officielle du créateur. Les paiements sont gérés par Buy Me a Coffee.

## Démarrer sur macOS ou Windows

Installer Node.js 24 LTS et Git. Dans le dossier du projet, exécuter les commandes suivantes.

```sh
npm ci
npm run dev
```

Ouvrir [/studio](http://localhost:3000/studio). Les polices et les textures sont locales. Les images des films nécessitent une connexion à image.tmdb.org. Le laboratoire reste navigable sans jeton.

Pour activer l’API officielle, copier `.env.example` dans `.env.local` avec l’éditeur, renseigner `TMDB_API_TOKEN` avec le jeton de lecture API TMDB sans le préfixe Bearer, puis redémarrer. Ne jamais utiliser un nom de variable commençant par NEXT_PUBLIC. Dans **Profil → Identity → Cards → Fiche du film**, vérifier la mention « API TMDB · fr-FR ». Les erreurs de configuration ou de film déclenchent un retour explicite aux données locales.

## Profil et collection

**Accueil** présente les films obtenus par booster. Plusieurs variantes du même film comptent pour un seul film dans cette progression. **Collection** affiche 1, 3, 6, 12 ou 24 cartes **par ligne**. La grille se prolonge au défilement dans les deux vues. La densité maximale est de 6 colonnes sous 650 pixels de largeur utile, de 12 sous 1000 pixels et de 24 à partir de 1000 pixels. Les filtres combinent film ou numéro, série, rareté et possession. Les doublons sont comptés par film et finition. Chaque booster ajoute cinq cartes dès la validation du lot, même si on ferme ensuite la scène.

En mode invité, la collection et les préférences restent dans le stockage local du navigateur. Les comptes ont une collection distincte sur le serveur. Dans **Profil**, choisir la langue de l’interface et le thème. Les noms imprimés des séries et les données de films conservent leur langue d’origine.

### Compte et récupération

- Utiliser un identifiant de 3 à 30 caractères et un mot de passe de 12 à 128 caractères. Conserver le code de secours dans un gestionnaire de mots de passe. Il est affiché une seule fois.
- Pour la double authentification, confirmer le mot de passe, scanner le QR code avec une application TOTP et valider un code à six chiffres. Chaque code ne sert qu’une fois. Attendre la prochaine période de 30 secondes si nécessaire.
- **Mot de passe oublié** demande le nom, le code de secours, le nouveau mot de passe et le code TOTP si activé. **Téléphone perdu** demande le mot de passe et le code de secours, puis désactive le deuxième facteur. Reconfigurer ensuite le nouveau téléphone. Ces opérations révoquent les sessions précédentes et émettent un nouveau code de secours. Aucun e-mail n’est envoyé. La perte simultanée du mot de passe et du deuxième facteur ne permet pas de récupération autonome.

### Données privées

Le dossier local `.cinetype/` est exclu de Git. Pour le déplacer, arrêter le serveur et transférer de manière sécurisée le dossier complet, avec la base et la clé qui chiffre les secrets TOTP, ou définir `CINETYPE_DATA_DIR` sur un répertoire privé persistant. Une copie de Git seule démarre une nouvelle base. Pour partager un compte entre ordinateurs, les deux appareils doivent accéder à la même instance du serveur. Garder la clé et les sauvegardes hors du dépôt et du dossier public.

Les mots de passe sont dérivés avec scrypt et un sel individuel. Le serveur stocke les empreintes des codes de secours et des jetons de session. Les cookies HttpOnly expirent après sept jours. Le serveur limite les tentatives de connexion. Cette version vise un seul serveur de développement. Avant déploiement public, prévoir HTTPS, stockage séparé des clés, quotas d’ouverture et revue de sécurité.

## Examiner les créations

**Profil → Identity** réunit Brand, Cards, Materials, Responsive et Loader. Le serveur vérifie la même session propriétaire et la même double authentification que pour Atelier et Pilotage.

- **Loader** présente le monogramme en boucle à grande échelle. Les trois tracés du C coulissent successivement sur des contours SVG imbriqués. Le bouton permet de suspendre et reprendre la lecture avec Entrée ou Espace. Si la réduction des animations est activée, la démonstration démarre en pause.

- **Brand** présente les trois signatures, les couleurs, les caractères et les motifs. Les textures se comparent aussi dans **Materials**.
- **Magasin → Boosters** montre les six séries. Le sélecteur Recto / Verso fait pivoter les six sachets ensemble. Les trois commandes permettent de retourner le sachet, de l’agrandir ou de consulter ses 30 films. La modale donne les taux par carte et les probabilités par film pour un booster complet. Utiliser la flèche pour retourner la pièce agrandie. Échap ferme la vue.
- **Magasin → Displays** présente six coffrets recto verso. Un coffret coûte 80 % du prix de dix boosters payants du même thème, soit 800, 880 ou 960 Frames. Il contient 50 cartes classiques et une variante Display parmi quatre propres au thème. Le tirage est uniforme parmi les exclusives manquantes, puis parmi les quatre. Les 24 exclusives sont absentes des boosters classiques et de la vente à l’unité. Un doublon Display se recycle pour 125 Frames. Les objectifs de collection restent calculés sur les 150 variantes classiques de chaque thème. Les gratuités ne sont jamais consommées lors de cet achat.
- **Magasin → Cartes** conserve le sélecteur Recto / Verso pour retourner toute la grille et regroupe les variantes manquantes par film. La recherche accepte un titre ou un numéro. Les filtres combinent booster et rareté. La fiche présente le prix et le solde après achat. Une Full Art conserve une couverture fermée jusqu’à la confirmation du paiement en Frames. Les images publiques restent accessibles. Dans Collection, le sac sur une variante manquante ouvre directement sa fiche sans achat automatique.
- Les prix sont définis dans `data/store.ts`. Standard coûte 50 Frames, Silver 125, Gold 250, Holo 500 et Full Art 1 000. Un achat ajoute un seul exemplaire, sans consommer d’ouverture gratuite ni avancer les objectifs de tirage. Le serveur vérifie la disponibilité, le prix et le solde dans la même transaction que l’ajout de la carte. En mode invité, les données restent sur le navigateur.
- **Profil → Informations** présente le fonctionnement du jeu et la démarche de création en français et en anglais.
- **Cards** compare les cinq traitements du film choisi. En mode automatique, Full Art utilise la seconde affiche si elle existe. Le choix de l’affiche concerne uniquement la Full Art. Les quatre autres finitions utilisent une scène du film et son titre composé en Archivo. Le bouton de fiche ouvre **Film Data**, avec les liens externes et les images sources. Cliquer sur une image ouvre sa résolution originale.
- **Responsive** permet de comparer les formats de 140 à 550 pixels, limités par la largeur disponible. Le thème se règle dans Profil. Le zoom, le retournement et les sélections restent accessibles sans survol.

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

La V6 avant ajout des comptes correspond au commit `9e07065` du [dépôt GitHub](https://github.com/elliot-git-fr/CINEMATCG). Pour reprendre une version, ouvrir son dossier, lancer `npm ci` et recréer le fichier local du jeton si nécessaire.

## Sources et limites

L’échantillon de 20 films vient des exports de données TMDB [Asaniczka](https://www.kaggle.com/datasets/asaniczka/tmdb-movies-dataset-2023-930k-movies) et [Rounak Banik](https://www.kaggle.com/datasets/rounakbanik/the-movies-dataset). Les réalisateurs et les titres français de secours sont renseignés manuellement. La fiche de Dune: Part Two a été actualisée. Les synopsis de secours sont en anglais. Le jeu local référence 23 affiches et 20 fonds. Il propose des alternatives pour Dune: Part Two, The Godfather et Spirited Away. L’API donne accès aux autres variantes disponibles.

Les correspondances IMDb ont été recoupées avec les titres et les années du service de suggestions IMDb. Les requêtes directes automatisées sur les pages IMDb ont reçu HTTP 403. Les 20 routes de films TMDB ont répondu et les 20 URL Letterboxd par identifiant TMDB ont renvoyé une redirection HTTP 302 vers la fiche attendue. Le champ letterboxd conserve la destination observée pour contrôle. Les liens utilisés par le studio passent toujours par /tmdb/{id}/. Aucun contenu Letterboxd n’est collecté.

This product uses the TMDB API but is not endorsed or certified by TMDB.

Les affiches, fonds, marques et films appartiennent à leurs ayants droit. Le logo officiel figure dans Film Data. Les captures servent à la revue interne. Vérifier les [conditions TMDB](https://www.themoviedb.org/api-terms-of-use) et obtenir les licences nécessaires avant diffusion publique, impression ou exploitation commerciale. Aucune affiche n’est générée ou retouchée par IA.

Consulter aussi le [cahier de fabrication](DIRECTION.md), le [relevé des liens](LIENS.md) et la [planche des 100 rectos](captures/Planche-100.jpg).

## Économie de démonstration

Le portefeuille démarre à 840 Frames. Pour tester de grands lots, définir `CINETYPE_TEST_FRAMES=1` dans `.env.local` et relancer le studio. Ce mode ajoute une seule fois 500 000 Frames au portefeuille invité du navigateur. Les comptes enregistrés conservent leur solde. Chaque jour à minuit UTC, les gratuités reviennent à trois, sans cumul. Les six thèmes partagent ces gratuités. Un lot consomme les gratuités avant de débiter les Frames. Les comptes utilisent une transaction SQLite pour le solde et les cartes. Le mode invité stocke les deux dans `ct.game` sur ce navigateur et reprend l’ancien inventaire `ct.guest` à la première utilisation. La monnaie est virtuelle et les données invité restent modifiables localement.

| Finition | Par carte | Au moins une dans 5 cartes | Frames par double |
| --- | ---: | ---: | ---: |
| Standard | 65 % | 99,47 % | 3 |
| Silver | 23 % | 72,93 % | 8 |
| Gold | 8 % | 34,09 % | 20 |
| Holo | 3 % | 14,13 % | 50 |
| Full Art | 1 % | 4,90 % | 100 |

La chance d’obtenir au moins une carte d’une rareté donnée est `1 − (1 − p)⁵`. Un booster composé uniquement de doubles rapporte en moyenne 39,45 Frames avant toute sélection de rareté. Dans Collection, le recyclage convertit les exemplaires excédentaires des raretés cochées et garde une carte par variante.

Les offres de `data/economy.ts` précisent le prix, les taux et l’accès aux gratuités. Original, Classics et Cinéma français coûtent 100 Frames, Horror et Animation 110, Science Fiction 120. Ces prix permettent de tester plusieurs tarifs à probabilités égales. Les impressions rares sont attribuées en premier pour réserver les films compatibles, puis les cartes sont révélées dans l’ordre inverse. Les cinq films sont distincts.

Dans `data/draw.ts`, `ceilings` permet de limiter un film aux finitions allant de Standard à un plafond inclus (0 à 4). La somme des taux d’une offre doit valoir 100. Prévoir au moins cinq films éligibles par rareté active pour permettre cinq tirages indépendants sans répéter un film. La modale calcule ses taux sur les compositions possibles en tenant compte des films déjà attribués. Un plafond ne change pas la probabilité globale d’une rareté.

### Probabilités par film

Pour chaque finition, le tirage attribue un poids de 1 au film rare de chaque thème et de 4 aux autres. Les films rares de cette version sont Pulp Fiction, Interstellar, The Shining, The Godfather, WALL·E et La Haine. Modifier la liste `featured` de `data/draw.ts` pour changer cette sélection. La modale tient compte des tirages sans remise. Dans Original, un booster a environ 4,52 % de chances de contenir Pulp Fiction et 17,09 % de contenir Kill Bill Vol. 1, toutes finitions confondues.

## Mission

Les cinq objectifs du jour valent 10 Frames chacun. Visiter le studio, ouvrir un booster, tirer dix cartes, ouvrir deux thèmes différents et utiliser les trois gratuités débloquent ensemble un bonus de 50 Frames. Pour atteindre les 100 Frames sans dépenser de monnaie, répartir les trois gratuités entre au moins deux thèmes. Les lots sont pris en compte dès le tirage.

**Récupérer** crédite toutes les récompenses disponibles. Les objectifs quotidiens et les gains du jour non récupérés expirent à minuit UTC. Les paliers de collection restent disponibles jusqu’au retrait. Chaque thème rapporte 25, 50 puis 100 Frames à 10, 20 puis 30 films distincts, et 250 Frames pour toutes les variantes. Les doubles ne comptent jamais deux fois. Les comptes enregistrent progression et versements dans la même transaction SQLite. Les invités conservent leurs données dans le navigateur.

## Simulation d’ouverture

Dans Magasin → Boosters, activer le sachet animé au clic, au toucher ou au clavier, puis choisir 1, 5 ou 10 boosters. Cliquer sur le sachet ou sur le bouton d’ouverture lance le tirage du lot sélectionné. Révéler les cartes une à une au clic, au toucher ou avec la flèche droite. **Tout révéler** permet de passer au récapitulatif en cours de route. Le bouton du haut-parleur mémorise le réglage sonore sur ce navigateur. Échap ferme la simulation.

Le lot est tiré une seule fois. La collection reçoit 5, 25 ou 50 cartes. Un film ne peut apparaître qu’une fois dans un même booster. Les doublons sont possibles entre boosters. Le serveur valide la quantité et enregistre le lot entier dans une transaction SQLite.

Pour le transfert, passer à `Opening` les propriétés `trigger` (fonction recevant le gestionnaire d’ouverture et renvoyant le sachet interactif), `index` (série à partir de zéro), `films` et `config` (résultat de `catalogue()`). Le composant importe sa feuille de style. Conserver les variables de thème de `.studio` et les styles du dialogue et du sélecteur `.modes` de `app/studio.css`. Les 160 références supplémentaires de `data/opening.json` proviennent de l’export TMDB Asaniczka et complètent la collection et les tirages. Film Data et le laboratoire Identity conservent les 20 fiches enrichies. Les affiches en haute définition nécessitent un accès réseau à TMDB. La composition des séries se règle dans `data/series.json`.

## Vitrine et fiche film

**Profil → Ma vitrine → Personnaliser** permet de choisir jusqu’à trois variantes obtenues. L’accueil les affiche dans l’ordre de sélection. Cliquer sur un favori ouvre le zoom avec retournement et liens externes. Utiliser **Personnaliser** pour modifier la sélection. Les comptes enregistrent leur sélection dans SQLite après vérification de la propriété de chaque carte. La vitrine invitée reste sur le navigateur.

Dans **Collection**, les vues Booster et Cartes donnent accès aux liens Letterboxd, IMDb et TMDb. Retourner la carte pour lire le synopsis. **Profil → Identity → Cards** conserve la fiche technique des 20 films du laboratoire.

## Booster et variantes

Dans **Collection**, la vue Booster présente 180 films répartis par défaut entre les six boosters. Cliquer sur une vignette de l’accueil limite la vue à un booster. Le tri **Booster** classe les films par booster puis par numéro. Chaque segment de la jauge correspond à une finition, dans l’ordre Standard, Silver, Gold, Holo et Full Art. Les segments pleins signalent les finitions acquises. Cliquer sur un film ouvre la liste complète de ses cinq variantes, y compris les manquantes. Une pastille près de la finition indique le nombre d’exemplaires possédés. Fermer la fenêtre pour sélectionner un autre film dans la grille. La vue **Cartes** présente les variantes côte à côte, par film et dans l’ordre des finitions. Pour les tris par date d’obtention, quantité ou rareté, la variante la mieux classée parmi celles qui correspondent aux filtres détermine la position du film. Les cartes manquantes restent grisées, même au survol et en grand format. Les cartes obtenues apparaissent en couleur. Les captures de la collection utilisent un inventaire de démonstration.

### Vignettes et voile Full Art

Les 180 scènes TMDB de `data/scenes.json` sont associées aux identifiants des films. Le champ `focus` règle la position horizontale du recadrage en pourcentage. Après une modification, lancer `node scripts/scenes.mjs` avec curl et sharp pour récupérer les images manquantes dans `public/details/` et reconstruire la planche `public/scenes.webp`. La commande génère aussi les aperçus WebP de 56 × 70 pixels dans `data/proofs.json`. Les Holo les affichent sous les images progressives, même si les requêtes sont bloquées. Conserver ces fichiers avec le manifeste et les images détaillées.

La planche locale `public/album.webp` rassemble les 183 visuels du catalogue de démonstration. `data/previews.json` associe chaque chemin TMDB à une case de 112 × 168 pixels. Transférer les deux fichiers ensemble. Les grilles à 6, 12 et 24 colonnes les utilisent directement. À 1 ou 3 colonnes, l’aperçu reste en place pendant le chargement de l’affiche détaillée. Un visuel absent de la planche utilise le chargement TMDB habituel.

Le dossier `public/details/` contient 183 affiches WebP de 780 pixels de large pour le catalogue fourni. Chaque fichier porte le nom de l’affiche TMDB et peut être mis en cache pendant sept jours. Le navigateur prépare uniquement le visuel ciblé au survol prolongé, au toucher ou au focus, sauf si le navigateur signale une connexion 2G ou une préférence d’économie de données. À l’ouverture de la fiche, les visuels détaillés sont prioritaires. Le zoom demande aussi l’original à TMDB. La vignette puis la version locale restent affichées jusqu’au décodage de la couche suivante. Si le réseau est indisponible, la version locale reste en place.

Pour régénérer la planche et les fichiers détaillés après modification du catalogue, exécuter `node scripts/previews.mjs` puis `node scripts/details.mjs` depuis la racine avec curl et sharp disponibles. Cette opération facultative contacte le serveur d’images de TMDB. Respecter les conditions de diffusion indiquées plus haut.

Les Full Art manquantes gardent un voile flou dans la collection, y compris au zoom. Cette présentation conserve la surprise dans l’interface. Les fichiers de démonstration restent accessibles localement.

## Connexions externes

Le studio utilise le flux de code d’autorisation de chaque fournisseur. Les boutons s’activent individuellement lorsque les paramètres serveur correspondants existent. Aucune clé ne doit être placée dans le code client ou sur GitHub.

1. Copier les variables nécessaires de `.env.example` dans `.env.local`. Définir `CINETYPE_ORIGIN` avec l’origine exacte utilisée dans le navigateur, par exemple `https://studio.example.com`, sans chemin. Pour les essais locaux Google et Discord, utiliser une origine de boucle locale autorisée par le fournisseur, avec le bon port. Apple impose un domaine HTTPS vérifié.
2. Enregistrer chaque application avec son adresse de retour complète. Remplacer le domaine fictif du tableau par l’origine choisie. Ne pas ajouter de barre finale.
3. Renseigner les identifiants côté serveur et redémarrer Node. Tester chaque connexion puis vérifier la déconnexion et le retour à la même collection. Les tests automatisés simulent les services distants.

| Fournisseur | Application | Adresse de retour | Variables |
| --- | --- | --- | --- |
| [Google](https://console.cloud.google.com/auth/clients) | Client OAuth Web | `https://studio.example.com/api/auth/google/callback` | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` |
| [Apple](https://developer.apple.com/account/resources/identifiers/list/serviceId) | Services ID associé à Sign in with Apple | `https://studio.example.com/api/auth/apple/callback` | `APPLE_CLIENT_ID` (Services ID), `APPLE_CLIENT_SECRET` (JWT signé à renouveler avant expiration, jamais le fichier .p8) |
| [Discord](https://discord.com/developers/applications) | Application OAuth2, accès identify | `https://studio.example.com/api/auth/discord/callback` | `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET` |

L’origine doit diriger vers ce serveur avec un stockage persistant. Le retour Apple utilise un POST intersites HTTPS. Un proxy doit laisser passer ce POST et transmettre le nom d’hôte.

Chaque identité externe a sa propre collection. Le rapprochement se fait sur le fournisseur et son identifiant stable. Une même adresse e-mail ne fusionne pas deux comptes. Les sessions durent sept jours. La récupération et la double authentification des comptes externes se règlent chez le fournisseur. Les comptes locaux conservent leurs propres réglages. La capture de démonstration de The Truman Show utilise un inventaire de test isolé.

## Contacts et parrainage

Les comptes connectés disposent de **Profil → Contacts**. Une invitation par pseudo doit être acceptée. Chaque contact peut ensuite consulter le pseudo, la vitrine et les trois compteurs de collection de l’autre. Le serveur ne transmet ni portefeuille ni inventaire détaillé. Supprimer un contact coupe l’accès des deux côtés.

Pour un parrainage, le nouvel utilisateur saisit le pseudo du parrain dans le formulaire de création de compte par mot de passe. Le premier tirage réussi valide définitivement ce filleul. Les inscriptions externes ne comportent pas ce champ. Le parrainage ne crée aucun lien d’amitié automatique.

Dans **Mission**, les paliers cumulables de 1, 3 et 5 filleuls actifs rapportent respectivement 50, 100 et 250 Frames. Au troisième, la récupération crédite également **Duo · HS / 001**. Cette carte peut être consultée dans Collection et épinglée à la vitrine. Elle est exclue des boosters et des objectifs par thème. Les montants sont définis dans `data/contacts.ts`.

Les contacts et parrainages utilisent la même base SQLite que les comptes. Les joueurs doivent utiliser le même serveur. Les migrations sont additives et automatiques. La validation repose sur des comptes distincts et ne vérifie pas l’identité physique des joueurs.

## Notifications et crédit de test

La pastille Mission indique un gain à récupérer, y compris au renouvellement quotidien. Profil → Contacts affiche les invitations en attente, les invitations acceptées et les nouveaux parrainages. Les événements sont conservés dans SQLite jusqu’à leur lecture. Les invitations disparaissent à la réponse. Quand le studio est visible, la liste est actualisée toutes les 30 secondes et au retour au premier plan. Aucune permission de notification système n’est nécessaire.

Pour une dotation de test unique sur un compte existant, exécuter sur le serveur, depuis la racine du projet, en remplaçant le pseudo et en utilisant le même répertoire de données que l'application.

```sh
npm run credit -- pseudo 500000
```

La commande utilise la variable d’environnement du terminal `CINETYPE_DATA_DIR` ou, par défaut, le dossier local `.cinetype`. Le montant est un entier compris entre 1 et 1 000 000. Le registre `test_grants` empêche un second versement pour ce compte sur la même base. Aucune route HTTP ne permet de distribuer des crédits. Le mode de test invité est indépendant et peut rester désactivé.

## Atelier privé

L’Atelier est réservé à un seul compte par base SQLite. Après création du compte et activation de la double authentification, le responsable du serveur peut lui attribuer l’accès depuis le dossier du projet. Dans cet exemple, remplacer `mon_pseudo` par le nom du compte existant.

```sh
npm run atelier -- mon_pseudo
```

La commande doit utiliser le même `CINETYPE_DATA_DIR` que le serveur. Elle vérifie l’existence du compte et lie l’autorisation à son inscription actuelle au second facteur. Elle refuse de remplacer un autre propriétaire. Désactiver ou réinitialiser ce facteur suspend l’accès. Pour le rétablir, réactiver la double authentification, puis relancer la commande pour ce même compte. Actualiser le site après l’attribution. Chaque opération de lecture, de sauvegarde et de recherche vérifie la session sur le serveur. Aucun rôle ni compte personnel n’est fourni dans le dépôt.

### Préparer une édition

1. Dans **Profil → Atelier**, ouvrir une copie d’un des six boosters ou choisir **Nouveau booster**. Donner un nom au projet puis préciser l’ambiance du sachet dans **Direction artistique**.
2. Choisir et ordonner jusqu’à 30 films distincts. Les 180 films du catalogue sont intégrés. Pour rechercher au-delà du catalogue, définir le jeton de lecture TMDB dans `.env.local` avec `TMDB_API_TOKEN` puis redémarrer le serveur. Dans **Ajouter des films**, saisir le titre, sélectionner le bon film à partir de son affiche et de son année, puis confirmer avec **Ajouter**. Les fiches et les visuels sont récupérés automatiquement.
3. Sélectionner la carte à modifier. Les deux flèches échangent son image avec celle de la Full Art. **Lier Standard à Holo** applique les modifications aux quatre premières finitions actives. Décocher pour les traiter séparément. **Exclure** retire seulement la finition sélectionnée. Un film conserve au moins une finition.
4. Recadrer, choisir si le titre doit figurer sur les variantes encadrées, puis valider ou refuser les visuels. Les refus restent marqués dans la sélection de chaque finition. Les notes permettent de préciser ce qu’il faut chercher. Le projet est prêt pour la conception du sachet quand 30 films ont toutes leurs finitions actives validées.
5. Les modifications sont enregistrées dans la base du serveur. Attendre **Enregistré** avant de partir. Si une autre fenêtre a modifié la même version, exporter la copie en cours avant de recharger. **Exporter** fonctionne aussi en cours de travail. Le fichier JSON contient les films dans l’ordre, les identifiants, les chemins des images, les cadrages, les décisions et les consignes. Il ne contient pas les images elles-mêmes. **Importer** ouvre une nouvelle copie privée.

Transmettre ce JSON pour préparer l’identité graphique et l’intégration. Ni l’enregistrement ni l’export ne publient le booster. La mise en ligne reste une étape distincte, après revue de l’identité, des droits des images, des identifiants des cartes, des prix et des probabilités.

### Pilotage privé

**Profil → Pilotage** utilise la même habilitation que l’Atelier. Elle est liée au compte propriétaire et à sa configuration de double authentification sur cette instance. Une copie du code ou la création d’un compte homonyme sur une autre machine ne donne aucun droit. La base et sa clé restent hors de Git.

Les indicateurs comptent les exemplaires détenus par les comptes inscrits, y compris les comptes suspendus. Les doublons sont calculés par compte et par variante. La carte exclusive figure dans les finitions et reste hors des boosters. Les collections invitées restent locales. Utiliser **Actualiser** pour relire les données.

Sélectionner un compte pour fermer toutes ses sessions ou suspendre ses connexions sans supprimer sa collection. La réactivation autorise une nouvelle connexion. Chaque intervention est confirmée, puis enregistrée côté serveur. Les douze plus récentes sont affichées. Ces opérations sont bloquées sur le propriétaire.

Au démarrage, le studio peut afficher le catalogue embarqué immédiatement. Si TMDB est configuré, le serveur actualise les fiches après la réponse et les utilise à la prochaine visite. La recherche de l’Atelier reste en direct.
