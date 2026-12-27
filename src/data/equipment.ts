import { getTechNodeById } from './techTree';

/**
 * 批15 升級裝備橫擴：英雄／巨機／砲台三類橫向裝備模組（各 4 件，共 12 件）
 * - 每件均有明確取捨（攻／防／血／移速／冷卻／射程）
 * - 支援資金＋研究點成本、管理科技樹前置依賴
 * - 純數據與計算工具，存檔向後相容
 */

export type EquipmentCategory = 'hero' | 'giant' | 'turret';

export const EQUIPMENT_CATEGORY_ORDER: readonly EquipmentCategory[] = [
  'hero',
  'giant',
  'turret',
];

export interface EquipmentCategoryMeta {
  id: EquipmentCategory;
  label: string;
  shortLabel: string;
  icon: string;
  accentCss: string;
  accentHex: number;
}

export const EQUIPMENT_CATEGORIES: Readonly<Record<EquipmentCategory, EquipmentCategoryMeta>> = {
  hero: {
    id: 'hero',
    label: '英雄模組',
    shortLabel: '英雄',
    icon: '🦸',
    accentCss: '#ff6b35',
    accentHex: 0xff6b35,
  },
  giant: {
    id: 'giant',
    label: '巨機模組',
    shortLabel: '巨機',
    icon: '🤖',
    accentCss: '#a855f7',
    accentHex: 0xa855f7,
  },
  turret: {
    id: 'turret',
    label: '砲台模組',
    shortLabel: '砲台',
    icon: '🔫',
    accentCss: '#00d9ff',
    accentHex: 0x00d9ff,
  },
};

export interface EquipmentStatModifiers {
  /** 攻擊力倍率變化（+0.24 = 攻+24%，-0.10 = 攻-10%） */
  atkPct: number;
  /** 防禦／減傷變化（+0.25 = 防+25%，-0.12 = 易傷12%） */
  defPct: number;
  /** 最大生命倍率變化（+0.22 = 血+22%，砲台為 0） */
  hpPct: number;
  /** 移動速度倍率變化（+0.32 = 速+32%，砲台為 0） */
  moveSpeedPct: number;
  /** 攻擊冷卻倍率變化（負值係好事：-0.18 = 冷卻縮短18%更快出招；正值=變慢） */
  cooldownPct: number;
  /** 攻擊射程倍率變化（+0.35 = 射程+35%） */
  rangePct: number;
}

export const ZERO_EQUIPMENT_MODS: Readonly<EquipmentStatModifiers> = {
  atkPct: 0,
  defPct: 0,
  hpPct: 0,
  moveSpeedPct: 0,
  cooldownPct: 0,
  rangePct: 0,
};

export interface EquipmentItemDef {
  id: string;
  category: EquipmentCategory;
  name: string;
  shortName: string;
  icon: string;
  roleTag: string;
  description: string;
  fundsCost: number;
  rpCost: number;
  /** 管理科技樹前置節點 ID（空則無需前置科技） */
  prereqTechId?: string;
  mods: EquipmentStatModifiers;
}

