import Phaser from 'phaser';
import { PALETTE_HEX } from '../config';

/**
 * R1 角色專屬 16-bit 像素精靈、行走／攻擊／死亡各 4 格動畫與 32x32 頭像生成器
 * 嚴格使用 config.ts 嘅 PALETTE_HEX 16 色色板。
 */

interface CharacterVisualSpec {
  id: string;
  primary: number;
  secondary: number;
  accent: number;
  visorOrFace: number;
  weaponColor: number;
  bulky?: boolean;
  style:
    | 'wolverine'
    | 'iron_man'
    | 'spider_man'
    | 'hulk'
    | 'captain_america'
    | 'thanos'
    | 'green_goblin'
    | 'doctor_doom'
    | 'magneto'
    | 'loki';
}

const R1_VISUAL_SPECS: CharacterVisualSpec[] = [
  {
    id: 'hero_wolverine',
    primary: PALETTE_HEX.GOLD_BRIGHT,
    secondary: PALETTE_HEX.DEEP_NAVY,
    accent: PALETTE_HEX.CYBER_CYAN,
    visorOrFace: PALETTE_HEX.EARTH_LIGHT,
    weaponColor: PALETTE_HEX.SILVER_MIST,
    style: 'wolverine',
  },
  {
    id: 'hero_iron_man',
    primary: PALETTE_HEX.CRIMSON_RED,
    secondary: PALETTE_HEX.GOLD_BRIGHT,
    accent: PALETTE_HEX.CYBER_CYAN,
    visorOrFace: PALETTE_HEX.GOLD_BRIGHT,
    weaponColor: PALETTE_HEX.CYBER_CYAN,
    style: 'iron_man',
  },
  {
    id: 'hero_spider_man',
    primary: PALETTE_HEX.CRIMSON_RED,
    secondary: PALETTE_HEX.SLATE_BLUE,
    accent: PALETTE_HEX.PURE_WHITE,
    visorOrFace: PALETTE_HEX.PURE_WHITE,
    weaponColor: PALETTE_HEX.PURE_WHITE,
    style: 'spider_man',
  },
  {
    id: 'hero_hulk',
    primary: PALETTE_HEX.EMERALD_GREEN,
    secondary: PALETTE_HEX.ROYAL_PURPLE,
    accent: PALETTE_HEX.VOID_BLACK,
    visorOrFace: PALETTE_HEX.EMERALD_GREEN,
    weaponColor: PALETTE_HEX.GOLD_BRIGHT,
    bulky: true,
    style: 'hulk',
  },
  {
    id: 'hero_captain_america',
    primary: PALETTE_HEX.SLATE_BLUE,
    secondary: PALETTE_HEX.CRIMSON_RED,
    accent: PALETTE_HEX.PURE_WHITE,
    visorOrFace: PALETTE_HEX.EARTH_LIGHT,
    weaponColor: PALETTE_HEX.CRIMSON_RED,
    style: 'captain_america',
  },
  {
    id: 'villain_thanos',
    primary: PALETTE_HEX.ROYAL_PURPLE,
    secondary: PALETTE_HEX.GOLD_BRIGHT,
    accent: PALETTE_HEX.DEEP_NAVY,
    visorOrFace: PALETTE_HEX.ROYAL_PURPLE,
    weaponColor: PALETTE_HEX.GOLD_BRIGHT,
    bulky: true,
    style: 'thanos',
  },
  {
    id: 'villain_green_goblin',
    primary: PALETTE_HEX.EMERALD_GREEN,
    secondary: PALETTE_HEX.ROYAL_PURPLE,
    accent: PALETTE_HEX.AMBER_ORANGE,
    visorOrFace: PALETTE_HEX.GOLD_BRIGHT,
    weaponColor: PALETTE_HEX.AMBER_ORANGE,
    style: 'green_goblin',
  },
  {
    id: 'villain_doctor_doom',
    primary: PALETTE_HEX.EMERALD_GREEN,
    secondary: PALETTE_HEX.SILVER_MIST,
    accent: PALETTE_HEX.STEEL_GRAY,
    visorOrFace: PALETTE_HEX.SILVER_MIST,
    weaponColor: PALETTE_HEX.CYBER_CYAN,
    style: 'doctor_doom',
  },
  {
    id: 'villain_magneto',
    primary: PALETTE_HEX.CRIMSON_RED,
    secondary: PALETTE_HEX.ROYAL_PURPLE,
    accent: PALETTE_HEX.SILVER_MIST,
    visorOrFace: PALETTE_HEX.DEEP_NAVY,
    weaponColor: PALETTE_HEX.SILVER_MIST,
    style: 'magneto',
  },
  {
    id: 'villain_loki',
    primary: PALETTE_HEX.EMERALD_GREEN,
    secondary: PALETTE_HEX.GOLD_BRIGHT,
    accent: PALETTE_HEX.DEEP_NAVY,
    visorOrFace: PALETTE_HEX.EARTH_LIGHT,
    weaponColor: PALETTE_HEX.CYBER_CYAN,
    style: 'loki',
  },
];

