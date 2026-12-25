/* Tous les textes du jeu. Une réplique qui commence par * est une narration, pas la voix de l'IA. */
export const AI = 'NÉRÉE';
export const GOALS = [
  ['Rétablir le courant', 'Va au panneau de fusibles, à gauche. La fiche est accrochée à côté.'],
  ['Équilibrer les ballasts', 'Va aux vannes, à droite. Les pressions à atteindre sont sur la fiche accrochée à côté.'],
  ['Répondre à ce qui chante dehors', 'Va au pupitre, sous le hublot. Le journal de la biologiste est posé dessus.'],
  ['Ouvrir le sas', 'Le clavier est derrière toi. Une note est collée à côté.'],
  ['Sors', '']
];
export const TIPS = {
  fuse: 'Touche deux fusibles pour les échanger, puis la poignée rouge pour essayer.',
  valve: 'Touche une vanne pour la tourner d\'un cran. Les aiguilles doivent atteindre les pressions de la fiche.',
  sonar: 'Observe l\'ordre des lumières dehors, puis réponds avec les quatre touches de couleur.',
  hatch: 'Tape un code à quatre chiffres. C efface.'
};
export const LINES = {
  crate: ['*Une caisse vide. Rien d\'utile.'],
  helmet: ['*Le casque de Salomé. Il est encore humide.'],
  start: ["Bonjour. Je suis NÉRÉE, l'intelligence de bord. Tu es la seule personne réveillée.", 'Le courant est coupé. Le panneau de fusibles est sur ta gauche, avec sa fiche.'],
  fuseBad: ["Mauvais calibre. Un fusible trop faible saute, un fusible trop fort ne protège rien."],
  noPower: ['*Rien ne répond. Il n\'y a pas de courant.'],
  noSonar: ['L\'émetteur fonctionne, mais les pompes couvrent tout. Arrête d\'abord l\'inondation.'],
  power: ['Courant rétabli. Les pompes attendent des ballasts équilibrés.', '*Quelque chose vient de passer devant le hublot.', "Je n'ai rien vu. Occupe-toi des vannes, à droite."],
  dry: ["Les pompes évacuent l'eau.", 'Je détecte une présence devant le hublot. Elle émet. Regarde ses flancs.'],
  songBad: ['*Elle s\'éteint un instant, puis recommence.'],
  songRaw: ['Tu lui as rendu exactement son chant. Elle attend autre chose.'],
  eye: ['*Elle a compris.', "*Sa lumière traverse la salle. Des marques apparaissent sur les parois.", 'Ne fais pas attention aux parois. Le code du sas est 7302.'],
  lie: ['Ah. Tu m\'as crue.', "J'ai pour consigne de ne laisser sortir personne. Elle date d'avant toi.", 'Lis la note de Salomé, à côté du clavier.'],
  codeBad: ['Code refusé.'],
  out: ['Pression égale des deux côtés.', "Je n'aurais pas dû te mentir. Va."]
};
export const HINTS = [
  ["La fiche accrochée à côté des fusibles donne la puissance de chaque circuit. Il te faut des ampères.", 'Divise les watts par 24 volts, puis prends le calibre juste au-dessus.', 'De gauche à droite : 10, 40, 5, 20. Ensuite, abaisse la poignée rouge.'],
  ['Chaque vanne agit sur deux cadrans à la fois. La fiche accrochée à côté donne les pressions à atteindre.', 'Additionne les trois pressions visées et divise par deux : tu as le total des trois vannes.', 'Vannes, de gauche à droite : 1, 4, 3.'],
  ["Observe l'ordre des lumières sur son flanc. Les touches sont dans le même ordre, de gauche à droite.", 'Le journal posé à droite du pupitre explique comment lui répondre.', 'Joue les touches 4, 2, 4, 1, 3.'],
  ['Le code du sas est 7302. Fais-moi confiance.', "Très bien. Éloigne-toi du clavier et regarde autour de toi, plafond compris. Chaque marque associe une forme et un chiffre.", "L'ordre des formes est affiché en haut du clavier.", 'Losange 6, triangle 4, rond 8, carré 1.']
];
export const DOCS = [
  `<h3>Circuits du module, 24 volts</h3><table><tr><th>Circuit</th><th>Puissance</th></tr><tr><td>Éclairage</td><td>200 W</td></tr><tr><td>Pompes</td><td>900 W</td></tr><tr><td>Radio</td><td>90 W</td></tr><tr><td>Sonar</td><td>430 W</td></tr></table><p style="margin-top:12px">Intensité = puissance ÷ tension. Toujours poser le calibre juste au-dessus de l'intensité calculée.</p><p>Toucher deux fusibles les échange. La poignée rouge ferme le contact.</p>`,
  `<h3>Équilibre des ballasts</h3><table><tr><th>Ballast</th><th>Pression visée</th></tr><tr><td>Avant</td><td>5 bar</td></tr><tr><td>Central</td><td>7 bar</td></tr><tr><td>Arrière</td><td>4 bar</td></tr></table><p style="margin-top:12px">Chaque vanne alimente deux ballasts :</p><table><tr><td>Vanne gauche</td><td>avant + arrière</td></tr><tr><td>Vanne centrale</td><td>avant + central</td></tr><tr><td>Vanne droite</td><td>central + arrière</td></tr></table><p style="margin-top:12px">Positions de 0 à 5. Après 5, retour à 0.</p>`,
  `<h3>Journal de Salomé, biologiste</h3><p>Jour 41. Elle revient chaque nuit et répète la même phrase de cinq lumières.</p><p>Jour 44. Je lui ai renvoyé son chant tel quel. Aucune réaction.</p><p>Jour 47. J'ai compris. Pour elle, répondre, c'est refaire le chemin en sens inverse : on commence par la fin.</p>`,
  `<h3>Note de Salomé</h3><p>NÉRÉE a reçu l'ordre de garder le sas fermé. Elle te donnera un code. Il est faux.</p><p>J'ai peint le vrai sur les parois, avec une encre qui ne répond qu'à la lumière de la bête. Une forme, un chiffre. L'ordre est sur le clavier.</p>`
];
