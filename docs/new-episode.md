# Créer un épisode

1. Crée `episodes/NN-nom/` avec un `index.html` : le canvas `#c`, l'écran `#title` (boutons `#play` et `#fresh`, texte `#load`), l'écran `#end` (`#score`, `#again`), l'import map de three.js et `boot.js`, qui attend les textes puis charge `main.js`. Recopie l'en-tête de l'épisode 1, politique de sécurité comprise. Le reste de l'interface est ajouté par `engine/hud.js`.
2. Commence par `rules.js` : les solutions et les fonctions qui les vérifient, sans 3D. Écris les tests en même temps, dont un qui prouve que chaque solution est unique.
3. Écris les textes dans `lang/en.json` et `lang/fr.json`, sur le modèle de l'épisode 1 : `ai`, `goals`, `tips`, `lines`, `hints`, `docs`, plus `spots` et `read`, qui nomment chaque poste et son document. Une réplique qui commence par `*` est une narration. Aucun texte dans le code : `t('goals.0')` va le chercher. Dans la page, `<html data-lang="lang/">` indique le dossier.
4. Construis la salle avec `engine/build.js` (`mesh`, `box`, `cyl`, `label`, `decal`, `pbr`). `act(objet, poste, fonction)` rend un objet manipulable.
5. Dans `main.js`, dans cet ordre : construire la scène, `mergeStatic()`, `setup()` (postes et clavier), `setupHud()` (textes et repères), puis `loop()`.
6. Ajoute l'épisode à `index.html` à la racine et un parcours complet dans `tests/`.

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

## Sécurité de la page

Le joueur peut confier au jeu sa clé d'API, donc la page ne charge et ne contacte que son propre site. `npm test` vérifie ces règles.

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
