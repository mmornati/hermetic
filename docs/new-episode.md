# Créer un épisode

1. Crée `episodes/NN-nom/` avec un `index.html` : le canvas `#c`, l'écran `#title` (boutons `#play` et `#fresh`, texte `#load`), l'écran `#end` (`#score`, `#again`), l'import map de three.js et `main.js`. Le reste de l'interface est ajouté par `engine/hud.js`.
2. Commence par `rules.js` : les solutions et les fonctions qui les vérifient, sans 3D. Écris les tests en même temps, dont un qui prouve que chaque solution est unique.
3. Écris `story.js` : `AI`, `GOALS`, `TIPS`, `LINES`, `HINTS`, `DOCS`. Une réplique qui commence par `*` est une narration.
4. Construis la salle avec `engine/build.js` (`mesh`, `box`, `cyl`, `label`, `decal`, `pbr`). `act(objet, poste, fonction)` rend un objet manipulable.
5. Dans `main.js`, dans cet ordre : construire la scène, `mergeStatic()`, `setup()` (postes et clavier), `setupHud()` (textes et repères), puis `loop()`.
6. Ajoute l'épisode à `index.html` à la racine et un parcours complet dans `tests/`.

## Ce que le premier épisode a appris

- Chaque information utile est un objet visible, à côté de l'endroit où elle sert.
- Ce qui se manipule porte un repère nommé. L'objectif en cours reste visible, même hors champ.
- Le décor qu'on touche répond, pour montrer qu'il ne cache rien.
- Un document s'ouvre sans masquer ce qu'on manipule.
- Un son sert une action ou une énigme, sinon il n'a pas sa place.
- L'IA du jeu parle, mais ne décide jamais si une énigme est résolue.
