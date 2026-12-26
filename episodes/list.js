// Les jeux en ligne, dans l'ordre de l'accueil. Chaque dossier fournit card.jpg (1280 × 720), index.html pour 'solo', duo.html pour 'duo'.
// info remplace la phrase commune home.info. Les textes de l'accueil sont dans engine/lang/, sous home.episodes.<dossier>. npm test refuse un épisode oublié ou incomplet.
export const EPISODES = [
  { id: '01-undersong', name: 'Undersong', modes: ['solo', 'duo'], info: 'home.infoSearch' },
  { id: '02-afterglow', name: 'Afterglow', modes: ['solo'], info: 'home.infoSearch' },
  { id: '03-tain', name: 'Tain', modes: ['duo'], info: 'home.infoSearch' },
  { id: '04-standstill', name: 'Standstill', modes: ['solo'], info: 'home.infoSearch' },
  { id: '05-sleeper', name: 'Sleeper', modes: ['solo', 'duo'], info: 'home.infoSearch' },
  { id: '06-vacancy', name: 'Vacancy', modes: ['solo'], info: 'home.infoSearch' },
  { id: '07-curio', name: 'Curio', modes: ['solo'], info: 'home.infoSearch' },
  { id: '08-nightwatch', name: 'Nightwatch', modes: ['solo', 'duo'], info: 'home.infoSearch' },
  { id: '09-whiteout', name: 'Whiteout', modes: ['solo', 'duo'], info: 'home.infoSearch' },
  { id: '10-understudy', name: 'Understudy', modes: ['solo', 'duo'], info: 'home.infoSearch' }
];
