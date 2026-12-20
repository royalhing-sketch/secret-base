import Phaser from 'phaser';

export type QualityTier = 'high' | 'medium' | 'low';
export type QualityMode = 'auto' | QualityTier;

export interface QualityProfile {
  readonly tier: QualityTier;
  /** 粒子數量與物件池上限倍率（1.0 / 0.5 / 0.25） */
  readonly particleScale: number;
  /** 是否啟用 WebGL postFX 外框光暈 */
  readonly glowEnabled: boolean;
  /** 是否啟用地下房間微動態渲染 */
  readonly roomMicroMotionEnabled: boolean;
  /** 房間微動態更新間隔（ms；0 表示每幀） */
  readonly roomMicroMotionIntervalMs: number;
  /** 基地巡邏人員動畫更新間隔（ms；0 表示每幀） */
  readonly ambientStaffIntervalMs: number;
  /** 是否啟用基地人員細部縮放／呼吸／搖擺動畫 */
  readonly ambientStaffFullVisuals: boolean;
}

export interface QualitySnapshot {
  readonly mode: QualityMode;
  readonly effectiveTier: QualityTier;
  readonly detectedTier: QualityTier;
  readonly detectionReasons: readonly string[];
  readonly rollingFps: number;
  readonly profile: QualityProfile;
}

export const QUALITY_STORAGE_KEY = 'secret_base_quality_mode';

export const QUALITY_MODE_ORDER: readonly QualityMode[] = ['auto', 'high', 'medium', 'low'];

export const QUALITY_MODE_LABELS: Record<QualityMode, string> = {
  auto: '自動',
  high: '高',
  medium: '中',
  low: '低',
};

export const QUALITY_TIER_LABELS: Record<QualityTier, string> = {
  high: '高',
  medium: '中',
  low: '低',
};

export const QUALITY_PROFILES: Record<QualityTier, QualityProfile> = {
  high: {
    tier: 'high',
    particleScale: 1.0,
    glowEnabled: true,
    roomMicroMotionEnabled: true,
    roomMicroMotionIntervalMs: 0,
    ambientStaffIntervalMs: 0,
    ambientStaffFullVisuals: true,
  },
  medium: {
    tier: 'medium',
    particleScale: 0.5,
    glowEnabled: false,
    roomMicroMotionEnabled: true,
    roomMicroMotionIntervalMs: 100,
    ambientStaffIntervalMs: 66,
    ambientStaffFullVisuals: true,
  },
  low: {
    tier: 'low',
    particleScale: 0.25,
    glowEnabled: false,
    roomMicroMotionEnabled: false,
    roomMicroMotionIntervalMs: 0,
    ambientStaffIntervalMs: 150,
    ambientStaffFullVisuals: false,
  },
};

const ROLLING_WINDOW_SIZE = 30;
const MIN_SAMPLES_FOR_AUTO = 8;
const MAX_VALID_FRAME_MS = 2000;

/** 遲滯與冷卻門檻，避免邊界幀率反覆震盪 */
const SEVERE_LOW_FPS = 12;
const SEVERE_LOW_SUSTAIN_MS = 1500;
const LOW_FPS_THRESHOLD = 24;
const LOW_FPS_SUSTAIN_MS = 3000;
const HIGH_FPS_THRESHOLD = 48;
const HIGH_FPS_SUSTAIN_MS = 6000;
const DOWNGRADE_COOLDOWN_MS = 4500;
const UPGRADE_COOLDOWN_MS = 12000;

const SOFTWARE_RENDERER_REGEX =
  /swiftshader|llvmpipe|softpipe|lavapipe|mesa\s+offscreen|microsoft basic render|software|warp/i;

type QualityListener = (snapshot: QualitySnapshot) => void;

function isQualityMode(value: unknown): value is QualityMode {
  return value === 'auto' || value === 'high' || value === 'medium' || value === 'low';
}

function tierRank(tier: QualityTier): number {
  switch (tier) {
    case 'low':
      return 0;
    case 'medium':
      return 1;
    case 'high':
      return 2;
  }
}

function minTier(a: QualityTier, b: QualityTier): QualityTier {
  return tierRank(a) <= tierRank(b) ? a : b;
}