export const EQUIPMENT_CATALOG: readonly EquipmentItemDef[] = [
  // ================= 英雄裝備模組（4 件） =================
  {
    id: 'eq_hero_overdrive',
    category: 'hero',
    name: '超頻動力刃',
    shortName: '超頻刃',
    icon: '⚡',
    roleTag: '高爆快攻',
    description: '超頻輸出大幅拉高攻擊同出招速度，但裝甲同血量變脆，啱打速戰速決。',
    fundsCost: 400,
    rpCost: 30,
    mods: {
      atkPct: 0.24,
      defPct: -0.12,
      hpPct: -0.1,
      moveSpeedPct: 0,
      cooldownPct: -0.18,
      rangePct: 0,
    },
  },
  {
    id: 'eq_hero_aegis',
    category: 'hero',
    name: '重裝神盾甲',
    shortName: '神盾甲',
    icon: '🛡',
    roleTag: '重坦硬扛',
    description: '大幅強化防禦同最大生命幫隊友頂前排，代價係行得慢同出招冷卻拉長。',
    fundsCost: 450,
    rpCost: 35,
    mods: {
      atkPct: 0,
      defPct: 0.28,
      hpPct: 0.22,
      moveSpeedPct: -0.16,
      cooldownPct: 0.12,
      rangePct: 0,
    },
  },
  {
    id: 'eq_hero_sniper',
    category: 'hero',
    name: '長程瞄準鏡',
    shortName: '瞄準鏡',
    icon: '🎯',
    roleTag: '遠距狙擊',
    description: '射程大增兼加攻擊力，遠處先手壓制；但瞄準需時令冷卻變長、走位較慢。',
    fundsCost: 650,
    rpCost: 60,
    prereqTechId: 'tech_w1',
    mods: {
      atkPct: 0.14,
      defPct: 0,
      hpPct: 0,
      moveSpeedPct: -0.1,
      cooldownPct: 0.18,
      rangePct: 0.35,
    },
  },
  {
    id: 'eq_hero_thruster',
    category: 'hero',
    name: '疾風推進靴',
    shortName: '推進靴',
    icon: '💨',
    roleTag: '高速機動',
    description: '移速同出招頻率顯著加快兼微加射程，但火力同防禦略有折讓。',
    fundsCost: 600,
    rpCost: 55,
    prereqTechId: 'tech_d1',
    mods: {
      atkPct: -0.1,
      defPct: -0.08,
      hpPct: 0,
      moveSpeedPct: 0.32,
      cooldownPct: -0.15,
      rangePct: 0.12,
    },
  },

  // ================= 巨機裝備模組（4 件） =================
  {
    id: 'eq_giant_siege',
    category: 'giant',
    name: '攻城重砲架',
    shortName: '攻城架',
    icon: '💥',
    roleTag: '重砲壓制',
    description: '巨機火力同射程全面升級，專拆高血巨獸；機體變重令移速同裝填變慢。',
    fundsCost: 800,
    rpCost: 50,
    mods: {
      atkPct: 0.28,
      defPct: 0,
      hpPct: 0,
      moveSpeedPct: -0.25,
      cooldownPct: 0.2,
      rangePct: 0.32,
    },
  },
  {
    id: 'eq_giant_reactive',
    category: 'giant',
    name: '反應複合裝甲',
    shortName: '反應甲',
    icon: '🧱',
    roleTag: '鐵壁要塞',
    description: '巨機血量同減傷大幅飆升，頂住 Boss 大招冇難度；代價係輸出同移速下降。',
    fundsCost: 750,
    rpCost: 45,
    mods: {
      atkPct: -0.1,
      defPct: 0.25,
      hpPct: 0.3,
      moveSpeedPct: -0.15,
      cooldownPct: 0,
      rangePct: 0,
    },
  },
  {
    id: 'eq_giant_booster',
    category: 'giant',
    name: '過載推進核心',
    shortName: '推進核',
    icon: '🚀',
    roleTag: '貼臉突擊',
    description: '移速同攻速雙雙暴升，極速切入連環重擊；但犧牲部分裝甲血量同射程。',
    fundsCost: 950,
    rpCost: 75,
    prereqTechId: 'tech_w1',
    mods: {
      atkPct: 0,
      defPct: 0,
      hpPct: -0.14,
      moveSpeedPct: 0.35,
      cooldownPct: -0.22,
      rangePct: -0.15,
    },
  },
  {
    id: 'eq_giant_capacitor',
    category: 'giant',
    name: '脈衝聚能電容',
    shortName: '聚能容',
    icon: '🔋',
    roleTag: '極限輸出',
    description: '全面強化攻擊、射速同射程嘅高風險核心，會明顯削弱血量同防護力。',
    fundsCost: 1200,
    rpCost: 100,
    prereqTechId: 'tech_w2',
    mods: {
      atkPct: 0.2,
      defPct: -0.15,
      hpPct: -0.18,
      moveSpeedPct: 0,
      cooldownPct: -0.16,
      rangePct: 0.15,
    },
  },

  // ================= 砲台升級模組（4 件） =================
  {
    id: 'eq_turret_rail',
    category: 'turret',
    name: '磁軌加速砲管',
    shortName: '磁軌管',
    icon: '⚡',
    roleTag: '遠程重砲',
    description: '大幅提升單發傷害同射程，遠距離點殺硬目標；但充能冷卻明顯加長。',
    fundsCost: 600,
    rpCost: 40,
    mods: {
      atkPct: 0.32,
      defPct: 0,
      hpPct: 0,
      moveSpeedPct: 0,
      cooldownPct: 0.24,
      rangePct: 0.28,
    },
  },
  {
    id: 'eq_turret_gatling',
    category: 'turret',
    name: '高速連發供彈',
    shortName: '連發彈',
    icon: '🔥',
    roleTag: '近距彈幕',
    description: '射擊冷卻大幅縮短 30%，形成密集火網；代價係單發威力同射程縮細。',
    fundsCost: 550,
    rpCost: 35,
    mods: {
      atkPct: -0.15,
      defPct: 0,
      hpPct: 0,
      moveSpeedPct: 0,
      cooldownPct: -0.3,
      rangePct: -0.18,
    },
  },
  {
    id: 'eq_turret_radar',
    category: 'turret',
    name: '全域火控雷達',
    shortName: '火控網',
    icon: '📡',
    roleTag: '超距攔截',
    description: '砲台射程暴增 42% 兼加傷害，敵軍未埋身已經開火；射擊間隔略為變長。',
    fundsCost: 850,
    rpCost: 70,
    prereqTechId: 'tech_w2',
    mods: {
      atkPct: 0.12,
      defPct: 0,
      hpPct: 0,
      moveSpeedPct: 0,
      cooldownPct: 0.12,
      rangePct: 0.42,
    },
  },
  {
    id: 'eq_turret_overcharge',
    category: 'turret',
    name: '過載反應爐心',
    shortName: '過載爐',
    icon: '☢',
    roleTag: '近防爆發',
    description: '攻擊力同射速同時大增，中近距離瞬間清場；但射程縮短 20%。',
    fundsCost: 1100,
    rpCost: 95,
    prereqTechId: 'tech_w3',
    mods: {
      atkPct: 0.26,
      defPct: 0,
      hpPct: 0,
      moveSpeedPct: 0,
      cooldownPct: -0.18,
      rangePct: -0.2,
    },
  },
];

