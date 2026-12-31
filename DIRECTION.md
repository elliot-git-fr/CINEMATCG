# Cinétype · Cahier de fabrication

Le nom provisoire associe cinéma et composition typographique. Chaque série décline un élément qui évoque une projection. Le fond neutre du studio laisse les différences de densité et de matière visibles.

## Trois signatures

1. **Projection**. Les trois contours ouverts dessinent un C et rappellent les faisceaux d’un projecteur. Le dessin reste identifiable à petite taille. Cette version est utilisée sur les maquettes.
2. **Photogrammes**. Quatre lamelles en décalage restituent la cadence de la pellicule. Bodoni Moda évoque un titre de générique.
3. **Obturateur**. Huit pales composent un monogramme circulaire. IBM Plex Mono rapproche la signature d’un marquage de laboratoire.

Archivo Variable porte les titres et les légendes. Les chiffres, références et numéros de série utilisent IBM Plex Mono. Le profil de Classics reprend les contrastes de pleins et déliés de Bodoni Moda.

## Construction du sachet

Le format expérimental 5/8 réserve environ 6 % de la hauteur à chaque soudure. Sur six colonnes, l’axe central relie le logotype, le motif, le nom de série et le repère inférieur. Le verso décale le bloc de lecture pour ménager le rabat. Le code à barres est un élément graphique sans valeur commerciale.

| Série | Encres | Motif |
| --- | --- | --- |
| Original | Carbone et ivoire | Une couronne de 48 pales entoure la chambre noire. |
| Science Fiction | Bleu nuit et argent froid | Les courbes d’un disque d’accrétion se dédoublent autour d’un vide central. |
| Horror | Noir bordeaux et rouge | Des rayures et des traits discontinus s’accumulent autour de l’iris. |
| Classics | Ivoire et champagne foncé | Le soleil, l’arche et le sol en perspective reprennent le foyer d’un cinéma Art déco. |
| Animation | Prune et lilas | Les positions successives d’une aile dessinent le vol d’un oiseau, comme sur une table lumineuse. |
| Cinéma français | Bleu argenté et encre cobalt | Un profil se répète en décalage sur un disque de lumière, en hommage aux affiches de la Nouvelle Vague. |

Le contour dentelé est construit dans `art/Booster.tsx`. Le tirage du recto et du verso vit dans `art/Print.tsx`. Pour rééditer les formes, modifier `scripts/motifs.tsx` et exécuter `npm run motifs`. Les SVG de sortie sont autonomes. Le changement de nom ne nécessite aucune régénération.

Les plaques `public/foil0.webp` à `foil5.webp` représentent les variations de lumière dues à la pente d’un film métallisé. Chaque plaque contient une variation de plis, des stries de compression et des lignes de pression en haut et en bas. Le gris moyen est neutre en mode lumière crue. Le grain est indépendant. Pour régénérer les plaques, utiliser Python avec NumPy et Pillow puis exécuter `python scripts/foil.py`. Ces outils sont facultatifs au lancement du studio.

## Cartes et finitions

`art/Card.tsx` conserve le rapport 63/88. Les quatre premières finitions partagent une scène du film cadrée autour du sujet et un titre typographique. Silver, Gold et Holo ont un liseré extérieur de 2 % de la largeur. La Holo ajoute un reflet irisé sur la scène. Le texte et le monogramme restent ivoire sur carbone. En Full Art, le visuel remplit la surface sans déformation avec un léger grain. Le cadrage rogne les marges selon les proportions du tirage. Les exceptions de placement et de contraste du monogramme et du numéro sont indexées par chemin TMDB dans fullArt. Contrôler les nouvelles affiches dans Film Data. Le numéro correspond à la position stable dans l’échantillon. Garder cet ordre lors du transfert.

Dans `art/materials.css`, .poster, .frame, .cardHead, .cardFoot, .grain, .diffraction, .holo et .glare permettent de régler les couches séparément. Les encres argent et or utilisent les variables --silver et --gold. Sur Holo, l’angle du dégradé suit les deux axes du pointeur. Le masque du liseré reste fixe et épouse les coins arrondis. La lumière simulée reste faible sur le papier mat. Les suppléments de densité du verso sont limités en miniature. La fiche numérique conserve le synopsis complet.