function stepDownTier(tier: QualityTier): QualityTier {
  switch (tier) {
    case 'high':
      return 'medium';
    case 'medium':
      return 'low';
    case 'low':
      return 'low';
  }
}

function stepUpTier(tier: QualityTier): QualityTier {
  switch (tier) {
    case 'low':
      return 'medium';
    case 'medium':
      return 'high';
    case 'high':
      return 'high';
  }
}

/**
 * 自動畫質降級與硬體偵測系統：
 * 1) 啟動時偵測 CPU 核心數、裝置記憶體、WebGL 軟體渲染器（SwiftShader/llvmpipe 等）及行動小螢幕，決定初始畫質層級。
 * 2) 執行期以滾動平均 FPS＋遲滯＋冷卻機制自動升降畫質（高／中／低），避免震盪。
 * 3) 支援設定選單手動覆寫（自動／高／中／低）並持久化至 localStorage。
 */
class QualitySystem {
  private mode: QualityMode = 'auto';
  private detectedTier: QualityTier = 'high';
  private effectiveTier: QualityTier = 'high';
  private detectionReasons: string[] = [];
  private detectedOnce = false;

  private readonly frameTimes = new Float64Array(ROLLING_WINDOW_SIZE);
  private frameCursor = 0;
  private frameCount = 0;
  private frameSumMs = 0;
  private rollingFps = 60;

  private lowFpsDurationMs = 0;
  private severeLowFpsDurationMs = 0;
  private highFpsDurationMs = 0;
  private cooldownRemainingMs = 0;

  private readonly listeners = new Set<QualityListener>();

  constructor() {
    this.mode = this.loadSavedMode();
    this.effectiveTier = this.mode === 'auto' ? this.detectedTier : this.mode;
  }

  private loadSavedMode(): QualityMode {
    try {
      const saved = window.localStorage.getItem(QUALITY_STORAGE_KEY);
      if (isQualityMode(saved)) {
        return saved;
      }
    } catch {
      // 忽略瀏覽器儲存限制
    }
    return 'auto';
  }

  private persistMode(mode: QualityMode): void {
    try {
      window.localStorage.setItem(QUALITY_STORAGE_KEY, mode);
    } catch {
      // 忽略瀏覽器儲存限制
    }
  }

  private queryWebGlRendererInfo(game?: Phaser.Game): {
    isCanvasFallback: boolean;
    rendererString: string;
  } {
    let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;

    if (game?.renderer) {
      if (game.renderer.type === Phaser.CANVAS) {
        return { isCanvasFallback: true, rendererString: 'Canvas2D' };
      }
      const webglRenderer = game.renderer as Phaser.Renderer.WebGL.WebGLRenderer;
      if (webglRenderer.gl) {
        gl = webglRenderer.gl;
      }
    }

    let tempCanvas: HTMLCanvasElement | null = null;
    if (!gl && typeof document !== 'undefined') {
      try {
        tempCanvas = document.createElement('canvas');
        gl =
          (tempCanvas.getContext('webgl2') as WebGL2RenderingContext | null) ??
          (tempCanvas.getContext('webgl') as WebGLRenderingContext | null);
      } catch {
        gl = null;
      }
    }

    if (!gl) {
      return { isCanvasFallback: true, rendererString: '' };
    }

    let rendererStr = '';
    try {
      const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
      if (debugInfo) {
        const unmaskedRenderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
        const unmaskedVendor = gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL);
        const parts: string[] = [];
        if (typeof unmaskedVendor === 'string' && unmaskedVendor) parts.push(unmaskedVendor);
        if (typeof unmaskedRenderer === 'string' && unmaskedRenderer) parts.push(unmaskedRenderer);
        rendererStr = parts.join(' ');
      }
      if (!rendererStr) {
        const fallbackRenderer = gl.getParameter(gl.RENDERER);
        if (typeof fallbackRenderer === 'string') {
          rendererStr = fallbackRenderer;
        }
      }
    } catch {
      rendererStr = '';
    }

    if (tempCanvas) {
      try {
        const loseCtx = gl.getExtension('WEBGL_lose_context');
        loseCtx?.loseContext();
      } catch {
        // ignore
      }
    }