export function generateR1RosterSprites(scene: Phaser.Scene): void {
  for (const spec of R1_VISUAL_SPECS) {
    generateWalkFrames(scene, spec);
    generateAttackFrames(scene, spec);
    generateDeathFrames(scene, spec);
    generatePortrait(scene, spec);

    scene.anims.create({
      key: `${spec.id}-walk`,
      frames: [0, 1, 2, 3].map((f) => ({ key: `sprite-${spec.id}-walk-${f}` })),
      frameRate: 6,
      repeat: -1,
    });
    scene.anims.create({
      key: `${spec.id}-attack`,
      frames: [0, 1, 2, 3].map((f) => ({ key: `sprite-${spec.id}-attack-${f}` })),
      frameRate: 8,
      repeat: 0,
    });
    scene.anims.create({
      key: `${spec.id}-death`,
      frames: [0, 1, 2, 3].map((f) => ({ key: `sprite-${spec.id}-death-${f}` })),
      frameRate: 6,
      repeat: 0,
    });
  }
}

function drawSpriteBase(
  g: Phaser.GameObjects.Graphics,
  spec: CharacterVisualSpec,
  offsetX: number,
  offsetY: number,
  stepPhase: number
): void {
  const bw = spec.bulky ? 10 : 8;
  const bx = Math.floor((16 - bw) / 2) + offsetX;
  const by = 2 + offsetY;

  // 外框輪廓
  g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
  g.fillRect(bx - 1, by, bw + 2, 11);

  // 頭部
  g.fillStyle(spec.primary, 1);
  g.fillRect(bx, by + 1, bw, 4);

  // 軀幹
  g.fillStyle(spec.primary, 1);
  g.fillRect(bx, by + 5, bw, 5);
  g.fillStyle(spec.secondary, 1);
  g.fillRect(bx + 1, by + 6, bw - 2, 3);

  // 角色專屬細節
  switch (spec.style) {
    case 'wolverine':
      // 尖耳頭罩＋藍色條紋＋鋼爪
      g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
      g.fillRect(bx, by, 2, 2);
      g.fillRect(bx + bw - 2, by, 2, 2);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(bx + 1, by + 2, 2, 1);
      g.fillRect(bx + bw - 3, by + 2, 2, 1);
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
      g.fillRect(bx + bw, by + 6, 2, 1);
      g.fillRect(bx + bw, by + 8, 2, 1);
      break;
    case 'iron_man':
      // 金色面罩＋青色反應爐
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(bx + 1, by + 1, bw - 2, 3);
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
      g.fillRect(bx + 2, by + 2, 1, 1);
      g.fillRect(bx + bw - 3, by + 2, 1, 1);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(bx + 3, by + 6, 2, 2);
      break;
    case 'spider_man':
      // 白色大眼＋胸口蛛網藍側
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(bx + 1, by + 2, 2, 2);
      g.fillRect(bx + bw - 3, by + 2, 2, 2);
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(bx + 2, by + 5, bw - 4, 4);
      break;
    case 'hulk':
      // 黑髮＋綠色肌肉＋紫色破褲
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(bx, by + 1, bw, 2);
      g.fillStyle(PALETTE_HEX.EMERALD_GREEN, 1);
      g.fillRect(bx - 1, by + 5, bw + 2, 4);
      g.fillStyle(PALETTE_HEX.ROYAL_PURPLE, 1);
      g.fillRect(bx, by + 9, bw, 2);
      break;
    case 'captain_america':
      // 胸口白星＋紅白圓盾
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(bx + 3, by + 6, 2, 2);
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(bx + bw - 1, by + 5, 3, 5);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(bx + bw, by + 6, 1, 3);
      break;
    case 'thanos':
      // 金盔＋無限手套
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(bx, by + 1, bw, 2);
      g.fillRect(bx, by + 5, bw, 2);
      g.fillRect(bx + bw - 1, by + 7, 3, 3);
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
      g.fillRect(bx + bw, by + 8, 1, 1);
      break;
    case 'green_goblin':
      // 紫帽＋橙色南瓜炸彈
      g.fillStyle(PALETTE_HEX.ROYAL_PURPLE, 1);
      g.fillRect(bx - 1, by, bw, 2);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(bx + 2, by + 2, 1, 1);
      g.fillRect(bx + bw - 3, by + 2, 1, 1);
      g.fillStyle(PALETTE_HEX.AMBER_ORANGE, 1);
      g.fillRect(bx + bw, by + 6, 2, 2);
      break;
    case 'doctor_doom':
      // 綠帽兜＋銀鐵面罩
      g.fillStyle(PALETTE_HEX.EMERALD_GREEN, 1);
      g.fillRect(bx - 1, by, bw + 2, 2);
      g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
      g.fillRect(bx + 1, by + 2, bw - 2, 3);
      g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
      g.fillRect(bx + 2, by + 3, 1, 1);
      g.fillRect(bx + bw - 3, by + 3, 1, 1);
      break;
    case 'magneto':
      // 紅頭盔＋紫甲紅披風
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
      g.fillRect(bx - 1, by + 5, 2, 6);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(bx + 2, by + 3, 1, 1);
      g.fillRect(bx + bw - 3, by + 3, 1, 1);
      break;
    case 'loki':
      // 金色雙角頭盔＋權杖
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(bx, by - 1, 2, 3);
      g.fillRect(bx + bw - 2, by - 1, 2, 3);
      g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
      g.fillRect(bx + bw, by + 4, 2, 2);
      break;
  }

  // 雙腳步幅
  g.fillStyle(spec.secondary, 1);
  if (stepPhase === 1) {
    g.fillRect(bx, by + 10, 3, 3);
    g.fillRect(bx + bw - 3, by + 11, 3, 2);
  } else if (stepPhase === 3) {
    g.fillRect(bx, by + 11, 3, 2);
    g.fillRect(bx + bw - 3, by + 10, 3, 3);
  } else {
    g.fillRect(bx, by + 10, 3, 2);
    g.fillRect(bx + bw - 3, by + 10, 3, 2);
  }
}

