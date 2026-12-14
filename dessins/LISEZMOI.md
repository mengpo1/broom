# Dessins : remplacer un élément du jeu par une image

Ce dossier reçoit les images dessinées à la main (PNG, JPEG ou WebP) qui remplacent, une par une, les dessins que le jeu fait par code. Tant qu'il ne contient aucune image, le jeu est exactement le même qu'avant.

## Remplacer une image

1. Prenez le PNG exporté de l'élément (dossier `elements-graphiques/brut/` du projet) : il a le **nom** et les **proportions** attendus.
2. Redessinez-le en gardant le même nom de fichier et les mêmes proportions (largeur / hauteur). Le fond doit rester transparent.
3. Déposez-le ici, dans le sous-dossier de votre choix (`cockpit/`, `decors/`…) : seul le nom du fichier compte.
4. Reconstruisez le jeu : dans le Terminal, dans le dossier du jeu, `npm run build`. Le terminal liste les images intégrées.
5. Ouvrez `index.html` dans Chrome. Les images sont dans le fichier lui-même : il s'ouvre seul, comme avant.

Pour revenir au dessin par code, retirez l'image du dossier et reconstruisez.

## Résolution

Une image plus grande que l'export est gardée plus nette, jusqu’à **2 fois** la taille de l’export (au-delà, elle est réduite ; les plus grands éléments, comme l’avant du cockpit, sont limités à environ 1,5 fois par la taille des planches de la carte graphique). Dessinez par exemple à 2× et gardez exactement les mêmes proportions : l'image est étirée au cadre de l'élément.

## Règles particulières

- **Décors** : une image rangée dans un dossier qui porte le nom d'un thème (`alpine`, `coast`, `desert`…) ne sert que sur ce thème. Hors de ces dossiers, elle sert sur tous les thèmes. Comme dans l'export, `decors/alpine/tree.pine.0.png` ne change que les sapins des circuits alpins.
- **Cockpit, gant, manche, roues avant** : seul le côté gauche est dessiné, le jeu le retourne en miroir pour la droite. Le gant et la manche sont tournés par le jeu selon le braquage. Suffixe `.0` / `.1` : joueur 1 / joueur 2.
- **Voitures** : un calque par angle, `angle-NN-couleurs-fixes.png` (00 = de dos, 24 = de face, l'autre côté est le miroir) et `angle-NN-masque-livree.png` (les canaux rouge, vert et bleu reçoivent les trois couleurs de chaque équipe). Partez des fichiers de `voitures/calques-du-jeu/`. Une voiture sans masque garde ses propres couleurs pour toutes les équipes. Taille du calque : 1024 × 512, la voiture reste à la place et à l'échelle de l'export.
- **Panoramas** : `panorama-plan-0.png` (lointain) à `panorama-plan-2.png` (proche), 4096 × 768, dans un dossier au nom du thème.
- **Cockpit complet en une image** : `cockpit.full.0.png` (joueur 1) remplace tout le cockpit (carrosserie, roues, volant, mains), dessiné en entier (les deux côtés), aux proportions de l'image, bord bas au bas de l'écran. Les vitres des rétroviseurs doivent être transparentes. Le fichier `cockpit.full.0.json` placé à côté indique, en unités du cockpit, où sont les vitres (le reflet en direct s'y affiche), le compte-tours (l'aiguille du jeu y tourne) et la fenêtre du rapport. Dans ce mode, le volant et les mains restent fixes.
- **Lettrage** et **route / herbe / ciel** : pas remplaçables par ce moyen (le lettrage porte d'autres noms dans le jeu, la route et le ciel sont calculés par la carte graphique).

## Vérifier

Une image dont le nom ne correspond à aucun élément est signalée dans la console de Chrome (Affichage → Options pour les développeurs → Console) : « [dessins] aucun élément du jeu ne porte ces noms : … ».

Exemple de démonstration : `work/dev/dessins-demo/` (cockpit du joueur 1 en rayures roses et jaunes). Pour essayer un dossier sans toucher à celui-ci : `npm run build -- work/dev/dessins-demo demo.html`.
