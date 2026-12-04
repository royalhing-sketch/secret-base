import Phaser from 'phaser';
import { GAME_CONSTANTS, PALETTE_HEX } from '../config';

/**
 * BootScene（T12 美術最終版）：
 * 嚴格限定使用 PALETTE 16 色色板，生成高精細 16-bit 地磚、全部 12 種地下房間、
 * 3 種陷阱、4 格像素動畫測試單位、32x32 正邪角色立繪與粒子特效材質。
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  public create(): void {
    // 地質圖塊
    this.createGeologyTile('tile-soft', PALETTE_HEX.EARTH_MID, PALETTE_HEX.EARTH_DARK, PALETTE_HEX.EARTH_LIGHT);
    this.createGeologyTile('tile-hard', PALETTE_HEX.EARTH_DARK, PALETTE_HEX.VOID_BLACK, PALETTE_HEX.ROCK_DARK);
    this.createGeologyTile('tile-rock', PALETTE_HEX.ROCK_DARK, PALETTE_HEX.VOID_BLACK, PALETTE_HEX.STEEL_GRAY);
    this.createGeologyTile('tile-bedrock', PALETTE_HEX.DEEP_NAVY, PALETTE_HEX.VOID_BLACK, PALETTE_HEX.SLATE_BLUE);
    this.createGeologyTile('tile-excavated', PALETTE_HEX.EARTH_LIGHT, PALETTE_HEX.EARTH_MID, PALETTE_HEX.SILVER_MIST);

    // 通路／樓梯／電梯／寶箱
    this.createCorridorTexture();
    this.createStairsTexture();
    this.createElevatorTexture();
    this.createTreasureIconTexture();

    // 全部 12 種地下房間（T12 精緻雙層高光＋邊框，嚴格 16 色）
    this.createRoomTile('room-command', PALETTE_HEX.CRIMSON_RED, PALETTE_HEX.GOLD_BRIGHT);
    this.createRoomTile('room-power', PALETTE_HEX.AMBER_ORANGE, PALETTE_HEX.GOLD_BRIGHT);
    this.createRoomTile('room-research', PALETTE_HEX.CYBER_CYAN, PALETTE_HEX.PURE_WHITE);
    this.createRoomTile('room-factory', PALETTE_HEX.STEEL_GRAY, PALETTE_HEX.AMBER_ORANGE);
    this.createRoomTile('room-warehouse', PALETTE_HEX.EARTH_MID, PALETTE_HEX.SILVER_MIST);
    this.createRoomTile('room-security', PALETTE_HEX.EMERALD_GREEN, PALETTE_HEX.PURE_WHITE);
    this.createRoomTile('room-rest', PALETTE_HEX.EMERALD_GREEN, PALETTE_HEX.GOLD_BRIGHT);
    this.createRoomTile('room-medical', PALETTE_HEX.PURE_WHITE, PALETTE_HEX.CRIMSON_RED);
    this.createRoomTile('room-granary', PALETTE_HEX.GOLD_BRIGHT, PALETTE_HEX.EARTH_DARK);
    this.createRoomTile('room-interrogation', PALETTE_HEX.ROCK_DARK, PALETTE_HEX.CRIMSON_RED);
    this.createRoomTile('room-aux_power', PALETTE_HEX.GOLD_BRIGHT, PALETTE_HEX.CYBER_CYAN);
    this.createRoomTile('room-hangar', PALETTE_HEX.ROYAL_PURPLE, PALETTE_HEX.SILVER_MIST);

    // 3 種陷阱
    this.createTrapTexture('trap-damage_trap', PALETTE_HEX.CRIMSON_RED);
    this.createTrapTexture('trap-capture_trap', PALETTE_HEX.ROYAL_PURPLE);
    this.createTrapTexture('trap-instakill_trap', PALETTE_HEX.AMBER_ORANGE);

    // 狀態疊加層與游標
    this.createIsoOutlineTexture('room-constructing', PALETTE_HEX.AMBER_ORANGE, 0.35);
    this.createUnpoweredOverlay();
    this.createIsoOutlineTexture('room-damaged', PALETTE_HEX.CRIMSON_RED, 0.2);
    this.createIsoOutlineTexture('tile-hover', PALETTE_HEX.CYBER_CYAN, 0.25);
    this.createIsoOutlineTexture('tile-target', PALETTE_HEX.GOLD_BRIGHT, 0.3);

    // T12：4 格像素角色動畫、32x32 陣營立繪、粒子方塊
    this.createAnimatedUnitTextures();
    this.createPortraitTexture('portrait-justice', PALETTE_HEX.CYBER_CYAN, PALETTE_HEX.CRIMSON_RED, PALETTE_HEX.GOLD_BRIGHT);
    this.createPortraitTexture('portrait-evil', PALETTE_HEX.ROYAL_PURPLE, PALETTE_HEX.GOLD_BRIGHT, PALETTE_HEX.CRIMSON_RED);
    this.createParticleTexture('fx-dirt', PALETTE_HEX.EARTH_LIGHT);
    this.createParticleTexture('fx-spark', PALETTE_HEX.CYBER_CYAN);
    this.createParticleTexture('fx-gold', PALETTE_HEX.GOLD_BRIGHT);
    this.createParticleTexture('fx-boom', PALETTE_HEX.CRIMSON_RED);

    this.scene.start('BaseScene');
    this.scene.launch('UIScene');
  }

  private createParticleTexture(key: string, color: number): void {
    const g = this.add.graphics();
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
    g.fillRect(0, 0, 5, 5);
    g.fillStyle(color, 1);
    g.fillRect(1, 1, 3, 3);
    g.generateTexture(key, 5, 5);
    g.destroy();
  }

  private createPortraitTexture(
    key: string,
    armorColor: number,
    visorColor: number,
    crestColor: number
  ): void {
    const g = this.add.graphics();
    // 背景框
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
    g.fillRect(0, 0, 32, 32);
    g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
    g.fillRect(1, 1, 30, 30);
    g.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
    g.fillRect(2, 2, 28, 12);

    // 肩甲與胸甲
    g.fillStyle(armorColor, 1);
    g.fillRect(5, 22, 22, 9);
    g.fillStyle(crestColor, 1);
    g.fillRect(13, 24, 6, 4);

    // 頭盔輪廓
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
    g.fillRect(8, 5, 16, 17);
    g.fillStyle(armorColor, 1);
    g.fillRect(9, 6, 14, 15);
    // 頭頂高光與徽章
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
    g.fillRect(11, 7, 10, 3);
    g.fillStyle(crestColor, 1);
    g.fillRect(14, 4, 4, 4);
    // 護目鏡
    g.fillStyle(visorColor, 1);
    g.fillRect(10, 12, 12, 4);
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
    g.fillRect(11, 13, 4, 1);
    // 面罩下巴
    g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
    g.fillRect(12, 17, 8, 3);

    g.generateTexture(key, 32, 32);
    g.destroy();
  }

  private createAnimatedUnitTextures(): void {
    for (let frame = 0; frame < 4; frame += 1) {
      const bob = frame % 2 === 0 ? 0 : 1;
      const g = this.add.graphics();
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(2, 1 + bob, 12, 13);
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
      g.fillRect(3, 2 + bob, 10, 11);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(4, 3 + bob, 8, 3);
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(4, 6 + bob, 8, 2);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(6, 9 + bob, 4, 2);
      // 雙腳步幅交替
      g.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
      if (frame === 1) {
        g.fillRect(3, 12, 4, 3);
        g.fillRect(9, 13, 4, 2);
      } else if (frame === 3) {
        g.fillRect(3, 13, 4, 2);
        g.fillRect(9, 12, 4, 3);
      } else {
        g.fillRect(3, 12, 10, 2);
      }
      g.generateTexture(`unit-test-${frame}`, 16, 16);
      if (frame === 0) {
        g.generateTexture('unit-test', 16, 16);
      }
      g.destroy();
    }

    this.anims.create({
      key: 'unit-idle',
      frames: [
        { key: 'unit-test-0' },
        { key: 'unit-test-1' },
        { key: 'unit-test-2' },
        { key: 'unit-test-3' },
      ],
      frameRate: 6,
      repeat: -1,
    });
  }

  private createGeologyTile(
    key: string,
    fillColor: number,
    borderColor: number,
    accentColor: number
  ): void {
    const w = GAME_CONSTANTS.TILE_WIDTH;
    const h = GAME_CONSTANTS.TILE_HEIGHT;
    const hw = w / 2;
    const hh = h / 2;

    const g = this.add.graphics();
    g.fillStyle(fillColor, 1);
    g.beginPath();
    g.moveTo(hw, 0);
    g.lineTo(w, hh);
    g.lineTo(hw, h);
    g.lineTo(0, hh);
    g.closePath();
    g.fillPath();

    g.fillStyle(accentColor, 0.72);
    if (key === 'tile-soft') {
      g.fillRect(hw - 6, hh - 2, 3, 2);
      g.fillRect(hw + 4, hh + 1, 3, 2);
      g.fillRect(hw - 1, hh + 3, 2, 2);
    } else if (key === 'tile-hard') {
      g.fillRect(hw - 8, hh - 1, 7, 2);
      g.fillRect(hw + 1, hh + 2, 8, 2);
      g.fillRect(hw - 4, hh - 5, 6, 2);
    } else if (key === 'tile-rock') {
      g.fillRect(hw - 5, hh - 4, 10, 4);
      g.fillRect(hw - 8, hh, 6, 3);
      g.fillRect(hw + 2, hh + 1, 6, 3);
    } else if (key === 'tile-bedrock') {
      g.fillRect(hw - 6, hh - 2, 12, 4);
    } else if (key === 'tile-excavated') {
      g.fillRect(hw - 2, hh - 1, 4, 2);
    }

    g.lineStyle(1, borderColor, 0.95);
    g.beginPath();
    g.moveTo(hw, 0);
    g.lineTo(w, hh);
    g.lineTo(hw, h);
    g.lineTo(0, hh);
    g.closePath();
    g.strokePath();

    g.generateTexture(key, w, h);
    g.destroy();
  }

  private createRoomTile(key: string, bodyColor: number, accentColor: number): void {
    const w = GAME_CONSTANTS.TILE_WIDTH;
    const h = GAME_CONSTANTS.TILE_HEIGHT;
    const hw = w / 2;
    const hh = h / 2;

    const g = this.add.graphics();
    g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
    g.beginPath();
    g.moveTo(hw, 1);
    g.lineTo(w - 2, hh);
    g.lineTo(hw, h - 1);
    g.lineTo(2, hh);
    g.closePath();
    g.fillPath();

    g.fillStyle(bodyColor, 1);
    g.beginPath();
    g.moveTo(hw, 4);
    g.lineTo(w - 7, hh);
    g.lineTo(hw, h - 4);
    g.lineTo(7, hh);
    g.closePath();
    g.fillPath();

    // 16-bit 立體屋頂高光線與徽章
    g.fillStyle(accentColor, 1);
    g.fillRect(hw - 5, hh - 2, 10, 4);
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 0.85);
    g.fillRect(hw - 3, hh - 1, 4, 2);

    g.lineStyle(1, PALETTE_HEX.PURE_WHITE, 0.9);
    g.beginPath();
    g.moveTo(hw, 1);
    g.lineTo(w - 2, hh);
    g.lineTo(hw, h - 1);
    g.lineTo(2, hh);
    g.closePath();
    g.strokePath();

    g.generateTexture(key, w, h);
    g.destroy();
  }

  private createTrapTexture(key: string, color: number): void {
    const w = GAME_CONSTANTS.TILE_WIDTH;
    const h = GAME_CONSTANTS.TILE_HEIGHT;
    const hw = w / 2;
    const hh = h / 2;

    const g = this.add.graphics();
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.85);
    g.fillRect(hw - 7, hh - 4, 14, 8);
    g.fillStyle(color, 1);
    g.fillRect(hw - 5, hh - 2, 10, 4);
    g.lineStyle(1, PALETTE_HEX.GOLD_BRIGHT, 1);
    g.strokeRect(hw - 7, hh - 4, 14, 8);
    g.generateTexture(key, w, h);
    g.destroy();
  }

  private createUnpoweredOverlay(): void {
    const w = GAME_CONSTANTS.TILE_WIDTH;
    const h = GAME_CONSTANTS.TILE_HEIGHT;
    const hw = w / 2;
    const hh = h / 2;

    const g = this.add.graphics();
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.55);
    g.beginPath();
    g.moveTo(hw, 1);
    g.lineTo(w - 2, hh);
    g.lineTo(hw, h - 1);
    g.lineTo(2, hh);
    g.closePath();
    g.fillPath();

    g.lineStyle(2, PALETTE_HEX.CRIMSON_RED, 1);
    g.lineBetween(hw - 7, hh - 4, hw + 7, hh + 4);
    g.lineBetween(hw + 7, hh - 4, hw - 7, hh + 4);

    g.generateTexture('room-unpowered', w, h);
    g.destroy();
  }

  private createCorridorTexture(): void {
    const w = GAME_CONSTANTS.TILE_WIDTH;
    const h = GAME_CONSTANTS.TILE_HEIGHT;
    const hw = w / 2;
    const hh = h / 2;
    const g = this.add.graphics();
    g.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
    g.beginPath();
    g.moveTo(hw, 2);
    g.lineTo(w - 4, hh);
    g.lineTo(hw, h - 2);
    g.lineTo(4, hh);
    g.closePath();
    g.fillPath();
    g.lineStyle(2, PALETTE_HEX.SILVER_MIST, 1);
    g.lineBetween(10, hh, w - 10, hh);
    g.generateTexture('struct-corridor', w, h);
    g.destroy();
  }

  private createStairsTexture(): void {
    const w = GAME_CONSTANTS.TILE_WIDTH;
    const h = GAME_CONSTANTS.TILE_HEIGHT;
    const hw = w / 2;
    const hh = h / 2;
    const g = this.add.graphics();
    g.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
    g.beginPath();
    g.moveTo(hw, 3);
    g.lineTo(w - 6, hh);
    g.lineTo(hw, h - 3);
    g.lineTo(6, hh);
    g.closePath();
    g.fillPath();
    g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
    g.fillRect(hw - 8, hh - 4, 16, 2);
    g.fillRect(hw - 6, hh - 1, 12, 2);
    g.fillRect(hw - 4, hh + 2, 8, 2);
    g.generateTexture('struct-stairs', w, h);
    g.destroy();
  }

  private createElevatorTexture(): void {
    const w = GAME_CONSTANTS.TILE_WIDTH;
    const h = GAME_CONSTANTS.TILE_HEIGHT;
    const hw = w / 2;
    const hh = h / 2;
    const g = this.add.graphics();
    g.fillStyle(PALETTE_HEX.ROYAL_PURPLE, 1);
    g.beginPath();
    g.moveTo(hw, 2);
    g.lineTo(w - 6, hh);
    g.lineTo(hw, h - 2);
    g.lineTo(6, hh);
    g.closePath();
    g.fillPath();
    g.lineStyle(2, PALETTE_HEX.CYBER_CYAN, 1);
    g.strokePath();
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
    g.fillRect(hw - 3, hh - 4, 6, 8);
    g.generateTexture('struct-elevator', w, h);
    g.destroy();
  }

  private createTreasureIconTexture(): void {
    const g = this.add.graphics();
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
    g.fillRect(1, 3, 14, 11);
    g.fillStyle(PALETTE_HEX.AMBER_ORANGE, 1);
    g.fillRect(2, 4, 12, 9);
    g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
    g.fillRect(2, 4, 12, 3);
    g.fillRect(6, 7, 4, 3);
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
    g.fillRect(7, 8, 2, 1);
    g.generateTexture('icon-treasure', 16, 16);
    g.destroy();
  }

  private createIsoOutlineTexture(key: string, color: number, fillAlpha: number): void {
    const w = GAME_CONSTANTS.TILE_WIDTH;
    const h = GAME_CONSTANTS.TILE_HEIGHT;
    const hw = w / 2;
    const hh = h / 2;
    const g = this.add.graphics();
    g.fillStyle(color, fillAlpha);
    g.beginPath();
    g.moveTo(hw, 1);
    g.lineTo(w - 1, hh);
    g.lineTo(hw, h - 1);
    g.lineTo(1, hh);
    g.closePath();
    g.fillPath();
    g.lineStyle(2, color, 1);
    g.strokePath();
    g.generateTexture(key, w, h);
    g.destroy();
  }
}
