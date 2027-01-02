import Phaser from 'phaser';
import { GAME_CONSTANTS, PALETTE, PALETTE_HEX } from '../config';
import {
  generateR1RosterSprites,
  generateR2ProceduralSprites,
  getStaffRoleSheetKey,
  StaffVarietyRole,
} from '../graphics/rosterSprites';
import { ensurePainterlyRoomTextures } from '../graphics/painterlyRooms';
import { qualitySystem } from '../systems/qualitySystem';

const BOOT_UI_FONT =
  '"Noto Sans TC", "PingFang TC", "PingFang HK", "Microsoft JhengHei", "Heiti TC", sans-serif';

const LOADING_TIPS_ZH_HK: readonly string[] = [
  '提示：先用 [2] 挖地開拓地下空間，再建造【動力室】為各房間供電。',
  '提示：【研究室】需要通電先會產出研究點，建造【輔助動力室】可加快研發進度。',
  '提示：地上偽裝設施（百貨、溫泉、農田等）每日都會為秘密基地帶嚟穩定收益。',
  '提示：敵軍來襲時，地上防禦砲台會自動開火掩護英雄小隊作戰！',
  '提示：喺【格納庫】整備巨大兵器，戰中按 [N] 即可即時切換三種作戰形態。',
  '提示：五名戰隊英雄同時在場時，按 [C] 即可觸發「五機載具合體」！',
  '提示：留意人員士氣同糧食存量，士氣過低會導致員工怠工甚至辭職。',
  '提示：隨時可以按頂部「設定」調整音量同特效畫質，所有設定會自動儲存。',
];

/**
 * BootScene（剖面圖 P1 美術版）：
 * 嚴格限定使用 PALETTE 16 色色板，生成 16-bit 平面剖面圖地質格、通路／樓梯／垂直電梯井、
 * 全部 12 種地下房間、3 種陷阱、5 種地面偽裝設施＋5 種防禦砲台＋地面裝飾、
 * 4 格像素動畫測試單位、32x32 正邪角色立繪與粒子特效材質。
 */
export class BootScene extends Phaser.Scene {
  private loadBgGrid: Phaser.GameObjects.Graphics | null = null;
  private loadContainer: Phaser.GameObjects.Container | null = null;
  private loadBarFill: Phaser.GameObjects.Graphics | null = null;
  private loadPercentText: Phaser.GameObjects.Text | null = null;
  private loadStatusText: Phaser.GameObjects.Text | null = null;
  private loadTipText: Phaser.GameObjects.Text | null = null;
  private loadTipTimer: Phaser.Time.TimerEvent | null = null;
  private loadTipIndex = 0;
  private loadProgressValue = 0;

  constructor() {
    super({ key: 'BootScene' });
  }

