import Phaser from 'phaser';
import { PALETTE, PALETTE_HEX } from '../config';
import type { SquadComboDef } from '../data/units';
import { audioSystem } from '../systems/audioSystem';
import {
  BattleSimulator,
  Combatant,
  getSpecialTriggerRate,
} from '../systems/combat';
import { createSeededRng } from '../systems/mapSystem';
import type { PersonnelInstance } from '../systems/personnelSystem';

export interface BattleLaunchData {
  squad: PersonnelInstance[];
  giantCombatants?: Combatant[];
  enemies: Combatant[];
  battleTitle: string;
  isBaseAssault: boolean;
  isMidBossDirect: boolean;
  activeCombo: SquadComboDef | null;
  seed: number;
}

export interface BattleFinishedPayload {
  victory: boolean;
  isBaseAssault: boolean;
  isMidBossDirect: boolean;
  survivors: Array<{ id: string; hp: number; survived: boolean }>;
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

/**
 * BattleScene（T5／T6／T10／T11／T13 戰鬥系統）：
 * 支援中Boss 親征、敵方司令決戰、部隊組合技、巨大兵器出擊、1x/2x/4x 加速與跳過戰鬥。
 */
export class BattleScene extends Phaser.Scene {
  private sim!: BattleSimulator;
  private battleTitle = '戰術戰鬥';
  private isBaseAssault = false;
  private isMidBossDirect = false;
  private battleSpeed: 1 | 2 | 4 = 2;
  private tickAccumMs = 0;

  private rootContainer!: Phaser.GameObjects.Container;
  private headerText!: Phaser.GameObjects.Text;
  private playerListText!: Phaser.GameObjects.Text;
  private enemyListText!: Phaser.GameObjects.Text;
  private logText!: Phaser.GameObjects.Text;
  private speedBtnText!: Phaser.GameObjects.Text;
  private returnBtn!: Phaser.GameObjects.Rectangle;
  private returnBtnText!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'BattleScene' });
  }

  public init(data: BattleLaunchData): void {
    this.battleTitle = data.battleTitle ?? '戰術戰鬥';
    this.isBaseAssault = data.isBaseAssault === true;
    this.isMidBossDirect = data.isMidBossDirect === true;
    this.battleSpeed = 2;
    this.tickAccumMs = 0;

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

    const frame = this.add.rectangle(0, 0, 780, 480, PALETTE_HEX.DEEP_NAVY, 0.98);
    frame.setOrigin(0.5, 0.5);
    frame.setStrokeStyle(3, PALETTE_HEX.CYBER_CYAN, 1);

    this.headerText = this.add.text(-366, -220, '', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: PALETTE.GOLD_BRIGHT,
    });

    const speedBtn = this.add.rectangle(168, -210, 94, 24, PALETTE_HEX.SLATE_BLUE, 1);
    speedBtn.setStrokeStyle(1, PALETTE_HEX.GOLD_BRIGHT, 1);
    speedBtn.setInteractive({ useHandCursor: true });
    speedBtn.on('pointerdown', () => {
      this.battleSpeed =
        this.battleSpeed === 1 ? 2 : this.battleSpeed === 2 ? 4 : 1;
      this.renderSnapshot();
    });
    this.speedBtnText = this.add.text(168, -210, '速度：2x', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: PALETTE.PURE_WHITE,
    });
    this.speedBtnText.setOrigin(0.5, 0.5);

    const skipBtn = this.add.rectangle(292, -210, 126, 24, PALETTE_HEX.AMBER_ORANGE, 1);
    skipBtn.setStrokeStyle(1, PALETTE_HEX.PURE_WHITE, 1);
    skipBtn.setInteractive({ useHandCursor: true });
    skipBtn.on('pointerdown', () => {
      this.sim.skipToEnd();
      this.renderSnapshot();
    });
    const skipText = this.add.text(292, -210, '跳過戰鬥 >>', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: PALETTE.VOID_BLACK,
    });
    skipText.setOrigin(0.5, 0.5);

    const leftBox = this.add.rectangle(-186, -48, 356, 246, PALETTE_HEX.SLATE_BLUE, 0.55);
    leftBox.setStrokeStyle(1, PALETTE_HEX.CYBER_CYAN, 1);
    const leftTitle = this.add.text(-350, -160, '我方出擊小隊（頭 4 人先行）', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: PALETTE.CYBER_CYAN,
    });
    this.playerListText = this.add.text(-350, -138, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.PURE_WHITE,
      lineSpacing: 6,
    });

    const rightBox = this.add.rectangle(186, -48, 356, 246, PALETTE_HEX.SLATE_BLUE, 0.55);
    rightBox.setStrokeStyle(1, PALETTE_HEX.CRIMSON_RED, 1);
    const rightTitle = this.add.text(22, -160, '敵方部隊', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: PALETTE.CRIMSON_RED,
    });
    this.enemyListText = this.add.text(22, -138, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.PURE_WHITE,
      lineSpacing: 6,
    });

    const logBox = this.add.rectangle(0, 146, 730, 120, PALETTE_HEX.VOID_BLACK, 0.92);
    logBox.setStrokeStyle(1, PALETTE_HEX.STEEL_GRAY, 1);
    this.logText = this.add.text(-352, 94, '', {
      fontFamily: 'monospace',
      fontSize: '11px',
      color: PALETTE.SILVER_MIST,
      lineSpacing: 4,
      wordWrap: { width: 704 },
    });

    this.returnBtn = this.add.rectangle(0, 218, 200, 30, PALETTE_HEX.EMERALD_GREEN, 1);
    this.returnBtn.setStrokeStyle(2, PALETTE_HEX.PURE_WHITE, 1);
    this.returnBtn.setInteractive({ useHandCursor: true });
    this.returnBtn.setVisible(false);
    this.returnBtn.on('pointerdown', () => {
      this.finishAndReturn();
    });

    this.returnBtnText = this.add.text(0, 218, '返回秘密基地', {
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
      leftBox,
      leftTitle,
      this.playerListText,
      rightBox,
      rightTitle,
      this.enemyListText,
      logBox,
      this.logText,
      this.returnBtn,
      this.returnBtnText,
    ]);

    const onResize = (): void => {
      if (this.rootContainer && this.rootContainer.scene) {
        this.rootContainer.setPosition(this.scale.width / 2, this.scale.height / 2);
      }
    };
    this.scale.on('resize', onResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', onResize);
    });

    this.renderSnapshot();
  }

  public update(_time: number, delta: number): void {
    if (this.sim.finished) return;

    const roundIntervalMs = 1100 / this.battleSpeed;
    this.tickAccumMs += delta;
    if (this.tickAccumMs >= roundIntervalMs) {
      this.tickAccumMs = 0;
      this.sim.stepRound();
      this.renderSnapshot();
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
      return (
        `${u.name} [${sizeTag}/${ELEM_LABEL[u.element] ?? '無'}]${staggerTag}\n` +
        `  HP ${u.hp}/${u.maxHp}｜攻${u.atk} 防${u.def}｜必殺 ${spPct}%`
      );
    });
    this.enemyListText.setText(eLines.length > 0 ? eLines.join('\n') : '（敵軍全滅！）');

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
