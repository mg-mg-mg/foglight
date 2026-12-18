export function createAudio() {
  let ctx, output, noise;
  let enabled = true;

  function startSound() {
    if (!enabled) return false;
    try {
      if (!ctx) {
        const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
        if (!Audio) return false;
        ctx = new Audio();
        output = ctx.createGain();
        output.connect(ctx.destination);
      }
      // A hover may precede the first gesture that allows playback.
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return true;
    } catch {
      enabled = false;
      return false;
    }
  }

  function burst(source, node, start, duration, volume, attack = 0.003) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    node.connect(gain);
    gain.connect(output);
    source.start(start);
    source.stop(start + duration);
  }

  function tone(hz, duration, volume, endHz = hz, delay = 0, attack, type = 'sine') {
    if (!startSound()) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, start);
    osc.frequency.exponentialRampToValueAtTime(endHz, start + duration);
    burst(osc, osc, start, duration, volume, attack);
  }

  function tick(hz, volume) {
    if (!startSound()) return;
    if (!noise) {
      noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.06), ctx.sampleRate);
      const samples = noise.getChannelData(0);
      // Hash sample positions for a repeatable noise burst independent of game state.
      for (let i = 0; i < samples.length; i++) {
        const value = Math.sin(i * 12.9898) * 43758.5453;
        samples[i] = 2 * (value - Math.floor(value)) - 1;
      }
    }
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = hz;
    source.connect(filter);
    burst(source, filter, ctx.currentTime, 0.06, volume);
  }

  return {
    deal() { tick(2800, 0.14); },
    hover() { tone(1650, 0.03, 0.012); },
    play() {
      tone(380, 0.09, 0.13, 135, 0, 0.003, 'triangle');
      tick(1200, 0.2);
    },
    light() {
      tone(660, 1.3, 0.09);
      tone(1330, 0.9, 0.04);
    },
    choke() { tone(105, 0.36, 0.24, 35); },
    snuff() { tone(170, 0.15, 0.13, 70); },
    kindle() { tone(240, 0.7, 0.1, 540, 0, 0.24); },
    win() {
      tone(392, 0.6, 0.09);
      tone(494, 0.6, 0.09, 494, 0.16);
      tone(587, 1, 0.11, 587, 0.32);
    },
    lose() {
      tone(294, 0.7, 0.1);
      tone(196, 1.1, 0.12, 196, 0.28);
    },
    toggle() {
      enabled = !enabled;
      if (output) output.gain.value = enabled ? 1 : 0;
      return enabled;
    },
    get enabled() { return enabled; },
  };
}
