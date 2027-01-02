import Phaser from 'phaser';
import { PALETTE, PALETTE_HEX } from '../config';
import {
  BOSS_WEAKNESS_BONUS_MULT,
  BossAIProfile,
  BossWeaknessType,
  formatBossWeaknesses,
  mapElementToWeakness,
  resolveBossProfileByNameOrId,
} from '../data/bossAI';
import type { SquadComboDef } from '../data/units';
import { PixelParticlePool } from '../graphics/particlePool';
import {
  createProceduralMotionState,
  isProceduralDeathDone,
  ProceduralMotionState,
  startProceduralSpecialCharge,
  stepProceduralMotion,
  triggerProceduralAttack,
  triggerProceduralBlock,
  triggerProceduralDeath,
  triggerProceduralHit,
  triggerProceduralSpecialBurst,
  WeightClass,
} from '../graphics/proceduralAnim';
import {
  getGiantActionAnimSpec,
  getGiantMonsterSheetFrame,
  getGiantMonsterVariantVisual,
  getGiantRobotSheetFrame,
  getR1HeroSheetFrame,
  getR1VillainSheetFrame,
  GIANT_MONSTERS_SHEET_KEY,
  GIANT_ROBOTS_SHEET_KEY,
  isExpandedHeroId,
  isExpandedVillainId,
  R1_HEROES_SHEET_KEY,
  R1_VILLAINS_SHEET_KEY,
  resolveStaffSpriteVisual,
  StaffVarietyRole,
} from '../graphics/rosterSprites';
import { audioSystem } from '../systems/audioSystem';
import {
  AttackResolution,
  BattleSimulator,
  Combatant,
  getSpecialTriggerRate,
} from '../systems/combat';
import { createSeededRng } from '../systems/mapSystem';
import type { PersonnelInstance } from '../systems/personnelSystem';
import { qualitySystem } from '../systems/qualitySystem';
import { BossIntroOverlay } from '../ui/storyPresentation';

export interface BattleLaunchData {
  squad: PersonnelInstance[];
  giantCombatants?: Combatant[];
  enemies: Combatant[];
  battleTitle: string;
  isBaseAssault: boolean;
  isMidBossDirect: boolean;
  activeCombo: SquadComboDef | null;
  seed: number;
  missionId?: number;
}

export interface BattleFinishedPayload {
  victory: boolean;
  isBaseAssault: boolean;
  isMidBossDirect: boolean;
  survivors: Array<{ id: string; hp: number; survived: boolean }>;
}

interface BattleActorVisual {
  combatant: Combatant;
  sprite: Phaser.GameObjects.Sprite;
  shadow: Phaser.GameObjects.Image;
  motion: ProceduralMotionState;
  baseY: number;
  facingDir: 1 | -1;
  isMelee: boolean;
  deathTriggered: boolean;
}

const ELEM_LABEL: Record<string, string> = {
  light: '光',
  dark: '闇',
  fire: '火',
  water: '水',
  earth: '地',
  wind: '風',
  none: '無',
};

const STAGE_GROUND_Y = -88;

/**
 * BattleScene（T5／T6／T10／T11／T13 戰鬥系統）：
 * 支援中Boss 親征、敵方司令決戰、部隊組合技、巨大兵器出擊、1x/2x/4x 加速、跳過戰鬥，
 * 並以程式化骨骼狀態機即時演繹 attack / block / hurt / special / death 動作。
 */
export class BattleScene extends Phaser.Scene {
  private sim!: BattleSimulator;
  private battleTitle = '戰術戰鬥';
  private isBaseAssault = false;
  private isMidBossDirect = false;
  private missionId = 1;
  private battleSpeed: 1 | 2 | 4 = 2;
  private tickAccumMs = 0;
  private skippedToEnd = false;

  private bossCombatant: Combatant | null = null;
  private bossProfile: BossAIProfile | null = null;
  private bossBaseAtk = 0;
  private bossBaseSpecial = 0;
  private bossPhase: 1 | 2 | 3 = 1;
  private bossWeaknessExposed = false;
  private bossDefeatShown = false;
  private bossTelegraphActive = false;
  private bossTelegraphSkillName = '';
  private bossTelegraphWarning = '';
  private bossCounterPrepared = false;
  private bossWeaknessHitThisRound = false;
  private bossNextTelegraphRound = 2;

  private rootContainer!: Phaser.GameObjects.Container;
  private stageLayer!: Phaser.GameObjects.Container;
  private auraGraphics!: Phaser.GameObjects.Graphics;
  private battleParticles!: PixelParticlePool;
  private actors: BattleActorVisual[] = [];
  private actorMap = new Map<string, BattleActorVisual>();

  private headerText!: Phaser.GameObjects.Text;
  private playerListText!: Phaser.GameObjects.Text;
  private enemyListText!: Phaser.GameObjects.Text;
  private logText!: Phaser.GameObjects.Text;
  private speedBtnText!: Phaser.GameObjects.Text;
  private returnBtn!: Phaser.GameObjects.Rectangle;
  private returnBtnText!: Phaser.GameObjects.Text;
  private bossStatusBannerBg!: Phaser.GameObjects.Rectangle;
  private bossStatusBannerText!: Phaser.GameObjects.Text;
  private counterBtn!: Phaser.GameObjects.Rectangle;
  private counterBtnText!: Phaser.GameObjects.Text;
  private weaknessToastText!: Phaser.GameObjects.Text;
  private bossIntroOverlay: BossIntroOverlay | null = null;
  private bossIntroActive = false;

  constructor() {
    super({ key: 'BattleScene' });
  }