  public preload(): void {
    this.buildLoadingScreen();

    // 路線 A 統一工業像素畫風房間切開圖（全部 12/12 間房統一）
    this.load.image('room-art-command', './assets/rooms/room-command.png');
    this.load.image('room-art-power', './assets/rooms/room-power.png');
    this.load.image('room-art-research', './assets/rooms/room-research.png');
    this.load.image('room-art-hangar', './assets/rooms/room-hangar.png');
    this.load.image('room-art-factory', './assets/rooms/room-factory.png');
    this.load.image('room-art-warehouse', './assets/rooms/room-warehouse.png');
    this.load.image('room-art-security', './assets/rooms/room-security.png');
    this.load.image('room-art-rest', './assets/rooms/room-rest.png');
    this.load.image('room-art-medical', './assets/rooms/room-medical.png');
    this.load.image('room-art-granary', './assets/rooms/room-granary.png');
    this.load.image('room-art-interrogation', './assets/rooms/room-interrogation.png');
    this.load.image('room-art-aux_power', './assets/rooms/room-aux_power.png');

    // 美術接入跟進：載入 4 種地下地質磚＋鋼爪俠單位 sprite＋路線 A 3 種基地人仔 4 格動作表
    this.load.image('tile-art-soft', './assets/tiles/tile-soil-soft.png');
    this.load.image('tile-art-hard', './assets/tiles/tile-soil-hard.png');
    this.load.image('tile-art-rock', './assets/tiles/tile-rock.png');
    this.load.image('tile-art-bedrock', './assets/tiles/tile-bedrock.png');
    this.load.image('sprite-wolverine-art', './assets/sprites/sprite-wolverine.png');
    this.load.spritesheet('wolverine-sheet', './assets/sprites/sprite-wolverine-sheet.png', {
      frameWidth: 64,
      frameHeight: 64,
    });
    // 路線 A 地上 5 種偽裝設施＋秘密基地入口＋5 種防禦砲台
    this.load.image('surf-art-dept_store', './assets/surface/surf-dept_store.png');
    this.load.image('surf-art-farm', './assets/surface/surf-farm.png');
    this.load.image('surf-art-hospital', './assets/surface/surf-hospital.png');
    this.load.image('surf-art-broadcast', './assets/surface/surf-broadcast.png');
    this.load.image('surf-art-onsen', './assets/surface/surf-onsen.png');
    this.load.image('surf-art-entrance', './assets/surface/surf-entrance.png');
    this.load.image('turret-art-machine_gun', './assets/surface/turret-machine_gun.png');
    this.load.image('turret-art-laser', './assets/surface/turret-laser.png');
    this.load.image('turret-art-missile', './assets/surface/turret-missile.png');
    this.load.image('turret-art-drill_bomb', './assets/surface/turret-drill_bomb.png');
    this.load.image('turret-art-shield', './assets/surface/turret-shield.png');
    this.load.spritesheet('staff-worker-sheet', './assets/sprites/staff-worker-sheet.png', {
      frameWidth: 64,
      frameHeight: 64,
    });
    this.load.spritesheet('staff-scientist-sheet', './assets/sprites/staff-scientist-sheet.png', {
      frameWidth: 64,
      frameHeight: 64,
    });
    this.load.spritesheet('staff-guard-sheet', './assets/sprites/staff-guard-sheet.png', {
      frameWidth: 64,
      frameHeight: 64,
    });
    // LIVELY BASE：8 職種 × 6 幀步行基地人員精靈表（768x1024, 6欄x8行, 每格 128x128，面向右）
    this.load.spritesheet('staff-variety-sheet', './assets/sprites/staff-variety-sheet.png', {
      frameWidth: 128,
      frameHeight: 128,
    });
    // 批25：8職種全身一體生成動作表（768x256, 6欄x2行, 6 walk+2 idle+4 work）
    for (const role of [
      'clerk_woman',
      'clerk_man',
      'medic',
      'engineer',
      'cook',
      'janitor',
      'soldier_man',
      'soldier_woman',
    ] as StaffVarietyRole[]) {
      this.load.spritesheet(getStaffRoleSheetKey(role), `./assets/sprites/staff-${role}-sheet.png`, {
        frameWidth: 128,
        frameHeight: 128,
      });
    }
    // 員工步行自然度：8幀完整步行週期（1024x128，8職種齊）
    for (const walk8Role of ['engineer', 'clerk_woman', 'clerk_man', 'medic', 'cook', 'janitor', 'soldier_man', 'soldier_woman'] as const) {
      this.load.spritesheet(`staff-${walk8Role}-walk8-sheet`, `./assets/sprites/staff-${walk8Role}-walk8-sheet.png`, {
        frameWidth: 128,
        frameHeight: 128,
      });
    }
    // Stage 1A 地面背景／裝飾／敵方步兵像素素材
    this.load.image('bg-sky-mountain-city', './assets/background/bg-sky-mountain-city.png');
    // 城市地面全景（2592x340 鏡像無縫日景城市與遠山）與地表草皮／表土過渡條（1024x72）
    this.load.image('bg-sky-daylight', './assets/background/bg-sky-daylight.png');
    this.load.image('tile-surface-ground', './assets/tiles/tile-surface-ground.png');
    // Segment 4 地底結構件（走廊／樓梯／電梯／格納庫發射井）與深沉低噪地質磚
    this.load.image('struct-art-corridor', './assets/tiles/struct-corridor.png');
    this.load.image('struct-art-stairs', './assets/tiles/struct-stairs.png');
    this.load.image('struct-art-elevator', './assets/tiles/struct-elevator.png');
    this.load.image('hangar-art-launch-shaft', './assets/tiles/hangar-launch-shaft.png');
    this.load.image('tile-art-soft-dark', './assets/tiles/tile-soil-soft-dark.png');
    this.load.image('tile-art-hard-dark', './assets/tiles/tile-soil-hard-dark.png');
    this.load.image('tile-art-rock-dark', './assets/tiles/tile-rock-dark.png');
    this.load.image('tile-art-bedrock-dark', './assets/tiles/tile-bedrock-dark.png');
    // Segment 4B：四層細節化地層地質磚（軟土／硬土／岩石／剛石，各 216x216）與地下裝飾精靈表（1152x144, 8x 144x144）
    this.load.image('tile-art-soft-rich', './assets/tiles/tile-soil-soft-rich.png');
    this.load.image('tile-art-hard-rich', './assets/tiles/tile-soil-hard-rich.png');
    this.load.image('tile-art-rock-rich', './assets/tiles/tile-rock-rich.png');
    this.load.image('tile-art-bedrock-rich', './assets/tiles/tile-bedrock-rich.png');
    // Batch 24：四層 16 變體無縫 Wang 地層厚塗磚表（288x288, 4x4 格 72x72）＋非周期地質細節疊加表（576x144, 16 格 72x72）
    this.load.image('tile-art-soft-wang', './assets/tiles/tile-soil-soft-wang.png');
    this.load.image('tile-art-hard-wang', './assets/tiles/tile-soil-hard-wang.png');
    this.load.image('tile-art-rock-wang', './assets/tiles/tile-rock-wang.png');
    this.load.image('tile-art-bedrock-wang', './assets/tiles/tile-bedrock-wang.png');
    this.load.spritesheet('tile-geology-decals', './assets/tiles/tile-geology-decals.png', {
      frameWidth: 72,
      frameHeight: 72,
    });
    this.load.spritesheet('underground-props-sheet', './assets/tiles/underground-props-sheet.png', {
      frameWidth: 144,
      frameHeight: 144,
    });
    this.load.spritesheet('surf-decor-sheet', './assets/surface/surf-decor-sheet.png', {
      frameWidth: 128,
      frameHeight: 176,
    });
    this.load.spritesheet('enemy-trooper-sheet', './assets/sprites/enemy-trooper-sheet.png', {
      frameWidth: 144,
      frameHeight: 112,
    });
    // Stage 1B 敵我重裝機甲／支援戰機像素素材
    this.load.spritesheet('enemy-mech-sheet', './assets/sprites/enemy-mech-sheet.png', {
      frameWidth: 192,
      frameHeight: 208,
    });
    this.load.spritesheet('hero-mech-sheet', './assets/sprites/hero-mech-sheet.png', {
      frameWidth: 192,
      frameHeight: 208,
    });
    this.load.spritesheet('hero-jet-sheet', './assets/sprites/hero-jet-sheet.png', {
      frameWidth: 256,
      frameHeight: 96,
    });
    // 支援戰機半寫實靜態圖（729x222 面向右，優先取代舊動畫表；缺圖時 fallback hero-jet-sheet）
    this.load.image('support-jet-art', './assets/sprites/support-jet-art.png');
    // Segment 5：多幀像素爆炸與綜合戰鬥特效精靈表（1152x192, 6x 192x192）
    this.load.spritesheet('fx-explosion-sheet', './assets/fx/fx-explosion-sheet.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    this.load.spritesheet('fx-explosion-big-sheet', './assets/fx/fx-explosion-big-sheet.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    this.load.spritesheet('fx-combat-sheet', './assets/fx/fx-combat-sheet.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    // Segment 6：原創 16-bit 陣營通訊員立繪（256x256 透明底）
    this.load.image('portrait-operator-justice', './assets/portraits/portrait-operator-justice.png');
    this.load.image('portrait-operator-evil', './assets/portraits/portrait-operator-evil.png');
    // ROSTER R1：原創正派英雄 5 格精靈表（960x192, 5x 192x192 面向右）
    this.load.spritesheet('roster-r1-heroes-sheet', './assets/sprites/roster-r1-heroes-sheet.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    // hero_h01（鋼爪浪人）6×6 動作精靈表（1152x1152, 192x192，面向右：行0步行6幀/行1拳擊4幀/行2爪擊4幀/行3擋格3幀/行4受傷3幀/行5必殺4幀）
    this.load.spritesheet('hero-h01-action-sheet', './assets/sprites/hero-h01-action-sheet.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    // hero_h02（赤金裝甲）6×6 動作精靈表（1152x1152, 192x192，面向右）
    this.load.spritesheet('hero-h02-action-sheet', './assets/sprites/hero-h02-action-sheet.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    // hero_h03（蛛影遊俠）6×6 動作精靈表（1152x1152, 192x192，面向右）
    this.load.spritesheet('hero-h03-action-sheet', './assets/sprites/hero-h03-action-sheet.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    // hero_h04（翠嶽巨人）6×6 動作精靈表（1152x1152, 192x192，面向右）
    this.load.spritesheet('hero-h04-action-sheet', './assets/sprites/hero-h04-action-sheet.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    // hero_h05（星盾隊長）6×6 動作精靈表（1152x1152, 192x192，面向右）
    this.load.spritesheet('hero-h05-action-sheet', './assets/sprites/hero-h05-action-sheet.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    // hero_h06（雷霆戰神）6×6 動作精靈表（1152x1152, 192x192，面向右）
    this.load.spritesheet('hero-h06-action-sheet', './assets/sprites/hero-h06-action-sheet.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    // hero_h07（秘術法師）6×6 動作精靈表（1152x1152, 192x192，面向右）
    this.load.spritesheet('hero-h07-action-sheet', './assets/sprites/hero-h07-action-sheet.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    // hero_h08（黑豹戰士）6×6 動作精靈表（1152x1152, 192x192，面向右）
    this.load.spritesheet('hero-h08-action-sheet', './assets/sprites/hero-h08-action-sheet.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    // hero_h09（星輝戰姬）6×6 動作精靈表（1152x1152, 192x192，面向右）
    this.load.spritesheet('hero-h09-action-sheet', './assets/sprites/hero-h09-action-sheet.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    // hero_h10（緋紅魔女）6×6 動作精靈表（1152x1152, 192x192，面向右）
    this.load.spritesheet('hero-h10-action-sheet', './assets/sprites/hero-h10-action-sheet.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    // villain_v01（紫曜暴君）6×6 動作精靈表（1152x1152, 192x192，面向左）
    this.load.spritesheet('villain-v01-action-sheet', './assets/sprites/villain-v01-action-sheet.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    // villain_v02（滑翔妖人）6×6 動作精靈表（1152x1152, 192x192，面向右，飛行單位）
    this.load.spritesheet('villain-v02-action-sheet', './assets/sprites/villain-v02-action-sheet.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    // villain_v03（鐵面暴君）6×6 動作精靈表（1152x1152, 192x192，面向左）
    this.load.spritesheet('villain-v03-action-sheet', './assets/sprites/villain-v03-action-sheet.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    // villain_v04（磁力霸主）6×6 動作精靈表（1152x1152, 192x192，面向右）
    this.load.spritesheet('villain-v04-action-sheet', './assets/sprites/villain-v04-action-sheet.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    // villain_v05（詭計之神）6×6 動作精靈表（1152x1152, 192x192，面向右）
    this.load.spritesheet('villain-v05-action-sheet', './assets/sprites/villain-v05-action-sheet.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    // villain_v06（機械主宰）6×6 動作精靈表（1152x1152, 192x192，面向右）
    this.load.spritesheet('villain-v06-action-sheet', './assets/sprites/villain-v06-action-sheet.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    // villain_v07（赤骷統領）6×6 動作精靈表（1152x1152, 192x192，面向右）
    this.load.spritesheet('villain-v07-action-sheet', './assets/sprites/villain-v07-action-sheet.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    // villain_v08（深海墨色流體裝甲武者）6×6 動作精靈表（1152x1152, 192x192，面向右）
    this.load.spritesheet('villain-v08-action-sheet', './assets/sprites/villain-v08-action-sheet.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    // villain_v09（赤銅血晶狂戰士）6×6 動作精靈表（1152x1152, 192x192，面向右）
    this.load.spritesheet('villain-v09-action-sheet', './assets/sprites/villain-v09-action-sheet.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    // villain_v10 6×6 動作精靈表（1152x1152, 192x192，面向右）
    this.load.spritesheet('villain-v10-action-sheet', './assets/sprites/villain-v10-action-sheet.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    this.load.spritesheet('villain-v11-action-sheet', './assets/sprites/villain-v11-action-sheet.png', { frameWidth: 192, frameHeight: 192 });
    this.load.spritesheet('villain-v12-action-sheet', './assets/sprites/villain-v12-action-sheet.png', { frameWidth: 192, frameHeight: 192 });
    // ROSTER R1：原創邪派反派 5 格精靈表（960x192, 5x 192x192 面向左）
    this.load.spritesheet('roster-r1-villains-sheet', './assets/sprites/roster-r1-villains-sheet.png', {
      frameWidth: 192,
      frameHeight: 192,
    });
    // GIANT ROBOTS + MONSTERS：4 格巨大機器人（面向右）與 4 格巨大怪獸（面向左）（1024x256, 4x 256x256）
    this.load.spritesheet('giant-robots-sheet', './assets/sprites/giant-robots-sheet.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('giant-monsters-sheet', './assets/sprites/giant-monsters-sheet.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    // GIANT WALK CYCLES：6 格步行精靈表（1536x256, 6x 256x256，腳貼底；巨機面向右、怪獸面向左）
    this.load.spritesheet('giant-g01-walk-sheet', './assets/sprites/giant-g01-walk-sheet.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('giant-g02-walk-sheet', './assets/sprites/giant-g02-walk-sheet.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('giant-g03-walk-sheet', './assets/sprites/giant-g03-walk-sheet.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('giant-g04-walk-sheet', './assets/sprites/giant-g04-walk-sheet.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    // GIANT ACTION SHEETS：6 格動作精靈表（1536x256, 6x 256x256：0 idle, 1 attack1, 2 attack2, 3 block, 4 hurt, 5 special）
    this.load.spritesheet('giant-g01-action-sheet', './assets/sprites/giant-g01-action-sheet.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('giant-g02-action-sheet', './assets/sprites/giant-g02-action-sheet.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('giant-g03-action-sheet', './assets/sprites/giant-g03-action-sheet.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('giant-g04-action-sheet', './assets/sprites/giant-g04-action-sheet.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('monster-m01-action-sheet', './assets/sprites/monster-m01-action-sheet.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('monster-m02-action-sheet', './assets/sprites/monster-m02-action-sheet.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('monster-m03-action-sheet', './assets/sprites/monster-m03-action-sheet.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('monster-m04-action-sheet', './assets/sprites/monster-m04-action-sheet.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('monster-m05-action-sheet', './assets/sprites/monster-m05-action-sheet.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('monster-m06-action-sheet', './assets/sprites/monster-m06-action-sheet.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('monster-m07-action-sheet', './assets/sprites/monster-m07-action-sheet.png', { frameWidth: 256, frameHeight: 256 });
    this.load.spritesheet('monster-m07-walk-sheet', './assets/sprites/monster-m07-walk-sheet.png', { frameWidth: 256, frameHeight: 256 });
    this.load.spritesheet('monster-m01-walk-sheet', './assets/sprites/monster-m01-walk-sheet.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('monster-m02-walk-sheet', './assets/sprites/monster-m02-walk-sheet.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('monster-m03-walk-sheet', './assets/sprites/monster-m03-walk-sheet.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('monster-m04-walk-sheet', './assets/sprites/monster-m04-walk-sheet.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('monster-m05-walk-sheet', './assets/sprites/monster-m05-walk-sheet.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.spritesheet('monster-m06-walk-sheet', './assets/sprites/monster-m06-walk-sheet.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    // 五合一戰隊載具半寫實圖（384x192 透明底）
    this.load.image('sentai-vehicle-jet', './assets/sprites/sentai-vehicle-jet.png');
    this.load.image('sentai-vehicle-tank', './assets/sprites/sentai-vehicle-tank.png');
    this.load.image('sentai-vehicle-car', './assets/sprites/sentai-vehicle-car.png');
    this.load.image('sentai-vehicle-helicopter', './assets/sprites/sentai-vehicle-helicopter.png');
    this.load.image('sentai-vehicle-submarine_train', './assets/sprites/sentai-vehicle-submarine_train.png');
  }

  public create(): void {
    // 確保所有 AI 美術貼圖以 nearest-neighbour 顯示，保住像素風
    for (const key of [
      'room-art-command',
      'room-art-power',
      'room-art-research',
      'room-art-hangar',
      'room-art-factory',
      'room-art-warehouse',
      'room-art-security',
      'room-art-rest',
      'room-art-medical',
      'room-art-granary',
      'room-art-interrogation',
      'room-art-aux_power',
      'tile-art-soft',
      'tile-art-hard',
      'tile-art-rock',
      'tile-art-bedrock',
      'sprite-wolverine-art',
      'wolverine-sheet',
      'surf-art-dept_store',
      'surf-art-farm',
      'surf-art-hospital',
      'surf-art-broadcast',
      'surf-art-onsen',
      'surf-art-entrance',
      'turret-art-machine_gun',
      'turret-art-laser',
      'turret-art-missile',
      'turret-art-drill_bomb',
      'turret-art-shield',
      'staff-worker-sheet',
      'staff-scientist-sheet',
      'staff-guard-sheet',
      'staff-variety-sheet',
      'bg-sky-mountain-city',
      'bg-sky-daylight',
      'tile-surface-ground',
      'struct-art-corridor',
      'struct-art-stairs',
      'struct-art-elevator',
      'hangar-art-launch-shaft',
      'tile-art-soft-dark',
      'tile-art-hard-dark',
      'tile-art-rock-dark',
      'tile-art-bedrock-dark',
      'tile-art-soft-rich',
      'tile-art-hard-rich',
      'tile-art-rock-rich',
      'tile-art-bedrock-rich',
      'tile-art-soft-wang',
      'tile-art-hard-wang',
      'tile-art-rock-wang',
      'tile-art-bedrock-wang',
      'tile-geology-decals',
      'underground-props-sheet',
      'surf-decor-sheet',
      'enemy-trooper-sheet',
      'enemy-mech-sheet',
      'hero-mech-sheet',
      'hero-jet-sheet',
      'support-jet-art',
      'fx-explosion-sheet',
      'fx-explosion-big-sheet',
      'fx-combat-sheet',
      'portrait-operator-justice',
      'portrait-operator-evil',
      'roster-r1-heroes-sheet',
      'hero-h01-action-sheet',
      'hero-h02-action-sheet',
      'hero-h03-action-sheet',
      'hero-h04-action-sheet',
      'hero-h05-action-sheet',
      'hero-h06-action-sheet',
      'hero-h07-action-sheet',
      'hero-h08-action-sheet',
      'hero-h09-action-sheet',
      'hero-h10-action-sheet',
      'villain-v01-action-sheet',
      'villain-v02-action-sheet',
      'villain-v03-action-sheet',
      'villain-v04-action-sheet',
      'villain-v05-action-sheet',
      'villain-v06-action-sheet',
      'villain-v07-action-sheet',
      'villain-v08-action-sheet',
      'villain-v09-action-sheet',
      'villain-v10-action-sheet',
      'roster-r1-villains-sheet',
      'giant-robots-sheet',
      'giant-monsters-sheet',
      'giant-g01-walk-sheet',
      'giant-g02-walk-sheet',
      'giant-g03-walk-sheet',
      'giant-g04-walk-sheet',
      'giant-g01-action-sheet',
      'giant-g02-action-sheet',
      'giant-g03-action-sheet',
      'giant-g04-action-sheet',
      'monster-m01-walk-sheet',
      'monster-m02-walk-sheet',
      'monster-m03-walk-sheet',
      'monster-m04-walk-sheet',
      'monster-m05-walk-sheet',
      'monster-m06-walk-sheet',
      'monster-m01-action-sheet',
      'monster-m02-action-sheet',
      'monster-m03-action-sheet',
      'monster-m04-action-sheet',
      'monster-m05-action-sheet',
      'monster-m06-action-sheet',
      'sentai-vehicle-jet',
      'sentai-vehicle-tank',
      'sentai-vehicle-car',
      'sentai-vehicle-helicopter',
      'sentai-vehicle-submarine_train',
    ]) {
      if (this.textures.exists(key)) {
        this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
      }
    }

    // 修正 hero-jet-sheet 第 2 格（frame 1）左緣細小殘點：裁去左側 6px 邊緣
    if (this.textures.exists('hero-jet-sheet')) {
      const jetTex = this.textures.get('hero-jet-sheet');
      const jetFrame1 = jetTex.get(1);
      if (jetFrame1 && jetFrame1.cutWidth > 12) {
        jetFrame1.cutX += 6;
        jetFrame1.cutWidth -= 6;
        jetFrame1.width = jetFrame1.cutWidth;
        jetFrame1.updateUVs();
      }
    }

    // Segment 4：為地底結構圖與 3×1 司令室註冊乾淨裁切影格，消除底緣殘片與橫向拉伸
    this.registerSegment4SubFrames();
    // Segment 4B：為 216x216 細節化地質磚切出 3×3（72x72）無縫子影格，並裁除裝飾表第 6 格頂緣殘點
    this.registerSegment4BGeologySubFrames();
    // Batch 24：為四層 288x288 Wang 地層磚切出 16 格（72x72）邊緣無縫子影格
    this.registerWangGeologySubFrames();
    // Segment 6：裁去正義通訊員立繪右緣殘影，保留完整乾淨半身立繪
    if (this.textures.exists('portrait-operator-justice')) {
      const portraitTex = this.textures.get('portrait-operator-justice');
      if (!portraitTex.has('clean')) {
        const base = portraitTex.get();
        if (base && base.width >= 220 && base.height >= 220) {
          portraitTex.add('clean', 0, 0, 0, Math.round(base.width * 0.82), base.height);
        }
      }
    }

    // 註冊鋼爪俠 4 動作表動畫（待機／奔跑／進攻揮爪／防守交叉爪）
    if (this.textures.exists('wolverine-sheet')) {
      this.anims.create({
        key: 'wolv-idle',
        frames: [{ key: 'wolverine-sheet', frame: 0 }],
        frameRate: 4,
        repeat: -1,
      });
      this.anims.create({
        key: 'wolv-run',
        frames: this.anims.generateFrameNumbers('wolverine-sheet', { frames: [0, 1] }),
        frameRate: 8,
        repeat: -1,
      });
      this.anims.create({
        key: 'wolv-attack',
        frames: this.anims.generateFrameNumbers('wolverine-sheet', { frames: [1, 2, 2, 0] }),
        frameRate: 10,
        repeat: 0,
      });
      this.anims.create({
        key: 'wolv-guard',
        frames: this.anims.generateFrameNumbers('wolverine-sheet', { frames: [3, 3, 3, 0] }),
        frameRate: 6,
        repeat: 0,
      });
    }

    // 註冊路線 A 基地人仔（作業員／博士／警衛）行走與工作動畫
    for (const role of ['staff-worker', 'staff-scientist', 'staff-guard']) {
      const sheetKey = `${role}-sheet`;
      if (this.textures.exists(sheetKey)) {
        this.anims.create({
          key: `${role}-ai-walk`,
          frames: this.anims.generateFrameNumbers(sheetKey, { frames: [0, 1, 0, 2] }),
          frameRate: 7,
          repeat: -1,
        });
        this.anims.create({
          key: `${role}-ai-work`,
          frames: this.anims.generateFrameNumbers(sheetKey, { frames: [0, 3] }),
          frameRate: 2.4,
          repeat: -1,
        });
        if (role === 'staff-guard') {
          if (!this.anims.exists('staff-guard-ai-fire')) {
            this.anims.create({
              key: 'staff-guard-ai-fire',
              frames: this.anims.generateFrameNumbers(sheetKey, { frames: [3, 3, 0] }),
              frameRate: 10,
              repeat: 0,
            });
          }
          if (!this.anims.exists('staff-guard-ai-hit')) {
            this.anims.create({
              key: 'staff-guard-ai-hit',
              frames: this.anims.generateFrameNumbers(sheetKey, { frames: [2, 0] }),
              frameRate: 10,
              repeat: 0,
            });
          }
        }
      }
    }

    // 註冊新版 staff-variety-sheet（768x1024, 6欄x8行, 128x128）8 職種 6 幀步行動畫
    if (
      this.textures.exists('staff-variety-sheet') &&
      this.textures.get('staff-variety-sheet').frameTotal > 48
    ) {
      const staffVarietyRoles = [
        'clerk_woman',
        'clerk_man',
        'medic',
        'engineer',
        'cook',
        'janitor',
        'soldier_man',
        'soldier_woman',
      ] as const;
      for (let row = 0; row < staffVarietyRoles.length; row += 1) {
        const role = staffVarietyRoles[row]!;
        const animKey = `staff-variety-${role}-walk`;
        if (!this.anims.exists(animKey)) {
          this.anims.create({
            key: animKey,
            frames: this.anims.generateFrameNumbers('staff-variety-sheet', {
              start: row * 6,
              end: row * 6 + 5,
            }),
            frameRate: 8,
            repeat: -1,
          });
        }
      }
    }

    // 批25：8職種全身一體生成精靈表動畫（6步行＋2待機＋4工作）
    // 8幀自然步行校準表（按實測接觸腳距校準 frameRate = 8 / (2*stride*0.406/moveSpeed)）
    // engineer 維持 4.8fps 唔郁；其餘按批量量測校準（qa-staff-walk-natural/batch/report.md）
    const walk8FrameRates: Partial<Record<StaffVarietyRole, number>> = {
      engineer: 4.8,
      clerk_woman: 5.63,
      clerk_man: 4.89,
      medic: 5.34,
      cook: 5.1,
      janitor: 4.73,
      soldier_man: 5.84,
      soldier_woman: 6.78,
    };
    for (const role of [
      'clerk_woman',
      'clerk_man',
      'medic',
      'engineer',
      'cook',
      'janitor',
      'soldier_man',
      'soldier_woman',
    ] as StaffVarietyRole[]) {
      const sheetKey = getStaffRoleSheetKey(role);
      if (!this.textures.exists(sheetKey)) continue;
      const walk8Key = `staff-${role}-walk8-sheet`;
      const walk8Fps = walk8FrameRates[role];
      const useWalk8 = walk8Fps !== undefined && this.textures.exists(walk8Key);
      const specs = [
        useWalk8
          ? { key: `staff-${role}-walk`, frames: [0, 1, 2, 3, 4, 5, 6, 7], frameRate: walk8Fps, texKey: walk8Key }
          : { key: `staff-${role}-walk`, frames: [0, 1, 2, 3, 4, 5], frameRate: 8, texKey: sheetKey },
        { key: `staff-${role}-idle`, frames: [6, 6, 6, 7, 7, 6], frameRate: 2.5, texKey: sheetKey },
        { key: `staff-${role}-work`, frames: [8, 9, 10, 11], frameRate: 4.5, texKey: sheetKey },
      ];
      for (const spec of specs) {
        if (!this.anims.exists(spec.key)) {
          this.anims.create({
            key: spec.key,
            frames: this.anims.generateFrameNumbers(spec.texKey, { frames: spec.frames }),
            frameRate: spec.frameRate,
            repeat: -1,
          });
        }
      }
    }

    // 註冊 hero_h01–hero_h10 / villain_v01 / villain_v03–villain_v07 6×6 動作精靈表動畫（192x192）
    for (const prefix of [
      'hero-h01',
      'hero-h02',
      'hero-h03',
      'hero-h04',
      'hero-h05',
      'hero-h06',
      'hero-h07',
      'hero-h08',
      'hero-h09',
      'hero-h10',
      'villain-v01',
      'villain-v02',
      'villain-v03',
      'villain-v04',
      'villain-v05',
      'villain-v06',
      'villain-v07',
      'villain-v08',
      'villain-v09',
      'villain-v10',
      'villain-v11',
      'villain-v12',
    ] as const) {
      const sheetKey = `${prefix}-action-sheet`;
      if (this.textures.exists(sheetKey) && this.textures.get(sheetKey).frameTotal > 33) {
        const heroAnims = [
          { key: `${prefix}-walk`, start: 0, end: 5, frameRate: 10, repeat: -1 },
          { key: `${prefix}-attack-punch`, start: 6, end: 9, frameRate: 12, repeat: 0 },
          { key: `${prefix}-attack-claw`, start: 12, end: 15, frameRate: 12, repeat: 0 },
          { key: `${prefix}-block`, start: 18, end: 20, frameRate: 10, repeat: 0 },
          { key: `${prefix}-hurt`, start: 24, end: 26, frameRate: 10, repeat: 0 },
          { key: `${prefix}-special`, start: 30, end: 33, frameRate: 11, repeat: 0 },
        ] as const;
        for (const spec of heroAnims) {
          if (!this.anims.exists(spec.key)) {
            this.anims.create({
              key: spec.key,
              frames: this.anims.generateFrameNumbers(sheetKey, {
                start: spec.start,
                end: spec.end,
              }),
              frameRate: spec.frameRate,
              repeat: spec.repeat,
            });
          }
        }
      }
    }

    // 註冊 Stage 1A 敵方步兵行走／開火／受擊動畫（frames 0,1 walk; 2 fire; 3 hit）
    if (this.textures.exists('enemy-trooper-sheet')) {
      if (!this.anims.exists('enemy-trooper-ai-walk')) {
        this.anims.create({
          key: 'enemy-trooper-ai-walk',
          frames: this.anims.generateFrameNumbers('enemy-trooper-sheet', { frames: [0, 1] }),
          frameRate: 6,
          repeat: -1,
        });
      }
      if (!this.anims.exists('enemy-trooper-ai-fire')) {
        this.anims.create({
          key: 'enemy-trooper-ai-fire',
          frames: this.anims.generateFrameNumbers('enemy-trooper-sheet', { frames: [2, 2, 0] }),
          frameRate: 10,
          repeat: 0,
        });
      }
      if (!this.anims.exists('enemy-trooper-ai-hit')) {
        this.anims.create({
          key: 'enemy-trooper-ai-hit',
          frames: this.anims.generateFrameNumbers('enemy-trooper-sheet', { frames: [3, 3, 0] }),
          frameRate: 10,
          repeat: 0,
        });
      }
    }

    // 註冊 Stage 1B 敵我重裝機甲步行／開火／受擊動畫（frames 0,1 walk; 2 fire; 3 hit）
    if (this.textures.exists('enemy-mech-sheet')) {
      if (!this.anims.exists('enemy-mech-ai-walk')) {
        this.anims.create({
          key: 'enemy-mech-ai-walk',
          frames: this.anims.generateFrameNumbers('enemy-mech-sheet', { frames: [0, 1] }),
          frameRate: 5,
          repeat: -1,
        });
      }
      if (!this.anims.exists('enemy-mech-ai-fire')) {
        this.anims.create({
          key: 'enemy-mech-ai-fire',
          frames: this.anims.generateFrameNumbers('enemy-mech-sheet', { frames: [2, 2, 0] }),
          frameRate: 8,
          repeat: 0,
        });
      }
      if (!this.anims.exists('enemy-mech-ai-hit')) {
        this.anims.create({
          key: 'enemy-mech-ai-hit',
          frames: this.anims.generateFrameNumbers('enemy-mech-sheet', { frames: [3, 3, 0] }),
          frameRate: 8,
          repeat: 0,
        });
      }
    }
    if (this.textures.exists('hero-mech-sheet')) {
      if (!this.anims.exists('hero-mech-ai-walk')) {
        this.anims.create({
          key: 'hero-mech-ai-walk',
          frames: this.anims.generateFrameNumbers('hero-mech-sheet', { frames: [0, 1] }),
          frameRate: 5,
          repeat: -1,
        });
      }
      if (!this.anims.exists('hero-mech-ai-fire')) {
        this.anims.create({
          key: 'hero-mech-ai-fire',
          frames: this.anims.generateFrameNumbers('hero-mech-sheet', { frames: [2, 2, 0] }),
          frameRate: 8,
          repeat: 0,
        });
      }
      if (!this.anims.exists('hero-mech-ai-hit')) {
        this.anims.create({
          key: 'hero-mech-ai-hit',
          frames: this.anims.generateFrameNumbers('hero-mech-sheet', { frames: [3, 3, 0] }),
          frameRate: 8,
          repeat: 0,
        });
      }
    }
    // 支援戰機精靈表實圖幀序：frames 0,1 fly; frame 2 dive（俯衝傾角）; frame 3 fire（機鼻砲火）
    if (this.textures.exists('hero-jet-sheet')) {
      if (!this.anims.exists('hero-jet-ai-fly')) {
        this.anims.create({
          key: 'hero-jet-ai-fly',
          frames: this.anims.generateFrameNumbers('hero-jet-sheet', { frames: [0, 1] }),
          frameRate: 7,
          repeat: -1,
        });
      }
      if (!this.anims.exists('hero-jet-ai-dive')) {
        this.anims.create({
          key: 'hero-jet-ai-dive',
          frames: this.anims.generateFrameNumbers('hero-jet-sheet', { frames: [2, 2, 2] }),
          frameRate: 6,
          repeat: 0,
        });
      }
      if (!this.anims.exists('hero-jet-ai-fire')) {
        this.anims.create({
          key: 'hero-jet-ai-fire',
          frames: this.anims.generateFrameNumbers('hero-jet-sheet', { frames: [3, 3, 0] }),
          frameRate: 10,
          repeat: 0,
        });
      }
    }
    // Segment 5：6 幀像素爆炸動畫（白閃→火球→火花→煙雲爆開→濃煙→餘煙）
    if (this.textures.exists('fx-explosion-sheet') && !this.anims.exists('fx-explosion-anim')) {
      this.anims.create({
        key: 'fx-explosion-anim',
        frames: this.anims.generateFrameNumbers('fx-explosion-sheet', { start: 0, end: 5 }),
        frameRate: 14,
        repeat: 0,
      });
    }
    // 批7：6 幀大火球爆炸動畫（火花→火球→最大→火球→煙火→餘煙）
    if (
      this.textures.exists('fx-explosion-big-sheet') &&
      !this.anims.exists('fx-explosion-big-anim')
    ) {
      this.anims.create({
        key: 'fx-explosion-big-anim',
        frames: this.anims.generateFrameNumbers('fx-explosion-big-sheet', { start: 0, end: 5 }),
        frameRate: 12,
        repeat: 0,
      });
    }
    // 巨大機器人／巨大怪獸 6 幀步行循環動畫（7fps）
    for (const [sheetKey, animKey] of [
      ['giant-g01-walk-sheet', 'giant-g01-walk'],
      ['giant-g02-walk-sheet', 'giant-g02-walk'],
      ['giant-g03-walk-sheet', 'giant-g03-walk'],
      ['giant-g04-walk-sheet', 'giant-g04-walk'],
      ['monster-m01-walk-sheet', 'monster-m01-walk'],
      ['monster-m02-walk-sheet', 'monster-m02-walk'],
      ['monster-m03-walk-sheet', 'monster-m03-walk'],
      ['monster-m04-walk-sheet', 'monster-m04-walk'],
      ['monster-m05-walk-sheet', 'monster-m05-walk'],
      ['monster-m06-walk-sheet', 'monster-m06-walk'],
      ['monster-m07-walk-sheet', 'monster-m07-walk'],
    ] as const) {
      if (this.textures.exists(sheetKey) && !this.anims.exists(animKey)) {
        this.anims.create({
          key: animKey,
          frames: this.anims.generateFrameNumbers(sheetKey, { start: 0, end: 5 }),
          frameRate: 7,
          repeat: -1,
        });
      }
    }
    // 巨大機器人／巨大怪獸 6 格戰鬥動作動畫（0 idle, 1 attack1, 2 attack2, 3 block, 4 hurt, 5 special）
    const giantActionSheets = [
      {
        sheetKey: 'giant-g01-action-sheet',
        attack1Key: 'giant-g01-attack1',
        attack2Key: 'giant-g01-attack2',
        blockKey: 'giant-g01-block',
        hurtKey: 'giant-g01-hurt',
        specialKey: 'giant-g01-special',
      },
      {
        sheetKey: 'giant-g02-action-sheet',
        attack1Key: 'giant-g02-attack1',
        attack2Key: 'giant-g02-attack2',
        blockKey: 'giant-g02-block',
        hurtKey: 'giant-g02-hurt',
        specialKey: 'giant-g02-special',
      },
      {
        sheetKey: 'giant-g03-action-sheet',
        attack1Key: 'giant-g03-attack1',
        attack2Key: 'giant-g03-attack2',
        blockKey: 'giant-g03-block',
        hurtKey: 'giant-g03-hurt',
        specialKey: 'giant-g03-special',
      },
      {
        sheetKey: 'giant-g04-action-sheet',
        attack1Key: 'giant-g04-attack-axe',
        attack2Key: 'giant-g04-attack-punch',
        blockKey: 'giant-g04-block',
        hurtKey: 'giant-g04-hurt',
        specialKey: 'giant-g04-special',
      },
      {
        sheetKey: 'monster-m01-action-sheet',
        attack1Key: 'monster-m01-attack1',
        attack2Key: 'monster-m01-attack2',
        blockKey: 'monster-m01-block',
        hurtKey: 'monster-m01-hurt',
        specialKey: 'monster-m01-special',
      },
      {
        sheetKey: 'monster-m02-action-sheet',
        attack1Key: 'monster-m02-attack1',
        attack2Key: 'monster-m02-attack2',
        blockKey: 'monster-m02-block',
        hurtKey: 'monster-m02-hurt',
        specialKey: 'monster-m02-special',
      },
      {
        sheetKey: 'monster-m03-action-sheet',
        attack1Key: 'monster-m03-attack1',
        attack2Key: 'monster-m03-attack2',
        blockKey: 'monster-m03-block',
        hurtKey: 'monster-m03-hurt',
        specialKey: 'monster-m03-special',
      },
      {
        sheetKey: 'monster-m04-action-sheet',
        attack1Key: 'monster-m04-attack1',
        attack2Key: 'monster-m04-attack2',
        blockKey: 'monster-m04-block',
        hurtKey: 'monster-m04-hurt',
        specialKey: 'monster-m04-special',
      },
      {
        sheetKey: 'monster-m05-action-sheet',
        attack1Key: 'monster-m05-attack1',
        attack2Key: 'monster-m05-attack2',
        blockKey: 'monster-m05-block',
        hurtKey: 'monster-m05-hurt',
        specialKey: 'monster-m05-special',
      },
      {
        sheetKey: 'monster-m06-action-sheet',
        attack1Key: 'monster-m06-attack1',
        attack2Key: 'monster-m06-attack2',
        blockKey: 'monster-m06-block',
        hurtKey: 'monster-m06-hurt',
        specialKey: 'monster-m06-special',
      },
      { sheetKey: 'monster-m07-action-sheet', attack1Key: 'monster-m07-attack1', attack2Key: 'monster-m07-attack2', blockKey: 'monster-m07-block', hurtKey: 'monster-m07-hurt', specialKey: 'monster-m07-special' },
    ] as const;

    for (const entry of giantActionSheets) {
      if (!this.textures.exists(entry.sheetKey)) continue;
      for (const spec of [
        { key: entry.attack1Key, frames: [1, 1, 1, 0], frameRate: 8 },
        { key: entry.attack2Key, frames: [2, 2, 2, 0], frameRate: 9 },
        { key: entry.blockKey, frames: [3, 3, 3, 0], frameRate: 9 },
        { key: entry.hurtKey, frames: [4, 4, 0], frameRate: 9 },
        { key: entry.specialKey, frames: [5, 5, 5, 5, 0], frameRate: 9 },
      ] as const) {
        if (!this.anims.exists(spec.key)) {
          this.anims.create({
            key: spec.key,
            frames: this.anims.generateFrameNumbers(entry.sheetKey, {
              frames: [...spec.frames],
            }),
            frameRate: spec.frameRate,
            repeat: 0,
          });
        }
      }
    }
    // 地下剖面圖地質圖塊（40x28 正交矩形）
    this.createCrossGeologyTile('tile-soft', PALETTE_HEX.EARTH_MID, PALETTE_HEX.EARTH_DARK, PALETTE_HEX.EARTH_LIGHT);
    this.createCrossGeologyTile('tile-hard', PALETTE_HEX.EARTH_DARK, PALETTE_HEX.VOID_BLACK, PALETTE_HEX.ROCK_DARK);
    this.createCrossGeologyTile('tile-rock', PALETTE_HEX.ROCK_DARK, PALETTE_HEX.VOID_BLACK, PALETTE_HEX.STEEL_GRAY);
    this.createCrossGeologyTile('tile-bedrock', PALETTE_HEX.DEEP_NAVY, PALETTE_HEX.VOID_BLACK, PALETTE_HEX.SLATE_BLUE);
    this.createExcavatedTile();
    this.createConnectedCorridorTextures();
    this.createCaveVariantTextures();

    // 通路／樓梯／電梯井／寶箱
    this.createCorridorTexture();
    this.createStairsTexture();
    this.createElevatorTexture();
    this.createTreasureIconTexture();

    // 全部 12 種地下房間（P1 剖面基礎框架，嚴格 16 色）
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

    // 3 種陷阱（地板剖面）
    this.createTrapTexture('trap-damage_trap', PALETTE_HEX.CRIMSON_RED);
    this.createTrapTexture('trap-capture_trap', PALETTE_HEX.ROYAL_PURPLE);
    this.createTrapTexture('trap-instakill_trap', PALETTE_HEX.AMBER_ORANGE);

    // 狀態疊加層與游標（正交矩形）
    this.createConstructingOverlay();
    this.createUnpoweredOverlay();
    this.createDamagedOverlay();
    this.createRectOutlineTexture('tile-hover', PALETTE_HEX.CYBER_CYAN, 0.22);
    this.createRectOutlineTexture('tile-target', PALETTE_HEX.GOLD_BRIGHT, 0.28);

    // 地面帶設施（5 種）＋砲台（5 種）＋地面空地裝飾＋基地入口
    this.createSurfaceFacilityTextures();
    this.createTurretTextures();
    this.createSurfaceDecorTextures();

    // 4 格像素角色動畫、基地巡邏小人（作業員／博士／警衛）、即時戰敵軍與炮彈特效、32x32 陣營立繪、R1 擴充與 R2 半寫實程式精靈＋動畫＋立繪、粒子方塊
    this.createAnimatedUnitTextures();
    this.createAmbientStaffTextures();
    this.createSurfaceCombatTextures();
    generateR1RosterSprites(this);
    generateR2ProceduralSprites(this);
    this.createPortraitTexture('portrait-justice', PALETTE_HEX.CYBER_CYAN, PALETTE_HEX.CRIMSON_RED, PALETTE_HEX.GOLD_BRIGHT);
    this.createPortraitTexture('portrait-evil', PALETTE_HEX.ROYAL_PURPLE, PALETTE_HEX.GOLD_BRIGHT, PALETTE_HEX.CRIMSON_RED);
    this.createParticleTexture('fx-dirt', PALETTE_HEX.EARTH_LIGHT);
    this.createParticleTexture('fx-spark', PALETTE_HEX.CYBER_CYAN);
    this.createParticleTexture('fx-gold', PALETTE_HEX.GOLD_BRIGHT);
    this.createParticleTexture('fx-boom', PALETTE_HEX.CRIMSON_RED);

    // pixelArt: false 下，確保所有預載與程式生成嘅精靈／地質／房間／背景／特效／立繪貼圖一律採用 NEAREST 濾鏡
    for (const key of this.textures.getTextureKeys()) {
      if (key.startsWith('__')) continue;
      this.textures.get(key).setFilter(Phaser.Textures.FilterMode.NEAREST);
    }

    // 預先繪製 12 種地下房間程式厚塗紋理（2× 超採樣＋LINEAR 濾鏡，僅於啟動時生成一次）
    ensurePainterlyRoomTextures(this);

    // 啟動時偵測低階裝置與軟體渲染器，自動決定初始畫質層級
    qualitySystem.detectDevice(this.game);

    this.updateLoadingProgress(1, '系統初始化完成 — 自動進入秘密基地…（點擊任意位置可立即進入）');
    if (this.loadTipTimer) {
      this.loadTipTimer.remove(false);
      this.loadTipTimer = null;
    }

    let launched = false;
    let fallbackTimerId: number | null = null;
    let phaserFallbackTimer: Phaser.Time.TimerEvent | null = null;
    const hideLoadingOverlay = (): void => {
      if (this.loadContainer) {
        this.tweens.killTweensOf(this.loadContainer);
        this.loadContainer.setVisible(false).setAlpha(0);
        this.loadContainer.destroy(true);
        this.loadContainer = null;
      }
      if (this.loadBgGrid) {
        this.loadBgGrid.setVisible(false).setAlpha(0);
        this.loadBgGrid.destroy();
        this.loadBgGrid = null;
      }
      if (this.cameras?.main) {
        this.cameras.main.setVisible(false);
      }
    };
    const launchGame = (): void => {
      if (launched) return;
      launched = true;
      if (fallbackTimerId !== null) {
        window.clearTimeout(fallbackTimerId);
        fallbackTimerId = null;
      }
      if (phaserFallbackTimer) {
        phaserFallbackTimer.remove(false);
        phaserFallbackTimer = null;
      }
      this.input.off('pointerdown', launchGame);
      this.input.keyboard?.off('keydown', launchGame);
      hideLoadingOverlay();
      if (!this.scene.isActive('UIScene')) {
        this.scene.launch('UIScene');
      }
      if (!this.scene.isActive('BaseScene')) {
        this.scene.start('BaseScene');
      } else {
        this.scene.stop('BootScene');
      }
    };

    // 保留點擊／按鍵 fallback：載入達 100% 後點擊任意位置可立即進入
    this.input.on('pointerdown', launchGame);
    this.input.keyboard?.on('keydown', launchGame);
    // 雙重安全計時器 fallback：防止 headless／背景分頁或節流環境下 tween 延遲卡住（確保 2 秒內必自動進入）
    phaserFallbackTimer = this.time.delayedCall(320, launchGame);
    fallbackTimerId = window.setTimeout(launchGame, 420);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      if (fallbackTimerId !== null) {
        window.clearTimeout(fallbackTimerId);
        fallbackTimerId = null;
      }
      if (phaserFallbackTimer) {
        phaserFallbackTimer.remove(false);
        phaserFallbackTimer = null;
      }
      this.input.off('pointerdown', launchGame);
      this.input.keyboard?.off('keydown', launchGame);
      hideLoadingOverlay();
    });

    if (this.loadContainer) {
      this.tweens.add({
        targets: this.loadContainer,
        alpha: 0,
        duration: 160,
        delay: 80,
        ease: 'Cubic.easeIn',
        onComplete: launchGame,
      });
    } else {
      launchGame();
    }
  }

  private buildLoadingScreen(): void {
    this.cameras.main.setBackgroundColor(PALETTE.VOID_BLACK);
    this.cameras.main.setRoundPixels(false);

    const w = this.scale.width;
    const h = this.scale.height;

    const bgGrid = this.add.graphics();
    this.loadBgGrid = bgGrid;
    bgGrid.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
    bgGrid.fillRect(0, 0, Math.max(2400, w), Math.max(1600, h));
    bgGrid.lineStyle(1, PALETTE_HEX.DEEP_NAVY, 0.55);
    for (let gx = 0; gx < Math.max(2400, w); gx += 32) {
      bgGrid.lineBetween(gx, 0, gx, Math.max(1600, h));
    }
    for (let gy = 0; gy < Math.max(1600, h); gy += 32) {
      bgGrid.lineBetween(0, gy, Math.max(2400, w), gy);
    }

    const panelW = 560;
    const panelH = 264;
    const x = -panelW / 2;
    const y = -panelH / 2;

    const container = this.add.container(w / 2, h / 2);
    this.loadContainer = container;

    const chrome = this.add.graphics();
    // 工業金屬主外殼（雙層亮暗斜面＋頂底警示條＋四角鉚釘）
    chrome.fillStyle(PALETTE_HEX.SLATE_BLUE, 0.97);
    chrome.fillRect(x, y, panelW, panelH);
    chrome.fillStyle(PALETTE_HEX.STEEL_GRAY, 0.16);
    chrome.fillRect(x + 2, y + 2, panelW - 4, Math.floor(panelH * 0.34));
    chrome.fillStyle(PALETTE_HEX.SILVER_MIST, 0.85);
    chrome.fillRect(x + 1, y + 1, panelW - 2, 1);
    chrome.fillRect(x + 1, y + 1, 1, panelH - 2);
    chrome.fillStyle(PALETTE_HEX.DEEP_NAVY, 0.92);
    chrome.fillRect(x + 2, y + panelH - 3, panelW - 4, 1);
    chrome.fillRect(x + panelW - 3, y + 2, 1, panelH - 4);
    chrome.lineStyle(1, PALETTE_HEX.VOID_BLACK, 1);
    chrome.strokeRect(x + 0.5, y + 0.5, panelW - 1, panelH - 1);
    chrome.lineStyle(1, PALETTE_HEX.CYBER_CYAN, 0.8);
    chrome.strokeRect(x + 2.5, y + 2.5, panelW - 5, panelH - 5);

    // 頂部與底部工業警示條
    const drawHazard = (hx: number, hy: number, hw: number, hh: number, col: number): void => {
      chrome.fillStyle(PALETTE_HEX.VOID_BLACK, 0.95);
      chrome.fillRect(hx, hy, hw, hh);
      chrome.fillStyle(col, 0.92);
      for (let sx = 0; sx < hw; sx += 14) {
        chrome.fillRect(hx + sx, hy, Math.min(7, hw - sx), hh);
      }
    };
    drawHazard(x + 4, y + 4, panelW - 8, 5, PALETTE_HEX.GOLD_BRIGHT);
    drawHazard(x + 4, y + panelH - 9, panelW - 8, 4, PALETTE_HEX.STEEL_GRAY);

    // 四角金屬鉚釘
    for (const [rx, ry] of [
      [x + 10, y + 15],
      [x + panelW - 11, y + 15],
      [x + 10, y + panelH - 16],
      [x + panelW - 11, y + panelH - 16],
    ] as const) {
      chrome.fillStyle(PALETTE_HEX.VOID_BLACK, 0.95);
      chrome.fillRect(rx - 1, ry - 1, 4, 4);
      chrome.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
      chrome.fillRect(rx - 1, ry - 1, 3, 3);
      chrome.fillStyle(PALETTE_HEX.SILVER_MIST, 0.95);
      chrome.fillRect(rx - 1, ry - 1, 1, 1);
    }

    // 狀態指示燈（綠／青／黃）
    const ledColors = [PALETTE_HEX.EMERALD_GREEN, PALETTE_HEX.CYBER_CYAN, PALETTE_HEX.GOLD_BRIGHT];
    ledColors.forEach((col, idx) => {
      const lx = x + panelW - 56 + idx * 14;
      const ly = y + 28;
      chrome.fillStyle(PALETTE_HEX.VOID_BLACK, 0.95);
      chrome.fillCircle(lx, ly, 4);
      chrome.fillStyle(col, 1);
      chrome.fillCircle(lx, ly, 2.5);
    });

    // 內凹進度條槽
    const barX = x + 28;
    const barY = y + 102;
    const barW = panelW - 56;
    const barH = 26;
    chrome.fillStyle(PALETTE_HEX.VOID_BLACK, 0.98);
    chrome.fillRect(barX, barY, barW, barH);
    chrome.fillStyle(PALETTE_HEX.STEEL_GRAY, 0.85);
    chrome.fillRect(barX + 1, barY + barH - 1, barW - 1, 1);
    chrome.fillRect(barX + barW - 1, barY + 1, 1, barH - 1);

    // 內凹小貼士 LCD 槽
    const tipWellY = y + 162;
    const tipWellH = 74;
    chrome.fillStyle(PALETTE_HEX.VOID_BLACK, 0.96);
    chrome.fillRect(barX, tipWellY, barW, tipWellH);
    chrome.fillStyle(PALETTE_HEX.DEEP_NAVY, 0.2);
    for (let sy = tipWellY + 4; sy < tipWellY + tipWellH - 3; sy += 4) {
      chrome.fillRect(barX + 2, sy, barW - 4, 1);
    }
    chrome.fillStyle(PALETTE_HEX.STEEL_GRAY, 0.8);
    chrome.fillRect(barX + 1, tipWellY + tipWellH - 1, barW - 1, 1);
    chrome.fillRect(barX + barW - 1, tipWellY + 1, 1, tipWellH - 1);

    const titleText = this.add
      .text(0, y + 36, '《秘密基地》', {
        fontFamily: BOOT_UI_FONT,
        fontStyle: '700',
        fontSize: '26px',
        color: PALETTE.GOLD_BRIGHT,
        letterSpacing: 2,
      })
      .setOrigin(0.5, 0.5);
    titleText.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);

    const subtitleText = this.add
      .text(0, y + 66, 'SECRET BASE COMMAND // 地下要塞系統啟動中', {
        fontFamily: BOOT_UI_FONT,
        fontStyle: '700',
        fontSize: '12px',
        color: PALETTE.CYBER_CYAN,
        letterSpacing: 1,
      })
      .setOrigin(0.5, 0.5);
    subtitleText.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);

    this.loadBarFill = this.add.graphics();

    this.loadPercentText = this.add
      .text(barX + barW - 6, barY - 12, '0%', {
        fontFamily: BOOT_UI_FONT,
        fontStyle: '700',
        fontSize: '14px',
        color: PALETTE.GOLD_BRIGHT,
      })
      .setOrigin(1, 0.5);
    this.loadPercentText.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);

    this.loadStatusText = this.add
      .text(barX + 4, barY - 12, '正在讀取基地建築與精靈素材…', {
        fontFamily: BOOT_UI_FONT,
        fontStyle: '700',
        fontSize: '12px',
        color: PALETTE.SILVER_MIST,
      })
      .setOrigin(0, 0.5);
    this.loadStatusText.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);

    const tipHeader = this.add
      .text(barX + 12, tipWellY + 14, '■ 司令部作戰小貼士', {
        fontFamily: BOOT_UI_FONT,
        fontStyle: '700',
        fontSize: '11px',
        color: PALETTE.CYBER_CYAN,
      })
      .setOrigin(0, 0.5);
    tipHeader.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);

    this.loadTipIndex = Math.floor(Math.random() * LOADING_TIPS_ZH_HK.length);
    this.loadTipText = this.add
      .text(barX + 12, tipWellY + 45, LOADING_TIPS_ZH_HK[this.loadTipIndex] ?? '', {
        fontFamily: BOOT_UI_FONT,
        fontStyle: '700',
        fontSize: '13px',
        color: PALETTE.PURE_WHITE,
        wordWrap: { width: barW - 24 },
        lineSpacing: 5,
      })
      .setOrigin(0, 0.5);
    this.loadTipText.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);

    container.add([
      chrome,
      this.loadBarFill,
      titleText,
      subtitleText,
      this.loadStatusText,
      this.loadPercentText,
      tipHeader,
      this.loadTipText,
    ]);

    const fitScale = (): void => {
      if (!this.loadContainer) return;
      const cw = this.scale.width;
      const ch = this.scale.height;
      const s = Math.min(1, (cw - 24) / panelW, (ch - 24) / panelH);
      this.loadContainer.setScale(s, s).setPosition(cw / 2, ch / 2);
    };
    fitScale();
    this.scale.on('resize', fitScale);

    this.loadTipTimer = this.time.addEvent({
      delay: 2200,
      loop: true,
      callback: () => {
        if (!this.loadTipText) return;
        this.loadTipIndex = (this.loadTipIndex + 1) % LOADING_TIPS_ZH_HK.length;
        this.loadTipText.setText(LOADING_TIPS_ZH_HK[this.loadTipIndex] ?? '');
        this.loadTipText.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
      },
    });

    const onProgress = (value: number): void => {
      // 資源載入佔 0%–88%，其餘 12% 留作程式貼圖與動畫初始化
      const mapped = Math.min(0.88, Math.max(0, value) * 0.88);
      this.updateLoadingProgress(mapped);
    };
    const onFileProgress = (file: Phaser.Loader.File): void => {
      if (this.loadStatusText && file && file.key) {
        this.loadStatusText.setText(`讀取素材：${file.key}`);
        this.loadStatusText.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
      }
    };
    const onComplete = (): void => {
      this.updateLoadingProgress(0.92, '正在組裝秘密基地結構與特效…');
    };

    this.load.on('progress', onProgress);
    this.load.on('fileprogress', onFileProgress);
    this.load.on('complete', onComplete);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', fitScale);
      this.load.off('progress', onProgress);
      this.load.off('fileprogress', onFileProgress);
      this.load.off('complete', onComplete);
      if (this.loadTipTimer) {
        this.loadTipTimer.remove(false);
        this.loadTipTimer = null;
      }
    });

    this.updateLoadingProgress(0.02);
  }

  private updateLoadingProgress(value: number, statusOverride?: string): void {
    const clamped = Math.max(this.loadProgressValue, Math.min(1, value));
    this.loadProgressValue = clamped;
    const pct = Math.round(clamped * 100);

    if (this.loadPercentText) {
      this.loadPercentText.setText(`${pct}%`);
      this.loadPercentText.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
    if (statusOverride && this.loadStatusText) {
      this.loadStatusText.setText(statusOverride);
      this.loadStatusText.texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
    if (this.loadBarFill) {
      const g = this.loadBarFill;
      g.clear();
      const panelW = 560;
      const panelH = 264;
      const barX = -panelW / 2 + 31;
      const barY = -panelH / 2 + 105;
      const maxFillW = panelW - 62;
      const fillW = Math.round(maxFillW * clamped);
      const barH = 20;
      if (fillW > 0) {
        const mainColor = pct >= 100 ? PALETTE_HEX.EMERALD_GREEN : PALETTE_HEX.CYBER_CYAN;
        g.fillStyle(mainColor, 0.92);
        g.fillRect(barX, barY, fillW, barH);
        // 頂部金屬亮帶
        g.fillStyle(PALETTE_HEX.PURE_WHITE, 0.25);
        g.fillRect(barX, barY, fillW, 5);
        // 分段刻度線（工業儀表感）
        g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.55);
        for (let sx = 16; sx < fillW; sx += 16) {
          g.fillRect(barX + sx, barY, 2, barH);
        }
        // 前端高光指示條
        g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
        g.fillRect(barX + Math.max(0, fillW - 3), barY, 3, barH);
      }
    }
  }

  /**
   * Segment 4：為新地底結構圖與 3×1 司令室建立精準子影格：
   * - struct-art-corridor / struct-art-stairs 裁去底部 ~29% 透明間隙與殘留圖塊；
   * - struct-art-elevator 切成頂部滑輪／中層發光電梯廂／底坑三段與單格廂體；
   * - hangar-art-launch-shaft 裁出 2:1 桁架誘導燈節段以便垂直無縫平鋪；
   * - room-art-command 裁去頂部多餘空白牆面，令 3×1 司令室不再橫向壓扁。
   */
  private registerSegment4SubFrames(): void {
    const addFrame = (
      key: string,
      frameName: string,
      yStartRatio: number,
      heightRatio: number
    ): void => {
      if (!this.textures.exists(key)) return;
      const tex = this.textures.get(key);
      if (tex.has(frameName)) return;
      const base = tex.get();
      if (!base || base.width <= 0 || base.height <= 0) return;
      const cutY = Math.max(0, Math.round(base.height * yStartRatio));
      const cutH = Math.max(1, Math.min(base.height - cutY, Math.round(base.height * heightRatio)));
      tex.add(frameName, 0, 0, cutY, base.width, cutH);
    };

    addFrame('struct-art-corridor', 'clean', 0, 0.705);
    addFrame('struct-art-stairs', 'clean', 0, 0.705);
    // 批25重畫：struct-art-elevator 為 5 格橫向正方形精靈表（1080x216，每格 216x216）：
    // 0=shaft-top(滑輪機房)、1=shaft-mid(無縫中段)、2=shaft-bot(底坑)、3=cabin(獨立透明廂體)、4=shaft-fg(槽前門框遮罩)
    if (this.textures.exists('struct-art-elevator')) {
      const tex = this.textures.get('struct-art-elevator');
      const base = tex.get();
      if (base && base.width >= base.height * 4 && base.height > 0) {
        const cell = base.height;
        const names = ['shaft-top', 'shaft-mid', 'shaft-bot', 'cabin', 'shaft-fg'] as const;
        for (let i = 0; i < names.length; i += 1) {
          const fname = names[i]!;
          if (!tex.has(fname) && (i + 1) * cell <= base.width) {
            tex.add(fname, 0, i * cell, 0, cell, cell);
          }
        }
      } else {
        addFrame('struct-art-elevator', 'shaft-top', 0, 0.34);
        addFrame('struct-art-elevator', 'shaft-mid', 0.33, 0.34);
        addFrame('struct-art-elevator', 'shaft-bot', 0.66, 0.34);
        addFrame('struct-art-elevator', 'cabin', 0.2, 0.52);
      }
    }
    addFrame('hangar-art-launch-shaft', 'segment', 0, 0.38);
    addFrame('room-art-command', 'wide-3x1', 0.26, 0.69);
  }

  /**
   * Segment 4B：為四層 216x216 地層地質磚（軟土／硬土／岩石／剛石）建立 3×3（72x72）子影格供相鄰格子無縫平鋪，
   * 並裁去 underground-props-sheet 第 6 格（石板）頂緣微小雜點。
   */
  private registerSegment4BGeologySubFrames(): void {
    const richKeys = [
      'tile-art-soft-rich',
      'tile-art-hard-rich',
      'tile-art-rock-rich',
      'tile-art-bedrock-rich',
      'tile-art-soft-wang',
      'tile-art-hard-wang',
      'tile-art-rock-wang',
      'tile-art-bedrock-wang',
      'tile-geology-decals',
    ];
    for (const key of richKeys) {
      if (!this.textures.exists(key)) continue;
      const tex = this.textures.get(key);
      const base = tex.get();
      if (!base || base.width < 216 || base.height < 216) continue;
      const cellW = Math.floor(base.width / 3);
      const cellH = Math.floor(base.height / 3);
      for (let row = 0; row < 3; row += 1) {
        for (let col = 0; col < 3; col += 1) {
          const frameName = `sub-${col}-${row}`;
          if (!tex.has(frameName)) {
            tex.add(frameName, 0, col * cellW, row * cellH, cellW, cellH);
          }
        }
      }
    }

    if (this.textures.exists('underground-props-sheet')) {
      const propTex = this.textures.get('underground-props-sheet');
      const slabFrame = propTex.get(6);
      if (slabFrame && slabFrame.cutHeight > 28) {
        slabFrame.cutY += 14;
        slabFrame.cutHeight -= 14;
        slabFrame.height = slabFrame.cutHeight;
        slabFrame.updateUVs();
      }
    }
  }

  /**
   * Batch 24：為四層 288x288（4×4 格 72x72）2-color Edge Wang 地層厚塗磚表註冊 16 個無縫變體影格（wang-0..wang-15）。
   */
  private registerWangGeologySubFrames(): void {
    const wangKeys = [
      'tile-art-soft-wang',
      'tile-art-hard-wang',
      'tile-art-rock-wang',
      'tile-art-bedrock-wang',
    ];
    for (const key of wangKeys) {
      if (!this.textures.exists(key)) continue;
      const tex = this.textures.get(key);
      const base = tex.get();
      if (!base || base.width < 288 || base.height < 288) continue;
      const cellW = Math.floor(base.width / 4);
      const cellH = Math.floor(base.height / 4);
      for (let idx = 0; idx < 16; idx += 1) {
        const frameName = `wang-${idx}`;
        if (!tex.has(frameName)) {
          const col = idx & 3;
          const row = idx >> 2;
          tex.add(frameName, 0, col * cellW, row * cellH, cellW, cellH);
        }
      }
    }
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
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
    g.fillRect(0, 0, 32, 32);
    g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
    g.fillRect(1, 1, 30, 30);
    g.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
    g.fillRect(2, 2, 28, 12);

    g.fillStyle(armorColor, 1);
    g.fillRect(5, 22, 22, 9);
    g.fillStyle(crestColor, 1);
    g.fillRect(13, 24, 6, 4);

    g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
    g.fillRect(8, 5, 16, 17);
    g.fillStyle(armorColor, 1);
    g.fillRect(9, 6, 14, 15);
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
    g.fillRect(11, 7, 10, 3);
    g.fillStyle(crestColor, 1);
    g.fillRect(14, 4, 4, 4);
    g.fillStyle(visorColor, 1);
    g.fillRect(10, 12, 12, 4);
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
    g.fillRect(11, 13, 4, 1);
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

  /**
   * 剖面圖地質磚（40x28 正交矩形，帶地層紋理與樓層分隔線）
   */
  private createCrossGeologyTile(
    key: string,
    fillColor: number,
    borderColor: number,
    accentColor: number
  ): void {
    const w = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const h = GAME_CONSTANTS.CROSS_TILE_HEIGHT;

    const g = this.add.graphics();
    g.fillStyle(fillColor, 1);
    g.fillRect(0, 0, w, h);

    if (key === 'tile-soft') {
      // 軟土：泥塊＋細石粒
      g.fillStyle(borderColor, 0.7);
      g.fillRect(3, 6, 8, 3);
      g.fillRect(22, 14, 10, 3);
      g.fillRect(9, 20, 7, 3);
      g.fillStyle(accentColor, 0.8);
      g.fillRect(15, 5, 4, 2);
      g.fillRect(31, 9, 3, 2);
      g.fillRect(5, 15, 3, 2);
      g.fillRect(26, 22, 4, 2);
    } else if (key === 'tile-hard') {
      // 硬土：深層岩土紋＋裂紋
      g.fillStyle(accentColor, 0.85);
      g.fillRect(2, 4, 15, 4);
      g.fillRect(20, 12, 17, 4);
      g.fillRect(5, 20, 14, 3);
      g.fillStyle(borderColor, 0.9);
      g.fillRect(17, 8, 2, 7);
      g.fillRect(28, 17, 6, 2);
    } else if (key === 'tile-rock') {
      // 岩石：灰黑巨岩塊（不可挖）
      g.fillStyle(accentColor, 0.9);
      g.fillRect(2, 2, 16, 11);
      g.fillRect(20, 4, 17, 10);
      g.fillRect(4, 15, 19, 10);
      g.fillRect(25, 16, 13, 9);
      g.fillStyle(borderColor, 1);
      g.fillRect(18, 0, 2, h);
      g.fillRect(0, 13, w, 2);
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 0.55);
      g.fillRect(3, 3, 8, 2);
      g.fillRect(21, 5, 9, 2);
    } else if (key === 'tile-bedrock') {
      // 剛石邊界：厚重岩層外殼
      g.fillStyle(accentColor, 0.85);
      g.fillRect(1, 2, 18, 10);
      g.fillRect(21, 2, 18, 10);
      g.fillRect(10, 15, 20, 10);
      g.fillStyle(borderColor, 0.95);
      g.fillRect(0, 12, w, 2);
      g.fillRect(19, 0, 2, 13);
      g.fillRect(9, 13, 2, 15);
      g.fillRect(30, 13, 2, 15);
    }

    // 樓層橫向地層線＋微弱格線
    g.fillStyle(borderColor, 0.85);
    g.fillRect(0, h - 1, w, 1);
    g.fillStyle(borderColor, 0.35);
    g.fillRect(w - 1, 0, 1, h);

    g.generateTexture(key, w, h);
    g.destroy();
  }

  /**
   * 基地巡邏／工作小人精靈（4 格行走動畫：作業員橙藍裝、研究員白袍、警衛深藍裝，18x24 像素）
   * 同時生成腳底陰影（unit-shadow）與鋼爪俠鋼爪斬擊特效（fx-claw-slash）。
   */
  private createAmbientStaffTextures(): void {
    const specs: Array<{
      key: string;
      suit: number;
      pants: number;
      hat: number;
      accent: number;
    }> = [
      {
        key: 'staff-worker',
        suit: PALETTE_HEX.AMBER_ORANGE,
        pants: PALETTE_HEX.SLATE_BLUE,
        hat: PALETTE_HEX.GOLD_BRIGHT,
        accent: PALETTE_HEX.EARTH_DARK,
      },
      {
        key: 'staff-scientist',
        suit: PALETTE_HEX.PURE_WHITE,
        pants: PALETTE_HEX.STEEL_GRAY,
        hat: PALETTE_HEX.EARTH_DARK,
        accent: PALETTE_HEX.CYBER_CYAN,
      },
      {
        key: 'staff-guard',
        suit: PALETTE_HEX.SLATE_BLUE,
        pants: PALETTE_HEX.DEEP_NAVY,
        hat: PALETTE_HEX.CYBER_CYAN,
        accent: PALETTE_HEX.GOLD_BRIGHT,
      },
    ];

    for (const sp of specs) {
      for (let f = 0; f < 4; f += 1) {
        const bob = f === 1 || f === 3 ? -1 : 0;
        const leftLegX = f === 1 ? 4 : f === 3 ? 7 : 5;
        const rightLegX = f === 1 ? 10 : f === 3 ? 8 : 10;
        const armSwing = f === 1 ? 1 : f === 3 ? -1 : 0;

        const g = this.add.graphics();
        // 頭部外框＋頭盔／頭髮
        g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
        g.fillRect(4, 2 + bob, 10, 8);
        g.fillStyle(sp.hat, 1);
        g.fillRect(5, 3 + bob, 8, 3);
        // 臉與眼睛
        g.fillStyle(PALETTE_HEX.EARTH_LIGHT, 1);
        g.fillRect(5, 6 + bob, 8, 3);
        g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
        g.fillRect(10, 7 + bob, 2, 1);

        // 身體＋手臂擺動
        g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
        g.fillRect(3, 10 + bob, 12, 8);
        g.fillStyle(sp.suit, 1);
        g.fillRect(4, 10 + bob, 10, 7);
        // 職業特徵（工具帶／平板／徽章）
        g.fillStyle(sp.accent, 1);
        g.fillRect(11 + armSwing, 12 + bob, 3, 3);
        g.fillRect(4, 15 + bob, 10, 1);

        // 雙腳步幅交替
        g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
        g.fillRect(leftLegX - 1, 17, 4, 6);
        g.fillRect(rightLegX - 1, 17, 4, 6);
        g.fillStyle(sp.pants, 1);
        g.fillRect(leftLegX, 17, 2, 4);
        g.fillRect(rightLegX, 17, 2, 4);
        // 靴
        g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
        g.fillRect(leftLegX, 21, 3, 2);
        g.fillRect(rightLegX, 21, 3, 2);

        g.generateTexture(`${sp.key}-${f}`, 18, 24);
        if (f === 0) {
          g.generateTexture(sp.key, 18, 24);
        }
        g.destroy();
      }

      this.anims.create({
        key: `${sp.key}-walk`,
        frames: [0, 1, 2, 3].map((f) => ({ key: `${sp.key}-${f}` })),
        frameRate: 7,
        repeat: -1,
      });
    }

    // 腳底接地陰影
    const sg = this.add.graphics();
    sg.fillStyle(PALETTE_HEX.VOID_BLACK, 0.45);
    sg.fillEllipse(14, 4, 24, 6);
    sg.generateTexture('unit-shadow', 28, 8);
    sg.destroy();

    // 鋼爪俠三連鋼爪斬擊光弧
    const cg = this.add.graphics();
    for (let i = 0; i < 3; i += 1) {
      const oy = i * 6;
      cg.lineStyle(3, PALETTE_HEX.CYBER_CYAN, 0.9);
      cg.lineBetween(2, 14 + oy, 24, 2 + oy);
      cg.lineStyle(1, PALETTE_HEX.PURE_WHITE, 1);
      cg.lineBetween(4, 13 + oy, 25, 2 + oy);
    }
    cg.generateTexture('fx-claw-slash', 28, 28);
    cg.destroy();

    // 防守格擋光盾特效（英雄防守演出）
    const gg = this.add.graphics();
    gg.fillStyle(PALETTE_HEX.CYBER_CYAN, 0.28);
    gg.fillCircle(20, 20, 18);
    gg.lineStyle(2, PALETTE_HEX.CYBER_CYAN, 0.95);
    gg.strokeCircle(20, 20, 17);
    gg.lineStyle(2, PALETTE_HEX.PURE_WHITE, 0.9);
    gg.lineBetween(11, 11, 29, 29);
    gg.lineBetween(29, 11, 11, 29);
    gg.generateTexture('fx-guard-shield', 40, 40);
    gg.destroy();
  }

  /**
   * M2 地面即時戰素材：高對比藍光彈、曳光彈、導彈、多層紅橙爆炸雲、地表焦痕、敵軍步兵與敵軍巨型機甲
   */
  private createSurfaceCombatTextures(): void {
    // 1. Azito 3 招牌高對比青藍能量光球
    {
      const g = this.add.graphics();
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 0.35);
      g.fillCircle(9, 9, 9);
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
      g.fillCircle(9, 9, 6);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillCircle(9, 9, 3);
      g.generateTexture('fx-energy-orb', 18, 18);
      g.destroy();
    }

    // 2. 機槍曳光彈
    {
      const g = this.add.graphics();
      g.fillStyle(PALETTE_HEX.AMBER_ORANGE, 1);
      g.fillRect(0, 1, 14, 3);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(3, 1, 10, 2);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(9, 1, 4, 1);
      g.generateTexture('fx-tracer', 14, 5);
      g.destroy();
    }

    // 3. 導彈飛彈
    {
      const g = this.add.graphics();
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(2, 1, 13, 6);
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
      g.fillRect(3, 2, 8, 4);
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(11, 2, 4, 4);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(0, 2, 3, 4);
      g.generateTexture('fx-missile', 16, 8);
      g.destroy();
    }

    // 4. 多層紅橙像素爆炸雲
    {
      const g = this.add.graphics();
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 0.9);
      g.fillCircle(14, 14, 12);
      g.fillCircle(9, 12, 8);
      g.fillCircle(19, 16, 8);
      g.fillStyle(PALETTE_HEX.AMBER_ORANGE, 1);
      g.fillCircle(14, 13, 8);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillCircle(13, 12, 5);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillCircle(13, 11, 2);
      g.generateTexture('fx-explosion-puff', 28, 28);
      g.destroy();
    }

    // 5. 地表焦痕
    {
      const g = this.add.graphics();
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.65);
      g.fillEllipse(13, 5, 24, 8);
      g.fillStyle(PALETTE_HEX.EARTH_DARK, 0.8);
      g.fillEllipse(13, 5, 16, 5);
      g.generateTexture('fx-scorch', 26, 10);
      g.destroy();
    }

    // 5.5 地下入侵俘虜投降白旗圖示（16 色色板）
    {
      const g = this.add.graphics();
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(2, 1, 3, 14);
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
      g.fillRect(3, 2, 1, 12);
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(4, 1, 11, 8);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(5, 2, 9, 6);
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
      g.fillRect(5, 6, 9, 2);
      g.generateTexture('fx-surrender-flag', 16, 16);
      g.destroy();
    }

    // 6. 路線 A 風格敵軍步兵（2 格行軍動畫，深色外框＋工業鋼甲，面向左邊）
    for (let f = 0; f < 2; f += 1) {
      const g = this.add.graphics();
      const s = f === 0 ? 0 : 2;
      // 頭盔＋紅護目鏡
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(6, 1, 12, 10);
      g.fillStyle(PALETTE_HEX.ROCK_DARK, 1);
      g.fillRect(7, 2, 10, 7);
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(7, 5, 5, 3);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(8, 6, 2, 1);
      // 胸甲＋肩甲
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(5, 11, 14, 11);
      g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
      g.fillRect(6, 12, 12, 9);
      g.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
      g.fillRect(7, 13, 10, 4);
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(9, 14, 5, 2);
      // 雷射步槍指向左
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(0, 14, 11, 4);
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
      g.fillRect(1, 15, 9, 2);
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(1, 15, 2, 2);
      // 雙腿
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(6 - s, 21, 5, 7);
      g.fillRect(13 + s, 21, 5, 7);
      g.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
      g.fillRect(7 - s, 22, 3, 4);
      g.fillRect(14 + s, 22, 3, 4);
      g.generateTexture(`enemy-trooper-${f}`, 24, 28);
      g.destroy();
    }
    this.anims.create({
      key: 'enemy-trooper-walk',
      frames: [{ key: 'enemy-trooper-0' }, { key: 'enemy-trooper-1' }],
      frameRate: 6,
      repeat: -1,
    });

    // 7. 路線 A 風格敵軍重裝怪獸機甲（2 格重型步行動畫，深黑外框＋重裝雙足＋發光獨眼，面向左）
    for (let f = 0; f < 2; f += 1) {
      const g = this.add.graphics();
      const bob = f === 0 ? 0 : -2;
      const leg = f === 0 ? 0 : 3;
      // 雙足裝甲
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(10 - leg, 36, 13, 20);
      g.fillRect(29 + leg, 36, 13, 20);
      g.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
      g.fillRect(11 - leg, 37, 11, 14);
      g.fillRect(30 + leg, 37, 11, 14);
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(10 - leg, 50, 13, 5);
      g.fillRect(29 + leg, 50, 13, 5);
      // 厚重裝甲軀幹＋尖刺肩甲
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(7, 12 + bob, 38, 26);
      g.fillStyle(PALETTE_HEX.ROCK_DARK, 1);
      g.fillRect(9, 14 + bob, 34, 22);
      g.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
      g.fillRect(11, 15 + bob, 30, 8);
      // 核心反應口
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(18, 22 + bob, 14, 10);
      g.fillStyle(PALETTE_HEX.AMBER_ORANGE, 1);
      g.fillRect(20, 24 + bob, 10, 6);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(23, 25 + bob, 4, 4);
      // 頭部＋獨眼
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(15, 2 + bob, 22, 12);
      g.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
      g.fillRect(17, 4 + bob, 18, 8);
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(17, 7 + bob, 11, 3);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(19, 8 + bob, 4, 1);
      // 左臂巨砲
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(0, 18 + bob, 14, 9);
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
      g.fillRect(2, 20 + bob, 11, 5);
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(0, 20 + bob, 3, 5);
      g.generateTexture(`enemy-mech-${f}`, 52, 56);
      g.destroy();
    }
    this.anims.create({
      key: 'enemy-mech-walk',
      frames: [{ key: 'enemy-mech-0' }, { key: 'enemy-mech-1' }],
      frameRate: 4,
      repeat: -1,
    });

    // 8. 路線 A 我方巨大機械人（呼應格納庫灰鋼機甲風格，面向右，2 格步行）
    for (let f = 0; f < 2; f += 1) {
      const g = this.add.graphics();
      const bob = f === 0 ? 0 : -2;
      const leg = f === 0 ? 0 : 2;
      // 鋼鐵雙腿
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(11 + leg, 36, 12, 20);
      g.fillRect(29 - leg, 36, 12, 20);
      g.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
      g.fillRect(12 + leg, 37, 10, 14);
      g.fillRect(30 - leg, 37, 10, 14);
      g.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
      g.fillRect(11 + leg, 50, 12, 5);
      g.fillRect(29 - leg, 50, 12, 5);
      // 軀幹＋肩甲
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(8, 12 + bob, 36, 25);
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
      g.fillRect(10, 14 + bob, 32, 21);
      g.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
      g.fillRect(15, 16 + bob, 22, 12);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(21, 19 + bob, 10, 5);
      // 頭部天線＋發光眼
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(17, 2 + bob, 18, 11);
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
      g.fillRect(19, 4 + bob, 14, 8);
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
      g.fillRect(25, 7 + bob, 7, 3);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(24, 1 + bob, 4, 3);
      // 右臂巨砲指向右
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(38, 18 + bob, 14, 8);
      g.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
      g.fillRect(39, 20 + bob, 11, 4);
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
      g.fillRect(49, 20 + bob, 3, 4);
      g.generateTexture(`hero-mech-${f}`, 52, 56);
      g.destroy();
    }
    this.anims.create({
      key: 'hero-mech-walk',
      frames: [{ key: 'hero-mech-0' }, { key: 'hero-mech-1' }],
      frameRate: 4,
      repeat: -1,
    });

    // 9. 路線 A 特攝支援戰機（高空飛行參戰，面向右，藍紅銀工業塗裝）
    {
      const g = this.add.graphics();
      // 機翼與尾翼
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(4, 2, 14, 10);
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(6, 4, 10, 7);
      // 主機身
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(6, 10, 48, 12);
      g.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
      g.fillRect(8, 12, 42, 8);
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
      g.fillRect(12, 13, 28, 3);
      // 機頭尖錐＋座艙
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(48, 13, 12, 6);
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
      g.fillRect(34, 11, 11, 4);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(36, 12, 4, 1);
      // 尾部噴射火焰
      g.fillStyle(PALETTE_HEX.AMBER_ORANGE, 1);
      g.fillRect(0, 13, 7, 6);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(2, 14, 4, 4);
      g.generateTexture('hero-jet', 62, 24);
      g.destroy();
    }

    // 10. 格納庫垂直發射井單格材質（兩側暖黃誘導燈柱＋鋼構導軌，自動貫通格納庫至地表！）
    {
      const w = GAME_CONSTANTS.CROSS_TILE_WIDTH * 2;
      const h = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
      const g = this.add.graphics();
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.92);
      g.fillRect(0, 0, w, h);
      // 左右厚鋼井壁
      g.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
      g.fillRect(0, 0, 10, h);
      g.fillRect(w - 10, 0, 10, h);
      // 井內橫向鋼骨桁架
      g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
      g.fillRect(12, 0, w - 24, h);
      g.fillStyle(PALETTE_HEX.STEEL_GRAY, 0.45);
      for (let y = 12; y < h; y += 18) {
        g.fillRect(14, y, w - 28, 3);
      }
      // 兩側暖黃誘導燈（對標 Azito 發射井！）
      g.fillStyle(PALETTE_HEX.AMBER_ORANGE, 1);
      g.fillRect(10, 14, 4, 10);
      g.fillRect(w - 14, 14, 4, 10);
      g.fillRect(10, h - 24, 4, 10);
      g.fillRect(w - 14, h - 24, 4, 10);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(11, 16, 2, 6);
      g.fillRect(w - 13, 16, 2, 6);
      g.fillRect(11, h - 22, 2, 6);
      g.fillRect(w - 13, h - 22, 2, 6);
      g.generateTexture('hangar-launch-shaft', w, h);
      g.destroy();
    }
  }

  /**
   * 已挖掘空地（原始泥土洞穴／可建造空位）：明確區分於未挖掘泥岩與已建鋼構房間，
   * 呈現無縫暖褐泥土洞穴質感，絕不畫矩形房間邊框或金屬虛線格，避免誤會為暗房間格仔。
   */
  private createExcavatedTile(): void {
    const w = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const h = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
    const g = this.add.graphics();

    // 無縫暖棕泥土洞穴底色（無黑色矩形外框，相鄰空地自然連成一片洞穴）
    g.fillStyle(0x281b12, 1);
    g.fillRect(0, 0, w, h);

    // 柔和有機土層暈染斑塊（洞壁凹凸泥土層次）
    g.fillStyle(PALETTE_HEX.EARTH_DARK, 0.55);
    g.fillEllipse(w * 0.28, h * 0.34, w * 0.56, h * 0.42);
    g.fillEllipse(w * 0.74, h * 0.58, w * 0.48, h * 0.38);
    g.fillStyle(0x1f140d, 0.48);
    g.fillEllipse(w * 0.52, h * 0.24, w * 0.44, h * 0.28);

    // 自然鋤頭鑿痕與散落小土粒／碎石（泥土洞穴感）
    g.fillStyle(PALETTE_HEX.EARTH_MID, 0.32);
    g.fillRect(9, 14, 14, 2);
    g.fillRect(11, 16, 8, 1);
    g.fillRect(42, 26, 15, 2);
    g.fillRect(20, 42, 18, 2);
    g.fillRect(50, 46, 11, 2);
    g.fillStyle(PALETTE_HEX.EARTH_LIGHT, 0.24);
    g.fillRect(16, 28, 3, 2);
    g.fillRect(36, 18, 2, 2);
    g.fillRect(55, 36, 3, 2);
    g.fillRect(28, 52, 3, 2);

    // 不規則自然夯土洞底（起伏碎土丘，非鋼構地板線）
    g.fillStyle(PALETTE_HEX.EARTH_DARK, 0.9);
    g.fillRect(0, h - 5, w, 5);
    g.fillStyle(PALETTE_HEX.EARTH_MID, 0.48);
    g.fillRect(4, h - 6, 18, 2);
    g.fillRect(30, h - 5, 22, 2);
    g.fillRect(58, h - 6, 12, 2);
    g.fillStyle(PALETTE_HEX.EARTH_LIGHT, 0.22);
    g.fillRect(10, h - 4, 4, 1);
    g.fillRect(41, h - 3, 5, 1);

    g.generateTexture('tile-excavated', w, h);
    g.destroy();
  }

  /**
   * 批26 第二波空間連接：連通基地空間金屬走廊厚塗貼圖（2× 超採樣 144×144，display 72×72；
   * 採用同 painterlyRooms.ts 一致嘅 Canvas 2D 漸層＋厚塗筆觸 dab＋screen 拉絲 sheen＋暖冷燈光＋鉚釘高光；
   * 幾何線完全對齊：頂樑 y0–8、管線 y9–14、牆板 y16–55、踢腳 y=h-17..h-14、地板 y=h-14..h，左右 100% 無縫無斷口）。
   */
  private createConnectedCorridorTextures(): void {
    const w = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const h = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
    const SUPERSAMPLE = 2;

    const createSeededRand = (seed: number): (() => number) => {
      let state = seed >>> 0;
      return () => {
        state = (state + 0x6d2b79f5) | 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    };

    const drawRivet = (ctx: CanvasRenderingContext2D, x: number, y: number): void => {
      ctx.fillStyle = 'rgba(6, 14, 18, 0.8)';
      ctx.fillRect(x, y, 1.8, 1.8);
      ctx.fillStyle = 'rgba(194, 228, 234, 0.58)';
      ctx.fillRect(x - 0.25, y - 0.25, 1.0, 1.0);
    };

    const drawRadialLight = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      cy: number,
      rInner: number,
      rOuter: number,
      rgb: string,
      alpha: number
    ): void => {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const g = ctx.createRadialGradient(cx, cy, rInner, cx, cy, rOuter);
      g.addColorStop(0, `rgba(${rgb}, ${alpha.toFixed(3)})`);
      g.addColorStop(0.45, `rgba(${rgb}, ${(alpha * 0.42).toFixed(3)})`);
      g.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, rOuter, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const drawFloorGloss = (
      ctx: CanvasRenderingContext2D,
      cx: number,
      floorY: number,
      radiusX: number,
      rgb: string,
      alpha: number
    ): void => {
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      ctx.translate(cx, floorY + 2.5);
      ctx.scale(1, 0.26);
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, radiusX);
      g.addColorStop(0, `rgba(${rgb}, ${alpha.toFixed(3)})`);
      g.addColorStop(0.55, `rgba(${rgb}, ${(alpha * 0.36).toFixed(3)})`);
      g.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, radiusX, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    for (let variant = 0; variant < 2; variant += 1) {
      const key = `tile-space-connected-${variant}`;
      if (this.textures.exists(key)) {
        this.textures.remove(key);
      }

      const canvasTex = this.textures.createCanvas(key, w * SUPERSAMPLE, h * SUPERSAMPLE);
      if (!canvasTex) continue;

      const ctx = canvasTex.getContext();
      ctx.save();
      ctx.clearRect(0, 0, w * SUPERSAMPLE, h * SUPERSAMPLE);
      ctx.scale(SUPERSAMPLE, SUPERSAMPLE);

      const rand = createSeededRand((variant === 0 ? 0x26a0c11d : 0x26b1d23f) ^ 0x9e3779b9);
      const panelTop = 16;
      const panelH = h - 33; // y = 16..55
      const skirtY = h - 17; // 55
      const floorY = h - 14; // 58

      // 1. 縱向漸層青鋼色牆身（對齊 struct-art-corridor 青鋼色調；左右 0..w 完全一致，確保橫向無限無縫拼接）
      const wallGrad = ctx.createLinearGradient(0, 0, 0, floorY);
      wallGrad.addColorStop(0, '#162a31');
      wallGrad.addColorStop(0.22, '#223f48');
      wallGrad.addColorStop(0.52, '#2f555f');
      wallGrad.addColorStop(0.84, '#26454e');
      wallGrad.addColorStop(1, '#193037');
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, 0, w, floorY);

      // 2. 兩塊對稱裝甲牆板（斜向刷絲青鋼金屬漸層＋凹縫暗溝＋斜角亮邊＋四角高光鉚釘）
      const drawArmorPanel = (px: number, pw: number): void => {
        const pGrad = ctx.createLinearGradient(px, panelTop, px + pw, panelTop + panelH);
        pGrad.addColorStop(0, '#3d646f');
        pGrad.addColorStop(0.38, '#345761');
        pGrad.addColorStop(0.74, '#2a4a52');
        pGrad.addColorStop(1, '#365b65');
        ctx.fillStyle = pGrad;
        ctx.fillRect(px, panelTop, pw, panelH);

        // 牆板斜向微弱金屬光澤疊層
        const glossGrad = ctx.createLinearGradient(px, panelTop, px + pw, panelTop + panelH);
        glossGrad.addColorStop(0, 'rgba(188, 228, 234, 0.09)');
        glossGrad.addColorStop(0.4, 'rgba(148, 198, 206, 0.025)');
        glossGrad.addColorStop(0.7, 'rgba(8, 18, 22, 0.08)');
        glossGrad.addColorStop(1, 'rgba(178, 220, 226, 0.06)');
        ctx.fillStyle = glossGrad;
        ctx.fillRect(px, panelTop, pw, panelH);

        // 外凹縫（下／右深溝）＋內斜角亮邊（上／左反光）
        ctx.fillStyle = 'rgba(8, 18, 22, 0.72)';
        ctx.fillRect(px, panelTop + panelH - 1, pw, 1.2);
        ctx.fillRect(px + pw - 1, panelTop, 1.2, panelH);
        ctx.fillStyle = 'rgba(184, 224, 230, 0.26)';
        ctx.fillRect(px, panelTop, pw - 1, 1);
        ctx.fillRect(px, panelTop, 1, panelH - 1);

        // 中段護牆橫向凹縫＋亮邊
        const dadoY = panelTop + Math.round(panelH * 0.54);
        ctx.fillStyle = 'rgba(8, 18, 22, 0.45)';
        ctx.fillRect(px + 1, dadoY, pw - 2, 1.2);
        ctx.fillStyle = 'rgba(184, 224, 230, 0.14)';
        ctx.fillRect(px + 1, dadoY + 1.2, pw - 2, 0.9);

        // 四角高光鉚釘
        drawRivet(ctx, px + 2.5, panelTop + 2.5);
        drawRivet(ctx, px + pw - 4.3, panelTop + 2.5);
        drawRivet(ctx, px + 2.5, panelTop + panelH - 4.3);
        drawRivet(ctx, px + pw - 4.3, panelTop + panelH - 4.3);
      };
      drawArmorPanel(2, 32);
      drawArmorPanel(38, 32);

      // 3. Seeded 厚塗筆觸 dab（低透明短闊筆觸，暖／冷色交替；限制於安全內距避免左右邊切斷）
      const dabCount = 34;
      for (let i = 0; i < dabCount; i += 1) {
        const bw = 4 + rand() * 8.5;
        const bh = 1.6 + rand() * 3.2;
        const bx = 6 + rand() * (w - 12);
        const by = panelTop + 2 + rand() * (panelH - 4);
        const roll = rand();
        const alpha = 0.025 + rand() * 0.045;
        if (roll < 0.36) {
          // 暖金工業反射筆觸
          ctx.fillStyle = `rgba(230, 186, 110, ${alpha.toFixed(3)})`;
        } else if (roll < 0.7) {
          // 青鋼反光筆觸
          ctx.fillStyle = `rgba(112, 194, 204, ${alpha.toFixed(3)})`;
        } else {
          // 深青暗厚塗壓色筆觸
          ctx.fillStyle = `rgba(10, 22, 26, ${(alpha * 1.45).toFixed(3)})`;
        }
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate((rand() - 0.5) * 0.3);
        ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
        ctx.restore();
      }

      // 4. Screen 合成拉絲金屬 sheen 斜帶（左右兩端衰減至 0，保證左右接縫無色差斷層）
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const sheenGrad = ctx.createLinearGradient(2, panelTop, w - 2, panelTop + panelH);
      sheenGrad.addColorStop(0.0, 'rgba(170, 222, 228, 0.0)');
      sheenGrad.addColorStop(0.24, 'rgba(170, 222, 228, 0.075)');
      sheenGrad.addColorStop(0.46, 'rgba(170, 222, 228, 0.0)');
      sheenGrad.addColorStop(0.72, 'rgba(232, 212, 176, 0.06)');
      sheenGrad.addColorStop(1.0, 'rgba(170, 222, 228, 0.0)');
      ctx.fillStyle = sheenGrad;
      ctx.fillRect(2, panelTop, w - 4, panelH);
      ctx.restore();

      // 5. 兩款變體專屬細節（所有光暈／光錐控制在安全半徑內，唔越過左右格邊）
      if (variant === 0) {
        // 左板：立體金屬通風百葉窗
        ctx.fillStyle = 'rgba(8, 17, 21, 0.55)';
        ctx.fillRect(10, 24, 18, 16);
        const ventGrad = ctx.createLinearGradient(9, 23, 9, 39);
        ventGrad.addColorStop(0, '#0d1a20');
        ventGrad.addColorStop(1, '#182c34');
        ctx.fillStyle = ventGrad;
        ctx.fillRect(9, 23, 18, 16);
        for (let ly = 25; ly <= 36; ly += 3) {
          ctx.fillStyle = '#446c77';
          ctx.fillRect(11, ly, 14, 1.4);
          ctx.fillStyle = 'rgba(186, 226, 232, 0.28)';
          ctx.fillRect(11, ly, 14, 0.6);
        }
        ctx.strokeStyle = 'rgba(136, 188, 198, 0.55)';
        ctx.lineWidth = 0.9;
        ctx.strokeRect(9.45, 23.45, 17.1, 15.1);

        // 右板：暖光光錐（由燈具 cx=52 向下散射至地板，左右收斂於 [34..70]，完全唔碰右邊 x=72）
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const coneGrad = ctx.createLinearGradient(52, 14, 52, floorY);
        coneGrad.addColorStop(0, 'rgba(248, 202, 114, 0.34)');
        coneGrad.addColorStop(0.55, 'rgba(234, 162, 74, 0.14)');
        coneGrad.addColorStop(1, 'rgba(234, 162, 74, 0.02)');
        ctx.fillStyle = coneGrad;
        ctx.beginPath();
        ctx.moveTo(45, 14);
        ctx.lineTo(59, 14);
        ctx.lineTo(69, floorY);
        ctx.lineTo(35, floorY);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // 燈下徑向暖光暈（cx=52, rOuter=19 -> 最右 71 < 72，零邊界切斷）
        drawRadialLight(ctx, 52, 21, 2, 19, '246, 194, 104', 0.34);
      } else {
        // 左板：立體檢修蓋板＋冷色青藍狀態燈
        ctx.fillStyle = 'rgba(7, 16, 20, 0.55)';
        ctx.fillRect(11.5, 27.5, 16, 20);
        const hatchGrad = ctx.createLinearGradient(10, 26, 26, 46);
        hatchGrad.addColorStop(0, '#3f6873');
        hatchGrad.addColorStop(0.55, '#2d505a');
        hatchGrad.addColorStop(1, '#1d363f');
        ctx.fillStyle = hatchGrad;
        ctx.fillRect(10, 26, 16, 20);
        ctx.fillStyle = 'rgba(188, 226, 232, 0.28)';
        ctx.fillRect(10, 26, 16, 1);
        ctx.fillRect(10, 26, 1, 20);
        ctx.strokeStyle = 'rgba(7, 17, 21, 0.85)';
        ctx.lineWidth = 0.9;
        ctx.strokeRect(10.45, 26.45, 15.1, 19.1);
        drawRivet(ctx, 12, 28);
        drawRivet(ctx, 22.5, 28);
        drawRivet(ctx, 12, 42.5);
        drawRivet(ctx, 22.5, 42.5);

        // 冷色青藍狀態燈＋微弱點光暈（cx=15.5, rOuter=9 -> 左緣 6.5 > 0，無縫）
        ctx.fillStyle = '#0d1d24';
        ctx.fillRect(13, 31, 10, 4);
        ctx.fillStyle = '#5ee8ff';
        ctx.fillRect(14, 32, 3.5, 2);
        ctx.fillStyle = '#e5a852';
        ctx.fillRect(19.5, 32, 2, 2);
        drawRadialLight(ctx, 15.8, 33, 0.8, 9.5, '92, 224, 248', 0.42);

        // 右板：垂直金屬管線＋圓柱高光＋接線／壓力錶盒
        const vPipeGrad = ctx.createLinearGradient(50, 0, 56, 0);
        vPipeGrad.addColorStop(0, '#152830');
        vPipeGrad.addColorStop(0.35, '#5e919d');
        vPipeGrad.addColorStop(0.7, '#335964');
        vPipeGrad.addColorStop(1, '#112229');
        ctx.fillStyle = vPipeGrad;
        ctx.fillRect(50.5, panelTop, 5, panelH);

        // 接線盒（含投影、斜角金屬漸層、儀表條與冷光微點）
        ctx.fillStyle = 'rgba(7, 16, 20, 0.55)';
        ctx.fillRect(46.5, 25.5, 14, 11);
        const boxGrad = ctx.createLinearGradient(45, 24, 59, 35);
        boxGrad.addColorStop(0, '#4a7580');
        boxGrad.addColorStop(0.55, '#315762');
        boxGrad.addColorStop(1, '#1d3740');
        ctx.fillStyle = boxGrad;
        ctx.fillRect(45, 24, 14, 11);
        ctx.fillStyle = 'rgba(190, 228, 234, 0.34)';
        ctx.fillRect(45, 24, 14, 1);
        ctx.strokeStyle = 'rgba(8, 18, 22, 0.82)';
        ctx.lineWidth = 0.85;
        ctx.strokeRect(45.45, 24.45, 13.1, 10.1);
        // 儀表讀數槽
        ctx.fillStyle = '#0e1f26';
        ctx.fillRect(47, 27, 10, 4.5);
        ctx.fillStyle = '#6ad4ea';
        ctx.fillRect(48, 28.5, 5.5, 1.5);
        ctx.fillStyle = 'rgba(232, 244, 255, 0.72)';
        ctx.fillRect(54.5, 28.5, 1.5, 1.5);
        drawRadialLight(ctx, 51, 29, 1, 9, '96, 208, 236', 0.24);
      }

      // 6. 連續頂部鋼梁（y = 0..8，全寬 0..w 無斷口）
      ctx.fillStyle = '#0a151a';
      ctx.fillRect(0, 0, w, 2);
      const topBeamGrad = ctx.createLinearGradient(0, 2, 0, 8);
      topBeamGrad.addColorStop(0, '#5f8c97');
      topBeamGrad.addColorStop(0.28, '#416a75');
      topBeamGrad.addColorStop(0.75, '#284952');
      topBeamGrad.addColorStop(1, '#152930');
      ctx.fillStyle = topBeamGrad;
      ctx.fillRect(0, 2, w, 6);
      ctx.fillStyle = 'rgba(192, 230, 236, 0.36)';
      ctx.fillRect(0, 2, w, 0.9);
      ctx.fillStyle = 'rgba(7, 17, 21, 0.85)';
      ctx.fillRect(0, 7.2, w, 0.8);
      for (let rx = 6; rx < w; rx += 12) {
        drawRivet(ctx, rx, 3.6);
      }

      // 7. 連續架空管線（y = 9..14，全寬 0..w 無斷口，圓柱縱向漸層）
      const pipeGrad = ctx.createLinearGradient(0, 9, 0, 14);
      pipeGrad.addColorStop(0, '#152931');
      pipeGrad.addColorStop(0.28, '#689ca8');
      pipeGrad.addColorStop(0.62, '#37606b');
      pipeGrad.addColorStop(1, '#12232a');
      ctx.fillStyle = pipeGrad;
      ctx.fillRect(0, 9, w, 5);
      // 管箍接頭
      for (const cx of [18, 50]) {
        ctx.fillStyle = 'rgba(8, 18, 22, 0.8)';
        ctx.fillRect(cx, 8.8, 3.2, 5.4);
        ctx.fillStyle = 'rgba(190, 228, 234, 0.45)';
        ctx.fillRect(cx + 1, 9, 1.1, 5);
      }

      // variant 0 頂部嵌入暖光燈具（壓在管線前，y = 8..15）
      if (variant === 0) {
        ctx.fillStyle = '#14252c';
        ctx.fillRect(42, 8, 20, 7);
        ctx.fillStyle = '#5d8a96';
        ctx.fillRect(43, 9, 18, 1.6);
        const bulbGrad = ctx.createLinearGradient(45, 11, 45, 15);
        bulbGrad.addColorStop(0, '#fff7dc');
        bulbGrad.addColorStop(0.5, '#f5c768');
        bulbGrad.addColorStop(1, '#d98834');
        ctx.fillStyle = bulbGrad;
        ctx.fillRect(45, 11, 14, 3.8);
        drawRadialLight(ctx, 52, 13, 1, 14, '255, 224, 148', 0.55);
      }

      // 8. 連續底部牆腳踢腳護板（y = h-17..h-14，全寬 0..w）
      const skirtGrad = ctx.createLinearGradient(0, skirtY, 0, floorY);
      skirtGrad.addColorStop(0, '#325660');
      skirtGrad.addColorStop(0.45, '#203b43');
      skirtGrad.addColorStop(1, '#122329');
      ctx.fillStyle = skirtGrad;
      ctx.fillRect(0, skirtY, w, 3);
      ctx.fillStyle = 'rgba(164, 212, 220, 0.36)';
      ctx.fillRect(0, skirtY, w, 0.8);

      // 9. 連續金屬走道地板（y = h-14..h，全寬 0..w，漸層＋反光＋鉚釘）
      const deckGrad = ctx.createLinearGradient(0, floorY, 0, h - 9);
      deckGrad.addColorStop(0, '#547e88');
      deckGrad.addColorStop(0.45, '#436a74');
      deckGrad.addColorStop(1, '#345760');
      ctx.fillStyle = deckGrad;
      ctx.fillRect(0, floorY, w, 5);

      // 地板微透視頂緣亮線＋內部分板接縫（唔放喺 x=0/w 邊界）
      ctx.fillStyle = 'rgba(190, 230, 236, 0.26)';
      ctx.fillRect(0, floorY + 0.5, w, 1);
      for (const fx of [24, 48]) {
        ctx.fillStyle = 'rgba(9, 20, 25, 0.65)';
        ctx.fillRect(fx, floorY, 1, 5);
        ctx.fillStyle = 'rgba(188, 228, 234, 0.16)';
        ctx.fillRect(fx + 1, floorY, 1, 5);
      }

      // 地板光池反光（variant 0 暖金光池，variant 1 微弱冷青反光；半徑均內收唔碰左右邊）
      if (variant === 0) {
        drawFloorGloss(ctx, 52, floorY, 18, '248, 204, 118', 0.44);
      } else {
        drawFloorGloss(ctx, 16, floorY, 13, '98, 218, 228', 0.24);
      }

      // 走道前緣金屬亮邊（y = h-9..h-7）
      const lipGrad = ctx.createLinearGradient(0, h - 9, 0, h - 7);
      lipGrad.addColorStop(0, '#a8cfd6');
      lipGrad.addColorStop(1, '#6c97a2');
      ctx.fillStyle = lipGrad;
      ctx.fillRect(0, h - 9, w, 2);

      // 前立面鋼梁（y = h-7..h-3）＋週期鉚釘
      const fasciaGrad = ctx.createLinearGradient(0, h - 7, 0, h - 2);
      fasciaGrad.addColorStop(0, '#456e78');
      fasciaGrad.addColorStop(0.65, '#2c4e57');
      fasciaGrad.addColorStop(1, '#15282f');
      ctx.fillStyle = fasciaGrad;
      ctx.fillRect(0, h - 7, w, 5);
      for (let rx = 6; rx < w; rx += 12) {
        drawRivet(ctx, rx, h - 5.8);
      }

      // 地板底邊深陰影（y = h-2..h）
      ctx.fillStyle = '#0a151a';
      ctx.fillRect(0, h - 2, w, 2);

      // 10. 純上下環境光遮蔽暗角（刻意唔做左右暗角，保證左右相鄰連通格零接縫斷層）
      const topAO = ctx.createLinearGradient(0, 0, 0, 18);
      topAO.addColorStop(0, 'rgba(7, 16, 20, 0.30)');
      topAO.addColorStop(1, 'rgba(7, 16, 20, 0)');
      ctx.fillStyle = topAO;
      ctx.fillRect(0, 0, w, 18);

      const botAO = ctx.createLinearGradient(0, h - 10, 0, h);
      botAO.addColorStop(0, 'rgba(6, 15, 19, 0)');
      botAO.addColorStop(1, 'rgba(6, 15, 19, 0.34)');
      ctx.fillStyle = botAO;
      ctx.fillRect(0, h - 10, w, 10);

      ctx.restore();
      canvasTex.refresh();
      canvasTex.setFilter(Phaser.Textures.FilterMode.LINEAR);
    }
  }

  /**
   * 批26 第二波空間連接：未連通洞穴支撐樑 4 變體（2× 超採樣 Canvas 厚塗顆粒底紋＋清晰支撐樑辨識度）：
   * v0 雙木柱橫樑、v1 斜撐木架、v2 工業鋼架、v3 單柱吊燈碎石。
   */
  private createCaveVariantTextures(): void {
    const w = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const h = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
    const SUPERSAMPLE = 2;

    const createSeededRand = (seed: number): (() => number) => {
      let state = seed >>> 0;
      return () => {
        state = (state + 0x6d2b79f5) | 0;
        let t = Math.imul(state ^ (state >>> 15), 1 | state);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    };

    const drawCaveBackdrop = (ctx: CanvasRenderingContext2D, seedOffset: number): void => {
      const rand = createSeededRand((0x51c4e001 + seedOffset * 0x9e3779b9) >>> 0);

      // 深暖褐縱向洞壁底色
      const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
      bgGrad.addColorStop(0, '#1a100a');
      bgGrad.addColorStop(0.35, '#2b1b12');
      bgGrad.addColorStop(0.78, '#23160e');
      bgGrad.addColorStop(1, '#170e09');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // 凹凸洞壁土層斑塊（每款偏移不同）
      const drawSoftBlob = (cx: number, cy: number, rx: number, ry: number, color: string): void => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(1, ry / rx);
        const g = ctx.createRadialGradient(0, 0, 1, 0, 0, rx);
        g.addColorStop(0, color);
        g.addColorStop(1, 'rgba(26, 16, 10, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      };
      drawSoftBlob(w * (0.25 + seedOffset * 0.08), h * 0.34, w * 0.34, h * 0.25, 'rgba(72, 46, 29, 0.55)');
      drawSoftBlob(w * (0.72 - seedOffset * 0.06), h * 0.58, w * 0.3, h * 0.24, 'rgba(64, 41, 26, 0.5)');
      drawSoftBlob(w * 0.5, h * (0.22 + seedOffset * 0.05), w * 0.28, h * 0.18, 'rgba(18, 10, 6, 0.55)');

      // Seeded 厚塗泥岩筆觸 dab 與細碎礦物顆粒（令洞穴質感同房間／走廊統一）
      for (let i = 0; i < 42; i += 1) {
        const bw = 3 + rand() * 8;
        const bh = 1.4 + rand() * 3.2;
        const bx = 4 + rand() * (w - 8);
        const by = 6 + rand() * (h - 14);
        const alpha = 0.04 + rand() * 0.075;
        const tone = rand();
        ctx.fillStyle =
          tone < 0.42
            ? `rgba(128, 86, 54, ${alpha.toFixed(3)})`
            : tone < 0.72
              ? `rgba(88, 60, 40, ${alpha.toFixed(3)})`
              : `rgba(14, 9, 6, ${(alpha * 1.35).toFixed(3)})`;
        ctx.save();
        ctx.translate(bx, by);
        ctx.rotate((rand() - 0.5) * 0.5);
        ctx.fillRect(-bw * 0.5, -bh * 0.5, bw, bh);
        ctx.restore();
      }
      for (let i = 0; i < 28; i += 1) {
        const gx = 3 + rand() * (w - 6);
        const gy = 6 + rand() * (h - 12);
        const sz = 0.8 + rand() * 1.4;
        ctx.fillStyle =
          rand() > 0.5 ? 'rgba(164, 120, 82, 0.16)' : 'rgba(12, 8, 5, 0.34)';
        ctx.fillRect(gx, gy, sz, sz);
      }

      // 洞頂不規則垂土陰影
      ctx.fillStyle = 'rgba(20, 12, 7, 0.9)';
      ctx.fillRect(0, 0, w, 4);
      ctx.fillStyle = 'rgba(66, 43, 27, 0.78)';
      ctx.fillRect(0, 4, w, 2);

      // 夯土洞底
      const floorGrad = ctx.createLinearGradient(0, h - 7, 0, h);
      floorGrad.addColorStop(0, '#4c3220');
      floorGrad.addColorStop(0.55, '#332014');
      floorGrad.addColorStop(1, '#140c07');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, h - 6, w, 6);
      ctx.fillStyle = 'rgba(122, 82, 52, 0.45)';
      ctx.fillRect(4, h - 6.5, 22, 1.5);
      ctx.fillRect(36, h - 6, 26, 1.5);
      ctx.fillStyle = '#120a06';
      ctx.fillRect(0, h - 2, w, 2);
    };

    const drawCaveVariant = (
      variantIndex: number,
      paintProps: (ctx: CanvasRenderingContext2D) => void
    ): void => {
      const key = `tile-cave-v${variantIndex}`;
      if (this.textures.exists(key)) {
        this.textures.remove(key);
      }
      const canvasTex = this.textures.createCanvas(key, w * SUPERSAMPLE, h * SUPERSAMPLE);
      if (!canvasTex) return;
      const ctx = canvasTex.getContext();
      ctx.save();
      ctx.clearRect(0, 0, w * SUPERSAMPLE, h * SUPERSAMPLE);
      ctx.scale(SUPERSAMPLE, SUPERSAMPLE);

      drawCaveBackdrop(ctx, variantIndex);
      paintProps(ctx);

      // 上下自然洞穴深度陰影
      const topAO = ctx.createLinearGradient(0, 0, 0, 12);
      topAO.addColorStop(0, 'rgba(10, 6, 4, 0.42)');
      topAO.addColorStop(1, 'rgba(10, 6, 4, 0)');
      ctx.fillStyle = topAO;
      ctx.fillRect(0, 0, w, 12);

      ctx.restore();
      canvasTex.refresh();
      canvasTex.setFilter(Phaser.Textures.FilterMode.LINEAR);
    };

    // Variant 0：雙木柱 + 頂部粗木橫樑 + 鐵片角碼
    drawCaveVariant(0, (ctx) => {
      // 橫樑陰影
      ctx.fillStyle = 'rgba(6, 4, 3, 0.48)';
      ctx.fillRect(4, 12, w - 8, 3);
      // 頂部木橫樑
      const beamG = ctx.createLinearGradient(0, 5, 0, 12);
      beamG.addColorStop(0, '#7c5033');
      beamG.addColorStop(0.4, '#5d3a24');
      beamG.addColorStop(1, '#361f12');
      ctx.fillStyle = beamG;
      ctx.fillRect(3, 5, w - 6, 7);
      ctx.fillStyle = 'rgba(196, 146, 102, 0.42)';
      ctx.fillRect(4, 6, w - 8, 1.5);

      // 左、右雙木柱
      for (const px of [8, w - 15]) {
        ctx.fillStyle = 'rgba(6, 4, 3, 0.42)';
        ctx.fillRect(px + 7, 12, 2, h - 18);
        const postG = ctx.createLinearGradient(px, 0, px + 7, 0);
        postG.addColorStop(0, '#7a4f32');
        postG.addColorStop(0.35, '#5a3822');
        postG.addColorStop(1, '#321c10');
        ctx.fillStyle = postG;
        ctx.fillRect(px, 12, 7, h - 18);
        // 頂部鐵角碼與高光鉚釘
        ctx.fillStyle = '#333b44';
        ctx.fillRect(px - 1, 10, 9, 5);
        ctx.fillStyle = 'rgba(210, 224, 238, 0.65)';
        ctx.fillRect(px + 1, 11.8, 1.8, 1.2);
        ctx.fillRect(px + 5, 11.8, 1.8, 1.2);
      }

      // 牆面掘削鑿痕
      ctx.fillStyle = 'rgba(148, 104, 68, 0.36)';
      ctx.fillRect(24, 24, 16, 1.8);
      ctx.fillRect(30, 38, 18, 1.8);
      ctx.fillRect(22, 50, 14, 1.8);
    });

    // Variant 1：斜撐木架（梯形坑道木拱＋雙斜撐＋背牆護木橫板）
    drawCaveVariant(1, (ctx) => {
      // 背牆護木橫板（兩條）
      for (const py of [24, 43]) {
        ctx.fillStyle = '#472c1c';
        ctx.fillRect(6, py, w - 12, 5);
        ctx.fillStyle = 'rgba(156, 108, 72, 0.45)';
        ctx.fillRect(6, py, w - 12, 1.2);
        ctx.fillStyle = 'rgba(24, 13, 7, 0.85)';
        ctx.fillRect(6, py + 4, w - 12, 1);
      }

      // 左右細柱
      for (const px of [5, w - 10]) {
        const postG = ctx.createLinearGradient(px, 0, px + 5, 0);
        postG.addColorStop(0, '#784e32');
        postG.addColorStop(0.5, '#5a3822');
        postG.addColorStop(1, '#301b0f');
        ctx.fillStyle = postG;
        ctx.fillRect(px, 11, 5, h - 17);
      }

      // 頂部橫樑
      const beamG = ctx.createLinearGradient(0, 5, 0, 11);
      beamG.addColorStop(0, '#825537');
      beamG.addColorStop(0.5, '#633e27');
      beamG.addColorStop(1, '#382113');
      ctx.fillStyle = beamG;
      ctx.fillRect(4, 5, w - 8, 6);

      // 左右 45° 斜撐木樑（明顯區別於 v0）
      ctx.lineCap = 'butt';
      const drawBrace = (x1: number, y1: number, x2: number, y2: number): void => {
        ctx.strokeStyle = '#361e11';
        ctx.lineWidth = 5.2;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.strokeStyle = '#73492e';
        ctx.lineWidth = 3.1;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(202, 152, 108, 0.55)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(x1, y1 - 1);
        ctx.lineTo(x2, y2 - 0.5);
        ctx.stroke();
      };
      drawBrace(9, 28, 26, 11);
      drawBrace(w - 9, 28, w - 26, 11);

      // 底部碎石
      ctx.fillStyle = '#3b3c42';
      ctx.fillRect(16, h - 9, 7, 4);
      ctx.fillRect(46, h - 8, 9, 3);
      ctx.fillStyle = 'rgba(176, 184, 194, 0.35)';
      ctx.fillRect(17, h - 9, 4, 1);
      ctx.fillRect(47, h - 8, 5, 1);
    });

    // Variant 2：簡易工業鋼架（工字鋼門框＋三角肋板＋水平拉桿）
    drawCaveVariant(2, (ctx) => {
      // 中段水平鋼拉桿
      ctx.fillStyle = '#141e2b';
      ctx.fillRect(14, 34, w - 28, 3);
      ctx.fillStyle = '#6f87a2';
      ctx.fillRect(14, 34, w - 28, 1.1);
      // 中央花蘭螺絲扣
      ctx.fillStyle = '#5c738f';
      ctx.fillRect(Math.floor(w / 2) - 4, 32, 8, 7);
      ctx.fillStyle = '#182434';
      ctx.fillRect(Math.floor(w / 2) - 2, 34, 4, 3);

      // 頂部工字鋼樑
      ctx.fillStyle = '#131d2b';
      ctx.fillRect(6, 5, w - 12, 8);
      const topG = ctx.createLinearGradient(0, 6, 0, 12);
      topG.addColorStop(0, '#6a829e');
      topG.addColorStop(0.5, '#3b4f68');
      topG.addColorStop(1, '#1c2838');
      ctx.fillStyle = topG;
      ctx.fillRect(7, 6, w - 14, 6);

      // 左右工字鋼柱＋腳座
      for (const px of [10, w - 16]) {
        ctx.fillStyle = '#131d2b';
        ctx.fillRect(px, 12, 6, h - 18);
        const colG = ctx.createLinearGradient(px + 1, 0, px + 5, 0);
        colG.addColorStop(0, '#728aa6');
        colG.addColorStop(0.45, '#3d516a');
        colG.addColorStop(1, '#1e2b3c');
        ctx.fillStyle = colG;
        ctx.fillRect(px + 1, 12, 4, h - 18);
        // 底座鋼板
        ctx.fillStyle = '#2d3540';
        ctx.fillRect(px - 2, h - 9, 10, 4);
        ctx.fillStyle = 'rgba(205, 220, 236, 0.35)';
        ctx.fillRect(px - 2, h - 9, 10, 1);
      }

      // 左右上角三角鋼肋板
      ctx.fillStyle = '#3f546e';
      ctx.beginPath();
      ctx.moveTo(16, 13);
      ctx.lineTo(27, 13);
      ctx.lineTo(16, 24);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(w - 16, 13);
      ctx.lineTo(w - 27, 13);
      ctx.lineTo(w - 16, 24);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(220, 234, 248, 0.72)';
      ctx.fillRect(18, 15, 1.8, 1.8);
      ctx.fillRect(w - 19.8, 15, 1.8, 1.8);
    });

    // Variant 3：中央 Y 型單木柱 + 礦洞吊燈 + 左側碎石堆
    drawCaveVariant(3, (ctx) => {
      // 吊燈柔和 screen 暖光暈（安全半徑內收於格內）
      ctx.save();
      ctx.globalCompositeOperation = 'screen';
      const glow = ctx.createRadialGradient(53, 25, 1, 53, 25, 18);
      glow.addColorStop(0, 'rgba(255, 222, 138, 0.56)');
      glow.addColorStop(0.45, 'rgba(234, 152, 62, 0.24)');
      glow.addColorStop(1, 'rgba(234, 152, 62, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(53, 25, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 頂部橫樑
      const beamG = ctx.createLinearGradient(0, 5, 0, 11);
      beamG.addColorStop(0, '#784e32');
      beamG.addColorStop(0.5, '#5b3924');
      beamG.addColorStop(1, '#341e11');
      ctx.fillStyle = beamG;
      ctx.fillRect(4, 5, w - 8, 6);

      // 中央單柱＋雙向 Y 型斜撐
      const cx = Math.floor(w / 2) - 4;
      const postG = ctx.createLinearGradient(cx, 0, cx + 8, 0);
      postG.addColorStop(0, '#7a5033');
      postG.addColorStop(0.4, '#5a3822');
      postG.addColorStop(1, '#311b0f');
      ctx.fillStyle = postG;
      ctx.fillRect(cx, 11, 8, h - 17);

      ctx.strokeStyle = '#5d3a24';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cx + 1, 25);
      ctx.lineTo(cx - 12, 11);
      ctx.moveTo(cx + 7, 25);
      ctx.lineTo(cx + 20, 11);
      ctx.stroke();

      // 吊燈（右側掛鉤＋鐵罩＋暖燈芯）
      ctx.fillStyle = '#2d323a';
      ctx.fillRect(52, 11, 2, 9);
      ctx.fillRect(49, 20, 8, 2);
      ctx.fillStyle = '#e08a2c';
      ctx.fillRect(50, 22, 6, 7);
      ctx.fillStyle = '#f8cf68';
      ctx.fillRect(51, 23, 4, 5);
      ctx.fillStyle = '#fff9e6';
      ctx.fillRect(52, 24, 2, 3);
      ctx.fillStyle = '#2d323a';
      ctx.fillRect(49, 29, 8, 2);

      // 左下碎石堆（鮮明破重複特徵）
      ctx.fillStyle = '#31333a';
      ctx.beginPath();
      ctx.moveTo(6, h - 5);
      ctx.lineTo(16, h - 18);
      ctx.lineTo(28, h - 5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#624836';
      ctx.beginPath();
      ctx.moveTo(12, h - 5);
      ctx.lineTo(20, h - 13);
      ctx.lineTo(30, h - 5);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(164, 174, 188, 0.55)';
      ctx.fillRect(14, h - 14, 4, 2.5);
      ctx.fillRect(9, h - 9, 4, 2.5);
      ctx.fillRect(21, h - 10, 4, 2.5);
    });
  }

  /**
   * 地下通路（路線 A 工業走廊：雙壁板＋暖黃頂燈＋金屬走道）
   */
  private createCorridorTexture(): void {
    const w = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const h = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
    const g = this.add.graphics();

    g.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
    g.fillRect(0, 4, w, h - 10);
    // 雙凹牆壁板＋管線
    g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
    g.fillRect(6, 10, Math.floor(w / 2) - 9, h - 20);
    g.fillRect(Math.floor(w / 2) + 3, 10, Math.floor(w / 2) - 9, h - 20);
    g.fillStyle(PALETTE_HEX.STEEL_GRAY, 0.65);
    g.fillRect(0, 14, w, 2);
    // 左右鋼骨立柱
    g.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
    g.fillRect(0, 4, 3, h - 10);
    g.fillRect(w - 3, 4, 3, h - 10);
    // 天花＋暖黃照明燈管
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
    g.fillRect(0, 0, w, 4);
    g.fillStyle(PALETTE_HEX.AMBER_ORANGE, 1);
    g.fillRect(Math.floor(w / 2) - 12, 4, 24, 3);
    g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
    g.fillRect(Math.floor(w / 2) - 8, 5, 16, 2);
    // 光亮金屬走道地板
    g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
    g.fillRect(0, h - 6, w, 2);
    g.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
    g.fillRect(0, h - 4, w, 2);
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
    g.fillRect(0, h - 2, w, 2);

    g.generateTexture('struct-corridor', w, h);
    g.destroy();
  }

  /**
   * 樓梯（路線 A 工業斜梯級＋扶手）
   */
  private createStairsTexture(): void {
    const w = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const h = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
    const g = this.add.graphics();

    g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
    g.fillRect(0, 0, w, h);
    g.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
    g.fillRect(0, 0, 4, h);
    g.fillRect(w - 4, 0, 4, h);

    // 8 級工業斜梯（左下→右上）
    const steps = 8;
    const stepW = Math.floor((w - 12) / steps);
    const stepH = Math.floor((h - 10) / steps);
    for (let i = 0; i < steps; i += 1) {
      const sx = 6 + i * stepW;
      const sy = h - 8 - i * stepH;
      g.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
      g.fillRect(sx, sy + 2, stepW + 2, h - sy - 4);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(sx, sy, stepW + 2, 2);
    }
    g.lineStyle(2, PALETTE_HEX.SILVER_MIST, 1);
    g.lineBetween(6, h - 18, w - 6, 6);

    g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
    g.fillRect(0, h - 2, w, 2);

    g.generateTexture('struct-stairs', w, h);
    g.destroy();
  }

  /**
   * 電梯（路線 A 垂直升降井道＋厚鋼外框＋導軌＋金屬電梯廂）
   */
  private createElevatorTexture(): void {
    const w = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const h = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
    const g = this.add.graphics();

    // 井道厚鋼外牆
    g.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
    g.fillRect(0, 0, w, h);
    g.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
    g.fillRect(3, 0, 2, h);
    g.fillRect(w - 5, 0, 2, h);
    // 井道深黑內腔
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
    g.fillRect(8, 0, w - 16, h);
    // 雙條垂直導軌＋鋼纜
    g.fillStyle(PALETTE_HEX.CYBER_CYAN, 0.85);
    g.fillRect(11, 0, 2, h);
    g.fillRect(w - 13, 0, 2, h);
    g.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
    g.fillRect(Math.floor(w / 2) - 1, 0, 2, h);
    // 金屬升降門框＋門縫
    g.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
    g.fillRect(15, 8, w - 30, h - 16);
    g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
    g.fillRect(18, 11, w - 36, h - 22);
    g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
    g.fillRect(Math.floor(w / 2) - 1, 11, 2, h - 22);
    // 頂部樓層指示燈
    g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
    g.fillRect(Math.floor(w / 2) - 4, 4, 8, 3);

    g.generateTexture('struct-elevator', w, h);
    g.destroy();
  }

  /**
   * P1 房間基礎剖面磚（40x28 正交，完整切開外框＋色系內部；P2 將加上 12 種獨立內部擺設）
   */
  private createRoomTile(key: string, bodyColor: number, accentColor: number): void {
    const w = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const h = GAME_CONSTANTS.CROSS_TILE_HEIGHT;

    const g = this.add.graphics();
    // 外牆鋼構
    g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
    g.fillRect(0, 0, w, h);
    // 切開內部背牆
    g.fillStyle(bodyColor, 0.85);
    g.fillRect(2, 3, w - 4, h - 7);
    // 內部暗部陰影
    g.fillStyle(PALETTE_HEX.DEEP_NAVY, 0.35);
    g.fillRect(2, 3, w - 4, 5);
    // 設備輪廓高光條
    g.fillStyle(accentColor, 1);
    g.fillRect(6, 10, w - 12, 8);
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 0.8);
    g.fillRect(8, 11, 8, 2);
    // 天花與地板
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
    g.fillRect(0, 0, w, 2);
    g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
    g.fillRect(0, h - 4, w, 2);
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
    g.fillRect(0, h - 2, w, 2);
    // 外框高光
    g.lineStyle(1, PALETTE_HEX.PURE_WHITE, 0.7);
    g.strokeRect(0.5, 0.5, w - 1, h - 1);

    g.generateTexture(key, w, h);
    g.destroy();
  }

  private createTrapTexture(key: string, color: number): void {
    const w = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const h = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
    const g = this.add.graphics();
    // 裝喺地板上嘅陷阱裝置
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.9);
    g.fillRect(8, h - 11, w - 16, 8);
    g.fillStyle(color, 1);
    g.fillRect(10, h - 9, w - 20, 4);
    g.lineStyle(1, PALETTE_HEX.GOLD_BRIGHT, 1);
    g.strokeRect(8, h - 11, w - 16, 8);
    g.generateTexture(key, w, h);
    g.destroy();
  }

  private createConstructingOverlay(): void {
    const w = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const h = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
    const g = this.add.graphics();
    g.fillStyle(PALETTE_HEX.AMBER_ORANGE, 0.35);
    g.fillRect(0, 0, w, h);
    // 鷹架斜撐
    g.lineStyle(2, PALETTE_HEX.GOLD_BRIGHT, 0.95);
    g.strokeRect(1, 1, w - 2, h - 2);
    g.lineBetween(2, h - 2, w / 2, 2);
    g.lineBetween(w / 2, h - 2, w - 2, 2);
    g.generateTexture('room-constructing', w, h);
    g.destroy();
  }

  private createUnpoweredOverlay(): void {
    const w = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const h = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
    const g = this.add.graphics();
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 0.6);
    g.fillRect(0, 0, w, h);
    g.lineStyle(2, PALETTE_HEX.CRIMSON_RED, 1);
    g.strokeRect(1, 1, w - 2, h - 2);
    g.lineBetween(10, 6, w - 10, h - 6);
    g.lineBetween(w - 10, 6, 10, h - 6);
    g.generateTexture('room-unpowered', w, h);
    g.destroy();
  }

  private createDamagedOverlay(): void {
    const w = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const h = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
    const g = this.add.graphics();
    g.fillStyle(PALETTE_HEX.CRIMSON_RED, 0.25);
    g.fillRect(0, 0, w, h);
    g.lineStyle(2, PALETTE_HEX.CRIMSON_RED, 1);
    g.strokeRect(1, 1, w - 2, h - 2);
    // 裂紋
    g.lineBetween(8, 3, 14, 12);
    g.lineBetween(14, 12, 10, 21);
    g.lineBetween(28, 6, 23, 16);
    g.generateTexture('room-damaged', w, h);
    g.destroy();
  }

  private createRectOutlineTexture(key: string, color: number, fillAlpha: number): void {
    const w = GAME_CONSTANTS.CROSS_TILE_WIDTH;
    const h = GAME_CONSTANTS.CROSS_TILE_HEIGHT;
    const g = this.add.graphics();
    g.fillStyle(color, fillAlpha);
    g.fillRect(1, 1, w - 2, h - 2);
    g.lineStyle(2, color, 1);
    g.strokeRect(1, 1, w - 2, h - 2);
    g.generateTexture(key, w, h);
    g.destroy();
  }

  /**
   * 5 種地上偽裝設施像素建築（40x56，嚴格 16 色）
   */
  private createSurfaceFacilityTextures(): void {
    const w = 40;
    const h = 56;

    // 1. 百貨店：招牌＋櫥窗＋條紋雨篷＋人流
    {
      const g = this.add.graphics();
      // 屋頂招牌
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(7, 4, 26, 10);
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(8, 5, 24, 8);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(11, 7, 4, 4);
      g.fillRect(18, 7, 4, 4);
      g.fillRect(25, 7, 4, 4);
      // 大樓主體
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(3, 13, 34, 43);
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
      g.fillRect(4, 14, 32, 41);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(4, 14, 32, 4);
      // 上層櫥窗
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
      g.fillRect(7, 20, 8, 7);
      g.fillRect(16, 20, 8, 7);
      g.fillRect(25, 20, 8, 7);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(8, 21, 3, 2);
      g.fillRect(17, 21, 3, 2);
      g.fillRect(26, 21, 3, 2);
      // 紅白條紋遮陽篷
      for (let x = 5; x < 35; x += 6) {
        g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
        g.fillRect(x, 30, 3, 4);
        g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
        g.fillRect(x + 3, 30, 3, 4);
      }
      // 地下大櫥窗＋入口
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(6, 36, 9, 10);
      g.fillRect(25, 36, 9, 10);
      g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
      g.fillRect(16, 36, 8, 19);
      // 門口細小人流剪影
      g.fillStyle(PALETTE_HEX.AMBER_ORANGE, 1);
      g.fillRect(11, 49, 3, 6);
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
      g.fillRect(27, 49, 3, 6);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(11, 47, 3, 2);
      g.fillRect(27, 47, 3, 2);
      g.generateTexture('surf-dept_store', w, h);
      g.destroy();
    }

    // 2. 農田：紅頂穀倉＋田壟＋翠綠／金黃作物＋木圍欄
    {
      const g = this.add.graphics();
      // 小穀倉（左後方）
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(3, 22, 16, 18);
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(4, 24, 14, 15);
      g.fillStyle(PALETTE_HEX.EARTH_DARK, 1);
      g.fillRect(2, 21, 18, 4);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(8, 29, 6, 8);
      g.fillStyle(PALETTE_HEX.EARTH_DARK, 1);
      g.fillRect(10, 31, 2, 6);
      // 作物田壟（右方＋前景）
      g.fillStyle(PALETTE_HEX.EARTH_DARK, 1);
      g.fillRect(2, 39, 36, 16);
      g.fillStyle(PALETTE_HEX.EARTH_MID, 1);
      g.fillRect(3, 41, 34, 3);
      g.fillRect(3, 46, 34, 3);
      g.fillRect(3, 51, 34, 3);
      // 作物行
      for (let x = 4; x <= 32; x += 6) {
        g.fillStyle(PALETTE_HEX.EMERALD_GREEN, 1);
        g.fillRect(x, 37, 4, 4);
        g.fillRect(x + 1, 42, 4, 4);
        g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
        g.fillRect(x, 47, 4, 4);
      }
      // 木圍欄
      g.fillStyle(PALETTE_HEX.EARTH_LIGHT, 1);
      g.fillRect(20, 34, 18, 2);
      g.fillRect(21, 32, 2, 7);
      g.fillRect(28, 32, 2, 7);
      g.fillRect(35, 32, 2, 7);
      g.generateTexture('surf-farm', w, h);
      g.destroy();
    }

    // 3. 醫院：白色建築＋紅十字標誌＋玻璃窗＋急症入口
    {
      const g = this.add.graphics();
      // 主建築
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(3, 12, 34, 44);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(4, 13, 32, 42);
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
      g.fillRect(4, 13, 32, 4);
      // 顯眼紅十字標誌（頂部中央）
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(18, 17, 4, 12);
      g.fillRect(14, 21, 12, 4);
      // 病房窗戶
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
      g.fillRect(6, 20, 6, 6);
      g.fillRect(28, 20, 6, 6);
      g.fillRect(6, 31, 6, 6);
      g.fillRect(14, 31, 12, 6);
      g.fillRect(28, 31, 6, 6);
      // 入口雨篷＋大門
      g.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
      g.fillRect(12, 41, 16, 3);
      g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
      g.fillRect(15, 44, 10, 11);
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
      g.fillRect(17, 46, 6, 7);
      g.generateTexture('surf-hospital', w, h);
      g.destroy();
    }

    // 4. 放送局：演播室＋高聳天線塔＋發射訊號波＋紅閃燈
    {
      const g = this.add.graphics();
      // 天線塔訊號波
      g.lineStyle(1, PALETTE_HEX.CYBER_CYAN, 1);
      g.strokeCircle(20, 7, 5);
      g.lineStyle(1, PALETTE_HEX.GOLD_BRIGHT, 0.9);
      g.strokeCircle(20, 7, 9);
      // 高聳鐵塔
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(18, 4, 4, 4);
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
      g.fillRect(19, 8, 2, 24);
      g.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
      g.fillRect(16, 15, 8, 2);
      g.fillRect(14, 22, 12, 2);
      g.fillRect(12, 29, 16, 2);
      g.lineStyle(1, PALETTE_HEX.SILVER_MIST, 1);
      g.lineBetween(19, 9, 12, 32);
      g.lineBetween(20, 9, 28, 32);
      // 放送局大樓底座
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(4, 31, 32, 25);
      g.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
      g.fillRect(5, 32, 30, 23);
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
      g.fillRect(8, 36, 24, 6);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(8, 45, 8, 4);
      g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
      g.fillRect(20, 45, 10, 10);
      g.generateTexture('surf-broadcast', w, h);
      g.destroy();
    }

    // 5. 溫泉：傳統瓦頂木亭＋岩石溫泉池＋升起蒸氣
    {
      const g = this.add.graphics();
      // 升起嘅白色蒸氣
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 0.9);
      g.fillRect(11, 8, 3, 6);
      g.fillRect(13, 12, 3, 5);
      g.fillRect(24, 6, 3, 7);
      g.fillRect(22, 11, 3, 5);
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 0.8);
      g.fillRect(17, 13, 3, 6);
      // 和風瓦頂涼亭
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(2, 22, 36, 7);
      g.fillStyle(PALETTE_HEX.EARTH_DARK, 1);
      g.fillRect(4, 23, 32, 5);
      g.fillStyle(PALETTE_HEX.AMBER_ORANGE, 1);
      g.fillRect(8, 19, 24, 4);
      // 木柱
      g.fillStyle(PALETTE_HEX.EARTH_MID, 1);
      g.fillRect(6, 29, 4, 15);
      g.fillRect(30, 29, 4, 15);
      // 暖簾（紅色溫泉布簾）
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(13, 29, 14, 7);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(17, 31, 6, 3);
      // 岩石浴池＋青藍溫泉水
      g.fillStyle(PALETTE_HEX.ROCK_DARK, 1);
      g.fillRect(2, 42, 36, 14);
      g.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
      g.fillRect(4, 41, 8, 6);
      g.fillRect(28, 41, 8, 6);
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
      g.fillRect(7, 45, 26, 8);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(10, 47, 8, 2);
      g.fillRect(22, 49, 7, 2);
      g.generateTexture('surf-onsen', w, h);
      g.destroy();
    }
  }

  /**
   * 5 種防禦砲台像素圖（40x56，嚴格 16 色）
   */
  private createTurretTextures(): void {
    const w = 40;
    const h = 56;

    // 1. 機槍塔：裝甲碉堡底座＋雙管機槍＋彈鏈
    {
      const g = this.add.graphics();
      // 底座碉堡
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(5, 37, 30, 19);
      g.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
      g.fillRect(6, 38, 28, 17);
      g.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
      g.fillRect(8, 40, 24, 5);
      // 旋轉砲塔頭
      g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
      g.fillRect(10, 26, 18, 12);
      g.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
      g.fillRect(12, 28, 14, 8);
      // 雙管機槍斜指右上
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
      g.fillRect(24, 24, 14, 3);
      g.fillRect(24, 29, 14, 3);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(36, 24, 3, 3);
      // 橙色彈鏈
      g.fillStyle(PALETTE_HEX.AMBER_ORANGE, 1);
      g.fillRect(8, 32, 4, 8);
      g.generateTexture('turret-machine_gun', w, h);
      g.destroy();
    }

    // 2. 鐳射槍塔：科技底座＋發光青色聚能鏡＋能量線圈
    {
      const g = this.add.graphics();
      // 底座
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(6, 38, 28, 18);
      g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
      g.fillRect(7, 39, 26, 16);
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
      g.fillRect(10, 44, 20, 3);
      // 能量支柱＋線圈
      g.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
      g.fillRect(15, 24, 10, 15);
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
      g.fillRect(13, 27, 14, 2);
      g.fillRect(13, 32, 14, 2);
      // 鐳射發射鏡頭
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(11, 14, 18, 12);
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
      g.fillRect(13, 16, 14, 8);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(16, 18, 8, 4);
      // 預備光束尖端
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 0.9);
      g.fillRect(27, 18, 11, 3);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(27, 19, 9, 1);
      g.generateTexture('turret-laser', w, h);
      g.destroy();
    }

    // 3. 導彈塔：重裝發射井＋紅金彈頭導彈巢
    {
      const g = this.add.graphics();
      // 底座
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(4, 38, 32, 18);
      g.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
      g.fillRect(5, 39, 30, 16);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(7, 50, 26, 3);
      // 導彈發射箱
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(7, 18, 26, 21);
      g.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
      g.fillRect(8, 19, 24, 19);
      // 4 枚紅頭導彈
      const slots: Array<[number, number]> = [
        [11, 21],
        [22, 21],
        [11, 30],
        [22, 30],
      ];
      for (const [mx, my] of slots) {
        g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
        g.fillRect(mx - 1, my - 1, 8, 7);
        g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
        g.fillRect(mx, my, 6, 5);
        g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
        g.fillRect(mx + 2, my + 1, 2, 2);
      }
      // 頂部雷達天線
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
      g.fillRect(19, 11, 2, 7);
      g.fillRect(15, 11, 10, 2);
      g.generateTexture('turret-missile', w, h);
      g.destroy();
    }

    // 4. 鑽地彈塔：巨型炮管朝天＋紫色重型穩定架＋鑽頭彈
    {
      const g = this.add.graphics();
      // 重型底座＋穩定腳
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(3, 40, 34, 16);
      g.fillStyle(PALETTE_HEX.ROYAL_PURPLE, 1);
      g.fillRect(4, 41, 32, 14);
      g.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
      g.fillRect(7, 43, 26, 6);
      // 垂直朝天巨炮管
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(13, 12, 14, 30);
      g.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
      g.fillRect(14, 13, 12, 28);
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
      g.fillRect(16, 13, 4, 28);
      // 炮口朝天露出金色鑽頭彈尖
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(16, 7, 8, 6);
      g.fillRect(18, 3, 4, 4);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(19, 2, 2, 3);
      // 兩側液壓支架
      g.fillStyle(PALETTE_HEX.AMBER_ORANGE, 1);
      g.fillRect(8, 30, 5, 11);
      g.fillRect(27, 30, 5, 11);
      g.generateTexture('turret-drill_bomb', w, h);
      g.destroy();
    }

    // 5. 防護場：紫色核心塔＋半圓青色能量防護罩
    {
      const g = this.add.graphics();
      // 半圓能量罩
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 0.25);
      g.fillCircle(20, 42, 18);
      g.lineStyle(2, PALETTE_HEX.CYBER_CYAN, 0.95);
      g.strokeCircle(20, 42, 17);
      g.lineStyle(1, PALETTE_HEX.PURE_WHITE, 0.85);
      g.strokeCircle(20, 42, 14);
      // 發射塔底座
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(11, 40, 18, 16);
      g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
      g.fillRect(12, 41, 16, 14);
      // 能量柱＋發光球核
      g.fillStyle(PALETTE_HEX.ROYAL_PURPLE, 1);
      g.fillRect(16, 28, 8, 14);
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
      g.fillRect(15, 22, 10, 8);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(18, 24, 4, 4);
      g.generateTexture('turret-shield', w, h);
      g.destroy();
    }
  }

  /**
   * 地面空地裝飾（樹、路燈、圍欄）＋中央秘密基地偽裝入口
   */
  private createSurfaceDecorTextures(): void {
    const w = 40;
    const h = 56;

    // 空地 0：像素大樹＋木欄
    {
      const g = this.add.graphics();
      // 樹幹
      g.fillStyle(PALETTE_HEX.EARTH_DARK, 1);
      g.fillRect(12, 40, 5, 15);
      // 樹冠
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(6, 25, 17, 16);
      g.fillStyle(PALETTE_HEX.EMERALD_GREEN, 1);
      g.fillRect(7, 26, 15, 14);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 0.6);
      g.fillRect(9, 28, 5, 4);
      // 圍欄
      g.fillStyle(PALETTE_HEX.EARTH_LIGHT, 1);
      g.fillRect(24, 47, 14, 2);
      g.fillRect(26, 44, 2, 11);
      g.fillRect(34, 44, 2, 11);
      g.generateTexture('surf-empty-0', w, h);
      g.destroy();
    }

    // 空地 1：路燈＋草叢
    {
      const g = this.add.graphics();
      g.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
      g.fillRect(22, 26, 3, 29);
      g.fillRect(17, 26, 8, 2);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(16, 28, 4, 3);
      g.fillStyle(PALETTE_HEX.EMERALD_GREEN, 1);
      g.fillRect(5, 46, 12, 9);
      g.fillRect(29, 48, 8, 7);
      g.generateTexture('surf-empty-1', w, h);
      g.destroy();
    }

    // 空地 2：雙樹＋鐵柵
    {
      const g = this.add.graphics();
      g.fillStyle(PALETTE_HEX.EARTH_MID, 1);
      g.fillRect(10, 44, 4, 11);
      g.fillRect(28, 42, 4, 13);
      g.fillStyle(PALETTE_HEX.EMERALD_GREEN, 1);
      g.fillRect(5, 32, 14, 13);
      g.fillRect(23, 28, 14, 15);
      g.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
      g.fillRect(2, 50, 36, 2);
      g.generateTexture('surf-empty-2', w, h);
      g.destroy();
    }

    // 基地中央地面入口（80x56 佔兩格寬，偽裝機庫／升降門）
    {
      const g = this.add.graphics();
      // 兩側小樹
      g.fillStyle(PALETTE_HEX.EARTH_DARK, 1);
      g.fillRect(6, 42, 4, 13);
      g.fillRect(70, 42, 4, 13);
      g.fillStyle(PALETTE_HEX.EMERALD_GREEN, 1);
      g.fillRect(2, 31, 12, 12);
      g.fillRect(66, 31, 12, 12);
      // 偽裝司令入口閘門
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(18, 34, 44, 22);
      g.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
      g.fillRect(19, 35, 42, 20);
      g.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
      g.fillRect(22, 38, 36, 4);
      // 黃黑警戒條＋秘密閘門
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(24, 44, 32, 2);
      g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
      g.fillRect(28, 46, 24, 9);
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
      g.fillRect(38, 40, 4, 2);
      g.generateTexture('surf-entrance', 80, h);
      g.destroy();
    }

    // 反攻目標：敵方地上前線據點建築（88x88，嚴格 16 色裝甲碉堡＋紅色核心＋雷達天線）
    {
      const g = this.add.graphics();
      // 頂部雷達天線與警戒紅燈
      g.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
      g.fillRect(42, 6, 4, 18);
      g.fillRect(34, 12, 20, 3);
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(41, 2, 6, 5);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(43, 3, 2, 2);

      // 上層裝甲指揮塔
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(18, 22, 52, 24);
      g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
      g.fillRect(20, 24, 48, 20);
      g.fillStyle(PALETTE_HEX.ROCK_DARK, 1);
      g.fillRect(20, 24, 48, 5);
      // 觀察窗（猩紅發光）
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(25, 32, 38, 6);
      g.fillStyle(PALETTE_HEX.AMBER_ORANGE, 1);
      g.fillRect(28, 34, 10, 2);
      g.fillRect(50, 34, 10, 2);

      // 主體重裝堡壘
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(6, 44, 76, 44);
      g.fillStyle(PALETTE_HEX.ROCK_DARK, 1);
      g.fillRect(8, 46, 72, 40);
      g.fillStyle(PALETTE_HEX.STEEL_GRAY, 1);
      g.fillRect(8, 46, 72, 4);
      // 兩側斜裝甲支柱
      g.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
      g.fillRect(10, 52, 12, 34);
      g.fillRect(66, 52, 12, 34);
      // 黃黑警戒條
      for (let sx = 24; sx < 64; sx += 8) {
        g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
        g.fillRect(sx, 52, 4, 3);
      }
      // 中央能量爐心閘門
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(28, 58, 32, 28);
      g.fillStyle(PALETTE_HEX.ROYAL_PURPLE, 1);
      g.fillRect(30, 60, 28, 24);
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(35, 64, 18, 16);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(40, 68, 8, 8);
      // 左側防禦砲口
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(0, 56, 12, 8);
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
      g.fillRect(1, 58, 10, 4);

      g.generateTexture('enemy-outpost', 88, 88);
      g.destroy();
    }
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
}
