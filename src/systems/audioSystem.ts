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
  | 'alert'
  | 'laser'
  | 'alarm'
  | 'combine'
  | 'hit';

class AudioSystem {
  private ctx: AudioContext | null = null;
  public enabled = true;
  public bgmPlaying = false;
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmMode: 'base' | 'battle' = 'base';
  private lastHitAtMs = 0;
  private lastLaserAtMs = 0;
  private lastExplosionAtMs = 0;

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
        window.setTimeout(() => {
          if (!this.enabled) return;
          this.playTone(659.3, 0.08, 'square', 0.07);
        }, 80);
        window.setTimeout(() => {
          if (!this.enabled) return;
          this.playTone(784.0, 0.14, 'square', 0.07);
        }, 160);
        break;
      case 'explosion': {
        const nowMs = Date.now();
        if (nowMs - this.lastExplosionAtMs < 75) break;
        this.lastExplosionAtMs = nowMs;
        // 低頻衝擊波 + 低通濾波白噪音爆破聲
        this.playTone(135, 0.32, 'sawtooth', 0.11, 28);
        this.playTone(72, 0.36, 'triangle', 0.12, 24);
        this.playNoiseBurst(0.28, 0.11, 680);
        break;
      }
      case 'laser': {
        const nowMs = Date.now();
        if (nowMs - this.lastLaserAtMs < 55) break;
        this.lastLaserAtMs = nowMs;
        // 科幻鐳射高頻急降掃頻
        this.playTone(1380, 0.14, 'sawtooth', 0.065, 210);
        this.playTone(960, 0.11, 'square', 0.04, 160);
        break;
      }
      case 'alarm': {
        // 雙段式警戒警報鳴笛（每段檢查靜音開關）
        this.playTone(620, 0.16, 'sawtooth', 0.065, 880);
        window.setTimeout(() => {
          if (!this.enabled) return;
          this.playTone(880, 0.16, 'sawtooth', 0.065, 620);
        }, 170);
        window.setTimeout(() => {
          if (!this.enabled) return;
          this.playTone(620, 0.16, 'sawtooth', 0.065, 880);
        }, 340);
        break;
      }
      case 'combine': {
        // 特攝合體熱血上行琶音（C5-E5-G5-B5-C6＋和弦收尾）
        const notes = [523.3, 659.3, 784.0, 987.8, 1046.5];
        notes.forEach((freq, idx) => {
          window.setTimeout(() => {
            if (!this.enabled) return;
            const dur = idx === notes.length - 1 ? 0.3 : 0.095;
            this.playTone(freq, dur, 'square', 0.07);
            if (idx === notes.length - 1) {
              this.playTone(784.0, 0.3, 'triangle', 0.065);
              this.playTone(523.3, 0.3, 'triangle', 0.055);
            }
          }, idx * 75);
        });
        break;
      }
      case 'hit': {
        const nowMs = Date.now();
        if (nowMs - this.lastHitAtMs < 65) break;
        this.lastHitAtMs = nowMs;
        // 沉實受擊鈍響
        this.playTone(150, 0.075, 'triangle', 0.09, 52);
        this.playNoiseBurst(0.05, 0.05, 420);
        break;
      }
      case 'special':
        this.playTone(440, 0.1, 'sawtooth', 0.08, 880);
        break;
      case 'victory':
        this.playTone(523.3, 0.1, 'square', 0.07);
        window.setTimeout(() => {
          if (!this.enabled) return;
          this.playTone(659.3, 0.1, 'square', 0.07);
        }, 110);
        window.setTimeout(() => {
          if (!this.enabled) return;
          this.playTone(784.0, 0.1, 'square', 0.07);
        }, 220);
        window.setTimeout(() => {
          if (!this.enabled) return;
          this.playTone(1046.5, 0.22, 'square', 0.08);
        }, 330);
        break;
      case 'alert':
        this.playTone(660, 0.1, 'sawtooth', 0.07, 440);
        break;
    }
  }

  private playNoiseBurst(durationSec: number, volume: number, cutoffHz: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const sampleRate = ctx.sampleRate;
    const frameCount = Math.max(1, Math.floor(sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, frameCount, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frameCount; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / frameCount);
    }

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, now);
    filter.frequency.exponentialRampToValueAtTime(80, now + durationSec);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + durationSec + 0.01);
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
