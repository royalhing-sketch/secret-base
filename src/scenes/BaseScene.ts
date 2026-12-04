import Phaser from 'phaser';
import {
  GAME_CONSTANTS,
  PALETTE,
  TileCoord,
  tileToWorld,
  worldToTile,
} from '../config';
import { MISSIONS } from '../data/missions';
import { PHASE1_ROOMS, Phase1RoomId } from '../data/rooms';
import {
  GeologyType,
  MapSystem,
  MAX_ELEVATORS,
  StructureType,
} from '../systems/mapSystem';
import {
  MAX_UNDERGROUND_ROOMS,
  RoomInstance,
  RoomSystem,
} from '../systems/roomSystem';

export type BaseToolMode =
  | 'move'
  | 'dig'
  | 'corridor'
  | 'stairs'
  | 'elevator'
  | 'room:command'
  | 'room:power'
  | 'room:research'
  | 'room:factory'
  | 'room:warehouse'
  | 'room:security'
  | 'repair'
  | 'demolish'
  | 'damage_test';

export type GameSpeedMode = 'SLOW' | 'NORMAL' | 'FAST';

export interface HudStatePayload {
  tool: BaseToolMode;
  speedMode: GameSpeedMode;
  gameHours: number;
  funds: number;
  hasSpecialDevice: boolean;
  elevatorCount: number;
  maxElevators: number;
  roomCount: number;
  maxRooms: number;
  treasuresFound: number;
  unitTile: TileCoord;
  buildQueue: Array<{
    id: number;
    name: string;
    remainingHours: number;
    totalHours: number;
  }>;
  powerSummary: {
    hasPowerSource: boolean;
    poweredRooms: number;
    unpoweredRooms: number;
    researchActive: number;
    researchPaused: number;
    factoryActive: number;
    factoryPaused: number;
  };
  hoverTile: {
    tx: number;
    ty: number;
    geology: GeologyType;
    structure: StructureType;
    roomName: string | null;
    roomStatus: string | null;
    roomHp: string | null;
  } | null;
  lastMessage: string;
}

const ROOM_SHORT_LABEL: Record<Phase1RoomId, string> = {
  command: '司令',
  power: '動力',
  research: '研究',
  factory: '工場',
  warehouse: '倉庫',
  security: '保安',
};

/**
 * BaseScene：24x24 等角基地視圖（T0 移動 ＋ T1 挖地/通路 ＋ T2 6種房間/建造隊列/修理/削除/動力停運）
 */
export class BaseScene extends Phaser.Scene {
  private readonly mapOriginX = 0;
  private readonly mapOriginY = 0;

  private mapSystem!: MapSystem;
  private roomSystem!: RoomSystem;

  private tileSprites: Phaser.GameObjects.Image[][] = [];
  private structureSprites: (Phaser.GameObjects.Image | null)[][] = [];
  private roomVisualLayer!: Phaser.GameObjects.Container;

  private hoverMarker!: Phaser.GameObjects.Image;
  private targetMarker!: Phaser.GameObjects.Image;
  private testUnit!: Phaser.GameObjects.Image;

  private unitTile: TileCoord = { tx: 12, ty: 12 };
  private moveTween: Phaser.Tweens.Tween | null = null;

  private currentTool: BaseToolMode = 'dig';
  private speedMode: GameSpeedMode = 'NORMAL';
  private gameHours = 0;
  private hudSyncAccumMs = 0;

  private funds = 10000;
  private lastMessage = '歡迎返到《秘密基地》：先挖開空間起動力室同房間，斷動力會令研究／生產即刻停運。';
  private lastHoverCoord: TileCoord | null = null;

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: {
    w: Phaser.Input.Keyboard.Key;
    a: Phaser.Input.Keyboard.Key;
    s: Phaser.Input.Keyboard.Key;
    d: Phaser.Input.Keyboard.Key;
  };

  private isPanning = false;
  private panStartX = 0;
  private panStartY = 0;
  private camStartX = 0;
  private camStartY = 0;

  constructor() {
    super({ key: 'BaseScene' });
  }

