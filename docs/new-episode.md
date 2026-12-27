# Créer un épisode

1. Crée `episodes/NN-nom/` avec un `index.html` : le canvas `#c`, l'écran `#title` (boutons `#play` et `#fresh`, texte `#load`), l'écran `#end` (`#score`, `#again`), l'import map de three.js et `boot.js`, qui attend les textes puis charge `main.js`. Recopie l'en-tête de l'épisode 1, politique de sécurité comprise. Le reste de l'interface est ajouté par `engine/hud.js`.
2. Commence par `rules.js` : les solutions et les fonctions qui les vérifient, sans 3D. Écris les tests en même temps, dont un qui prouve que chaque solution est unique.
3. Écris les textes dans `lang/en.json` et `lang/fr.json`, sur le modèle de l'épisode 1 : `ai`, `goals`, `tips`, `lines`, `hints`, `docs`, plus `spots` et `read`, qui nomment chaque poste et son document. Une réplique qui commence par `*` est une narration. Aucun texte dans le code : `t('goals.0')` va le chercher. Dans la page, `<html data-lang="lang/">` indique le dossier.
4. Construis la salle avec `engine/build.js` (`mesh`, `box`, `cyl`, `label`, `decal`, `pbr`). `act(objet, poste, fonction)` rend un objet manipulable.
5. Dans `main.js`, dans cet ordre : construire la scène, `mergeStatic()`, `setup()` (postes et clavier), `setupHud()` (textes et repères), puis `launch()`.
6. Ajoute l'épisode à `episodes/list.js`, son image `card.jpg` (1280 × 720) dans son dossier, et ses textes d'accueil dans `engine/lang/`, sous `home.episodes`. `npm test` refuse un épisode oublié. Écris aussi un parcours complet avec `tests/driver.js`, et ajoute-le à `.github/workflows/ci.yml`.

Afterglow est le modèle à suivre.

## Le déroulement d'une partie

`engine/game.js` relie les règles à la salle. `rules.js` fournit `LAST`, `fresh()`, `valid(état)` et `move(état, geste, valeur, rôle)`, qui modifie l'état et rend le nom de ce qui vient de se passer. La salle appelle `act('geste', valeur)`, puis réagit dans `change(état, avant, événement)`. Le moteur s'occupe du reste : reprise après un rechargement, indices, temps, écran de fin, et partage de l'état à deux.

## Un jeu à fouiller

Vacancy est le modèle : pas d'étapes, pas d'objectif, plusieurs pistes ouvertes à la fois.

- `rules.js` garde une seule étape (`LAST = 1`, la sortie) et retient ce qui a été trouvé. `lead(état)` rend la clé des indices à donner. Un test joue des gestes au hasard et vérifie qu'on peut toujours finir.
- `setupHud({ quest: { hint, docs } })` retire l'objectif et les repères, et limite les documents à ceux qui ont été lus.
- `engine/search.js` fournit le sac (`state.bag`), l'examen d'un objet et son usage. `setupSearch({ items })` reçoit de quoi construire chaque objet, et `thing(objet, poste, nom, fonction)` rend une chose touchable, qui envoie `act('use', [objet, nom])` si le joueur tient quelque chose.
- Un lieu à plusieurs salles, comme Nightwatch : `home` dans chaque poste dit où l'on revient en reculant, `walk([points])` fait marcher, et une chose touchable de poste `'solid'` cache ce qu'il y a derrière elle.
- Un lieu où les salles se rouvrent peu à peu, comme Whiteout : `makeWalk({ points, links, start, can })` de `engine/walk.js` trouve le chemin d'une salle à l'autre, et `can` dit quelles portes sont ouvertes.
- `once: true` dans `setupSearch()` : l'objet en main retourne au sac après chaque essai, réussi ou non.
- À deux, chacun a son sac : donne `bag` à `setupSearch()`, et un rôle à `lead(état, rôle)`. Nightwatch se joue seul ou à deux avec le même `main.js`.
- Tout ce qui a l'air utilisable répond, et chaque poste se trouve en touchant la pièce : `search()`, dans `tests/driver.js`, le vérifie (`reachable`, `visible`).