export interface EquipmentSaveState {
  unlockedIds: string[];
  equipped: Record<EquipmentCategory, string | null>;
}

export type EquipmentHudState = EquipmentSaveState;

export function createDefaultEquipmentState(): EquipmentSaveState {
  return {
    unlockedIds: [],
    equipped: {
      hero: null,
      giant: null,
      turret: null,
    },
  };
}

export function getEquipmentById(id: string | null | undefined): EquipmentItemDef | undefined {
  if (!id) return undefined;
  return EQUIPMENT_CATALOG.find((item) => item.id === id);
}

export function getEquipmentByCategory(category: EquipmentCategory): EquipmentItemDef[] {
  return EQUIPMENT_CATALOG.filter((item) => item.category === category);
}

export function isEquipmentPrereqMet(
  item: EquipmentItemDef,
  unlockedManageTechIds: ReadonlyArray<string>
): boolean {
  if (!item.prereqTechId) return true;
  return unlockedManageTechIds.includes(item.prereqTechId);
}

export function getEquipmentPrereqName(item: EquipmentItemDef): string | null {
  if (!item.prereqTechId) return null;
  return getTechNodeById(item.prereqTechId)?.name ?? item.prereqTechId;
}

export function getEquippedItem(
  state: EquipmentSaveState | undefined,
  category: EquipmentCategory
): EquipmentItemDef | undefined {
  if (!state) return undefined;
  const id = state.equipped[category];
  if (!id) return undefined;
  const item = getEquipmentById(id);
  if (!item || item.category !== category) return undefined;
  return item;
}

export function getEquippedModifiers(
  state: EquipmentSaveState | undefined,
  category: EquipmentCategory
): EquipmentStatModifiers {
  return getEquippedItem(state, category)?.mods ?? ZERO_EQUIPMENT_MODS;
}

