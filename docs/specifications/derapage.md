# Virage serré avec dérapage, bras du pilote

Demande du joueur (14 décembre 2026) : « il manque encore le virage plus prononcé avec dérapage
et avec animation des bras et volant qui tourne encore plus », avec une seconde vidéo de gameplay
du jeu de 1991 cité comme référence de genre (version Amiga, 20 min 54 s).

**Portée.** Comme pour les analyses précédentes (`docs/research/vroom-gameplay-analysis.md`),
on reprend des **mécaniques** et des **durées**, pas des images. Virage GP reste un jeu original :
volant, gants, combinaison, cockpit, décors et effets sont ceux de la charte
(`docs/art-direction/charter.md`). Aucun dessin, sprite, écran ou texte de la vidéo n'est repris.
La vidéo n'est pas copiée dans le dépôt.

## 1. Ce que montre la seconde vidéo

| | |
|---|---|
| Fichier | `Vroom - Lankhor - Commodore Amiga - 1991 [2FWEdvQvJDk].mp4`, fourni dans le projet |
| Format | 256×144, 30 images/s, 1254 s ; jeu de 1:33 à la fin (trois sessions, plusieurs circuits) |
| Méthode | 10 images/s extraites ; zone du volant et des mains comparée à un cockpit de référence (points stables seulement) ; regroupement automatique des images en 12 familles, contrôlées à l'œil ; planches |
| Limites | très basse définition : seules les grandes formes se lisent ; les commandes ne sont pas visibles ; vitesse illisible |

Constats, qui **confirment** l'étude de l'enregistrement de 576×360 (`held-steering.md` de la
PR #6, § 2) sans rien y ajouter de décisif :

- **Les mêmes positions des mains** : centre, deux crans de chaque côté, et un troisième où un
  bras passe **par-dessus** le volant. Ce troisième cran occupe environ **5 %** du temps de
  conduite ; 66 épisodes de plus de 0,3 s, **0,7 s en médiane** (0,3 à 2,5 s). À la précision
  du regroupement automatique près.
- Il apparaît dans les virages les plus serrés, après les deux premiers crans, jamais d'emblée.
- **Dérapage** : rien de net. La vue tourne plus vite que la route dans certains virages serrés,
  mais à cette définition on ne peut pas séparer une glissade d'un simple virage serré. L'horizon
  s'incline par moments (jusqu'à une dizaine de degrés) sans lien mesurable avec la position des
  mains : c'est le relief des circuits, pas un roulis de la voiture.
- **Accidents** : les épisodes repérés (par exemple vers 2:20 : contact, la vue se lève, la
  voiture retombe de travers et repart) sont du type déjà étudié et déjà mis en œuvre (lots 1 à
  5 : contacts, décollages, atterrissages, accidents violents, panneaux). **Rien n'a été changé
  aux accidents** dans ce lot. Les passages où le cockpit disparaît sont des tunnels.

Ce que la vidéo n'établit pas : que le troisième cran fasse tourner davantage la voiture, ni
qu'il s'accompagne d'une glissade. Le dérapage mis en œuvre ici est donc une **demande du
joueur**, pas une mesure.

## 2. Ce qui est fait

### 2.1 Conduite : le braquage tenu, réglage par défaut

C'est la variante **B3** du prototype de la PR #6 (`docs/specifications/held-steering.md` de cette
PR, § 5), reprise **telle quelle** (mêmes douze réglages, même code), et désormais :

- **par défaut pour les voitures des joueurs** dans toutes les courses lancées depuis les menus
  (arcade, championnat, entraînement, turbo, deux joueurs) ;