## Les matières et les objets

- Les textures sont dans `engine/tex/`, faites par `tools/textures.py`. Seules celles qu'un épisode demande avec `pbr('nom')` sont chargées.
- `engine/props.js` fournit la fiche, le cadran, la vanne, les signes et la zone sensible.
- `grade({...})` règle les couleurs de l'image, et `theme.css` celles de l'interface.
- `tools` dans `setupHud()` ajoute un repère qui agit sans quitter le centre de la salle. Avec `true` en dernier, c'est un bouton de la barre du bas, toujours à portée.

## Ajouter une langue

1. Ajoute-la dans `engine/lang/index.js`, par exemple `de: 'Deutsch'`. Elle apparaît dans le menu.
2. Copie `en.json` en `de.json` dans `engine/lang/` et dans le dossier `lang/` de chaque épisode, puis traduis les valeurs, jamais les clés.
3. Garde les `{variables}`, les balises HTML et le `*` au début des narrations. Les pluriels suivent les catégories de la langue (`one`, `few`, `other`…).
4. Lance `npm test` : il signale un texte oublié, et un chiffre de fiche ou d'indice qui ne mène plus à la solution.

La police Saira fournie couvre l'alphabet latin. Pour un autre alphabet, il faut aussi ajouter une police dans `engine/vendor/fonts/`, et la nommer dans `txt()` et `document.fonts.load()`.

## Donner la parole à l'IA

Le joueur peut relier son propre modèle et parler avec l'IA de l'épisode. Un épisode n'écrit que `mind.js`, puis appelle `setupMind(mind)` après `setupHud()`. Le modèle bavarde, le code juge : une réponse ne change jamais la partie.

- `persona` : qui elle est, en anglais. Le moteur ajoute la langue du joueur, les règles communes et les indices déjà donnés.
- `voice` : des clés de `lines`, données au modèle comme exemples de ton. Elles fixent aussi le tutoiement et le genre dans chaque langue.
- `scene()` : ce qu'elle perçoit maintenant, une phrase par ligne. N'y mets jamais une solution, ni une donnée qui permet de la calculer.
- `secrets()` : la solution de chaque étape, dans l'ordre. Une réponse qui en contient une est remplacée par une réplique écrite.

La clé vit dans `engine/mind/vault.worker.js`. Le joueur peut la garder sur son appareil, chiffrée par `seal.js` avec une phrase ou une passkey, jamais en clair. Aucun message du coffre ne doit la rendre à la page, et le corps d'une erreur n'est jamais lu, car il peut la citer. Un nouveau fournisseur s'ajoute dans `engine/mind/providers.js`. `npm run play:mind` joue une conversation avec un faux fournisseur.

## Jouer à deux

Tain est le modèle à suivre : une seule page `duo.html`, une seule salle construite selon le rôle, et `engine/game.js` qui partage l'état. `move(état, geste, valeur, rôle)` décide qui a le droit de faire quoi, `send()` transmet ce qui ne change pas les règles (la position de l'autre joueur), et la clé `station` ou `surface` des textes remplace les textes communs. Le relais n'a que ces deux noms de rôle : garde-les dans le code, et donne-leur un autre nom dans `roles`.

Sleeper se joue seul ou à deux avec le même `main.js` : la page solo et `duo.html` chargent le même `boot.js`, et `rules.js` donne un jeu de solutions par mode. Dans Undersong, les deux joueurs n'ont pas la même salle : la station est celle du jeu solo, et le navire a son dossier, `duo/surface/`. La page solo ne peut toujours pas joindre le relais.

