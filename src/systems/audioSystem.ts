/**
 * WebAudio API 合成音效、8-bit Chiptune BGM、多層環境音與分級警報（設計文件 §12、§13.1 — T13 / Polish Pass）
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
  | 'defeat'
  | 'alert'
  | 'laser'
  | 'alarm'
  | 'alarm_warning'
  | 'alarm_critical'
  | 'transition'
  | 'combine'
  | 'hit'
  | 'trap';

export type AmbientState = 'underground' | 'surface' | 'battle' | 'silent';
export type AlarmLevel = 'warning' | 'critical';

export interface AudioVolumes {
  master: number;
  music: number;
  sfx: number;
}

interface AmbientGraph {
  undergroundGain: GainNode;
  surfaceGain: GainNode;
  battleGain: GainNode;
}

function clamp01(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

class AudioSystem {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambientGraph: AmbientGraph | null = null;
  private birdTimer: number | null = null;

  public enabled = true;
  public bgmPlaying = false;

  private masterVolume = 0.85;
  private musicVolume = 0.7;
  private sfxVolume = 0.85;

  private ambientState: AmbientState = 'underground';
  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private bgmMode: 'base' | 'battle' = 'base';
  private lastHitAtMs = 0;
  private lastLaserAtMs = 0;
  private lastExplosionAtMs = 0;
  private lastAlarmAtMs = 0;

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      this.ctx = ctx;

      const master = ctx.createGain();
      const music = ctx.createGain();
      const sfx = ctx.createGain();
      master.gain.setValueAtTime(this.enabled ? this.masterVolume : 0, ctx.currentTime);
      music.gain.setValueAtTime(this.musicVolume, ctx.currentTime);
      sfx.gain.setValueAtTime(this.sfxVolume, ctx.currentTime);

      music.connect(master);
      sfx.connect(master);
      master.connect(ctx.destination);

      this.masterGain = master;
      this.musicGain = music;
      this.sfxGain = sfx;

      this.ensureAmbientGraph(ctx);
      this.applyAmbientGains();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createLoopingNoiseBuffer(ctx: AudioContext, seconds: number): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const frameCount = Math.max(1, Math.floor(sampleRate * seconds));
    const buffer = ctx.createBuffer(1, frameCount, sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < frameCount; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.06 * white) / 1.06;
      data[i] = last * 2.4;
    }
    return buffer;
  }

  private ensureAmbientGraph(ctx: AudioContext): void {
    if (this.ambientGraph || !this.musicGain) return;
    const now = ctx.currentTime;
    const noiseBuffer = this.createLoopingNoiseBuffer(ctx, 2.5);

    // 1. 地底發電機低頻嗡鳴層（Underground Hum）
    const undergroundGain = ctx.createGain();
    undergroundGain.gain.setValueAtTime(0.0001, now);
    undergroundGain.connect(this.musicGain);

    const ugFilter = ctx.createBiquadFilter();
    ugFilter.type = 'lowpass';
    ugFilter.frequency.setValueAtTime(145, now);
    ugFilter.Q.setValueAtTime(1.2, now);
    ugFilter.connect(undergroundGain);

    const ugOsc1 = ctx.createOscillator();
    ugOsc1.type = 'sine';
    ugOsc1.frequency.setValueAtTime(55, now);
    const ugOsc1Gain = ctx.createGain();
    ugOsc1Gain.gain.setValueAtTime(0.042, now);
    ugOsc1.connect(ugOsc1Gain);
    ugOsc1Gain.connect(ugFilter);

    const ugOsc2 = ctx.createOscillator();
    ugOsc2.type = 'triangle';
    ugOsc2.frequency.setValueAtTime(82.4, now);
    const ugOsc2Gain = ctx.createGain();
    ugOsc2Gain.gain.setValueAtTime(0.018, now);
    ugOsc2.connect(ugOsc2Gain);
    ugOsc2Gain.connect(ugFilter);

    const ugLfo = ctx.createOscillator();
    ugLfo.type = 'sine';
    ugLfo.frequency.setValueAtTime(0.22, now);
    const ugLfoGain = ctx.createGain();
    ugLfoGain.gain.setValueAtTime(22, now);
    ugLfo.connect(ugLfoGain);
    ugLfoGain.connect(ugFilter.frequency);

    ugOsc1.start(now);
    ugOsc2.start(now);
    ugLfo.start(now);

    // 2. 地面微風＋合成鳥鳴層（Surface Wind / Birds）
    const surfaceGain = ctx.createGain();
    surfaceGain.gain.setValueAtTime(0.0001, now);
    surfaceGain.connect(this.musicGain);

    const windSrc = ctx.createBufferSource();
    windSrc.buffer = noiseBuffer;
    windSrc.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.setValueAtTime(420, now);
    windFilter.Q.setValueAtTime(1.3, now);

    const windLfo = ctx.createOscillator();
    windLfo.type = 'sine';
    windLfo.frequency.setValueAtTime(0.14, now);
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.setValueAtTime(160, now);
    windLfo.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);

    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0.045, now);

    windSrc.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(surfaceGain);

    windSrc.start(now);
    windLfo.start(now);

    // 3. 戰場低頻震動／警戒隆隆層（Battle Rumble）
    const battleGain = ctx.createGain();
    battleGain.gain.setValueAtTime(0.0001, now);
    battleGain.connect(this.musicGain);

    const rumbleSrc = ctx.createBufferSource();
    rumbleSrc.buffer = noiseBuffer;
    rumbleSrc.loop = true;

    const rumbleFilter = ctx.createBiquadFilter();
    rumbleFilter.type = 'lowpass';
    rumbleFilter.frequency.setValueAtTime(118, now);
    rumbleFilter.Q.setValueAtTime(2.0, now);

    const rumbleNoiseGain = ctx.createGain();
    rumbleNoiseGain.gain.setValueAtTime(0.085, now);
    rumbleSrc.connect(rumbleFilter);
    rumbleFilter.connect(rumbleNoiseGain);
    rumbleNoiseGain.connect(battleGain);

    const battleSub = ctx.createOscillator();
    battleSub.type = 'triangle';
    battleSub.frequency.setValueAtTime(41.2, now);
    const battleSubGain = ctx.createGain();
    battleSubGain.gain.setValueAtTime(0.048, now);
    battleSub.connect(battleSubGain);
    battleSubGain.connect(battleGain);

    const battleLfo = ctx.createOscillator();
    battleLfo.type = 'sine';
    battleLfo.frequency.setValueAtTime(2.1, now);
    const battleLfoGain = ctx.createGain();
    battleLfoGain.gain.setValueAtTime(0.022, now);
    battleLfo.connect(battleLfoGain);
    battleLfoGain.connect(battleSubGain.gain);

    rumbleSrc.start(now);
    battleSub.start(now);
    battleLfo.start(now);

    this.ambientGraph = {
      undergroundGain,
      surfaceGain,
      battleGain,
    };

    if (this.birdTimer === null) {
      this.birdTimer = window.setInterval(() => {
        this.maybePlaySurfaceBirdChirp();
      }, 3400);
    }
  }

  private maybePlaySurfaceBirdChirp(): void {
    if (
      !this.enabled ||
      this.ambientState !== 'surface' ||
      !this.ctx ||
      this.ctx.state !== 'running' ||
      !this.ambientGraph
    ) {
      return;
    }
    if (Math.random() > 0.62) return;
    const ctx = this.ctx;
    const dest = this.ambientGraph.surfaceGain;
    const baseFreq = 2150 + Math.random() * 650;
    const chirpCount = Math.random() > 0.45 ? 2 : 1;

    for (let i = 0; i < chirpCount; i += 1) {
      const startAt = ctx.currentTime + i * 0.11;
      const dur = 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, startAt);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.28, startAt + dur * 0.45);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.94, startAt + dur);
      gain.gain.setValueAtTime(0.0001, startAt);
      gain.gain.linearRampToValueAtTime(0.016, startAt + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + dur);
      osc.connect(gain);
      gain.connect(dest);
      osc.start(startAt);
      osc.stop(startAt + dur + 0.01);
    }
  }

  private applyGainLevels(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    const targetMaster = this.enabled ? this.masterVolume : 0;
    this.masterGain.gain.setTargetAtTime(targetMaster, now, 0.04);
    this.musicGain.gain.setTargetAtTime(this.musicVolume, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume, now, 0.04);
  }

  private applyAmbientGains(): void {
    if (!this.ctx || !this.ambientGraph) return;
    const now = this.ctx.currentTime;
    const active = this.enabled;
    const ugTarget = active && this.ambientState === 'underground' ? 1.0 : 0.0001;
    const surfTarget = active && this.ambientState === 'surface' ? 1.0 : 0.0001;
    const battleTarget = active && this.ambientState === 'battle' ? 1.0 : 0.0001;

    this.ambientGraph.undergroundGain.gain.setTargetAtTime(ugTarget, now, 0.28);
    this.ambientGraph.surfaceGain.gain.setTargetAtTime(surfTarget, now, 0.28);
    this.ambientGraph.battleGain.gain.setTargetAtTime(battleTarget, now, 0.24);
  }

  public getVolumes(): AudioVolumes {
    return {
      master: this.masterVolume,
      music: this.musicVolume,
      sfx: this.sfxVolume,
    };
  }

  public setMasterVolume(v: number): void {
    this.masterVolume = clamp01(v);
    this.applyGainLevels();
  }

  public setMusicVolume(v: number): void {
    this.musicVolume = clamp01(v);
    this.applyGainLevels();
  }

  public setSfxVolume(v: number): void {
    this.sfxVolume = clamp01(v);
    this.applyGainLevels();
  }

  public getAmbientState(): AmbientState {
    return this.ambientState;
  }

  public setAmbientState(state: AmbientState): void {
    if (this.ambientState === state) return;
    this.ambientState = state;
    if (this.ctx && this.ambientGraph) {
      this.applyAmbientGains();
    }
  }

  public stopAmbient(): void {
    this.setAmbientState('silent');
  }

  public toggleMute(): boolean {
    this.enabled = !this.enabled;
    if (!this.enabled) {
      this.stopBgm();
    }
    this.applyGainLevels();
    this.applyAmbientGains();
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
      this.playTone(freq, 0.12, 'square', 0.035, undefined, 'music');
    }, tempoMs);
  }

  public stopBgm(): void {
    this.bgmPlaying = false;
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  /**
   * 分級警戒警報：warning（一般波次警告）vs critical（基地入侵／Boss 緊急紅警）
   */
  public playAlarm(level: AlarmLevel): void {
    if (!this.enabled) return;
    const nowMs = Date.now();
    if (nowMs - this.lastAlarmAtMs < 240) return;
    this.lastAlarmAtMs = nowMs;

    if (level === 'warning') {
      // 雙層黃警：柔和上升脈衝＋次高頻提示音
      const pulses = [0, 210, 420];
      pulses.forEach((delay, idx) => {
        window.setTimeout(() => {
          if (!this.enabled) return;
          const up = idx % 2 === 0;
          this.playTone(up ? 580 : 760, 0.16, 'sawtooth', 0.055, up ? 760 : 580);
          this.playTone(up ? 290 : 380, 0.16, 'triangle', 0.045, up ? 380 : 290);
        }, delay);
      });
      return;
    }

    // 緊急紅警（Critical Invasion）：三層重疊急促警報（高頻蜂鳴＋主警笛＋低頻震動）
    const pulses = [0, 145, 290, 435];
    pulses.forEach((delay, idx) => {
      window.setTimeout(() => {
        if (!this.enabled) return;
        const high = idx % 2 === 0;
        this.playTone(high ? 720 : 1040, 0.125, 'sawtooth', 0.075, high ? 1040 : 720);
        this.playTone(high ? 1440 : 1680, 0.08, 'square', 0.035, high ? 1200 : 1440);
        this.playTone(155, 0.13, 'triangle', 0.07, 92);
      }, delay);
    });
  }

  /**
   * 勝利／敗北過場 Stinger 音效序列
   */
  public playStinger(kind: 'victory' | 'defeat'): void {
    if (!this.enabled) return;
    if (kind === 'victory') {
      const steps: Array<{ delay: number; freq: number; bass: number; dur: number }> = [
        { delay: 0, freq: 523.3, bass: 261.6, dur: 0.11 },
        { delay: 110, freq: 659.3, bass: 329.6, dur: 0.11 },
        { delay: 220, freq: 784.0, bass: 392.0, dur: 0.12 },
        { delay: 340, freq: 1046.5, bass: 523.3, dur: 0.16 },
        { delay: 500, freq: 784.0, bass: 392.0, dur: 0.11 },
        { delay: 620, freq: 1046.5, bass: 523.3, dur: 0.42 },
      ];
      steps.forEach((st, idx) => {
        window.setTimeout(() => {
          if (!this.enabled) return;
          this.playTone(st.freq, st.dur, 'square', 0.075);
          this.playTone(st.bass, st.dur, 'triangle', 0.065);
          if (idx === steps.length - 1) {
            this.playTone(1318.5, st.dur, 'triangle', 0.055);
          }
        }, st.delay);
      });
      return;
    }

    // 敗北／破產低沉下行 Stinger
    const steps: Array<{ delay: number; freq: number; endFreq: number; dur: number }> = [
      { delay: 0, freq: 293.7, endFreq: 277.2, dur: 0.18 },
      { delay: 190, freq: 261.6, endFreq: 246.9, dur: 0.18 },
      { delay: 380, freq: 233.1, endFreq: 220.0, dur: 0.22 },
      { delay: 600, freq: 196.0, endFreq: 110.0, dur: 0.46 },
    ];
    steps.forEach((st) => {
      window.setTimeout(() => {
        if (!this.enabled) return;
        this.playTone(st.freq, st.dur, 'sawtooth', 0.065, st.endFreq);
        this.playTone(st.freq * 0.5, st.dur, 'triangle', 0.07, st.endFreq * 0.5);
      }, st.delay);
    });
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
      case 'alarm':
      case 'alarm_warning':
        this.playAlarm('warning');
        break;
      case 'alarm_critical':
        this.playAlarm('critical');
        break;
      case 'transition':
        this.playTone(220, 0.18, 'triangle', 0.06, 440);
        window.setTimeout(() => {
          if (!this.enabled) return;
          this.playTone(440, 0.2, 'square', 0.045, 660);
        }, 90);
        break;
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
        this.playStinger('victory');
        break;
      case 'defeat':
        this.playStinger('defeat');
        break;
      case 'alert':
        this.playTone(660, 0.1, 'sawtooth', 0.07, 440);
        break;
      case 'trap':
        this.playTone(280, 0.06, 'sawtooth', 0.085, 820);
        this.playNoiseBurst(0.08, 0.07, 1100);
        break;
    }
  }

  private playNoiseBurst(durationSec: number, volume: number, cutoffHz: number): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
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
    gain.connect(this.sfxGain);
    src.start(now);
    src.stop(now + durationSec + 0.01);
  }

  private playTone(
    freq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    endFreq?: number,
    bus: 'sfx' | 'music' = 'sfx'
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const targetBus = bus === 'music' ? this.musicGain : this.sfxGain;
    if (!targetBus) return;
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
    gain.connect(targetBus);
    osc.start(now);
    osc.stop(now + durationSec + 0.01);
  }
}

export const audioSystem = new AudioSystem();