- au choix dans **Options → Direction** : **Dérapage** (défaut) ou **Classique** (la direction
  validée d'avant, inchangée) ; enregistré avec les autres réglages ;
- jamais pour les voitures de l'ordinateur, ni pour la voiture d'un joueur quand l'ordinateur la
  conduit (voie des stands, après l'arrivée) ;
- une option de lancement prime sur le menu : `index.html#steering=a` (classique), `b1`, `b2`,
  `b3`, avec des réglages à la main (`#steering=b3&phase2Delay=0.5`).

Les courses créées sans rien préciser (tests, bancs, rejeux, scripts) gardent la direction
validée : les références E1 à E5 et les empreintes de course ne bougent pas.

Déroulement, touche tenue à fond (profil arcade) :

| Temps | Ce qui se passe |
|---|---|
| 0 à 0,225 s | **exactement la direction validée** (au bit près) : butée atteinte, volant à 54° |
| 0,52 s | début de la phase 2 : les roues braquent davantage, le volant continue de tourner |
| ≈ 0,8 s, ≈ 0,9 s | traces de pneus, puis fumée |
| 1,3 à 1,8 s | phase 2 complète (plus tôt dans un virage trop serré pour la vitesse) ; bras croisé |
| 2,4 à 3,8 s si l'on insiste | tête-à-queue (glissade au-delà de 17°) |

Mesures (simulation, PR #6 § 6.3, refaites sur cette branche : `work/benchmarks/held-steering.json`, identiques à celles de la PR #6 jusqu'au tête-à-queue ; après, la phase 2 est désormais remise à zéro, correction de la relecture) : à 200 km/h, touche
tenue 4 s, le rayon le plus serré passe de 73 m (classique) à **29 m**, la vitesse tombe, la
glissade atteint 17° et la voiture part en tête-à-queue à 3,8 s. Virage de 100 m pris à sa vitesse limite (193 km/h), touche tenue 3 s :
`work/renders/drift-arms/telemetry-b3.json` — phase 2 à 0,52 s, traces 0,77 s, fumée 0,93 s,
phase 2 complète 1,33 s, 194 → 54 km/h, glissade jusqu'à 14,5°, sortie à l'intérieur à 2,8 s et
tête-à-queue à 3,25 s. Il faut donc relâcher à temps.

**Tête-à-queue du dérapage** : ce n'est pas un accident. Il ne déclenche ni le « BOUM », ni le
nuage de fumée, ni le son de crash (évènement `spinout` au lieu de `crash`) ; les pneus ont déjà
crissé et fumé.

### 2.2 Volant et bras

Le volant était un seul dessin, gants et avant-bras peints dessus, tourné d'un bloc : au-delà
de 54° les avant-bras sortaient du cockpit par le côté. Désormais
(`src/rendering/compositing/driver-arms.js`) :

- le volant est dessiné **seul** ;
- chaque bras est assemblé : le **gant** reste serré sur la jante et tourne avec elle ; le
  **coude** reste près du corps (il suit un cinquième du mouvement, 0,3 rad au plus) ; l'**avant-bras**
  est tendu entre les deux ;
- la main **extérieure** au virage monte et passe par-dessus : son bras est dessiné en dernier et
  croise devant la jante et le moyeu ; la main **intérieure** suit la jante jusqu'à 54° puis la
  laisse glisser dans sa paume (elle ne finit pas sous le volant, avant-bras replié) ;
- volant droit : **le dessin d'avant**, à un point près (même poignets, mêmes coudes, manche à
  sa longueur peinte) ;
- **jusqu'à 54° rien ne change** dans l'angle du volant ; au-delà, en phase 2 seulement, le volant
  tourne de 1,05 rad par unité de braquage ajouté, **126° au plus** (bras croisé) ; il ne tourne
  jamais plus loin sans que la simulation braque davantage ;
- roues avant : le dessin de la direction validée jusqu'à la butée, puis vers le dernier dessin
  en phase 2 ;
- en tête-à-queue, le pilote lâche le volant (comme avant) ; en vol, épave ou remise en piste, le
  volant montre la position réelle de la direction.

Les bras articulés s'appliquent aussi en direction classique (c'est un dessin, sans effet sur la
conduite) : on y voit les mains tenir la jante et les coudes rester en place jusqu'à 54°.

## 3. Contrôles

| | |
|---|---|
| `npm test` | 150 / 150 : les 133 de la PR #8, les 12 du prototype repris (adaptés), 2 nouveaux sur les bras, 3 sur le réglage, la voie des stands et le tête-à-queue |
| Positions du volant et des bras | `node work/scripts/arm-poses.mjs` → `work/renders/drift-arms/arm-poses.jpg` |
| Virage tenu, classique et dérapage | `node work/scripts/steering-sequences.mjs bend4 --variants a,b3 --out work/renders/drift-arms` → `clips/bend4-a.mp4`, `clips/bend4-b3.mp4` |
| Banc de direction (à jouer) | `index.html#steerlab=b3` : touches 1 à 4 pour A, B1, B2, B3 ; 5 démonstration ; Entrée repartir |
| Relecture indépendante | un défaut moyen (volant figé sur l'ancien braquage en vol, épave, remise en piste) et trois mineurs (tête-à-queue compté comme un accident, roues avant moins braquées qu'avant en phase 1, information de débogage fausse) : tous corrigés, avec test |

## 4. À juger par le joueur

Rien de ceci n'est déclaré validé : le rendu et la sensation se jugent à l'écran.

- Le **dérapage par défaut** change la conduite validée **seulement si l'on tient la touche plus
  d'une demi-seconde** ; sinon c'est la même direction. Si ce n'est pas souhaité, le réglage
  Classique la rend telle quelle, et le défaut peut être inversé.
- Réglages faciles à changer sans toucher au code, si la glissade est trop forte, trop lente ou
  le tête-à-queue trop facile : `phase2Delay` (début), `phase2Rate` (montée), `driftGain`
  (glissade), `spinAngle` (seuil du tête-à-queue) — à essayer avec `#steering=b3&spinAngle=0.4`
  par exemple.
- Le profil compétition et le turbo ont déjà un surbraquage propre ; B3 s'y ajoute sans réglage
  dédié (limite connue du prototype).