  public create(): void {
    const mission1 = MISSIONS[0];
    this.funds = mission1?.startingFunds ?? 10000;
    this.mapSystem = new MapSystem(
      mission1?.seed ?? 20261204,
      GAME_CONSTANTS.MAP_WIDTH,
      GAME_CONSTANTS.MAP_HEIGHT
    );
    this.roomSystem = new RoomSystem();

    this.buildIsoMap();
    this.roomVisualLayer = this.add.container(0, 0);
    this.roomVisualLayer.setDepth(4000);

    this.createMarkers();
    this.createTestUnit();
    this.setupCamera();
    this.setupInput();
    this.setupUiBridge();

    this.emitHudState();
  }

  public update(_time: number, delta: number): void {
    const cam = this.cameras.main;
    const panSpeed = (360 / cam.zoom) * (delta / 1000);

    if (this.cursors.left.isDown || this.wasd.a.isDown) {
      cam.scrollX -= panSpeed;
    }
    if (this.cursors.right.isDown || this.wasd.d.isDown) {
      cam.scrollX += panSpeed;
    }
    if (this.cursors.up.isDown || this.wasd.w.isDown) {
      cam.scrollY -= panSpeed;
    }
    if (this.cursors.down.isDown || this.wasd.s.isDown) {
      cam.scrollY += panSpeed;
    }

    // 推進遊戲時間與建造隊列
    const speedMult = GAME_CONSTANTS.SPEED_MULTIPLIERS[this.speedMode];
    const deltaGameHours =
      (delta / 1000 / GAME_CONSTANTS.GAME_HOUR_SECONDS) * speedMult;
    this.gameHours += deltaGameHours;

    const completed = this.roomSystem.advanceBuildQueue(deltaGameHours, this.mapSystem);
    if (completed.length > 0) {
      const names = completed.map((r) => PHASE1_ROOMS[r.type].name).join('、');
      this.lastMessage = `建造完成：【${names}】已投入運作！`;
      this.rebuildRoomVisuals();
      this.emitHudState();
    }

    // 定期同步時間與建造倒數至 HUD（每 250ms）
    this.hudSyncAccumMs += delta;
    if (this.hudSyncAccumMs >= 250) {
      this.hudSyncAccumMs = 0;
      if (this.roomSystem.getBuildQueue().length > 0) {
        this.rebuildRoomVisuals();
      }
      this.emitHudState();
    }

    this.testUnit.setDepth(this.testUnit.y + 5000);
  }

  private getGeologyTextureKey(geology: GeologyType): string {
    switch (geology) {
      case 'soft':
        return 'tile-soft';
      case 'hard':
        return 'tile-hard';
      case 'rock':
        return 'tile-rock';
      case 'bedrock':
        return 'tile-bedrock';
      case 'excavated':
        return 'tile-excavated';
    }
  }

  private buildIsoMap(): void {
    this.tileSprites = [];
    this.structureSprites = [];

    for (let ty = 0; ty < this.mapSystem.height; ty += 1) {
      const spriteRow: Phaser.GameObjects.Image[] = [];
      const structRow: (Phaser.GameObjects.Image | null)[] = [];

      for (let tx = 0; tx < this.mapSystem.width; tx += 1) {
        const tileData = this.mapSystem.getTile(tx, ty);
        const pos = tileToWorld(tx, ty, this.mapOriginX, this.mapOriginY);
        const key = this.getGeologyTextureKey(tileData?.geology ?? 'bedrock');

        const sprite = this.add.image(pos.x, pos.y, key);
        sprite.setOrigin(0.5, 0.5);
        sprite.setDepth(pos.y);

        spriteRow.push(sprite);
        structRow.push(null);
      }
      this.tileSprites.push(spriteRow);
      this.structureSprites.push(structRow);
    }
  }

  private refreshTileVisual(tx: number, ty: number): void {
    const tileData = this.mapSystem.getTile(tx, ty);
    const sprite = this.tileSprites[ty]?.[tx];
    if (!tileData || !sprite) {
      return;
    }

    sprite.setTexture(this.getGeologyTextureKey(tileData.geology));

    const existingStruct = this.structureSprites[ty]?.[tx] ?? null;
    if (tileData.structure === 'none') {
      if (existingStruct) {
        existingStruct.destroy();
        if (this.structureSprites[ty]) {
          this.structureSprites[ty][tx] = null;
        }
      }
      return;
    }

    const structKey = `struct-${tileData.structure}`;
    if (existingStruct) {
      existingStruct.setTexture(structKey);
    } else {
      const pos = tileToWorld(tx, ty, this.mapOriginX, this.mapOriginY);
      const structImg = this.add.image(pos.x, pos.y, structKey);
      structImg.setOrigin(0.5, 0.5);
      structImg.setDepth(pos.y + 50);
      if (this.structureSprites[ty]) {
        this.structureSprites[ty][tx] = structImg;
      }
    }
  }