    return { isCanvasFallback: false, rendererString: rendererStr };
  }

  /**
   * 啟動時偵測低階裝置與軟體渲染器（僅執行一次，除非 force=true）
   */
  public detectDevice(game?: Phaser.Game, force = false): QualityTier {
    if (this.detectedOnce && !force) {
      return this.detectedTier;
    }
    this.detectedOnce = true;

    let tier: QualityTier = 'high';
    const reasons: string[] = [];
    let lowSpecPoints = 0;

    // 1. WebGL 軟體渲染器／Canvas 回退偵測
    const glInfo = this.queryWebGlRendererInfo(game);
    if (glInfo.isCanvasFallback) {
      tier = 'low';
      reasons.push('Canvas 渲染模式');
    } else if (glInfo.rendererString && SOFTWARE_RENDERER_REGEX.test(glInfo.rendererString)) {
      tier = 'low';
      reasons.push('軟體渲染器');
    }

    // 2. CPU 核心數偵測
    if (typeof navigator !== 'undefined') {
      const cores = navigator.hardwareConcurrency;
      if (typeof cores === 'number' && cores > 0) {
        if (cores <= 2) {
          tier = 'low';
          lowSpecPoints += 2;
          reasons.push(`低核心數(${cores})`);
        } else if (cores <= 4) {
          tier = minTier(tier, 'medium');
          lowSpecPoints += 1;
          reasons.push(`中低核心數(${cores})`);
        }
      }

      // 3. 裝置記憶體偵測（部分瀏覽器提供 navigator.deviceMemory）
      const navWithMem = navigator as Navigator & { deviceMemory?: number };
      const memGb = navWithMem.deviceMemory;
      if (typeof memGb === 'number' && memGb > 0) {
        if (memGb <= 2) {
          tier = 'low';
          lowSpecPoints += 2;
          reasons.push(`低記憶體(${memGb}GB)`);
        } else if (memGb <= 4) {
          tier = minTier(tier, 'medium');
          lowSpecPoints += 1;
          reasons.push(`中記憶體(${memGb}GB)`);
        }
      }
    }

    // 4. 行動裝置＋小螢幕偵測
    if (typeof window !== 'undefined' && typeof navigator !== 'undefined') {
      const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      const minDim = Math.min(window.innerWidth, window.innerHeight);
      if (hasTouch && minDim > 0 && minDim <= 768) {
        lowSpecPoints += 1;
        tier = minTier(tier, lowSpecPoints >= 2 ? 'low' : 'medium');
        reasons.push('行動小螢幕');
      }
    }

    this.detectedTier = tier;
    this.detectionReasons = reasons.length > 0 ? reasons : ['標準硬體'];

    if (this.mode === 'auto' && this.effectiveTier !== this.detectedTier) {
      this.effectiveTier = this.detectedTier;
      this.notifyListeners();
    }

    return this.detectedTier;
  }

  public getMode(): QualityMode {
    return this.mode;
  }

  public getEffectiveTier(): QualityTier {
    return this.effectiveTier;
  }

  public getProfile(): QualityProfile {
    return QUALITY_PROFILES[this.effectiveTier];
  }

  public getRollingFps(): number {
    return this.rollingFps;
  }

  public getSnapshot(): QualitySnapshot {
    return {
      mode: this.mode,
      effectiveTier: this.effectiveTier,
      detectedTier: this.detectedTier,
      detectionReasons: this.detectionReasons,
      rollingFps: this.rollingFps,
      profile: QUALITY_PROFILES[this.effectiveTier],
    };
  }

  /**
   * 切換畫質設定（自動／高／中／低），立即生效並寫入 localStorage
   */
  public setMode(nextMode: QualityMode): void {
    const prevMode = this.mode;
    const prevTier = this.effectiveTier;
    this.mode = nextMode;
    this.persistMode(nextMode);

    this.lowFpsDurationMs = 0;
    this.severeLowFpsDurationMs = 0;
    this.highFpsDurationMs = 0;
    this.cooldownRemainingMs = 0;

    this.effectiveTier = nextMode === 'auto' ? this.detectedTier : nextMode;

    if (prevMode !== this.mode || prevTier !== this.effectiveTier) {
      this.notifyListeners();
    }
  }

  /**
   * 每幀呼叫並傳入未截斷的 rawDeltaMs（真實幀間隔），計算滾動平均 FPS 並在自動模式下執行遲滯升降級
   */
  public recordFrame(rawDeltaMs: number): void {
    if (typeof document !== 'undefined' && document.hidden) {
      return;
    }
    if (!Number.isFinite(rawDeltaMs) || rawDeltaMs <= 0 || rawDeltaMs > MAX_VALID_FRAME_MS) {
      return;
    }

    // 更新固定長度環形緩衝區（零配置）
    if (this.frameCount < ROLLING_WINDOW_SIZE) {
      this.frameTimes[this.frameCursor] = rawDeltaMs;
      this.frameSumMs += rawDeltaMs;
      this.frameCount += 1;
      this.frameCursor = (this.frameCursor + 1) % ROLLING_WINDOW_SIZE;
    } else {
      const evicted = this.frameTimes[this.frameCursor] ?? 0;
      this.frameTimes[this.frameCursor] = rawDeltaMs;
      this.frameSumMs += rawDeltaMs - evicted;
      this.frameCursor = (this.frameCursor + 1) % ROLLING_WINDOW_SIZE;
    }

    if (this.frameSumMs > 0 && this.frameCount > 0) {
      this.rollingFps = Math.min(240, (this.frameCount * 1000) / this.frameSumMs);
    }

    // 手動指定畫質時嚴格尊重玩家覆寫，不自動升降級
    if (this.mode !== 'auto' || this.frameCount < MIN_SAMPLES_FOR_AUTO) {
      return;
    }

    if (this.cooldownRemainingMs > 0) {
      this.cooldownRemainingMs = Math.max(0, this.cooldownRemainingMs - rawDeltaMs);
      return;
    }

    const fps = this.rollingFps;
    if (fps < SEVERE_LOW_FPS) {
      this.severeLowFpsDurationMs += rawDeltaMs;
      this.lowFpsDurationMs += rawDeltaMs;
      this.highFpsDurationMs = 0;
      if (this.severeLowFpsDurationMs >= SEVERE_LOW_SUSTAIN_MS && this.effectiveTier !== 'low') {
        this.applyAutoTierChange(stepDownTier(this.effectiveTier), DOWNGRADE_COOLDOWN_MS);
      }
    } else if (fps < LOW_FPS_THRESHOLD) {
      this.severeLowFpsDurationMs = Math.max(0, this.severeLowFpsDurationMs - rawDeltaMs * 0.5);
      this.lowFpsDurationMs += rawDeltaMs;
      this.highFpsDurationMs = 0;
      if (this.lowFpsDurationMs >= LOW_FPS_SUSTAIN_MS && this.effectiveTier !== 'low') {
        this.applyAutoTierChange(stepDownTier(this.effectiveTier), DOWNGRADE_COOLDOWN_MS);
      }
    } else if (fps >= HIGH_FPS_THRESHOLD) {
      this.severeLowFpsDurationMs = 0;
      this.lowFpsDurationMs = 0;
      this.highFpsDurationMs += rawDeltaMs;
      if (this.highFpsDurationMs >= HIGH_FPS_SUSTAIN_MS && this.effectiveTier !== 'high') {
        this.applyAutoTierChange(stepUpTier(this.effectiveTier), UPGRADE_COOLDOWN_MS);
      }
    } else {
      // 遲滯緩衝區（24–48 FPS）：緩慢衰減計時器，避免邊界震盪
      this.severeLowFpsDurationMs = Math.max(0, this.severeLowFpsDurationMs - rawDeltaMs * 0.5);
      this.lowFpsDurationMs = Math.max(0, this.lowFpsDurationMs - rawDeltaMs * 0.5);
      this.highFpsDurationMs = Math.max(0, this.highFpsDurationMs - rawDeltaMs * 0.5);
    }
  }

  private applyAutoTierChange(nextTier: QualityTier, cooldownMs: number): void {
    if (nextTier === this.effectiveTier) return;
    this.effectiveTier = nextTier;
    this.lowFpsDurationMs = 0;
    this.severeLowFpsDurationMs = 0;
    this.highFpsDurationMs = 0;
    this.cooldownRemainingMs = cooldownMs;
    this.notifyListeners();
  }

  public onChange(listener: QualityListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notifyListeners(): void {
    const snap = this.getSnapshot();
    this.listeners.forEach((fn) => fn(snap));
  }
}

export const qualitySystem = new QualitySystem();
