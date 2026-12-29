// Sons de la séance de yoga, fabriqués par l'appli : rien à télécharger, ils marchent sans réseau.
export const SOUNDS = { vagues: 'Vagues', pluie: 'Pluie', nappe: 'Nappe', cloche: 'Cloche', coupe: 'Coupé' };

function noise(ctx) {
  const b = ctx.createBuffer(2, ctx.sampleRate * 7, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(); s.buffer = b; s.loop = true;
  return s;
}
const filter = (ctx, type, frequency) => { const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = frequency; f.Q.value = 0.3; return f; };
const gain = (ctx, v) => { const g = ctx.createGain(); g.gain.value = v; return g; };
// Fait varier lentement un réglage autour de sa valeur.
function drift(ctx, param, hz, depth) {
  const o = ctx.createOscillator(), g = gain(ctx, depth);
  o.frequency.value = hz; o.connect(g).connect(param); o.start();
  return o;
}

// Branche un fond sonore sur `out` et renvoie ses sources, pour pouvoir les arrêter.
export function ambience(ctx, name, out) {
  if (name === 'vagues') {
    // Deux vagues de rythmes différents, pour ne pas entendre de répétition.
    return [[380, 0.1, 0.34], [900, 0.073, 0.12]].flatMap(([freq, hz, v]) => {
      const n = noise(ctx), f = filter(ctx, 'lowpass', freq), g = gain(ctx, v);
      n.connect(f).connect(g).connect(out); n.start();
      return [n, drift(ctx, g.gain, hz, v * 0.75), drift(ctx, f.frequency, hz, freq * 0.4)];
    });
  }
  if (name === 'pluie') {
    return [[1200, 6500, 0.07], [150, 700, 0.12]].flatMap(([lo, hi, v]) => {
      const n = noise(ctx), g = gain(ctx, v);
      n.connect(filter(ctx, 'highpass', lo)).connect(filter(ctx, 'lowpass', hi)).connect(g).connect(out); n.start();
      return [n, drift(ctx, g.gain, 0.05, v * 0.2)];
    });
  }
  if (name === 'nappe') {
    return [110, 164.8, 220, 277.2, 329.6].flatMap((freq, i) => {
      const o = ctx.createOscillator(), g = gain(ctx, 0.06 / (1 + i * 0.35));
      o.frequency.value = freq; o.connect(g).connect(out); o.start();
      return [o, drift(ctx, g.gain, 0.04 + i * 0.013, g.gain.value * 0.7), drift(ctx, o.detune, 0.07 + i * 0.01, 4)];
    });
  }
  return [];
}

// Petit bol : quelques notes pures qui s'éteignent lentement.
export function bell(ctx, out, at = ctx.currentTime) {
  for (const [ratio, v, long] of [[1, 0.16, 5], [2.71, 0.05, 3], [5.15, 0.015, 1.5]]) {
    const o = ctx.createOscillator(), g = gain(ctx, 0);
    o.frequency.value = 396 * ratio;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, at + long);
    o.connect(g).connect(out); o.start(at); o.stop(at + long);
  }
}

let ctx, bed = null, playing = null;
// À appeler depuis un toucher : l'iPhone refuse sinon de jouer un son.
export function play(name) {
  if (name === 'coupe') { stop(); return; }
  try {
    // Se mélange à une musique déjà lancée, sans l'arrêter.
    if (navigator.audioSession) navigator.audioSession.type = 'ambient';
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume().catch(() => {});
    if (playing === name) return;
    stop();
    bed = { out: gain(ctx, 0), all: [] };
    bed.out.connect(ctx.destination);
    bed.out.gain.setTargetAtTime(1, ctx.currentTime, 0.8);
    bed.all = ambience(ctx, name, bed.out);
    playing = name;
  } catch { /* son indisponible : la séance continue sans */ }
}
export function stop() {
  if (bed) {
    const { out, all } = bed, t = ctx.currentTime;
    out.gain.cancelScheduledValues(t); out.gain.setTargetAtTime(0, t, 0.15);
    for (const s of all) s.stop(t + 1);
    setTimeout(() => out.disconnect(), 1500);
  }
  bed = playing = null;
}
export const ring = () => { if (playing) bell(ctx, ctx.destination); };
export const nowPlaying = () => playing;