/**
 * 向後兼容清洗：舊存檔缺少 equipment 欄位或欄位異常時安全回退預設值
 */
export function sanitizeEquipmentState(raw: unknown): EquipmentSaveState {
  const def = createDefaultEquipmentState();
  if (!raw || typeof raw !== 'object') return def;
  const obj = raw as Partial<EquipmentSaveState>;

  const validIds = new Set(EQUIPMENT_CATALOG.map((e) => e.id));
  const unlockedSet = new Set<string>();
  if (Array.isArray(obj.unlockedIds)) {
    for (const id of obj.unlockedIds) {
      if (typeof id === 'string' && validIds.has(id)) {
        unlockedSet.add(id);
      }
    }
  }

  const equipped: Record<EquipmentCategory, string | null> = {
    hero: null,
    giant: null,
    turret: null,
  };
  if (obj.equipped && typeof obj.equipped === 'object') {
    for (const cat of EQUIPMENT_CATEGORY_ORDER) {
      const candidate = obj.equipped[cat];
      if (typeof candidate === 'string' && unlockedSet.has(candidate)) {
        const item = getEquipmentById(candidate);
        if (item && item.category === cat) {
          equipped[cat] = candidate;
        }
      }
    }
  }

  return {
    unlockedIds: Array.from(unlockedSet),
    equipped,
  };
}

function fmtSignedPct(val: number): string {
  const pct = Math.round(val * 100);
  if (pct > 0) return `+${pct}%`;
  if (pct < 0) return `${pct}%`;
  return '0%';
}

/**
 * 產生簡明數值比較文字（目前裝備 vs 選定裝備，含淨變化）
 */
export function formatEquipmentComparisonText(
  currentItem: EquipmentItemDef | undefined,
  candidateItem: EquipmentItemDef,
  category: EquipmentCategory
): string {
  const cur = currentItem?.mods ?? ZERO_EQUIPMENT_MODS;
  const next = candidateItem.mods;
  const isSame = currentItem?.id === candidateItem.id;

  type RowSpec = {
    label: string;
    curVal: number;
    nextVal: number;
    /** true 表示負值係好事（例如冷卻時間縮短） */
    lowerIsBetter?: boolean;
  };

  const rows: RowSpec[] =
    category === 'turret'
      ? [
          { label: '攻擊', curVal: cur.atkPct, nextVal: next.atkPct },
          { label: '射程', curVal: cur.rangePct, nextVal: next.rangePct },
          { label: '冷卻', curVal: cur.cooldownPct, nextVal: next.cooldownPct, lowerIsBetter: true },
        ]
      : [
          { label: '攻擊', curVal: cur.atkPct, nextVal: next.atkPct },
          { label: '防禦', curVal: cur.defPct, nextVal: next.defPct },
          { label: '生命', curVal: cur.hpPct, nextVal: next.hpPct },
          { label: '移速', curVal: cur.moveSpeedPct, nextVal: next.moveSpeedPct },
          { label: '冷卻', curVal: cur.cooldownPct, nextVal: next.cooldownPct, lowerIsBetter: true },
          { label: '射程', curVal: cur.rangePct, nextVal: next.rangePct },
        ];

  const parts: string[] = [];
  for (const row of rows) {
    if (row.curVal === 0 && row.nextVal === 0) continue;
    const diff = row.nextVal - row.curVal;
    const arrow =
      diff === 0
        ? ''
        : (row.lowerIsBetter ? diff < 0 : diff > 0)
          ? ` ▲${fmtSignedPct(diff)}`
          : ` ▼${fmtSignedPct(diff)}`;
    if (isSame) {
      parts.push(`${row.label}:${fmtSignedPct(row.nextVal)}`);
    } else {
      parts.push(`${row.label} ${fmtSignedPct(row.curVal)}→${fmtSignedPct(row.nextVal)}${arrow}`);
    }
  }

  return parts.length > 0 ? parts.join(' ｜ ') : '無數值變動';
}