function generateWalkFrames(scene: Phaser.Scene, spec: CharacterVisualSpec): void {
  for (let frame = 0; frame < 4; frame += 1) {
    const bob = frame % 2 === 0 ? 0 : 1;
    const g = scene.add.graphics();
    drawSpriteBase(g, spec, 0, bob, frame);
    g.generateTexture(`sprite-${spec.id}-walk-${frame}`, 16, 16);
    if (frame === 0) {
      g.generateTexture(`sprite-${spec.id}`, 16, 16);
    }
    g.destroy();
  }
}

function generateAttackFrames(scene: Phaser.Scene, spec: CharacterVisualSpec): void {
  for (let frame = 0; frame < 4; frame += 1) {
    const g = scene.add.graphics();
    const lunge = frame === 1 || frame === 2 ? 1 : 0;
    drawSpriteBase(g, spec, lunge, 0, frame);

    // 攻擊特效（第 1–2 格斬擊／能量波／護盾飛擊）
    if (frame === 1) {
      g.fillStyle(spec.weaponColor, 1);
      g.fillRect(11, 5, 4, 4);
    } else if (frame === 2) {
      g.fillStyle(spec.weaponColor, 1);
      g.fillRect(11, 3, 5, 8);
      g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
      g.fillRect(12, 5, 3, 4);
    } else if (frame === 3) {
      g.fillStyle(spec.accent, 0.8);
      g.fillRect(13, 6, 2, 2);
    }

    g.generateTexture(`sprite-${spec.id}-attack-${frame}`, 16, 16);
    g.destroy();
  }
}

function generateDeathFrames(scene: Phaser.Scene, spec: CharacterVisualSpec): void {
  for (let frame = 0; frame < 4; frame += 1) {
    const g = scene.add.graphics();
    if (frame === 0) {
      // 受擊閃紅
      drawSpriteBase(g, spec, -1, 0, 0);
      g.fillStyle(PALETTE_HEX.CRIMSON_RED, 0.45);
      g.fillRect(2, 2, 12, 12);
    } else if (frame === 1) {
      // 跪倒
      drawSpriteBase(g, spec, -1, 2, 0);
    } else if (frame === 2) {
      // 倒地
      g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
      g.fillRect(2, 10, 12, 5);
      g.fillStyle(spec.primary, 1);
      g.fillRect(3, 11, 10, 3);
      g.fillStyle(spec.secondary, 1);
      g.fillRect(7, 11, 5, 3);
    } else {
      // 昏厥淡影＋星號
      g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
      g.fillRect(2, 11, 12, 4);
      g.fillStyle(spec.primary, 0.6);
      g.fillRect(3, 12, 10, 2);
      g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
      g.fillRect(5, 9, 2, 1);
      g.fillRect(9, 8, 2, 1);
    }
    g.generateTexture(`sprite-${spec.id}-death-${frame}`, 16, 16);
    g.destroy();
  }
}

