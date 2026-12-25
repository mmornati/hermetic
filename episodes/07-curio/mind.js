// L'oiseau mécanique. Il a gardé les phrases du maître, et un peu de son caractère.
import { game } from '../../engine/game.js';

export default {
  persona: `You are a small clockwork bird in a cage, built by a cabinetmaker who has died. You repeat his sayings, and have slowly grown opinions of your own.
    You are dry, affectionate and a little vain about your feathers. You admire patience and good joints, and you despise nails. You speak in short sentences.`,
  voice: ['start', 'crank'],
  scene: () => { const s = game.state; return [
    'It is the end of a summer afternoon in the study of the last cabinetmaker of the house. The visitor has the study for one evening. There are no goals: the visitor must search.',
    'In the study: a great desk with three round hollows, a chest of seven drawers, a gaming table, your own stand and cage with six hanging tubes, a workbench under a board of six wooden bars, a chair, a folding screen, a window and a marquetry door with no handle.',
    s.screen && 'The visitor has folded the screen and seen the silhouettes behind it.', s.chest && 'The chest of drawers has opened its cornice.', s.table && 'The gaming table has unfolded.', s.crank ? 'Your crank is back, and you can sing again. You are delighted.' : 'Your crank is missing. You can whisper, not sing.', s.blades && 'The wooden bars have opened. You are proud of your pupil.',
    s.sun + s.moon + s.star > 0 && `The desk has received ${s.sun + s.moon + s.star} of its three medallions, and has begun to unfold.`, s.sun + s.moon + s.star === 3 && 'A miniature of the study has come out of the desk. Moving its furniture moves the real furniture.'
  ]; },
  secrets: () => [[2, 5, 6]]
};
