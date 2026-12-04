/**
 * WebAudio API 合成音效與 8-bit Chiptune BGM（設計文件 §12、§13.1 — T13）
 * 零外部音檔依賴、零授權音樂，全部即時波形合成。
 */

export type SfxKind =
  | 'click'
  | 'dig'
  | 'build'
  | 'treasure'
  | 'explosion'
  | 'special'
  | 'victory'
  | 'alert';

class AudioSystem {
  private ctx: AudioContext | null = null;
  public enabled = true;
  public bgmPlaying = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmMode: 'base' | 'battle' = 'base';

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public toggleMute(): boolean {
    this.enabled = !this.enabled;
    if (!this.enabled) {
      this.stopBgm();
    }
    return this.enabled;
  }

  public toggleBgm(mode: 'base' | 'battle' = 'base'): boolean {
    if (!this.enabled) return false;
    if (this.bgmPlaying && this.bgmMode === mode) {
      this.stopBgm();
      return false;
    }
    this.startBgm(mode);
    return true;
  }

  public startBgm(mode: 'base' | 'battle'): void {
    if (!this.enabled) return;
    this.stopBgm();
    this.bgmMode = mode;
    this.bgmPlaying = true;
    this.bgmStep = 0;

    // 兩首原創 8-bit 旋律（基地經營 / 熱血戰鬥）
    const baseNotes = [261.6, 329.6, 392.0, 329.6, 293.7, 349.2, 440.0, 392.0];
    const battleNotes = [329.6, 392.0, 493.9, 523.3, 493.9, 392.0, 440.0, 587.3];
    const tempoMs = mode === 'battle' ? 180 : 280;

    this.bgmTimer = window.setInterval(() => {
      if (!this.enabled) {
        this.stopBgm();
        return;
      }
      const notes = this.bgmMode === 'battle' ? battleNotes : baseNotes;
      const freq = notes[this.bgmStep % notes.length] ?? 329.6;
      this.bgmStep += 1;
      this.playTone(freq, 0.12, 'square', 0.035);
    }, tempoMs);
  }

  public stopBgm(): void {
    this.bgmPlaying = false;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  public playSfx(kind: SfxKind): void {
    if (!this.enabled) return;
    switch (kind) {
      case 'click':
        this.playTone(540, 0.04, 'square', 0.05);
        break;
      case 'dig':
        this.playTone(180, 0.07, 'triangle', 0.08, 90);
        break;
      case 'build':
        this.playTone(320, 0.06, 'square', 0.06, 480);
        break;
      case 'treasure':
        this.playTone(523.3, 0.08, 'square', 0.07);
        window.setTimeout(() => this.playTone(659.3, 0.08, 'square', 0.07), 80);
        window.setTimeout(() => this.playTone(784.0, 0.14, 'square', 0.07), 160);
        break;
      case 'explosion':
        this.playTone(120, 0.25, 'sawtooth', 0.1, 35);
        break;
      case 'special':
        this.playTone(440, 0.1, 'sawtooth', 0.08, 880);
        break;
      case 'victory':
        this.playTone(523.3, 0.1, 'square', 0.07);
        window.setTimeout(() => this.playTone(659.3, 0.1, 'square', 0.07), 110);
        window.setTimeout(() => this.playTone(784.0, 0.1, 'square', 0.07), 220);
        window.setTimeout(() => this.playTone(1046.5, 0.22, 'square', 0.08), 330);
        break;
      case 'alert':
        this.playTone(660, 0.1, 'sawtooth', 0.07, 440);
        break;
    }
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    endFreq?: number
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + durationSec);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.01);
  }
}

export const audioSystem = new AudioSystem();
