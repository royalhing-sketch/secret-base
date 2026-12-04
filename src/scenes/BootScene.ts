import Phaser from 'phaser';
import { GAME_CONSTANTS, PALETTE_HEX } from '../config';

/**
 * BootScene：以程式化像素繪製 16-bit 基礎素材（嚴格使用 PALETTE 16 色色板），
 * 包含 T0 基礎標記、T1 地質／通路／電梯／寶箱、以及 T2 6 種基礎房間與狀態標記。
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  public create(): void {
    // T1 地質圖塊
    this.createGeologyTile('tile-soft', PALETTE_HEX.EARTH_MID, PALETTE_HEX.EARTH_DARK, PALETTE_HEX.EARTH_LIGHT);
    this.createGeologyTile('tile-hard', PALETTE_HEX.EARTH_DARK, PALETTE_HEX.VOID_BLACK, PALETTE_HEX.ROCK_DARK);
    this.createGeologyTile('tile-rock', PALETTE_HEX.ROCK_DARK, PALETTE_HEX.VOID_BLACK, PALETTE_HEX.STEEL_GRAY);
    this.createGeologyTile('tile-bedrock', PALETTE_HEX.DEEP_NAVY, PALETTE_HEX.VOID_BLACK, PALETTE_HEX.SLATE_BLUE);
    this.createGeologyTile('tile-excavated', PALETTE_HEX.EARTH_LIGHT, PALETTE_HEX.EARTH_MID, PALETTE_HEX.SILVER_MIST);

    // T1 通路／樓梯／電梯／寶箱
    this.createCorridorTexture();
    this.createStairsTexture();
    this.createElevatorTexture();
    this.createTreasureIconTexture();

    // T2 6 種基礎房間圖塊（全部嚴格用 PALETTE_HEX 16 色）
    this.createRoomTile('room-command', PALETTE_HEX.CRIMSON_RED, PALETTE_HEX.GOLD_BRIGHT);
    this.createRoomTile('room-power', PALETTE_HEX.AMBER_ORANGE, PALETTE_HEX.GOLD_BRIGHT);
    this.createRoomTile('room-research', PALETTE_HEX.CYBER_CYAN, PALETTE_HEX.PURE_WHITE);
    this.createRoomTile('room-factory', PALETTE_HEX.STEEL_GRAY, PALETTE_HEX.AMBER_ORANGE);
    this.createRoomTile('room-warehouse', PALETTE_HEX.EARTH_MID, PALETTE_HEX.SILVER_MIST);
    this.createRoomTile('room-security', PALETTE_HEX.EMERALD_GREEN, PALETTE_HEX.PURE_WHITE);

    // T2 房間狀態疊加層
    this.createIsoOutlineTexture('room-constructing', PALETTE_HEX.AMBER_ORANGE, 0.35);
    this.createUnpoweredOverlay();
    this.createIsoOutlineTexture('room-damaged', PALETTE_HEX.CRIMSON_RED, 0.2);

    // 游標與目標框
    this.createIsoOutlineTexture('tile-hover', PALETTE_HEX.CYBER_CYAN, 0.25);
    this.createIsoOutlineTexture('tile-target', PALETTE_HEX.GOLD_BRIGHT, 0.3);

    // 16x16 測試單位
    this.createTestUnitTexture();

    this.scene.start('BaseScene');
    this.scene.launch('UIScene');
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

    g.fillStyle(accentColor, 0.65);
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
    // 房間底板
    g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
    g.beginPath();
    g.moveTo(hw, 1);
    g.lineTo(w - 2, hh);
    g.lineTo(hw, h - 1);
    g.lineTo(2, hh);
    g.closePath();
    g.fillPath();

    // 內層色塊
    g.fillStyle(bodyColor, 1);
    g.beginPath();
    g.moveTo(hw, 4);
    g.lineTo(w - 7, hh);
    g.lineTo(hw, h - 4);
    g.lineTo(7, hh);
    g.closePath();
    g.fillPath();

    // 中心徽記高光
    g.fillStyle(accentColor, 1);
    g.fillRect(hw - 4, hh - 2, 8, 4);

    // 外框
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

    // 紅色斷電警告交叉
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

  private createTestUnitTexture(): void {
    const g = this.add.graphics();
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
    g.fillRect(2, 1, 12, 14);
    g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
    g.fillRect(3, 2, 10, 12);
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
    g.fillRect(4, 3, 8, 3);
    g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
    g.fillRect(4, 6, 8, 2);
    g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
    g.fillRect(6, 9, 4, 2);
    g.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
    g.fillRect(3, 12, 10, 2);
    g.generateTexture('unit-test', 16, 16);
    g.destroy();
  }
}
