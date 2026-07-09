// Web Audio API Retro Sound Generators for the TVA Terminal Console
// This avoids using heavy external assets and provides perfectly-timed responsive latency.

let audioCtx: AudioContext | null = null;
let humNode: OscillatorNode | null = null;
let humGain: GainNode | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

/**
 * Sonido 1: Un "click/bip" mecánico retro cada vez que el usuario presione una tecla.
 */
export function playClick() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.connect(gain);
  gain.connect(ctx.destination);

  // Simulates a springy, heavy retro switch
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(650, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(180, ctx.currentTime + 0.035);

  gain.gain.setValueAtTime(0.07, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.035);

  osc.start();
  osc.stop(ctx.currentTime + 0.04);
}

/**
 * Sonido 2: Un zumbido de computadora antigua mientras la IA procesa la información.
 */
export function startHum() {
  const ctx = getAudioContext();
  if (!ctx) return;

  // Evitar zumbidos duplicados
  stopHum();

  try {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    // Deep sawtooth wave sounds like old transformer coils
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(55, ctx.currentTime); // 55 Hz (analog line hum)

    // Filter high-frequencies out to keep it cozy and low
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(110, ctx.currentTime);

    // Dynamic low-frequency oscillation (LFO) to modulate hum amplitude for realism
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);

    lfo.frequency.setValueAtTime(1.8, ctx.currentTime); // Slow 1.8 Hz wavering
    lfoGain.gain.setValueAtTime(0.015, ctx.currentTime); // Subtle volume wobble

    // Base main volume
    gain.gain.setValueAtTime(0.03, ctx.currentTime);

    lfo.start();
    osc.start();

    humNode = osc;
    humGain = gain;
    (osc as any).lfo = lfo;
  } catch (err) {
    console.warn("No se pudo iniciar el zumbido de la terminal:", err);
  }
}

export function stopHum() {
  try {
    if (humNode) {
      humNode.stop();
      if ((humNode as any).lfo) {
        (humNode as any).lfo.stop();
      }
      humNode = null;
    }
    if (humGain) {
      humGain.disconnect();
      humGain = null;
    }
  } catch (err) {
    // Fail silently or log
  }
}

/**
 * Sonido 3: Un timbre analógico de tipo campana retro cuando aparece el resultado.
 */
export function playChime() {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // Mechanical bell sound created by layering several high frequencies (fundamental + harmonics)
  const frequencies = [660, 880, 1320]; // Cozy major/fifth-based mechanical ringing triad
  const decayTimes = [1.0, 0.7, 0.4];
  const volumes = [0.08, 0.05, 0.03];

  frequencies.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(volumes[idx], now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + decayTimes[idx]);

    osc.start(now);
    osc.stop(now + decayTimes[idx]);
  });
}