  private rebuildRoomVisuals(): void {
    this.roomVisualLayer.removeAll(true);

    for (const room of this.roomSystem.rooms) {
      const roomTex = `room-${room.type}`;
      for (let dx = 0; dx < room.width; dx += 1) {
        for (let dy = 0; dy < room.height; dy += 1) {
          const pos = tileToWorld(
            room.tx + dx,
            room.ty + dy,
            this.mapOriginX,
            this.mapOriginY
          );
          const tileImg = this.add.image(pos.x, pos.y - 2, roomTex);
          tileImg.setOrigin(0.5, 0.5);
          this.roomVisualLayer.add(tileImg);

          if (room.status === 'constructing') {
            const ov = this.add.image(pos.x, pos.y - 2, 'room-constructing');
            ov.setOrigin(0.5, 0.5);
            this.roomVisualLayer.add(ov);
          } else if (room.status === 'unpowered') {
            const ov = this.add.image(pos.x, pos.y - 2, 'room-unpowered');
            ov.setOrigin(0.5, 0.5);
            this.roomVisualLayer.add(ov);
          } else if (room.hp < room.maxHp) {
            const ov = this.add.image(pos.x, pos.y - 2, 'room-damaged');
            ov.setOrigin(0.5, 0.5);
            this.roomVisualLayer.add(ov);
          }
        }
      }

      // 房間中心標籤（顯示名＋狀態）
      const midPos = tileToWorld(
        room.tx + (room.width - 1) / 2,
        room.ty + (room.height - 1) / 2,
        this.mapOriginX,
        this.mapOriginY
      );

      let badge = ROOM_SHORT_LABEL[room.type];
      let color: string = PALETTE.PURE_WHITE;
      if (room.status === 'constructing') {
        badge = `${badge} ${room.remainingBuildHours.toFixed(1)}h`;
        color = PALETTE.GOLD_BRIGHT;
      } else if (room.status === 'unpowered') {
        badge = `${badge}[停電]`;
        color = PALETTE.CRIMSON_RED;
      } else if (room.hp < room.maxHp) {
        badge = `${badge} ${room.hp}%`;
        color = PALETTE.AMBER_ORANGE;
      }

      const label = this.add.text(midPos.x, midPos.y - 12, badge, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color,
        backgroundColor: PALETTE.VOID_BLACK,
        padding: { x: 2, y: 1 },
      });
      label.setOrigin(0.5, 0.5);
      this.roomVisualLayer.add(label);
    }
  }

  private spawnTreasureEffect(tx: number, ty: number): void {
    const pos = tileToWorld(tx, ty, this.mapOriginX, this.mapOriginY);
    const icon = this.add.image(pos.x, pos.y - 8, 'icon-treasure');
    icon.setDepth(9500);

    this.tweens.add({
      targets: icon,
      y: pos.y - 34,
      alpha: 0,
      duration: 950,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        icon.destroy();
      },
    });
  }

  private createMarkers(): void {
    this.hoverMarker = this.add.image(0, 0, 'tile-hover');
    this.hoverMarker.setOrigin(0.5, 0.5);
    this.hoverMarker.setVisible(false);
    this.hoverMarker.setDepth(9000);

    this.targetMarker = this.add.image(0, 0, 'tile-target');
    this.targetMarker.setOrigin(0.5, 0.5);
    this.targetMarker.setVisible(false);
    this.targetMarker.setDepth(8999);
  }

  private createTestUnit(): void {
    const startPos = tileToWorld(
      this.unitTile.tx,
      this.unitTile.ty,
      this.mapOriginX,
      this.mapOriginY
    );
    this.testUnit = this.add.image(startPos.x, startPos.y - 6, 'unit-test');
    this.testUnit.setOrigin(0.5, 0.75);
    this.testUnit.setDepth(this.testUnit.y + 5000);
  }

  private setupCamera(): void {
    const center = tileToWorld(12, 12, this.mapOriginX, this.mapOriginY);
    const cam = this.cameras.main;
    cam.centerOn(center.x, center.y);
    cam.setZoom(1.25);
  }

  private setupUiBridge(): void {
    this.game.events.on('hud:request', () => {
      this.emitHudState();
    });
    this.game.events.on('tool:select', (tool: BaseToolMode) => {
      this.currentTool = tool;
      this.emitHudState();
    });
    this.game.events.on('speed:select', (speed: GameSpeedMode) => {
      this.speedMode = speed;
      this.emitHudState();
    });
  }

  private setupInput(): void {
    this.input.mouse?.disableContextMenu();

    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
      this.wasd = {
        w: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        a: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        s: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        d: this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      };

      // T1 工具快捷鍵
      this.input.keyboard.on('keydown-ONE', () => this.selectTool('move'));
      this.input.keyboard.on('keydown-TWO', () => this.selectTool('dig'));
      this.input.keyboard.on('keydown-THREE', () => this.selectTool('corridor'));
      this.input.keyboard.on('keydown-FOUR', () => this.selectTool('stairs'));
      this.input.keyboard.on('keydown-FIVE', () => this.selectTool('elevator'));

      // T2 房間與維護快捷鍵
      this.input.keyboard.on('keydown-Q', () => this.selectTool('room:command'));
      this.input.keyboard.on('keydown-E', () => this.selectTool('room:power'));
      this.input.keyboard.on('keydown-F', () => this.selectTool('room:research'));
      this.input.keyboard.on('keydown-G', () => this.selectTool('room:factory'));
      this.input.keyboard.on('keydown-H', () => this.selectTool('room:warehouse'));
      this.input.keyboard.on('keydown-J', () => this.selectTool('room:security'));
      this.input.keyboard.on('keydown-R', () => this.selectTool('repair'));
      this.input.keyboard.on('keydown-X', () => this.selectTool('demolish'));
      this.input.keyboard.on('keydown-T', () => this.selectTool('damage_test'));
    }

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.isPanning) {
        const cam = this.cameras.main;
        cam.scrollX = this.camStartX - (pointer.x - this.panStartX) / cam.zoom;
        cam.scrollY = this.camStartY - (pointer.y - this.panStartY) / cam.zoom;
        return;
      }

      if (this.registry.get('pointerOverUI') === true) {
        this.hoverMarker.setVisible(false);
        return;
      }

      const tile = this.pointerToTile(pointer);
      if (this.mapSystem.isPointerAllowed(tile.tx, tile.ty)) {
        const pos = tileToWorld(tile.tx, tile.ty, this.mapOriginX, this.mapOriginY);
        this.hoverMarker.setPosition(pos.x, pos.y);
        this.hoverMarker.setVisible(true);
        this.lastHoverCoord = tile;
        this.emitHudState();
      } else {
        this.hoverMarker.setVisible(false);
        this.lastHoverCoord = null;
        this.emitHudState();
      }
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.registry.get('pointerOverUI') === true) {
        return;
      }

      if (pointer.rightButtonDown() || pointer.middleButtonDown()) {
        this.isPanning = true;
        this.panStartX = pointer.x;
        this.panStartY = pointer.y;
        this.camStartX = this.cameras.main.scrollX;
        this.camStartY = this.cameras.main.scrollY;
        return;
      }

      if (pointer.leftButtonDown()) {
        const tile = this.pointerToTile(pointer);
        if (!this.mapSystem.isPointerAllowed(tile.tx, tile.ty)) {
          return;
        }
        this.handleTileAction(tile);
      }
    });

    this.input.on('pointerup', () => {
      this.isPanning = false;
    });

    this.input.on(
      'wheel',
      (
        _pointer: Phaser.Input.Pointer,
        _gameObjects: Phaser.GameObjects.GameObject[],
        _deltaX: number,
        deltaY: number
      ) => {
        const cam = this.cameras.main;
        const nextZoom = Phaser.Math.Clamp(cam.zoom - deltaY * 0.001, 0.6, 2.2);
        cam.setZoom(nextZoom);
      }
    );
  }

  private selectTool(tool: BaseToolMode): void {
    this.currentTool = tool;
    this.emitHudState();
  }

  private handleTileAction(tile: TileCoord): void {
    if (this.currentTool === 'move') {
      if (this.mapSystem.canWalkOn(tile.tx, tile.ty)) {
        this.moveUnitTo(tile);
        this.lastMessage = `測試單位移動往 (${tile.tx}, ${tile.ty})。`;
      } else {
        this.lastMessage = '測試單位只可以喺已挖掘空間內移動。';
      }
      this.emitHudState();
      return;
    }

    if (this.currentTool === 'dig') {
      const res = this.mapSystem.dig(tile.tx, tile.ty);
      if (res.ok) {
        this.refreshTileVisual(tile.tx, tile.ty);
        if (res.fundsDelta) {
          this.funds += res.fundsDelta;
        }
        if (res.treasureFound) {
          this.spawnTreasureEffect(tile.tx, tile.ty);
        }
      }
      this.lastMessage = res.message;
      this.emitHudState();
      return;
    }

    if (this.currentTool === 'corridor' || this.currentTool === 'stairs') {
      const res = this.mapSystem.buildPassage(
        tile.tx,
        tile.ty,
        this.currentTool,
        this.funds
      );
      if (res.ok) {
        if (res.fundsDelta) {
          this.funds += res.fundsDelta;
        }
        this.refreshTileVisual(tile.tx, tile.ty);
        this.roomSystem.recomputePower(this.mapSystem);
        this.rebuildRoomVisuals();
      }
      this.lastMessage = res.message;
      this.emitHudState();
      return;
    }

    if (this.currentTool === 'elevator') {
      const res = this.mapSystem.buildElevator(tile.tx, tile.ty, this.funds);
      if (res.ok) {
        if (res.fundsDelta) {
          this.funds += res.fundsDelta;
        }
        for (let dy = 0; dy < 3; dy += 1) {
          this.refreshTileVisual(tile.tx, tile.ty + dy);
        }
        this.roomSystem.recomputePower(this.mapSystem);
        this.rebuildRoomVisuals();
      }
      this.lastMessage = res.message;
      this.emitHudState();
      return;
    }

    if (this.currentTool.startsWith('room:')) {
      const roomType = this.currentTool.slice(5) as Phase1RoomId;
      const res = this.roomSystem.buildRoom(
        roomType,
        tile.tx,
        tile.ty,
        this.mapSystem,
        this.funds
      );
      if (res.ok) {
        if (res.fundsDelta) {
          this.funds += res.fundsDelta;
        }
        this.rebuildRoomVisuals();
      }
      this.lastMessage = res.message;
      this.emitHudState();
      return;
    }

    if (this.currentTool === 'repair') {
      const res = this.roomSystem.repairRoomAt(tile.tx, tile.ty, this.funds);
      if (res.ok) {
        if (res.fundsDelta) {
          this.funds += res.fundsDelta;
        }
        this.rebuildRoomVisuals();
      }
      this.lastMessage = res.message;
      this.emitHudState();
      return;
    }

    if (this.currentTool === 'damage_test') {
      const res = this.roomSystem.damageRoomAt(tile.tx, tile.ty, 50);
      if (res.ok) {
        this.rebuildRoomVisuals();
      }
      this.lastMessage = res.message;
      this.emitHudState();
      return;
    }

    if (this.currentTool === 'demolish') {
      const res = this.roomSystem.demolishAt(tile.tx, tile.ty, this.mapSystem);
      if (res.ok) {
        this.refreshTileVisual(tile.tx, tile.ty);
        this.rebuildRoomVisuals();
      }
      this.lastMessage = res.message;
      this.emitHudState();
    }
  }

  private pointerToTile(pointer: Phaser.Input.Pointer): TileCoord {
    const worldPoint = this.cameras.main.getWorldPoint(pointer.x, pointer.y);
    return worldToTile(
      worldPoint.x,
      worldPoint.y + GAME_CONSTANTS.TILE_HEIGHT / 2,
      this.mapOriginX,
      this.mapOriginY
    );
  }

  private moveUnitTo(target: TileCoord): void {
    const targetWorld = tileToWorld(
      target.tx,
      target.ty,
      this.mapOriginX,
      this.mapOriginY
    );

    this.targetMarker.setPosition(targetWorld.x, targetWorld.y);
    this.targetMarker.setVisible(true);

    if (this.moveTween) {
      this.moveTween.stop();
      this.moveTween = null;
    }

    const dist = Phaser.Math.Distance.Between(
      this.testUnit.x,
      this.testUnit.y,
      targetWorld.x,
      targetWorld.y - 6
    );
    const duration = Math.max(120, Math.min(1200, (dist / 180) * 1000));

    this.moveTween = this.tweens.add({
      targets: this.testUnit,
      x: targetWorld.x,
      y: targetWorld.y - 6,
      duration,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        this.unitTile = { ...target };
        this.targetMarker.setVisible(false);
        this.moveTween = null;
        this.emitHudState();
      },
    });
  }

  private describeRoomStatus(room: RoomInstance): string {
    if (room.status === 'constructing') {
      return `建造中（剩 ${room.remainingBuildHours.toFixed(1)}h）`;
    }
    if (room.status === 'unpowered') {
      if (room.type === 'research') {
        return '停運（斷動力：研究暫停）';
      }
      if (room.type === 'factory') {
        return '停運（斷動力：生產暫停）';
      }
      return '停運（斷動力）';
    }
    if (room.type === 'research') {
      return '運作中（研究進行中）';
    }
    if (room.type === 'factory') {
      return '運作中（生產進行中）';
    }
    return '運作中';
  }

  private emitHudState(): void {
    const hoverData = this.lastHoverCoord
      ? this.mapSystem.getTile(this.lastHoverCoord.tx, this.lastHoverCoord.ty)
      : null;
    const hoverRoom = hoverData
      ? this.roomSystem.getRoomAt(hoverData.tx, hoverData.ty)
      : null;

    let hasPowerSource = false;
    let poweredRooms = 0;
    let unpoweredRooms = 0;
    let researchActive = 0;
    let researchPaused = 0;
    let factoryActive = 0;
    let factoryPaused = 0;

    for (const r of this.roomSystem.rooms) {
      if (r.type === 'power' && r.status !== 'constructing') {
        hasPowerSource = true;
      }
      if (r.status === 'operational') {
        poweredRooms += 1;
        if (r.type === 'research') researchActive += 1;
        if (r.type === 'factory') factoryActive += 1;
      } else if (r.status === 'unpowered') {
        unpoweredRooms += 1;
        if (r.type === 'research') researchPaused += 1;
        if (r.type === 'factory') factoryPaused += 1;
      }
    }

    const payload: HudStatePayload = {
      tool: this.currentTool,
      speedMode: this.speedMode,
      gameHours: this.gameHours,
      funds: this.funds,
      hasSpecialDevice: this.mapSystem.hasSpecialDevice,
      elevatorCount: this.mapSystem.elevatorCount,
      maxElevators: MAX_ELEVATORS,
      roomCount: this.roomSystem.rooms.length,
      maxRooms: MAX_UNDERGROUND_ROOMS,
      treasuresFound: this.mapSystem.treasuresFound,
      unitTile: this.unitTile,
      buildQueue: this.roomSystem.getBuildQueue().map((r) => ({
        id: r.id,
        name: PHASE1_ROOMS[r.type].name,
        remainingHours: r.remainingBuildHours,
        totalHours: r.totalBuildHours,
      })),
      powerSummary: {
        hasPowerSource,
        poweredRooms,
        unpoweredRooms,
        researchActive,
        researchPaused,
        factoryActive,
        factoryPaused,
      },
      hoverTile: hoverData
        ? {
            tx: hoverData.tx,
            ty: hoverData.ty,
            geology: hoverData.geology,
            structure: hoverData.structure,
            roomName: hoverRoom ? PHASE1_ROOMS[hoverRoom.type].name : null,
            roomStatus: hoverRoom ? this.describeRoomStatus(hoverRoom) : null,
            roomHp: hoverRoom ? `${hoverRoom.hp}/${hoverRoom.maxHp}` : null,
          }
        : null,
      lastMessage: this.lastMessage,
    };

    this.game.events.emit('hud:update', payload);
  }
}