Sur les sachets et les cartes, la lumière reste sur les bords. Son déplacement horizontal est limité à 2,6 % de la couche de reflet et varie en sens inverse de l’inclinaison. Chaque sachet attend le décodage de ses images et le chargement des polices avant de devenir visible. Le mouvement dans `art/hover.ts` est calculé avec requestAnimationFrame et un lissage adapté au temps écoulé. La boucle s’arrête quand la position cible est atteinte. Le changement d’angle, l’ombre portée et le retournement sont indépendants du contenu imprimé. Aucun cycle d’animation permanent. Les effets respectent la préférence de réduction des mouvements.

## Limites de fabrication

Ces simulations RVB servent à valider la direction artistique. Les dimensions réelles des soudures, le fond perdu, les profils CMJN, les tons directs et les masques de vernissage devront être définis avec l’imprimeur avant fabrication. Ni le conditionnement ni les finitions ne fixent les règles du jeu.

## Ouverture par lots

Le sachet animé ouvre la simulation au clic, au toucher ou au clavier. Dans la simulation, la soudure se détache, la pochette descend et les cartes se déploient légèrement. Un dos provisoire au monogramme masque le prochain film jusqu’au retournement. La rotation prend 340 ms. Elle accélère sur la tranche sans palier à 90°. Le recto reste masqué pendant toute la première moitié. Après le retournement, un passage de lumière mat, argenté, doré, irisé ou radial distingue les cinq finitions. Le dos reste visible 720 ms pour Holo et 1 050 ms pour Full Art avant la rotation. Des ellipses irisées accompagnent la première et des anneaux champagne la seconde. La réduction des animations supprime cette attente et ces halos. Web Audio synthétise la déchirure de la soudure, le glissement du papier et les éclats cristallins des deux finitions rares dans `art/flipSound.ts`. La commande suivante attend la fin de la rotation. La préférence de réduction des mouvements conserve les mêmes étapes.

Les composants de présentation sont dans `art/Opening.tsx` et `art/opening.css`. Le tirage dans `data/draw.ts` utilise cinq films distincts sans remise. Les numéros 021 à 180 correspondent aux entrées supplémentaires de `data/opening.json`, extraites du même export TMDB Asaniczka que le catalogue principal. Chaque série possède 30 films exclusifs et cinq finitions par film. Original réunit les références du cinéma contemporain. Les cartes sont présentées par ordre de rareté croissante. La collection conserve chaque combinaison de film et de finition avec le nombre d’exemplaires. Une même finition peut apparaître plusieurs fois dans un booster.

## Navigation et manipulation

Le composant `Inspect` conserve le recto et le verso pendant la rotation à 180° de 580 ms. Le survol incline le support indépendamment de la rotation. La simulation d’ouverture garde son propre rythme. Dans le sélecteur de lot, un masque déplace le fond et le texte inversé ensemble pour préserver le contraste.

Au changement d’onglet, `usePageReady` attend la mesure de la grille, les polices et le décodage des visuels de la fenêtre. La navigation reste disponible. Au bout de 2,5 secondes, la page s’affiche même si un service tarde à répondre. La suite de l’album se charge au défilement.

## Attente et accueil

Le témoin de chargement reprend les trois tracés de `Mark`. Chaque tracé pivote autour du même centre avec 210 ms de décalage. Le C inversé marque une pause avant le mouvement retour. Le témoin se dévoile après 250 ms, et reste fixe si la réduction des animations est activée. L’icône du navigateur se trouve dans `app/icon.svg`.

À l’accueil, le cadre des vignettes reste fixe. Le motif se déplace légèrement selon la position du pointeur et la flèche accompagne le mouvement. Les cartes Full Art manquantes conservent leur silhouette sous un voile flou jusque dans la vue agrandie.

## Contrôle du mouvement et des affiches

La vue Identity → Loader reprend les tracés de Mark et les mêmes animations CSS que le chargement courant. Le contrôle Pause / Lecture suspend les trois tracés à leur position actuelle. L’aperçu est décoratif et la commande de lecture est accessible au clavier.

Dans Collection, la fiche reste sur le film choisi jusqu’à sa fermeture. Le zoom affiche la meilleure image déjà disponible pendant que l’original arrive. Les Full Art manquantes restent limitées à la vignette floutée.
