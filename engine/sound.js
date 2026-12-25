/* Son synthétisé, sans fichier audio. Uniquement des réponses à une action ou à un événement : pas d'ambiance continue. */
let A, out, lp, noiseB, on = true;
const NOTES = [196, 261.6, 329.6, 440];
function env(p, a, d, v, t = A.currentTime) { p.setValueAtTime(.0001, t); p.exponentialRampToValueAtTime(v, t + a); p.exponentialRampToValueAtTime(.0001, t + a + d); }
function osc(type, f, a, d, v, to, dest = out) { if (!A) return; const o = A.createOscillator(), g = A.createGain(), t = A.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + a + d); env(g.gain, a, d, v); o.connect(g).connect(dest); o.start(); o.stop(t + a + d + .1); }
function noise(f, q, a, d, v, to, type = 'bandpass') { if (!A) return; const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(), t = A.currentTime; s.buffer = noiseB; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + a + d); b.Q.value = q; env(g.gain, a, d, v); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + a + d + .1); }
export const sound = {
  start() {
    if (A) return; const X = window.AudioContext || window.webkitAudioContext; if (!X) return; A = new X(); A.resume?.();
    lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 16000; const m = A.createGain(); m.gain.value = on ? .8 : 0; sound.m = m; lp.connect(m).connect(A.destination);
    noiseB = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = noiseB.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const ir = A.createBuffer(2, A.sampleRate * 2.6, A.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 3.2); }
    const rv = A.createConvolver(), w = A.createGain(); rv.buffer = ir; w.gain.value = .45; out = A.createGain(); out.connect(lp); out.connect(rv).connect(w).connect(lp);
  },
  toggle() { on = !on; if (sound.m) sound.m.gain.value = on ? .8 : 0; return on; },
  muffle(m) { if (lp) lp.frequency.setTargetAtTime(m ? 320 : 16000, A.currentTime, .15); },
  click() { noise(2400, 3, .002, .05, .25); osc('square', 180, .002, .04, .05); }, clunk() { noise(300, 1.5, .002, .16, .6); osc('sine', 95, .003, .25, .4, 45); }, step() { noise(170, 1, .02, .16, .16); },
  valve() { noise(900, 9, .05, .5, .35, 380); osc('sawtooth', 210, .05, .45, .035, 140); }, zap() { noise(3000, .7, .002, .28, .45, 500); osc('sawtooth', 110, .003, .3, .16, 50); },
  power() { osc('sawtooth', 34, .9, 2.2, .13, 110); osc('sine', 55, .8, 2.6, .28, 110); setTimeout(() => sound.clunk(), 500); setTimeout(() => sound.clunk(), 1300); setTimeout(() => sound.clunk(), 2100); },
  pump() { noise(180, 1, .6, 4.5, .5, 90, 'lowpass'); osc('triangle', 48, .5, 4, .22, 62); }, note(i, v = 1) { osc('sine', NOTES[i], .05, .9, .26 * v); osc('sine', NOTES[i] * 2.01, .06, .6, .06 * v); osc('triangle', NOTES[i] / 2, .08, 1, .12 * v); },
  low() { osc('sine', 120, .1, 1.2, .3, 60); }, whale() { osc('sine', 74, .8, 3.8, .5, 210); osc('triangle', 150, 1.2, 3.4, .14, 72); setTimeout(() => osc('sine', 230, .7, 3, .25, 66), 2200); }
};
// Sons d'action ajoutés par les épisodes suivants, à partir des mêmes briques.
Object.assign(sound, {
  servo() { osc('sawtooth', 90, .04, .5, .05, 170); noise(1200, 6, .05, .45, .12, 700); }, water() { noise(700, 1.2, .3, 2.6, .45, 380, 'lowpass'); for (let i = 0; i < 6; i++) setTimeout(() => osc('sine', 420 + Math.random() * 500, .004, .1, .12, 900), 200 + i * 230); },
  chime(i = 0) { const f = [523, 659, 784, 988, 1175][i % 5]; osc('sine', f, .005, 1.6, .2); osc('sine', f * 2.76, .005, .6, .05); }, bloom() { [0, 1, 2, 3, 4].forEach(i => setTimeout(() => sound.chime(i), i * 170)); }, drop() { osc('sine', 900, .003, .09, .16, 380); },
  tick(k = 0) { noise(k ? 2100 : 1500, 12, .001, .04, .5); osc('square', k ? 420 : 310, .001, .025, .05); }, crack() { noise(5000, .5, .001, .16, .7, 700, 'lowpass'); noise(260, .7, .03, 2.2, .7, 50, 'lowpass'); }, grind() { noise(700, 5, .02, .35, .5, 240); osc('sawtooth', 70, .01, .3, .1, 45); },
  puff() { noise(1400, .8, .01, .3, .3, 260, 'lowpass'); }, ratchet() { for (let i = 0; i < 3; i++) setTimeout(() => noise(2600, 8, .001, .03, .3), i * 55); }, shine() { [0, 2, 3, 4, 2, 4].forEach((k, i) => setTimeout(() => sound.chime(k), i * 90)); noise(5200, 2, .5, 1.4, .06, 8000); },
  bell(n = 1) { for (let i = 0; i < n; i++) setTimeout(() => { for (const [f, v] of [[196, .26], [392, .12], [523, .08], [784, .05]]) osc('sine', f, .004, 2.6, v); }, i * 900); }
});
// Une lame de bois ou un petit tube, du plus grave (5) au plus aigu (0)
Object.assign(sound, { wood(rank = 0, metal) { const f = [1047, 880, 784, 659, 523, 440][rank]; osc('sine', f, .002, metal ? 1.5 : .32, metal ? .2 : .4); osc('sine', f * (metal ? 2.76 : 3.9), .001, metal ? .5 : .07, .1); if (!metal) noise(f * 2, 4, .001, .03, .25); } });
