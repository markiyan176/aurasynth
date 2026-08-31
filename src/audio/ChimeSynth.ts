// Pure synthesized Zen Bell / Singing Bowl Chimes for Timer & Breathing prompts

export class ChimeSynth {
  static playBell(ctx: AudioContext, pitch: 'low' | 'med' | 'high' = 'med') {
    if (ctx.state !== 'running') {
      ctx.resume();
    }
    const now = ctx.currentTime;
    const baseFreq = pitch === 'low' ? 330 : pitch === 'med' ? 528 : 792;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.3, now);
    masterGain.connect(ctx.destination);

    // Harmonic bell partials
    const partials = [
      { ratio: 1.0, gain: 0.8, decay: 4.5 },
      { ratio: 2.0, gain: 0.35, decay: 3.2 },
      { ratio: 3.01, gain: 0.2, decay: 2.1 },
      { ratio: 4.16, gain: 0.1, decay: 1.2 }
    ];

    partials.forEach(({ ratio, gain, decay }) => {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * ratio, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(gain, now + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, now + decay);

      osc.connect(env);
      env.connect(masterGain);

      osc.start(now);
      osc.stop(now + decay + 0.1);
    });
  }

  static playSoftClick(ctx: AudioContext) {
    if (ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, now);
    osc.frequency.exponentialRampToValueAtTime(200, now + 0.04);

    env.gain.setValueAtTime(0.05, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);

    osc.connect(env);
    env.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.05);
  }
}