  public init(data: BattleLaunchData): void {
    this.battleTitle = data.battleTitle ?? '戰術戰鬥';
    this.isBaseAssault = data.isBaseAssault === true;
    this.isMidBossDirect = data.isMidBossDirect === true;
    this.missionId = data.missionId ?? 1;
    this.battleSpeed = 2;
    this.tickAccumMs = 0;
    this.bossPhase = 1;
    this.bossWeaknessExposed = false;
    this.bossDefeatShown = false;
    this.bossTelegraphActive = false;
    this.bossTelegraphSkillName = '';
    this.bossTelegraphWarning = '';
    this.bossCounterPrepared = false;
    this.bossWeaknessHitThisRound = false;
    this.bossNextTelegraphRound = 2;
    this.skippedToEnd = false;
    this.bossIntroActive = false;
    this.actors = [];
    this.actorMap.clear();

    const squadPlayers: Combatant[] = (data.squad ?? []).map((u, idx) => ({
      id: u.id,
      name: u.name,
      side: 'player',
      size: u.size,
      flying: u.flying,
      element: u.element,
      hp: u.hp,
      maxHp: u.maxHp,
      atk: u.atk,
      def: u.def,
      special: u.special,
      staggerRemaining: 0,
      canTriggerGiantHit: idx === 0,
    }));

    const giantPlayers: Combatant[] = (data.giantCombatants ?? []).map((g) => ({
      ...g,
    }));
    const players: Combatant[] = [...giantPlayers, ...squadPlayers];

    const enemies: Combatant[] = (data.enemies ?? []).map((e) => ({ ...e }));

    this.sim = new BattleSimulator(
      players,
      enemies,
      createSeededRng(data.seed ?? 20261204),
      data.activeCombo ?? null
    );

    const boss =
      this.sim.enemies.find(
        (e) =>
          e.name.includes('[司令]') ||
          e.name.includes('[中Boss]') ||
          e.id.startsWith('cmd_enemy_') ||
          e.id.startsWith('mb_')
      ) ??
      this.sim.enemies.find((e) => e.size === 'giant') ??
      null;
    this.bossCombatant = boss;
    if (boss) {
      this.bossBaseAtk = boss.atk;
      this.bossBaseSpecial = boss.special;
      this.bossProfile = resolveBossProfileByNameOrId(boss.id, boss.name, this.missionId);
      const weakLabel = formatBossWeaknesses(this.bossProfile.weaknesses);
      this.sim.logs.push(
        `🔍 弱點情報：【${this.bossProfile.name}】弱點為 ${weakLabel}（命中追加 +35% 傷害）！`
      );
    } else {
      this.bossProfile = null;
    }

    audioSystem.playSfx('alert');
  }

  public create(): void {
    this.scene.bringToTop('BattleScene');
    this.registry.set('pointerOverUI', true);

    this.rootContainer = this.add.container(
      this.scale.width / 2,
      this.scale.height / 2
    );

    const backdrop = this.add.rectangle(0, 0, 2400, 1600, PALETTE_HEX.VOID_BLACK, 0.85);
    backdrop.setOrigin(0.5, 0.5);
    backdrop.setInteractive();

    const frame = this.add.rectangle(0, 0, 780, 540, PALETTE_HEX.DEEP_NAVY, 0.98);
    frame.setOrigin(0.5, 0.5);
    frame.setStrokeStyle(3, PALETTE_HEX.CYBER_CYAN, 1);

    this.headerText = this.add.text(-366, -252, '', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: PALETTE.GOLD_BRIGHT,
    });