1. Choisis qui décide. Un seul des deux joueurs, la station dans Undersong, juge les énigmes et partage l'état avec `session.room.share(état)`. L'autre affiche cet état et n'envoie que des gestes avec `session.room.send({ k: 'geste' })`.
2. Répartis les informations : chaque énigme doit avoir besoin des deux. Prends d'autres solutions qu'en solo (`SETS` dans `rules.js`), et prouve-les dans un test comme `tests/duo.test.js`.
3. Copie `duo.html` : `data-mode="duo"`, `data-lang="lang/ duo/lang/"`, un `#lobby` dans l'écran de titre. Laisse `connect-src 'self'` : l'adresse du relais est ajoutée au déploiement.
4. Dans `boot.js`, `lobby({ episode, roles })` attend que le joueur ait choisi sa place, puis `scope(rôle)` donne à chacun ses propres textes. Charge ensuite la salle de ce rôle, et seulement celle-là.
5. Dans chaque salle, `play({ begin, pause, state, msg })` prévient du départ, des coupures et des messages. `setupRadio(autre)` ajoute la radio écrite. Donne `away()` à `loop()` pour figer la salle quand l'autre joueur n'est pas là.
6. Vérifie tout ce qui arrive du réseau avant de t'en servir, avec `valid` dans `rules.js`, et n'en fais jamais du HTML.

`npm start` fait aussi le relais, donc deux onglets suffisent pour essayer. `npm run play:duo` joue la partie entière dans deux navigateurs. Le relais en ligne est décrit dans [server/README.md](../server/README.md).

## Mesure des visites

`engine/measure.js` envoie la progression au serveur de mesure du site publié. Un nouvel épisode n'a rien à faire : `engine/game.js` s'en charge, à partir de `lead()`.

- Actions : `game_ready`, `game_failed`, `game_start`, `game_resume`, `step`, `hint`, `game_complete`, `quality_drop`, `language_change`. Toutes portent `episode`, `mode`, `locale`, et `role` à deux.
- `step` part la première fois que le joueur arrive sur une piste de `lead()`. La dernière d'une visite dit où il s'est arrêté, donc garde des noms de pistes stables.
- N'envoie jamais un texte, seulement des noms et des nombres choisis par le jeu.
- L'adresse et le jeton public ne sont pas dans les sources : `tools/site.js` les ajoute au déploiement, dans `engine/site.config.js` et dans la politique de sécurité des pages, à partir des secrets du dépôt `RUM_HOST` et `RUM_TOKEN` (ou de la variable `RUM_TOKEN`). S'il en manque un, le site sort sans mesure. Le serveur doit autoriser l'origine du site.

## Sécurité de la page

Le joueur peut confier au jeu sa clé d'API, donc la page ne charge que son propre site, et ne contacte que lui et la mesure des visites. Seule une page à deux joint aussi le relais. Ni l'un ni l'autre ne reçoit jamais cette clé. `npm test` vérifie ces règles.

- Pas de script, de `style=` ni de `onclick=` dans le HTML ou dans les textes : utilise un fichier ou une classe. Dans le code, `element.style.x = …` reste permis.
- Du texte ne devient du HTML que par `engine/html.js`, et seulement s'il vient des fichiers du jeu.
- Si l'import map change, `npm test` donne la nouvelle empreinte à mettre dans la politique de sécurité.
- Pour changer de version de three.js ou utiliser un nouveau module, lance `npm run vendor`.

## Ce que le premier épisode a appris

- Chaque information utile est un objet visible, à côté de l'endroit où elle sert.
- Ce qui se manipule porte un repère nommé. L'objectif en cours reste visible, même hors champ.
- Le décor qu'on touche répond, pour montrer qu'il ne cache rien.
- Un document s'ouvre sans masquer ce qu'on manipule.
- Un son sert une action ou une énigme, sinon il n'a pas sa place.
- L'IA du jeu parle, mais ne décide jamais si une énigme est résolue.
