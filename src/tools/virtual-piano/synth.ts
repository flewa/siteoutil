import { frequency } from './notes';

interface Voice {
  osc: OscillatorNode;
  gain: GainNode;
  /** Touche relâchée pendant que la pédale est enfoncée : la note s'éteindra au lever de la pédale. */
  held: boolean;
}

const MAX_VOICES = 24;

/**
 * Son de piano synthétisé (aucun fichier à télécharger) : une onde riche en harmoniques, un filtre qui s'assombrit
 * comme une corde qui s'amortit, une attaque nette et une décroissance plus longue dans les graves.
 */
export class PianoSynth {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private wave: PeriodicWave | null = null;
  private voices = new Map<number, Voice>();
  private sustain = false;
  private volume = 0.8;

  /** À appeler dans un geste de l'utilisateur : les navigateurs n'autorisent le son qu'après une interaction. */
  ready(): AudioContext | null {
    if (!this.ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      const ctx = new Ctor({ latencyHint: 'interactive' });
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -18;
      compressor.ratio.value = 4;
      const master = ctx.createGain();
      master.gain.value = this.volume;
      master.connect(compressor).connect(ctx.destination);
      const harmonics = [0, 1, 0.45, 0.25, 0.15, 0.1, 0.06, 0.04, 0.03];
      this.wave = ctx.createPeriodicWave(new Float32Array(harmonics.length), new Float32Array(harmonics));
      this.ctx = ctx;
      this.master = master;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
    return this.ctx;
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02);
  }

  noteOn(midi: number) {
    const ctx = this.ready();
    if (!ctx || !this.master || !this.wave) return;
    const existing = this.voices.get(midi);
    if (existing) this.stop(existing, 0.02);
    if (this.voices.size >= MAX_VOICES) {
      const [oldest, voice] = this.voices.entries().next().value as [number, Voice];
      this.stop(voice, 0.05);
      this.voices.delete(oldest);
    }
    const now = ctx.currentTime;
    const f = frequency(midi);
    const osc = ctx.createOscillator();
    osc.setPeriodicWave(this.wave);
    osc.frequency.value = f;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(16000, f * 9), now);
    filter.frequency.exponentialRampToValueAtTime(Math.min(8000, f * 2.5), now + 1.2);
    const gain = ctx.createGain();
    // Graves plus longs que les aigus, comme sur un vrai piano.
    const decay = Math.min(6, Math.max(0.9, 3.5 * 2 ** (-(midi - 48) / 24)));
    const peak = 0.32 * Math.min(1, 1.25 - (midi - 48) / 120);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peak, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + decay);
    osc.connect(filter).connect(gain).connect(this.master);
    osc.start(now);
    osc.stop(now + decay + 0.1);
    const voice: Voice = { osc, gain, held: false };
    osc.onended = () => {
      if (this.voices.get(midi) === voice) this.voices.delete(midi);
    };
    this.voices.set(midi, voice);
  }

  noteOff(midi: number) {
    const voice = this.voices.get(midi);
    if (!voice) return;
    if (this.sustain) {
      voice.held = true;
      return;
    }
    this.stop(voice, 0.12);
    this.voices.delete(midi);
  }

  setSustain(on: boolean) {
    this.sustain = on;
    if (on) return;
    for (const [midi, voice] of this.voices) {
      if (!voice.held) continue;
      this.stop(voice, 0.15);
      this.voices.delete(midi);
    }
  }

  private stop(voice: Voice, release: number) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    voice.gain.gain.cancelScheduledValues(now);
    voice.gain.gain.setTargetAtTime(0.0001, now, release / 3);
    try {
      voice.osc.stop(now + release + 0.05);
    } catch {
      /* déjà arrêtée */
    }
  }
}