function generatePortrait(scene: Phaser.Scene, spec: CharacterVisualSpec): void {
  const g = scene.add.graphics();
  // 32x32 統一風格頭像框（與 BootScene 陣營立繪一致）
  g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
  g.fillRect(0, 0, 32, 32);
  g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
  g.fillRect(1, 1, 30, 30);
  g.fillStyle(PALETTE_HEX.SLATE_BLUE, 1);
  g.fillRect(2, 2, 28, 12);

  // 肩部與胸甲
  g.fillStyle(spec.primary, 1);
  g.fillRect(5, 22, 22, 9);
  g.fillStyle(spec.secondary, 1);
  g.fillRect(11, 23, 10, 8);
  g.fillStyle(spec.accent, 1);
  g.fillRect(14, 25, 4, 4);

  // 頭部輪廓
  g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
  g.fillRect(8, 5, 16, 17);
  g.fillStyle(spec.primary, 1);
  g.fillRect(9, 6, 14, 15);

  // 角色特徵裝飾
  if (spec.style === 'wolverine') {
    g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
    g.fillRect(7, 3, 4, 8);
    g.fillRect(21, 3, 4, 8);
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
    g.fillRect(11, 12, 3, 2);
    g.fillRect(18, 12, 3, 2);
    g.fillStyle(PALETTE_HEX.EARTH_LIGHT, 1);
    g.fillRect(11, 16, 10, 4);
  } else if (spec.style === 'iron_man') {
    g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
    g.fillRect(10, 8, 12, 12);
    g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
    g.fillRect(11, 12, 4, 2);
    g.fillRect(17, 12, 4, 2);
    g.fillRect(14, 25, 4, 4);
  } else if (spec.style === 'spider_man') {
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
    g.fillRect(10, 11, 5, 5);
    g.fillRect(17, 11, 5, 5);
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
    g.fillRect(11, 12, 3, 3);
    g.fillRect(18, 12, 3, 3);
  } else if (spec.style === 'hulk') {
    g.fillStyle(PALETTE_HEX.VOID_BLACK, 1);
    g.fillRect(8, 5, 16, 5);
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
    g.fillRect(11, 12, 3, 2);
    g.fillRect(18, 12, 3, 2);
    g.fillRect(12, 17, 8, 2);
  } else if (spec.style === 'captain_america') {
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
    g.fillRect(14, 7, 4, 3);
    g.fillStyle(PALETTE_HEX.EARTH_LIGHT, 1);
    g.fillRect(11, 15, 10, 5);
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
    g.fillRect(11, 12, 3, 2);
    g.fillRect(18, 12, 3, 2);
  } else if (spec.style === 'thanos') {
    g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
    g.fillRect(8, 5, 16, 5);
    g.fillRect(15, 10, 2, 4);
    g.fillStyle(PALETTE_HEX.CYBER_CYAN, 1);
    g.fillRect(11, 12, 3, 2);
    g.fillRect(18, 12, 3, 2);
  } else if (spec.style === 'green_goblin') {
    g.fillStyle(PALETTE_HEX.ROYAL_PURPLE, 1);
    g.fillRect(7, 4, 18, 5);
    g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
    g.fillRect(11, 11, 4, 3);
    g.fillRect(17, 11, 4, 3);
    g.fillStyle(PALETTE_HEX.AMBER_ORANGE, 1);
    g.fillRect(12, 16, 8, 3);
  } else if (spec.style === 'doctor_doom') {
    g.fillStyle(PALETTE_HEX.EMERALD_GREEN, 1);
    g.fillRect(7, 4, 18, 18);
    g.fillStyle(PALETTE_HEX.SILVER_MIST, 1);
    g.fillRect(10, 8, 12, 12);
    g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
    g.fillRect(11, 12, 3, 2);
    g.fillRect(18, 12, 3, 2);
    g.fillRect(12, 17, 8, 2);
  } else if (spec.style === 'magneto') {
    g.fillStyle(PALETTE_HEX.CRIMSON_RED, 1);
    g.fillRect(8, 5, 16, 15);
    g.fillStyle(PALETTE_HEX.DEEP_NAVY, 1);
    g.fillRect(11, 11, 10, 7);
    g.fillStyle(PALETTE_HEX.PURE_WHITE, 1);
    g.fillRect(12, 13, 3, 2);
    g.fillRect(17, 13, 3, 2);
  } else if (spec.style === 'loki') {
    g.fillStyle(PALETTE_HEX.GOLD_BRIGHT, 1);
    g.fillRect(8, 1, 3, 7);
    g.fillRect(21, 1, 3, 7);
    g.fillRect(9, 6, 14, 4);
    g.fillStyle(PALETTE_HEX.EARTH_LIGHT, 1);
    g.fillRect(10, 10, 12, 10);
    g.fillStyle(PALETTE_HEX.EMERALD_GREEN, 1);
    g.fillRect(12, 13, 2, 2);
    g.fillRect(18, 13, 2, 2);
  }

  g.generateTexture(`portrait-${spec.id}`, 32, 32);
  g.destroy();
}