    const speedBtn = this.add.rectangle(168, -242, 94, 24, PALETTE_HEX.SLATE_BLUE, 1);
    speedBtn.setStrokeStyle(1, PALETTE_HEX.GOLD_BRIGHT, 1);
    speedBtn.setInteractive({ useHandCursor: true });
    speedBtn.on('pointerdown', () => {
      this.battleSpeed =
        this.battleSpeed === 1 ? 2 : this.battleSpeed === 2 ? 4 : 1;
      this.renderSnapshot();
    });
    this.speedBtnText = this.add.text(168, -242, '速度：2x', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: PALETTE.PURE_WHITE,
    });
    this.speedBtnText.setOrigin(0.5, 0.5);

    const skipBtn = this.add.rectangle(292, -242, 126, 24, PALETTE_HEX.AMBER_ORANGE, 1);
    skipBtn.setStrokeStyle(1, PALETTE_HEX.PURE_WHITE, 1);
    skipBtn.setInteractive({ useHandCursor: true });
    skipBtn.on('pointerdown', () => {
      this.skippedToEnd = true;
      let guard = 0;
      while (!this.sim.finished && guard < 100) {
        this.stepBattleRoundWithBossAI();
        guard += 1;
      }
      this.syncStageActors();
      this.syncFinalDeathStates();
      this.renderSnapshot();
    });
    const skipText = this.add.text(292, -242, '跳過戰鬥 >>', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: PALETTE.VOID_BLACK,
    });
    skipText.setOrigin(0.5, 0.5);

    this.bossStatusBannerBg = this.add.rectangle(0, -214, 730, 26, PALETTE_HEX.VOID_BLACK, 0.92);
    this.bossStatusBannerBg.setStrokeStyle(1.5, PALETTE_HEX.GOLD_BRIGHT, 0.9);
    this.bossStatusBannerBg.setVisible(false);
    this.bossStatusBannerText = this.add.text(-354, -214, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.GOLD_BRIGHT,
      wordWrap: { width: 570 },
    });
    this.bossStatusBannerText.setOrigin(0, 0.5);
    this.bossStatusBannerText.setVisible(false);

    this.counterBtn = this.add.rectangle(292, -214, 134, 22, PALETTE_HEX.CRIMSON_RED, 1);
    this.counterBtn.setStrokeStyle(1.5, PALETTE_HEX.GOLD_BRIGHT, 1);
    this.counterBtn.setInteractive({ useHandCursor: true });
    this.counterBtn.setVisible(false);
    this.counterBtn.on('pointerdown', () => {
      if (!this.bossTelegraphActive || this.bossCounterPrepared || this.sim.finished) return;
      this.bossCounterPrepared = true;
      audioSystem.playSfx('special');
      this.sim.logs.push('⚡ 我方已進入【破招閃避陣型】，準備反制 Boss 大招！');
      this.renderSnapshot();
    });
    this.counterBtnText = this.add.text(292, -214, '⚡ 破招防禦', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.GOLD_BRIGHT,
    });
    this.counterBtnText.setOrigin(0.5, 0.5);
    this.counterBtnText.setVisible(false);

    this.weaknessToastText = this.add.text(186, -158, '', {
      fontFamily: 'monospace',
      fontSize: '13px',
      fontStyle: 'bold',
      color: PALETTE.GOLD_BRIGHT,
      backgroundColor: PALETTE.VOID_BLACK,
      padding: { x: 6, y: 2 },
    });
    this.weaknessToastText.setOrigin(0.5, 0.5);
    this.weaknessToastText.setVisible(false);

    // 戰術動作舞台（即時呈現我方與敵方角色之待機／攻防／格擋／必殺／倒下動作）
    const stageBg = this.add.rectangle(0, -134, 730, 130, PALETTE_HEX.VOID_BLACK, 0.78);
    stageBg.setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 0.9);
    const stageGround = this.add.rectangle(0, STAGE_GROUND_Y + 6, 722, 2, PALETTE_HEX.SLATE_BLUE, 0.9);
    const vsDivider = this.add.text(0, -182, 'VS', {
      fontFamily: 'monospace',
      fontSize: '13px',
      fontStyle: 'bold',
      color: PALETTE.GOLD_BRIGHT,
    });
    vsDivider.setOrigin(0.5, 0.5);

    this.stageLayer = this.add.container(0, 0);
    this.auraGraphics = this.add.graphics();

    const leftBox = this.add.rectangle(-186, 16, 356, 152, PALETTE_HEX.SLATE_BLUE, 0.55);
    leftBox.setStrokeStyle(1, PALETTE_HEX.CYBER_CYAN, 1);
    const leftTitle = this.add.text(-350, -52, '我方出擊小隊（頭 4 人先行）', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: PALETTE.CYBER_CYAN,
    });
    this.playerListText = this.add.text(-350, -32, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.PURE_WHITE,
      lineSpacing: 4,
    });

    const rightBox = this.add.rectangle(186, 16, 356, 152, PALETTE_HEX.SLATE_BLUE, 0.55);
    rightBox.setStrokeStyle(1, PALETTE_HEX.CRIMSON_RED, 1);
    const rightTitle = this.add.text(22, -52, '敵方部隊', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: PALETTE.CRIMSON_RED,
    });
    this.enemyListText = this.add.text(22, -32, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.PURE_WHITE,
      lineSpacing: 4,
    });

    const logBox = this.add.rectangle(0, 164, 730, 120, PALETTE_HEX.VOID_BLACK, 0.92);
    logBox.setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 1);
    this.logText = this.add.text(-352, 112, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.SILVER_MIST,
      lineSpacing: 4,
      wordWrap: { width: 704 },
    });

    this.returnBtn = this.add.rectangle(0, 244, 200, 30, PALETTE_HEX.EMERALD_GREEN, 1);
    this.returnBtn.setStrokeStyle(2, PALETTE_HEX.PURE_WHITE, 1);
    this.returnBtn.setInteractive({ useHandCursor: true });
    this.returnBtn.setVisible(false);
    this.returnBtn.on('pointerdown', () => {
      this.finishAndReturn();
    });

    this.returnBtnText = this.add.text(0, 244, '返回秘密基地', {
      fontFamily: 'monospace',
      fontSize: '13px',
      color: PALETTE.VOID_BLACK,
    });
    this.returnBtnText.setOrigin(0.5, 0.5);
    this.returnBtnText.setVisible(false);

    this.rootContainer.add([
      backdrop,
      frame,
      this.headerText,
      speedBtn,
      this.speedBtnText,
      skipBtn,
      skipText,
      stageBg,
      stageGround,
      vsDivider,
      this.stageLayer,
      this.auraGraphics,
      leftBox,
      leftTitle,
      this.playerListText,
      rightBox,
      rightTitle,
      this.enemyListText,
      logBox,
      this.logText,
      this.bossStatusBannerBg,
      this.bossStatusBannerText,
      this.counterBtn,
      this.counterBtnText,
      this.weaknessToastText,
      this.returnBtn,
      this.returnBtnText,
    ]);

    this.battleParticles = new PixelParticlePool(this, 64, 100);
    this.battleParticles.setParticleScale(qualitySystem.getProfile().particleScale);

    const onResize = (): void => {
      if (this.rootContainer && this.rootContainer.scene) {
        this.rootContainer.setPosition(this.scale.width / 2, this.scale.height / 2);
      }
      this.bossIntroOverlay?.resize(this.scale.width, this.scale.height);
    };
    this.scale.on('resize', onResize);

    const onKeyEsc = (): void => {
      if (this.bossIntroOverlay?.isActive()) {
        this.bossIntroOverlay.skipImmediate();
      }
    };
    const onKeyAdvance = (): void => {
      if (this.bossIntroOverlay?.isActive()) {
        this.bossIntroOverlay.skipOrAdvance();
      }
    };
    this.input.keyboard?.on('keydown-ESC', onKeyEsc);
    this.input.keyboard?.on('keydown-SPACE', onKeyAdvance);
    this.input.keyboard?.on('keydown-ENTER', onKeyAdvance);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', onResize);
      this.input.keyboard?.off('keydown-ESC', onKeyEsc);
      this.input.keyboard?.off('keydown-SPACE', onKeyAdvance);
      this.input.keyboard?.off('keydown-ENTER', onKeyAdvance);
      this.bossIntroOverlay?.destroy();
      this.bossIntroOverlay = null;
      this.bossIntroActive = false;
      this.battleParticles?.destroy();
      this.actors = [];
      this.actorMap.clear();
    });

    this.syncStageActors();
    this.renderSnapshot();

    if (this.bossCombatant && this.bossProfile) {
      const bp = this.bossProfile;
      this.bossIntroOverlay = new BossIntroOverlay(this, 200);
      this.bossIntroActive = true;
      this.bossIntroOverlay.play(
        {
          bossId: bp.id,
          bossName: bp.name,
          bossTitle: bp.title ?? (this.bossCombatant.size === 'giant' ? '超大型巨獸威脅' : '暗黑帝國強敵'),
          introLine: bp.introLine ?? bp.weaknessHint,
          weaknessSummary: formatBossWeaknesses(bp.weaknesses),
          accentColor: bp.accentColor,
          isGiantMonster: this.bossCombatant.size === 'giant',
        },
        () => {
          this.bossIntroActive = false;
        }
      );
    }
  }

  public update(_time: number, delta: number): void {
    const clampedDelta = delta > 50 ? 50 : delta;
    const tier = qualitySystem.getEffectiveTier();

    if (this.auraGraphics) {
      this.auraGraphics.clear();
    }

    for (let i = 0; i < this.actors.length; i += 1) {
      const actor = this.actors[i]!;
      if (!actor.sprite.active) continue;
      stepProceduralMotion(
        actor.sprite,
        actor.shadow,
        actor.motion,
        clampedDelta,
        actor.baseY,
        false,
        actor.facingDir,
        this.auraGraphics,
        null,
        tier,
        false
      );
      if (isProceduralDeathDone(actor.motion)) {
        actor.sprite.setVisible(false);
        actor.shadow.setVisible(false);
      }
    }

    if (this.battleParticles) {
      this.battleParticles.update(clampedDelta);
    }

    this.bossIntroOverlay?.update(clampedDelta);
    if (this.bossIntroActive) return;

    if (this.sim.finished) return;

    const roundIntervalMs = 1100 / this.battleSpeed;
    this.tickAccumMs += clampedDelta;
    if (this.tickAccumMs >= roundIntervalMs) {
      this.tickAccumMs = 0;
      this.stepBattleRoundWithBossAI();
      this.syncStageActors();
      this.playRoundEvents(this.sim.lastRoundEvents, roundIntervalMs);
      this.renderSnapshot();
    }
  }

  private getCombatantWeaknessTypes(unit: Combatant): BossWeaknessType[] {
    const types: BossWeaknessType[] = [];
    const elemType = mapElementToWeakness(unit.element);
    if (elemType) types.push(elemType);
    if (unit.size === 'giant') {
      if (!types.includes('artillery')) types.push('artillery');
    } else if (!types.includes('firearms')) {
      types.push('firearms');
    }
    return types;
  }

  private showWeaknessToast(label: string): void {
    if (!this.weaknessToastText || !this.weaknessToastText.scene) return;
    this.tweens.killTweensOf(this.weaknessToastText);
    this.weaknessToastText
      .setText(label)
      .setPosition(186, -148)
      .setAlpha(1)
      .setVisible(true);
    this.tweens.add({
      targets: this.weaknessToastText,
      y: -168,
      alpha: 0,
      duration: 850,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        if (this.weaknessToastText?.scene) this.weaknessToastText.setVisible(false);
      },
    });
  }

  private stepBattleRoundWithBossAI(): void {
    const boss = this.bossCombatant;
    const profile = this.bossProfile;
    this.bossWeaknessHitThisRound = false;

    // 1. 若 Boss 上回合已蓄力預警，本回合結算大招或破招反擊
    if (boss && profile && boss.hp > 0 && this.bossTelegraphActive) {
      this.bossTelegraphActive = false;
      const pFront = this.sim.getFrontline('player');
      if (this.bossCounterPrepared) {
        const counterDmg = Math.max(18, Math.round(boss.maxHp * 0.08));
        boss.hp = Math.max(0, boss.hp - counterDmg);
        this.sim.logs.push(
          `★ 破招成功！中斷【${this.bossTelegraphSkillName}】並反擊造成 ${counterDmg} 傷害！`
        );
        this.showWeaknessToast(`★ 破招反擊 -${counterDmg}！`);
        audioSystem.playSfx('special');
      } else {
        const skillDmgBase = Math.max(
          16,
          Math.round(boss.special * (this.bossPhase === 3 ? 0.58 : this.bossPhase === 2 ? 0.5 : 0.42))
        );
        for (const p of pFront) {
          const dmg = Math.max(6, Math.round(skillDmgBase - p.def * 0.35));
          p.hp = Math.max(0, p.hp - dmg);
        }
        this.sim.logs.push(
          `💥 ${profile.name} 發動大招【${this.bossTelegraphSkillName}】橫掃我方前線（各受約 ${skillDmgBase} 衝擊）！`
        );
        audioSystem.playSfx('explosion');
      }
      this.bossCounterPrepared = false;
      this.bossNextTelegraphRound = this.sim.round + (this.bossPhase >= 2 ? 2 : 3);
    }

    // 2. 執行標準回合攻防
    this.sim.stepRound();

    if (!boss || !profile) return;

    // 3. 檢查我方前線是否命中 Boss 弱點（追加 +35% 弱點傷害與對白回饋）
    if (boss.hp > 0 && !this.sim.finished) {
      const pFront = this.sim.getFrontline('player');
      let bonusTotal = 0;
      let matchedWeakness: BossWeaknessType | null = null;
      for (const u of pFront) {
        const atkTypes = this.getCombatantWeaknessTypes(u);
        const hitType = atkTypes.find((t) => profile.weaknesses.includes(t));
        if (hitType) {
          matchedWeakness = hitType;
          const bonus = Math.max(
            4,
            Math.round(Math.max(1, u.atk - boss.def * 0.65) * (BOSS_WEAKNESS_BONUS_MULT - 1))
          );
          bonusTotal += bonus;
        }
      }
      if (matchedWeakness && bonusTotal > 0) {
        boss.hp = Math.max(0, boss.hp - bonusTotal);
        this.bossWeaknessHitThisRound = true;
        this.sim.logs.push(
          `⚡ 弱點命中！命中 ${profile.name} 弱點追加 +${bonusTotal} 傷害（+35%）！`
        );
        this.showWeaknessToast(`⚡ 弱點命中 +${bonusTotal}！`);
        if (!this.bossWeaknessExposed) {
          this.bossWeaknessExposed = true;
          this.sim.logs.push(profile.weaknessExposedLine);
          this.game.events.emit('cutscene:show', {
            header: `⚡ 弱點暴露 // ${profile.name}`,
            lines: [profile.weaknessExposedLine],
            durationMs: 2400,
            speakerSide: 'enemy',
          });
        }
      }
    }

    // 4. 檢查 Boss 階段轉換（HP <= 65% 進 Phase 2，<= 30% 進 Phase 3）
    if (boss.hp > 0 && !this.sim.finished) {
      const hpRatio = boss.maxHp > 0 ? boss.hp / boss.maxHp : 0;
      for (const ph of profile.phases) {
        if (this.bossPhase < ph.phase && hpRatio <= ph.hpThresholdRatio) {
          this.bossPhase = ph.phase;
          boss.atk = Math.round(this.bossBaseAtk * ph.atkMult);
          boss.special = Math.round(this.bossBaseSpecial * ph.atkMult);
          this.sim.logs.push(
            `🔥 BOSS 階段轉換！【${profile.name}】進入 ${ph.title}（攻擊與必殺大幅提升）！`
          );
          this.sim.logs.push(ph.dialogueLine);
          audioSystem.playSfx('alarm');
          this.game.events.emit('boss:phaseChange', {
            bossName: profile.name,
            phase: ph.phase,
            phaseTitle: ph.title,
            dialogueLine: ph.dialogueLine,
            weaknessSummary: formatBossWeaknesses(profile.weaknesses),
          });
          this.game.events.emit('cutscene:show', {
            header: `🔥 PHASE ${ph.phase} // ${ph.title}`,
            lines: [ph.dialogueLine],
            durationMs: 2800,
            speakerSide: 'enemy',
          });
          break;
        }
      }
    }

    // 5. 若 Boss 仍存活且到達蓄力回合，發佈技能預警（給玩家下回合破招／閃避視窗）
    if (
      boss.hp > 0 &&
      !this.sim.finished &&
      !this.bossTelegraphActive &&
      this.sim.round >= this.bossNextTelegraphRound
    ) {
      const activePhaseSpec = profile.phases.find((p) => p.phase === this.bossPhase);
      this.bossTelegraphActive = true;
      this.bossCounterPrepared = this.bossWeaknessHitThisRound;
      this.bossTelegraphSkillName = activePhaseSpec?.skillName ?? profile.baseSkillName;
      this.bossTelegraphWarning = activePhaseSpec?.telegraphWarning ?? profile.baseTelegraphWarning;
      this.sim.logs.push(this.bossTelegraphWarning);
      audioSystem.playSfx('alert');
    }

    // 6. 若 Boss 陣亡，觸發敗北台詞並確認勝負狀態
    if (boss.hp <= 0 && !this.bossDefeatShown) {
      this.bossDefeatShown = true;
      this.bossTelegraphActive = false;
      this.sim.logs.push(profile.defeatLine);
      this.game.events.emit('cutscene:show', {
        header: `🏆 BOSS 擊破 // ${profile.name}`,
        lines: [profile.defeatLine],
        durationMs: 2800,
        speakerSide: 'enemy',
      });
      if (!this.sim.enemies.some((e) => e.hp > 0)) {
        this.sim.finished = true;
        this.sim.victory = true;
        this.sim.logs.push('🎉 勝利！成功殲滅全部敵方目標！');
      }
    }
  }

  private createActorVisual(
    c: Combatant,
    slotIdx: number
  ): BattleActorVisual {
    const isPlayer = c.side === 'player';
    const isGiant = c.size === 'giant';
    const facingDir: 1 | -1 = isPlayer ? 1 : -1;
    const slotX = isPlayer
      ? -115 - slotIdx * 66
      : 115 + slotIdx * 66;
    const baseY = c.flying ? STAGE_GROUND_Y - 16 : STAGE_GROUND_Y;

    const shadow = this.add
      .image(slotX, STAGE_GROUND_Y + 2, 'unit-shadow')
      .setOrigin(0.5, 0.5)
      .setScale(isGiant ? 2.0 : 1.0);

    const sprite = this.createCombatantSprite(c, slotX, baseY);
    // 確保面向戰場中央
    if (isPlayer) {
      if (getR1VillainSheetFrame(c.id) !== undefined || getGiantMonsterSheetFrame(c.id) !== undefined) {
        sprite.setFlipX(true);
      }
    } else {
      if (
        getR1HeroSheetFrame(c.id) !== undefined ||
        getGiantRobotSheetFrame(c.id) !== undefined ||
        sprite.texture.key === 'wolverine-sheet' ||
        sprite.texture.key.startsWith('staff-') ||
        sprite.texture.key.startsWith('hero-')
      ) {
        sprite.setFlipX(true);
      }
    }

    this.stageLayer.add([shadow, sprite]);

    const isHeroOrVillain = isExpandedHeroId(c.id) || isExpandedVillainId(c.id);
    const weightClass: WeightClass = isGiant ? 'giant' : isHeroOrVillain ? 'hero' : 'light';
    const motion = createProceduralMotionState(sprite, shadow, {
      isGiant,
      isFlying: c.flying,
      weightClass,
      phaseOffset: slotIdx * 1.17 + (isPlayer ? 0 : 0.6),
      heightOffsetY: isGiant ? 48 : 24,
    });

    const r1HFrame = getR1HeroSheetFrame(c.id);
    const isMelee =
      r1HFrame === 0 ||
      r1HFrame === 3 ||
      r1HFrame === 4 ||
      c.id === 'hero_h06' ||
      c.id === 'hero_h08' ||
      c.id === 'villain_v08' ||
      c.id === 'villain_v09' ||
      c.id === 'giant_g01' ||
      c.id === 'giant_g03' ||
      (!isHeroOrVillain && !isGiant && isPlayer && slotIdx === 0);

    return {
      combatant: c,
      sprite,
      shadow,
      motion,
      baseY,
      facingDir,
      isMelee,
      deathTriggered: false,
    };
  }

  private createCombatantSprite(
    c: Combatant,
    x: number,
    y: number
  ): Phaser.GameObjects.Sprite {
    const isGiant = c.size === 'giant';
    const giantFrame = getGiantRobotSheetFrame(c.id);
    if (giantFrame !== undefined && this.textures.exists(GIANT_ROBOTS_SHEET_KEY)) {
      return this.add
        .sprite(x, y, GIANT_ROBOTS_SHEET_KEY, giantFrame)
        .setOrigin(0.5, 1)
        .setDisplaySize(96, 96);
    }
    const monsterActionSpec = getGiantActionAnimSpec(c.id);
    if (
      monsterActionSpec &&
      getGiantMonsterSheetFrame(c.id) !== undefined &&
      this.textures.exists(monsterActionSpec.sheetKey)
    ) {
      const variant = getGiantMonsterVariantVisual(c.id);
      const size = Math.round(96 * (variant?.scaleMult ?? 1));
      const spr = this.add
        .sprite(x, y, monsterActionSpec.sheetKey, monsterActionSpec.idleFrame)
        .setOrigin(0.5, 1)
        .setDisplaySize(size, size);
      if (variant) spr.setTint(variant.tint);
      return spr;
    }
    const monsterFrame = getGiantMonsterSheetFrame(c.id);
    if (monsterFrame !== undefined && this.textures.exists(GIANT_MONSTERS_SHEET_KEY)) {
      const variant = getGiantMonsterVariantVisual(c.id);
      const size = Math.round(96 * (variant?.scaleMult ?? 1));
      const spr = this.add
        .sprite(x, y, GIANT_MONSTERS_SHEET_KEY, monsterFrame)
        .setOrigin(0.5, 1)
        .setDisplaySize(size, size);
      if (variant) spr.setTint(variant.tint);
      return spr;
    }
    const heroFrame = getR1HeroSheetFrame(c.id);
    if (heroFrame !== undefined && this.textures.exists(R1_HEROES_SHEET_KEY)) {
      return this.add
        .sprite(x, y, R1_HEROES_SHEET_KEY, heroFrame)
        .setOrigin(0.5, 1)
        .setDisplaySize(54, 54);
    }
    const villainFrame = getR1VillainSheetFrame(c.id);
    if (villainFrame !== undefined && this.textures.exists(R1_VILLAINS_SHEET_KEY)) {
      return this.add
        .sprite(x, y, R1_VILLAINS_SHEET_KEY, villainFrame)
        .setOrigin(0.5, 1)
        .setDisplaySize(54, 54);
    }
    if (this.textures.exists(`sprite-${c.id}-walk-0`)) {
      const smallSize = c.id === 'hero_h06' ? 46 : 48;
      return this.add
        .sprite(x, y, `sprite-${c.id}-walk-0`)
        .setOrigin(0.5, 1)
        .setDisplaySize(isGiant ? 88 : smallSize, isGiant ? 88 : smallSize);
    }
    if (isGiant) {
      if (c.side === 'player' && this.textures.exists('hero-mech-sheet')) {
        return this.add
          .sprite(x, y, 'hero-mech-sheet', 0)
          .setOrigin(0.5, 1)
          .setDisplaySize(86, 92);
      }
      if (c.side === 'enemy' && this.textures.exists('enemy-mech-sheet')) {
        return this.add
          .sprite(x, y, 'enemy-mech-sheet', 0)
          .setOrigin(0.5, 1)
          .setDisplaySize(86, 92);
      }
      const fallbackGiant =
        c.side === 'player'
          ? this.textures.exists('hero-mech-0')
            ? 'hero-mech-0'
            : 'staff-guard-0'
          : this.textures.exists('enemy-mech-0')
            ? 'enemy-mech-0'
            : 'enemy-trooper-0';
      return this.add
        .sprite(x, y, fallbackGiant)
        .setOrigin(0.5, 1)
        .setDisplaySize(84, 84);
    }

    if (c.side === 'player') {
      if (this.textures.exists('wolverine-sheet') && c.canTriggerGiantHit) {
        return this.add
          .sprite(x, y, 'wolverine-sheet', 0)
          .setOrigin(0.5, 1)
          .setDisplaySize(48, 48);
      }
      const soldierRole: StaffVarietyRole =
        (c.id.charCodeAt(c.id.length - 1) || 0) % 2 === 0 ? 'soldier_man' : 'soldier_woman';
      const soldierVisual = resolveStaffSpriteVisual(this.textures, soldierRole);
      if (soldierVisual.isVarietySheet) {
        return this.add
          .sprite(x, y, soldierVisual.textureKey, soldierVisual.frame)
          .setOrigin(0.5, 1)
          .setDisplaySize(52, 52);
      }
      const key = this.textures.exists('staff-guard-sheet')
        ? 'staff-guard-sheet'
        : 'staff-guard-0';
      return this.add
        .sprite(x, y, key, 0)
        .setOrigin(0.5, 1)
        .setDisplaySize(46, 46);
    }

    const enemyKey = this.textures.exists('enemy-trooper-sheet')
      ? 'enemy-trooper-sheet'
      : 'enemy-trooper-0';
    return this.add
      .sprite(x, y, enemyKey, 0)
      .setOrigin(0.5, 1)
      .setDisplaySize(46, 46);
  }

  private syncStageActors(): void {
    const pFront = this.sim.getFrontline('player');
    const eFront = this.sim.getFrontline('enemy');

    for (let i = 0; i < pFront.length; i += 1) {
      const c = pFront[i]!;
      if (!this.actorMap.has(c.id)) {
        const visual = this.createActorVisual(c, i);
        this.actorMap.set(c.id, visual);
        this.actors.push(visual);
      }
    }
    for (let i = 0; i < eFront.length; i += 1) {
      const c = eFront[i]!;
      if (!this.actorMap.has(c.id)) {
        const visual = this.createActorVisual(c, i);
        this.actorMap.set(c.id, visual);
        this.actors.push(visual);
      }
    }
  }

  private syncFinalDeathStates(): void {
    for (let i = 0; i < this.actors.length; i += 1) {
      const a = this.actors[i]!;
      if (a.combatant.hp <= 0 && !a.deathTriggered) {
        a.deathTriggered = true;
        triggerProceduralDeath(a.motion, -a.facingDir);
      }
    }
  }

  private playRoundEvents(
    events: readonly AttackResolution[],
    roundIntervalMs: number
  ): void {
    if (events.length === 0) return;
    const stepDelay = Math.min(
      115,
      Math.max(30, Math.floor((roundIntervalMs * 0.72) / events.length))
    );

    for (let i = 0; i < events.length; i += 1) {
      const ev = events[i]!;
      const delayMs = i * stepDelay;
      if (delayMs === 0) {
        this.applyAttackEventVisual(ev);
      } else {
        this.time.delayedCall(delayMs, () => {
          if (!this.scene.isActive() || this.skippedToEnd) return;
          this.applyAttackEventVisual(ev);
        });
      }
    }
  }

  private applyAttackEventVisual(ev: AttackResolution): void {
    const atkActor = this.actorMap.get(ev.attackerId);
    const defActor = this.actorMap.get(ev.defenderId);
    const originX = this.rootContainer.x;
    const originY = this.rootContainer.y;

    if (atkActor && atkActor.sprite.active && !atkActor.deathTriggered) {
      const dir = atkActor.facingDir;
      const worldX = originX + atkActor.sprite.x;
      const worldY = originY + atkActor.baseY - atkActor.motion.heightOffsetY;
      if (ev.usedSpecial || ev.usedCombo) {
        const chargeDur = Math.max(120, Math.round(160 / this.battleSpeed));
        const color = ev.usedCombo
          ? PALETTE_HEX.GOLD_BRIGHT
          : atkActor.combatant.side === 'player'
            ? PALETTE_HEX.CYBER_CYAN
            : PALETTE_HEX.AMBER_ORANGE;
        startProceduralSpecialCharge(atkActor.motion, chargeDur, color, dir);
        this.time.delayedCall(Math.round(chargeDur * 0.75), () => {
          if (!this.scene.isActive() || !atkActor.sprite.active || atkActor.deathTriggered) return;
          triggerProceduralSpecialBurst(
            atkActor.motion,
            originX + atkActor.sprite.x + dir * 16,
            worldY,
            color,
            PALETTE_HEX.PURE_WHITE,
            this.battleParticles,
            dir
          );
        });
        audioSystem.playSfx('special');
      } else {
        triggerProceduralAttack(
          atkActor.motion,
          dir,
          atkActor.isMelee ? 'melee' : 'ranged',
          atkActor.combatant.size === 'giant'
        );
        if (!atkActor.isMelee) {
          this.battleParticles.spawnMuzzleParticles(
            worldX + dir * 14,
            worldY,
            dir,
            atkActor.combatant.size === 'giant'
          );
        }
      }
    }

    if (defActor && defActor.sprite.active) {
      const knockDir = -defActor.facingDir;
      const defWorldX = originX + defActor.sprite.x;
      const defWorldY = originY + defActor.baseY - defActor.motion.heightOffsetY;
      const isGiant = defActor.combatant.size === 'giant';

      if (defActor.combatant.hp <= 0 && !defActor.deathTriggered) {
        defActor.deathTriggered = true;
        triggerProceduralDeath(defActor.motion, knockDir);
        this.battleParticles.spawnHitSparks(defWorldX, defWorldY, knockDir, isGiant);
        audioSystem.playSfx('explosion');
      } else if (ev.staggerBlocked || ev.damage === 0 || ev.elementMod === 'disadvantage') {
        triggerProceduralBlock(
          defActor.motion,
          knockDir,
          defWorldX,
          defWorldY,
          this.battleParticles
        );
        audioSystem.playSfx('click');
      } else if (!defActor.deathTriggered) {
        triggerProceduralHit(defActor.motion, knockDir, isGiant);
        this.battleParticles.spawnHitSparks(defWorldX, defWorldY, knockDir, isGiant);
        audioSystem.playSfx('hit');
      }
    }
  }

  private renderSnapshot(): void {
    const snap = this.sim.getSnapshot();
    const statusLabel = !snap.finished
      ? `R${snap.round} 交戰中`
      : snap.victory
        ? '戰鬥勝利！'
        : '戰鬥敗北';

    this.headerText.setText(`${this.battleTitle} — ${statusLabel}`);
    this.speedBtnText.setText(`速度：${this.battleSpeed}x`);

    const pLines = snap.playerFront.map((u) => {
      const spPct = Math.round(getSpecialTriggerRate(u.hp, u.maxHp) * 100);
      return (
        `${u.name} [${ELEM_LABEL[u.element] ?? '無'}]\n` +
        `  HP ${u.hp}/${u.maxHp}｜攻${u.atk} 防${u.def}｜必殺 ${spPct}%`
      );
    });
    if (snap.playerReserveCount > 0) {
      pLines.push(`（後備待命：${snap.playerReserveCount} 人）`);
    }
    if (snap.comboActive && snap.comboLabel) {
      pLines.push(`⚡ 組合技：${snap.comboLabel}`);
    }
    this.playerListText.setText(pLines.length > 0 ? pLines.join('\n') : '（全滅）');

    const eLines = snap.enemyFront.map((u) => {
      const sizeTag = u.size === 'giant' ? '大型' : '小型';
      const staggerTag = u.staggerRemaining > 0 ? ' 【硬直無效】' : '';
      const spPct = Math.round(getSpecialTriggerRate(u.hp, u.maxHp) * 100);
      const isBoss = this.bossCombatant !== null && u.id === this.bossCombatant.id;
      const phaseTag = isBoss ? ` [P${this.bossPhase}]` : '';
      const weakTag =
        isBoss && this.bossProfile
          ? `\n  弱點：${formatBossWeaknesses(this.bossProfile.weaknesses)}`
          : '';
      return (
        `${u.name} [${sizeTag}/${ELEM_LABEL[u.element] ?? '無'}]${phaseTag}${staggerTag}\n` +
        `  HP ${u.hp}/${u.maxHp}｜攻${u.atk} 防${u.def}｜必殺 ${spPct}%${weakTag}`
      );
    });
    this.enemyListText.setText(eLines.length > 0 ? eLines.join('\n') : '（敵軍全滅！）');

    if (this.bossProfile && this.bossCombatant && this.bossCombatant.hp > 0 && !snap.finished) {
      this.bossStatusBannerBg.setVisible(true);
      this.bossStatusBannerText.setVisible(true);
      if (this.bossTelegraphActive) {
        this.bossStatusBannerBg.setFillStyle(0x4a0d16, 0.96);
        this.bossStatusBannerBg.setStrokeStyle(2, PALETTE_HEX.CRIMSON_RED, 1);
        this.bossStatusBannerText.setColor(PALETTE.GOLD_BRIGHT);
        this.bossStatusBannerText.setText(
          this.bossCounterPrepared
            ? `⚡ 破招就緒！下回合將反制【${this.bossTelegraphSkillName}】！`
            : this.bossTelegraphWarning
        );
        this.counterBtn.setVisible(true);
        this.counterBtnText.setVisible(true);
        this.counterBtn.setFillStyle(
          this.bossCounterPrepared ? PALETTE_HEX.EMERALD_GREEN : PALETTE_HEX.CRIMSON_RED,
          1
        );
        this.counterBtnText.setText(this.bossCounterPrepared ? '✓ 破招就緒' : '⚡ 破招防禦');
        this.counterBtnText.setColor(
          this.bossCounterPrepared ? PALETTE.VOID_BLACK : PALETTE.GOLD_BRIGHT
        );
      } else {
        this.bossStatusBannerBg.setFillStyle(PALETTE_HEX.VOID_BLACK, 0.9);
        this.bossStatusBannerBg.setStrokeStyle(1.5, PALETTE_HEX.GOLD_BRIGHT, 0.85);
        this.bossStatusBannerText.setColor(PALETTE.SILVER_MIST);
        this.bossStatusBannerText.setText(
          `🎯 ${this.bossProfile.name} [階段 ${this.bossPhase}]｜弱點：${formatBossWeaknesses(this.bossProfile.weaknesses)}（+35% 傷害）`
        );
        this.counterBtn.setVisible(false);
        this.counterBtnText.setVisible(false);
      }
    } else {
      this.bossStatusBannerBg.setVisible(false);
      this.bossStatusBannerText.setVisible(false);
      this.counterBtn.setVisible(false);
      this.counterBtnText.setVisible(false);
    }

    this.logText.setText(snap.logs.join('\n'));

    if (snap.finished) {
      this.returnBtn.setVisible(true);
      this.returnBtnText.setVisible(true);
    }
  }

  private finishAndReturn(): void {
    this.registry.set('pointerOverUI', false);
    const payload: BattleFinishedPayload = {
      victory: this.sim.victory === true,
      isBaseAssault: this.isBaseAssault,
      isMidBossDirect: this.isMidBossDirect,
      survivors: this.sim.players.map((p) => ({
        id: p.id,
        hp: p.hp,
        survived: p.hp > 0,
      })),
    };
    this.game.events.emit('battle:finished', payload);
    this.scene.stop('BattleScene');
  }
}
