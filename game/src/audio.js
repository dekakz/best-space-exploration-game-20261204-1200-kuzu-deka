// Sound: one job, original bleeps and hums made with the Web Audio API — no audio files.
// A soft thruster hum while burning, a chime on scan, a rising arpeggio on discovery,
// a low thud on hazard, a coin-like ping on docking. All synthesized, nothing sampled.
export function createAudio() {
  let ctx = null;
  let hum = null;
  let humGain = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      hum = ctx.createOscillator();
      hum.type = 'sawtooth';
      hum.frequency.value = 55;
      humGain = ctx.createGain();
      humGain.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 220;
      hum.connect(filter);
      filter.connect(humGain);
      humGain.connect(ctx.destination);
      hum.start();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, seconds, type, volume, when) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + (when ?? 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type ?? 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume ?? 0.12, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    setThrust(on) {
      if (!ensure()) return;
      humGain.gain.linearRampToValueAtTime(on && !muted ? 0.05 : 0, ctx.currentTime + 0.08);
    },
    scan() { tone(880, 0.25, 'sine', 0.1); tone(1320, 0.3, 'sine', 0.08, 0.08); },
    discover() {
      tone(523, 0.18, 'triangle', 0.12);
      tone(659, 0.18, 'triangle', 0.12, 0.09);
      tone(784, 0.3, 'triangle', 0.14, 0.18);
    },
    surveyDone() { tone(392, 0.15, 'square', 0.06); tone(587, 0.25, 'square', 0.06, 0.1); },
    dock() { tone(330, 0.2, 'sine', 0.12); tone(440, 0.35, 'sine', 0.1, 0.12); },
    hazard() { tone(110, 0.3, 'sawtooth', 0.14); },
    rankUp() {
      tone(523, 0.15, 'triangle', 0.12);
      tone(659, 0.15, 'triangle', 0.12, 0.1);
      tone(784, 0.15, 'triangle', 0.12, 0.2);
      tone(1047, 0.4, 'triangle', 0.14, 0.3);
    },
    click() { tone(1200, 0.05, 'square', 0.05); },
  };
}
