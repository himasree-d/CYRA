import type { SynthPreset } from "../types/cyra";

class TonalPreviewEngine {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private masterGain: GainNode | null = null;
  private activeId: string | null = null;

  getCurrentId(): string | null {
    return this.activeId;
  }

  stop(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.12);
    }
    this.activeId = null;
  }

  play(trackId: string, preset: SynthPreset, onEnded?: () => void): void {
    this.stop();
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      void this.ctx.resume();
    }

    const ctx = this.ctx;
    const master = ctx.createGain();
    master.gain.value = 0.08;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420 + preset.brightness * 1400;
    filter.connect(master);
    master.connect(ctx.destination);
    this.masterGain = master;
    this.activeId = trackId;

    let step = 0;
    const intervalMs = Math.max(360, Math.round((60 / preset.pulse_bpm) * 1000));

    const triggerNote = () => {
      if (this.activeId !== trackId) return;
      const now = ctx.currentTime;
      const ratio = preset.ratios[step % preset.ratios.length];
      step += 1;

      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = preset.brightness > 0.6 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(preset.base_freq * ratio, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.32, now + 0.08);
      env.gain.exponentialRampToValueAtTime(0.001, now + Math.min(2.2, intervalMs / 1000 * 1.6));

      osc.connect(env);
      env.connect(filter);
      osc.start(now);
      osc.stop(now + 2.4);
    };

    triggerNote();
    this.timer = window.setInterval(triggerNote, intervalMs);

    window.setTimeout(() => {
      if (this.activeId === trackId) {
        this.stop();
        onEnded?.();
      }
    }, 18000);
  }
}

export const tonalPreview = new TonalPreviewEngine();

