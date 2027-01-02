import { PALETTE, PALETTE_HEX } from '../config';
import type { ElementType } from './units';

/**
 * Boss AI 階段轉換、技能預警、弱點系統與香港粵語風格繁體中文對白數據表。
 * 全部角色均為原創致敬角色，零授權 IP。
 */

export type BossWeaknessType =
  | 'wind'
  | 'fire'
  | 'water'
  | 'lightning'
  | 'ice'
  | 'firearms'
  | 'artillery';

export type BossSkillPattern =
  | 'spread_barrage'
  | 'laser_sweep'
  | 'charge_rush'
  | 'meteor_rain'
  | 'gravity_crush'
  | 'quake_shockwave'
  | 'aegis_barrier'
  | 'summon_swarm'
  | 'frenzy_enrage';

export interface BossWeaknessMeta {
  id: BossWeaknessType;
  label: string;
  icon: string;
  color: string;
  hex: number;
}

export const BOSS_WEAKNESS_META: Readonly<Record<BossWeaknessType, BossWeaknessMeta>> = {
  wind: {
    id: 'wind',
    label: '風',
    icon: '🍃',
    color: PALETTE.EMERALD_GREEN,
    hex: PALETTE_HEX.EMERALD_GREEN,
  },
  fire: {
    id: 'fire',
    label: '火',
    icon: '🔥',
    color: PALETTE.CRIMSON_RED,
    hex: PALETTE_HEX.CRIMSON_RED,
  },
  water: {
    id: 'water',
    label: '水',
    icon: '💧',
    color: PALETTE.CYBER_CYAN,
    hex: PALETTE_HEX.CYBER_CYAN,
  },
  lightning: {
    id: 'lightning',
    label: '電',
    icon: '⚡',
    color: PALETTE.ROYAL_PURPLE,
    hex: PALETTE_HEX.ROYAL_PURPLE,
  },
  ice: {
    id: 'ice',
    label: '冰',
    icon: '❄',
    color: PALETTE.SILVER_MIST,
    hex: PALETTE_HEX.SILVER_MIST,
  },
  firearms: {
    id: 'firearms',
    label: '槍械',
    icon: '🔫',
    color: PALETTE.AMBER_ORANGE,
    hex: PALETTE_HEX.AMBER_ORANGE,
  },
  artillery: {
    id: 'artillery',
    label: '火砲',
    icon: '💣',
    color: PALETTE.GOLD_BRIGHT,
    hex: PALETTE_HEX.GOLD_BRIGHT,
  },
};

export const BOSS_WEAKNESS_BONUS_MULT = 1.35;

export interface BossPhaseSpec {
  phase: 2 | 3;
  hpThresholdRatio: number;
  title: string;
  speedMult: number;
  atkMult: number;
  fireCooldownMult: number;
  skillPattern: BossSkillPattern;
  skillName: string;
  telegraphWarning: string;
  dialogueLine: string;
}

export interface BossAIProfile {
  id: string;
  name: string;
  /** Boss 登場稱號（可選擴充欄位） */
  title?: string;
  /** Boss 登場台詞（可選擴充欄位） */
  introLine?: string;
  /** Boss 登場主色調（可選擴充欄位） */
  accentColor?: number;
  /** 巨機對戰可集中打擊嘅弱點部位名稱（例如「背脊晶核」「巨鉗關節」） */
  weakPartName?: string;
  /** 弱點部位垂直偏移比例（0=腳底, 1=頭頂，預設 0.55） */
  weakPartHeightRatio?: number;
  /** 變體標記（遵守 ANIMATION-RULES：沿用現有精靈著色／縮放＋程序特效之 fallback 變體） */
  isVariantFallback?: boolean;
  /** 獨特技能簡述（供圖鑑／戰前提示顯示） */
  signatureSkillSummary?: string;
  missionId: number;
  weaknesses: readonly BossWeaknessType[];
  weaknessHint: string;
  weaknessExposedLine: string;
  defeatLine: string;
  baseSkillPattern: BossSkillPattern;
  baseSkillName: string;
  baseTelegraphWarning: string;
  telegraphDurationMs: number;
  telegraphCooldownMs: number;
  phases: readonly BossPhaseSpec[];
}

export interface BossPhaseBannerPayload {
  bossName: string;
  phase: 2 | 3;
  phaseTitle: string;
  dialogueLine: string;
  weaknessSummary: string;
}

export interface BossTelegraphPayload {
  bossName: string;
  skillName: string;
  warningText: string;
  durationMs: number;
  phase: 1 | 2 | 3;
}

export function formatBossWeaknesses(weaknesses: readonly BossWeaknessType[]): string {
  return weaknesses
    .map((w) => {
      const meta = BOSS_WEAKNESS_META[w];
      return `${meta.icon}${meta.label}`;
    })
    .join(' / ');
}

export function mapElementToWeakness(element: ElementType): BossWeaknessType | null {
  switch (element) {
    case 'wind':
      return 'wind';
    case 'fire':
      return 'fire';
    case 'water':
      return 'water';
    case 'light':
      return 'lightning';
    case 'dark':
      return 'ice';
    case 'earth':
      return 'artillery';
    default:
      return null;
  }
}

/**
 * 8 章敵方司令 Boss AI 檔案（每章獨立弱點、階段轉換、技能預警與香港粵語對白）
 */
export const CHAPTER_BOSS_PROFILES: Readonly<Record<number, BossAIProfile>> = {
  1: {
    id: 'cmd_enemy_1',
    name: '暗影司令・黑曜',
    title: '暗黑帝國前線統帥',
    introLine: '【暗影司令・黑曜】區區地底秘密基地，今日就由我黑曜親手連根拔起！',
    accentColor: PALETTE_HEX.ROYAL_PURPLE,
    missionId: 1,
    weaknesses: ['fire', 'firearms'],
    weaknessHint: '黑曜嘅暗影外甲最怕烈火灼燒同高頻槍械連射！',
    weaknessExposedLine: '【暗影司令・黑曜】唔該……邊個教你哋用火同槍械專攻我裝甲縫隙？！',
    defeatLine: '【暗影司令・黑曜】可惡……前線基地失守！但「赤潮軍團」已經喺地底裂谷甦醒，你哋咪咁快開心！',
    baseSkillPattern: 'spread_barrage',
    baseSkillName: '暗影散射彈幕',
    baseTelegraphWarning: '⚠ 蓄力警告：【暗影散射彈幕】！即將扇形掃射，弱點或組合技可破招！',
    telegraphDurationMs: 1750,
    telegraphCooldownMs: 6200,
    phases: [
      {
        phase: 2,
        hpThresholdRatio: 0.65,
        title: '第二形態・黑曜超載',
        speedMult: 1.2,
        atkMult: 1.16,
        fireCooldownMult: 0.85,
        skillPattern: 'charge_rush',
        skillName: '黑曜破陣衝鋒',
        telegraphWarning: '⚠ 危險預警：【黑曜破陣衝鋒】！準備正面猛撞前線！',
        dialogueLine: '【暗影司令・黑曜】有啲料到喎！係時候解除限制器，畀你哋見識真正嘅黑曜出力！',
      },
      {
        phase: 3,
        hpThresholdRatio: 0.3,
        title: '第三形態・暗影絕命',
        speedMult: 1.35,
        atkMult: 1.26,
        fireCooldownMult: 0.76,
        skillPattern: 'laser_sweep',
        skillName: '暗黑終結掃射',
        telegraphWarning: '🚨 終極預警：【暗黑終結掃射】！高能射線即將橫掃全線！',
        dialogueLine: '【暗影司令・黑曜】休想過我呢關！就算燒乾反應爐，我都要拖你哋一齊陪葬！',
      },
    ],
  },
  2: {
    id: 'cmd_enemy_2',
    name: '赤潮司令・煉獄',
    title: '地底熔岩軍團長',
    introLine: '【赤潮司令・煉獄】感受地心熔岩嘅怒火啦！赤潮軍團會燒盡你哋每一吋防線！',
    accentColor: PALETTE_HEX.AMBER_ORANGE,
    missionId: 2,
    weaknesses: ['water', 'ice'],
    weaknessHint: '煉獄全身熔岩核心最忌水系沖擊同極寒冰凍冷卻！',
    weaknessExposedLine: '【赤潮司令・煉獄】嘶——！用水同寒冰降我爐溫？班地底老鼠竟然識得搵我罩門！',
    defeatLine: '【赤潮司令・煉獄】赤潮軍團居然會喺呢度收工……蒼雷艦隊，上空封鎖交畀你哋執手尾啦！',
    baseSkillPattern: 'meteor_rain',
    baseSkillName: '赤潮熔岩雨',
    baseTelegraphWarning: '⚠ 蓄力警告：【赤潮熔岩雨】！高溫火球即將轟炸前線！',
    telegraphDurationMs: 1700,
    telegraphCooldownMs: 6000,
    phases: [
      {
        phase: 2,
        hpThresholdRatio: 0.65,
        title: '第二形態・地脈熔核',
        speedMult: 1.22,
        atkMult: 1.18,
        fireCooldownMult: 0.84,
        skillPattern: 'spread_barrage',
        skillName: '煉獄爆炎齊射',
        telegraphWarning: '⚠ 危險預警：【煉獄爆炎齊射】！連環火彈蓄勢待發！',
        dialogueLine: '【赤潮司令・煉獄】哈哈！熱身夠啦！地底熔岩全面沸騰，睇你哋點頂得住！',
      },
      {
        phase: 3,
        hpThresholdRatio: 0.3,
        title: '第三形態・焦土狂焰',
        speedMult: 1.38,
        atkMult: 1.28,
        fireCooldownMult: 0.75,
        skillPattern: 'meteor_rain',
        skillName: '終極火山滅頂',
        telegraphWarning: '🚨 終極預警：【終極火山滅頂】！密集熔岩轟炸即將落下！',
        dialogueLine: '【赤潮司令・煉獄】唔會就咁算數！成個地面都要同我一齊化做焦土！',
      },
    ],
  },
  3: {
    id: 'cmd_enemy_3',
    name: '雷穹司令・蒼雷',
    title: '雷穹艦隊最高司令',
    introLine: '【雷穹司令・蒼雷】成片天空都喺我雷雲封鎖之下！乖乖交出地脈能源啦！',
    accentColor: PALETTE_HEX.CYBER_CYAN,
    missionId: 3,
    weaknesses: ['wind', 'artillery'],
    weaknessHint: '蒼雷嘅高壓雷雲護盾會被疾風吹散，重型火砲亦能直接轟碎！',
    weaknessExposedLine: '【雷穹司令・蒼雷】可惡！疾風同重砲竟然撕開咗我嘅雷穹屏障？！',
    defeatLine: '【雷穹司令・蒼雷】雷穹艦隊墜落……但霸王司令嘅「鋼鐵要塞」已經壓到你哋頭頂啦！',
    baseSkillPattern: 'laser_sweep',
    baseSkillName: '蒼雷高壓電弧',
    baseTelegraphWarning: '⚠ 蓄力警告：【蒼雷高壓電弧】！貫穿雷射即將橫掃！',
    telegraphDurationMs: 1650,
    telegraphCooldownMs: 5800,
    phases: [
      {
        phase: 2,
        hpThresholdRatio: 0.65,
        title: '第二形態・超導雷域',
        speedMult: 1.25,
        atkMult: 1.18,
        fireCooldownMult: 0.82,
        skillPattern: 'spread_barrage',
        skillName: '九霄雷球連射',
        telegraphWarning: '⚠ 危險預警：【九霄雷球連射】！多發電漿球鎖定中！',
        dialogueLine: '【雷穹司令・蒼雷】速度太慢啦！等我將電弧出力推到 200%，睇你哋仲跟唔跟得切！',
      },
      {
        phase: 3,
        hpThresholdRatio: 0.3,
        title: '第三形態・雷神降臨',
        speedMult: 1.42,
        atkMult: 1.3,
        fireCooldownMult: 0.72,
        skillPattern: 'laser_sweep',
        skillName: '極限天雷審判',
        telegraphWarning: '🚨 終極預警：【極限天雷審判】！全線雷擊即刻落下！',
        dialogueLine: '【雷穹司令・蒼雷】竟然逼到我開盡雷核……接住蒼雷艦隊最後一道審判之雷啦！',
      },
    ],
  },
  4: {
    id: 'cmd_enemy_4',
    name: '霸王司令・鐵幕',
    title: '移動鋼鐵要塞霸主',
    introLine: '【霸王司令・鐵幕】喺我座鋼鐵要塞嘅絕對火力面前，你哋啲防禦塔只係廢鐵！',
    accentColor: PALETTE_HEX.CRIMSON_RED,
    missionId: 4,
    weaknesses: ['lightning', 'artillery'],
    weaknessHint: '鐵幕嘅厚重鋼鐵裝甲導電性極高，用雷電過載或重型火砲破甲最有效！',
    weaknessExposedLine: '【霸王司令・鐵幕】警報響到拆天！雷電同重砲竟然震裂我嘅鐵幕裝甲？！',
    defeatLine: '【霸王司令・鐵幕】我嘅鋼鐵要塞居然會沉喺呢度……終焉大帝，請親手幫我報仇！',
    baseSkillPattern: 'charge_rush',
    baseSkillName: '鐵幕重裝碾壓',
    baseTelegraphWarning: '⚠ 蓄力警告：【鐵幕重裝碾壓】！重型裝甲即將高速撞擊！',
    telegraphDurationMs: 1650,
    telegraphCooldownMs: 5800,
    phases: [
      {
        phase: 2,
        hpThresholdRatio: 0.65,
        title: '第二形態・要塞全彈齊射',
        speedMult: 1.2,
        atkMult: 1.2,
        fireCooldownMult: 0.82,
        skillPattern: 'meteor_rain',
        skillName: '要塞重砲轟擊',
        telegraphWarning: '⚠ 危險預警：【要塞重砲轟擊】！大口徑砲彈即將覆蓋地面！',
        dialogueLine: '【霸王司令・鐵幕】裝甲刮花少少就想贏我？全砲門打開，準備硬食要塞級火力啦！',
      },
      {
        phase: 3,
        hpThresholdRatio: 0.3,
        title: '第三形態・霸王暴走',
        speedMult: 1.36,
        atkMult: 1.32,
        fireCooldownMult: 0.74,
        skillPattern: 'gravity_crush',
        skillName: '鋼鐵震盪衝擊波',
        telegraphWarning: '🚨 終極預警：【鋼鐵震盪衝擊波】！全範圍衝擊即將引爆！',
        dialogueLine: '【霸王司令・鐵幕】冇人可以喺我面前企到最後！鋼鐵要塞核心全解放！',
      },
    ],
  },
  5: {
    id: 'cmd_enemy_5',
    name: '終焉大帝・零式',
    title: '暗黑帝國終焉君王',
    introLine: '【終焉大帝・零式】能行到朕面前值得嘉許……但暗黑帝國嘅威嚴，絕不容挑戰！',
    accentColor: PALETTE_HEX.CRIMSON_RED,
    missionId: 5,
    weaknesses: ['fire', 'lightning'],
    weaknessHint: '零式嘅暗黑結晶外殼怕高熱烈焰熔解，亦會被高壓雷電干擾中樞！',
    weaknessExposedLine: '【終焉大帝・零式】哼……火與雷同時打中我嘅核心迴路？唔怪得四天王都攔唔住你哋！',
    defeatLine: '【終焉大帝・零式】哈哈哈……唔好以為打低我就埋單！我只係「深淵星門」嘅鎖匙——門已經開咗啦！',
    baseSkillPattern: 'laser_sweep',
    baseSkillName: '終焉零式光束',
    baseTelegraphWarning: '⚠ 蓄力警告：【終焉零式光束】！高能暗黑射線鎖定前線！',
    telegraphDurationMs: 1600,
    telegraphCooldownMs: 5600,
    phases: [
      {
        phase: 2,
        hpThresholdRatio: 0.65,
        title: '第二形態・零式覺醒',
        speedMult: 1.24,
        atkMult: 1.2,
        fireCooldownMult: 0.82,
        skillPattern: 'spread_barrage',
        skillName: '帝王滅世彈雨',
        telegraphWarning: '⚠ 危險預警：【帝王滅世彈雨】！多路暗黑光彈齊發！',
        dialogueLine: '【終焉大帝・零式】唔錯嘅熱血，但喺帝國最高戰力面前依然太嫩！零式第二形態，啟動！',
      },
      {
        phase: 3,
        hpThresholdRatio: 0.3,
        title: '第三形態・終焉星核共鳴',
        speedMult: 1.4,
        atkMult: 1.32,
        fireCooldownMult: 0.72,
        skillPattern: 'gravity_crush',
        skillName: '終焉星門脈衝',
        telegraphWarning: '🚨 終極預警：【終焉星門脈衝】！毀滅級震波即將爆發！',
        dialogueLine: '【終焉大帝・零式】既然逼到我使出星門共鳴，就畀你哋親眼睇吓絕望係咩模樣！',
      },
    ],
  },
  6: {
    id: 'cmd_enemy_6',
    name: '星門督軍・虛空',
    title: '異界星門督戰官',
    introLine: '【星門督軍・虛空】深淵星門已經洞開！喺十倍重力之下，連同基地一齊沉淪啦！',
    accentColor: PALETTE_HEX.ROYAL_PURPLE,
    missionId: 6,
    weaknesses: ['ice', 'wind'],
    weaknessHint: '虛空嘅空間裂縫會被極寒凍結穩定，疾風亂流則可撕裂其重力場！',
    weaknessExposedLine: '【星門督軍・虛空】空間座標居然被冰凍鎖死、連重力場都被狂風吹散？！點解會咁！',
    defeatLine: '【星門督軍・虛空】可惡……就算封咗深淵星門，頭頂上嘅「軌道要塞」都已經對準你哋個基地啦！',
    baseSkillPattern: 'gravity_crush',
    baseSkillName: '虛空重力塌縮',
    baseTelegraphWarning: '⚠ 蓄力警告：【虛空重力塌縮】！超重力衝擊波即將壓境！',
    telegraphDurationMs: 1580,
    telegraphCooldownMs: 5500,
    phases: [
      {
        phase: 2,
        hpThresholdRatio: 0.65,
        title: '第二形態・星門裂界',
        speedMult: 1.25,
        atkMult: 1.2,
        fireCooldownMult: 0.8,
        skillPattern: 'meteor_rain',
        skillName: '異界星隕轟炸',
        telegraphWarning: '⚠ 危險預警：【異界星隕轟炸】！星門裂縫降下密集星隕！',
        dialogueLine: '【星門督軍・虛空】地表生命比想像中仲難纏！星門增幅器全開，吞噬成片戰場！',
      },
      {
        phase: 3,
        hpThresholdRatio: 0.3,
        title: '第三形態・深淵吞噬',
        speedMult: 1.42,
        atkMult: 1.32,
        fireCooldownMult: 0.72,
        skillPattern: 'laser_sweep',
        skillName: '虛空斷界射線',
        telegraphWarning: '🚨 終極預警：【虛空斷界射線】！異界光柱即將橫掃基地！',
        dialogueLine: '【星門督軍・虛空】唔會畀你哋封門！深淵嘅真正力量，全部傾瀉出嚟啦！',
      },
    ],
  },
  7: {
    id: 'cmd_enemy_7',
    name: '軌道元帥・蒼穹滅',
    title: '軌道要塞總元帥',
    introLine: '【軌道元帥・蒼穹滅】竟然打上我嘅軌道空域？即刻見識吓旗艦主砲嘅真正威力！',
    accentColor: PALETTE_HEX.AMBER_ORANGE,
    missionId: 7,
    weaknesses: ['firearms', 'lightning'],
    weaknessHint: '蒼穹滅嘅高機動軌道推進翼最怕精準槍械點射同雷電癱瘓火控！',
    weaknessExposedLine: '【軌道元帥・蒼穹滅】火控系統冒煙？！槍械點射加雷電干擾……好毒辣嘅戰術！',
    defeatLine: '【軌道元帥・蒼穹滅】旗艦墜落……但你哋望吓太空深處，暗黑星核神・永夜已經徹底甦醒啦！',
    baseSkillPattern: 'meteor_rain',
    baseSkillName: '軌道紅蓮空襲',
    baseTelegraphWarning: '⚠ 蓄力警告：【軌道紅蓮空襲】！高空軌道砲火鎖定地面！',
    telegraphDurationMs: 1520,
    telegraphCooldownMs: 5400,
    phases: [
      {
        phase: 2,
        hpThresholdRatio: 0.65,
        title: '第二形態・蒼穹突襲陣',
        speedMult: 1.26,
        atkMult: 1.2,
        fireCooldownMult: 0.8,
        skillPattern: 'charge_rush',
        skillName: '超音速軌道俯衝',
        telegraphWarning: '⚠ 危險預警：【超音速軌道俯衝】！元帥旗艦即將極速衝擊！',
        dialogueLine: '【軌道元帥・蒼穹滅】能夠打穿外層護盾算你哋本事！即刻進入高速殲滅模式！',
      },
      {
        phase: 3,
        hpThresholdRatio: 0.3,
        title: '第三形態・墜星總攻',
        speedMult: 1.44,
        atkMult: 1.32,
        fireCooldownMult: 0.7,
        skillPattern: 'laser_sweep',
        skillName: '軌道主砲・蒼穹破',
        telegraphWarning: '🚨 終極預警：【軌道主砲・蒼穹破】！旗艦最大出力光束來襲！',
        dialogueLine: '【軌道元帥・蒼穹滅】就算戰艦燒成火球，我都要喺墜落前轟平你哋個秘密基地！',
      },
    ],
  },
  8: {
    id: 'cmd_enemy_8',
    name: '暗黑星核神・永夜',
    title: '星核帝國永恆主宰',
    introLine: '【暗黑星核神・永夜】渺小嘅地底守望者……用你哋嘅微光，試吓照亮永恆黑夜啦！',
    accentColor: PALETTE_HEX.ROYAL_PURPLE,
    missionId: 8,
    weaknesses: ['fire', 'artillery'],
    weaknessHint: '永夜嘅極寒星核本體畏懼熾熱烈焰與重型火砲嘅持續正面轟擊！',
    weaknessExposedLine: '【暗黑星核神・永夜】呢股炙熱同重砲嘅衝擊……竟然動搖到永恆星核？！渺小嘅人類唔好太囂張！',
    defeatLine: '【暗黑星核神・永夜】唔可能！區區一個地下秘密基地嘅微光……竟然真係撕裂咗永夜？！星核……崩解中……',
    baseSkillPattern: 'gravity_crush',
    baseSkillName: '永夜星核重壓',
    baseTelegraphWarning: '⚠ 蓄力警告：【永夜星核重壓】！星核引力波即將席捲全場！',
    telegraphDurationMs: 1500,
    telegraphCooldownMs: 5200,
    phases: [
      {
        phase: 2,
        hpThresholdRatio: 0.65,
        title: '第二形態・極夜神威',
        speedMult: 1.26,
        atkMult: 1.22,
        fireCooldownMult: 0.8,
        skillPattern: 'spread_barrage',
        skillName: '星核滅世星彈',
        telegraphWarning: '⚠ 危險預警：【星核滅世星彈】！全方位星核彈幕準備齊射！',
        dialogueLine: '【暗黑星核神・永夜】有趣……你哋嘅羈絆比我預計中頑強。咁就見識吓神明認真嘅一擊啦！',
      },
      {
        phase: 3,
        hpThresholdRatio: 0.3,
        title: '第三形態・永恆星核崩壞',
        speedMult: 1.45,
        atkMult: 1.32,
        fireCooldownMult: 0.7,
        skillPattern: 'laser_sweep',
        skillName: '終極・永夜歸零砲',
        telegraphWarning: '🚨 最終預警：【終極・永夜歸零砲】！全線破招窗口開啟，全力反擊！',
        dialogueLine: '【暗黑星核神・永夜】太陽唔會再升起！一切希望、一切基地，全部同我一齊歸於永夜啦！！',
      },
    ],
  },
};

/**
 * 6 大巨大怪獸 Boss AI 檔案（M01–M04 本體＋M05–M06 原創變體 fallback；支援階段轉換、獨特技能、弱點部位與破招）
 */
export const GIANT_MONSTER_BOSS_PROFILES: Readonly<Record<string, BossAIProfile>> = {
  monster_m01: {
    id: 'monster_m01',
    name: '鉗手星人・鉗',
    title: '星際重甲巨獸',
    introLine: '【鉗手星人・鉗】嘎啦啦！！區區地底堡壘，睇我對巨鉗一剪劈開佢！',
    accentColor: PALETTE_HEX.CRIMSON_RED,
    weakPartName: '巨鉗關節',
    weakPartHeightRatio: 0.48,
    signatureSkillSummary: '突進斬擊／破甲刃波',
    missionId: 1,
    weaknesses: ['lightning', 'firearms'],
    weaknessHint: '鉗手星人甲殼導電而且關節位露空，電擊同槍械連射最傷！',
    weaknessExposedLine: '【鉗手星人・鉗】嘎啦啦！！電擊同子彈打穿咗我隻巨鉗關節——好痛呀！',
    defeatLine: '【鉗手星人・鉗】嘎啊……我對無敵巨鉗竟然斷晒……撤、撤返太空船先！',
    baseSkillPattern: 'charge_rush',
    baseSkillName: '雙鉗粉碎突進',
    baseTelegraphWarning: '⚠ 蓄力警告：【雙鉗粉碎突進】！巨獸即將狂奔重斬前線！',
    telegraphDurationMs: 1700,
    telegraphCooldownMs: 6000,
    phases: [
      {
        phase: 2,
        hpThresholdRatio: 0.65,
        title: '第二形態・狂暴剪擊',
        speedMult: 1.24,
        atkMult: 1.18,
        fireCooldownMult: 0.84,
        skillPattern: 'spread_barrage',
        skillName: '星際破甲刃波',
        telegraphWarning: '⚠ 危險預警：【星際破甲刃波】！連發衝擊刃鎖定前排！',
        dialogueLine: '【鉗手星人・鉗】嘎嘎嘎！睇嚟唔認真啲唔得，食我雙鉗超頻狂斬啦！',
      },
      {
        phase: 3,
        hpThresholdRatio: 0.3,
        title: '第三形態・瀕死暴走',
        speedMult: 1.38,
        atkMult: 1.28,
        fireCooldownMult: 0.75,
        skillPattern: 'charge_rush',
        skillName: '絕命巨鉗猛撞',
        telegraphWarning: '🚨 終極預警：【絕命巨鉗猛撞】！弱點或合體必殺可即刻破招！',
        dialogueLine: '【鉗手星人・鉗】唔好睇小外星獵人！拼埋最後一口氣都要拆咗你哋入口！',
      },
    ],
  },
  monster_m02: {
    id: 'monster_m02',
    name: '火山恐龍獸・熔',
    title: '深層火山古龍',
    introLine: '【火山恐龍獸・熔】吼啊啊！！成片地面都要喺我嘅熔岩吐息之下化做焦土！',
    accentColor: PALETTE_HEX.AMBER_ORANGE,
    weakPartName: '背脊熔核',
    weakPartHeightRatio: 0.68,
    signatureSkillSummary: '熔岩火雨／地殼踏擊',
    missionId: 2,
    weaknesses: ['water', 'ice'],
    weaknessHint: '火山恐龍獸體溫極高，水系同冰系攻擊可即時令佢熔岩外殼脆化！',
    weaknessExposedLine: '【火山恐龍獸・熔】吼唔——！冷水同寒冰淋落熔岩背脊，好似成身裂開咁！！',
    defeatLine: '【火山恐龍獸・熔】吼……爐心熄火啦……（巨獸倒臥喺滾滾蒸氣之中）',
    baseSkillPattern: 'meteor_rain',
    baseSkillName: '熔岩火山吐息',
    baseTelegraphWarning: '⚠ 蓄力警告：【熔岩火山吐息】！熾熱火雨即將轟炸地面！',
    telegraphDurationMs: 1750,
    telegraphCooldownMs: 6200,
    phases: [
      {
        phase: 2,
        hpThresholdRatio: 0.65,
        title: '第二形態・赤紅噴發',
        speedMult: 1.2,
        atkMult: 1.2,
        fireCooldownMult: 0.84,
        skillPattern: 'meteor_rain',
        skillName: '赤岩連環落石',
        telegraphWarning: '⚠ 危險預警：【赤岩連環落石】！高空火山彈即將墜落！',
        dialogueLine: '【火山恐龍獸・熔】吼啊啊！！背脊火山口全開，成片戰場變做熔岩海啦！',
      },
      {
        phase: 3,
        hpThresholdRatio: 0.3,
        title: '第三形態・熔核過載',
        speedMult: 1.35,
        atkMult: 1.3,
        fireCooldownMult: 0.75,
        skillPattern: 'gravity_crush',
        skillName: '地殼爆裂踏擊',
        telegraphWarning: '🚨 終極預警：【地殼爆裂踏擊】！巨型地震波即將引爆！',
        dialogueLine: '【火山恐龍獸・熔】轟隆——！就算爆體，都要一腳踏扁你哋座基地！',
      },
    ],
  },
  monster_m03: {
    id: 'monster_m03',
    name: '機械怪獸・械',
    title: '帝國重裝殲滅機獸',
    introLine: '【機械怪獸・械】鎖定秘密基地入口——重裝主砲充能完畢，執行全面殲滅！',
    accentColor: PALETTE_HEX.CYBER_CYAN,
    weakPartName: '胸口動力爐',
    weakPartHeightRatio: 0.52,
    signatureSkillSummary: '毀滅光砲／飛彈齊射',
    missionId: 3,
    weaknesses: ['lightning', 'artillery'],
    weaknessHint: '機械怪獸屬重裝金屬機體，雷電短路同火砲穿甲最克制佢！',
    weaknessExposedLine: '【機械怪獸・械】嗶嗶——警告！電弧同重砲擊穿主裝甲，系統過熱中！',
    defeatLine: '【機械怪獸・械】動力爐停機……裝甲解體……任務……失敗……',
    baseSkillPattern: 'laser_sweep',
    baseSkillName: '重裝毀滅光砲',
    baseTelegraphWarning: '⚠ 蓄力警告：【重裝毀滅光砲】！主砲充能完畢即將橫掃！',
    telegraphDurationMs: 1650,
    telegraphCooldownMs: 5800,
    phases: [
      {
        phase: 2,
        hpThresholdRatio: 0.65,
        title: '第二形態・火力全開',
        speedMult: 1.22,
        atkMult: 1.18,
        fireCooldownMult: 0.82,
        skillPattern: 'spread_barrage',
        skillName: '全彈齊射飛彈網',
        telegraphWarning: '⚠ 危險預警：【全彈齊射飛彈網】！飛彈群即將傾瀉！',
        dialogueLine: '【機械怪獸・械】偵測到高威脅目標——解除安全閥，啟動殲滅砲擊協議！',
      },
      {
        phase: 3,
        hpThresholdRatio: 0.3,
        title: '第三形態・核心暴走砲',
        speedMult: 1.36,
        atkMult: 1.3,
        fireCooldownMult: 0.74,
        skillPattern: 'laser_sweep',
        skillName: '極限超載毀滅束',
        telegraphWarning: '🚨 終極預警：【極限超載毀滅束】！集中弱點火力打斷充能！',
        dialogueLine: '【機械怪獸・械】裝甲剩餘 30%——啟動最終超載砲擊，目標全面清除！',
      },
    ],
  },
  monster_m04: {
    id: 'monster_m04',
    name: '深海甲殼獸・淵',
    title: '萬米深海甲殼巨王',
    introLine: '【深海甲殼獸・淵】嗚吼——！萬米深海嘅怒濤會將你哋座秘密基地徹底沖垮！',
    accentColor: PALETTE_HEX.ROYAL_PURPLE,
    weakPartName: '甲殼裂縫',
    weakPartHeightRatio: 0.58,
    signatureSkillSummary: '高壓水砲／深淵海嘯',
    missionId: 4,
    weaknesses: ['wind', 'lightning'],
    weaknessHint: '深海甲殼獸全身濕潤極度導電，配合疾風切裂甲殼可打出暴擊弱點！',
    weaknessExposedLine: '【深海甲殼獸・淵】嗚咕——！高壓電流沿住海水電勻全身，仲俾狂風斬裂甲殼！',
    defeatLine: '【深海甲殼獸・淵】嗚……深海之王居然會喺陸地翻肚……退返海底先！',
    baseSkillPattern: 'gravity_crush',
    baseSkillName: '深淵高壓水砲',
    baseTelegraphWarning: '⚠ 蓄力警告：【深淵高壓水砲】！巨浪重壓即將衝擊前線！',
    telegraphDurationMs: 1650,
    telegraphCooldownMs: 5800,
    phases: [
      {
        phase: 2,
        hpThresholdRatio: 0.65,
        title: '第二形態・海嘯狂潮',
        speedMult: 1.24,
        atkMult: 1.18,
        fireCooldownMult: 0.82,
        skillPattern: 'spread_barrage',
        skillName: '高壓水刃連射',
        telegraphWarning: '⚠ 危險預警：【高壓水刃連射】！多發水壓彈準備發射！',
        dialogueLine: '【深海甲殼獸・淵】嗚吼！竟然破到我層深海硬殼？試吓萬米水壓嘅滋味啦！',
      },
      {
        phase: 3,
        hpThresholdRatio: 0.3,
        title: '第三形態・深淵怒濤',
        speedMult: 1.4,
        atkMult: 1.3,
        fireCooldownMult: 0.72,
        skillPattern: 'gravity_crush',
        skillName: '滅世深淵海嘯波',
        telegraphWarning: '🚨 終極預警：【滅世深淵海嘯波】！全範圍水壓衝擊倒數中！',
        dialogueLine: '【深海甲殼獸・淵】唔准再行近半步！深淵怒濤，將地面一切沖晒落海！！',
      },
    ],
  },
  monster_m05: {
    id: 'monster_m05',
    name: '震地結晶獸・晶',
    title: '晶脈震波巨獸',
    introLine: '【震地結晶獸・晶】轟隆隆——！全身晶脈共鳴完畢，睇我一腳震碎你哋座地底基地！',
    accentColor: PALETTE_HEX.CYBER_CYAN,
    weakPartName: '背脊晶核',
    weakPartHeightRatio: 0.66,
    signatureSkillSummary: '範圍地裂震波／稜鏡結晶護盾',
    missionId: 4,
    weaknesses: ['artillery', 'fire'],
    weaknessHint: '「晶」嘅結晶外殼最怕重型火砲正面震碎同烈火高溫過載，巨機破甲可打爆佢護盾！',
    weaknessExposedLine: '【震地結晶獸・晶】咔嚓——！重砲同烈火打裂咗我塊背脊晶核？！護盾唔穩定啦！',
    defeatLine: '【震地結晶獸・晶】咔啦……成身結晶龜裂晒……震波爐停擺……',
    baseSkillPattern: 'quake_shockwave',
    baseSkillName: '結晶地裂震波',
    baseTelegraphWarning: '⚠ 蓄力警告：【結晶地裂震波】！範圍地震波即將橫掃全地面！',
    telegraphDurationMs: 1700,
    telegraphCooldownMs: 6000,
    phases: [
      {
        phase: 2,
        hpThresholdRatio: 0.65,
        title: '第二形態・稜鏡晶盾',
        speedMult: 1.18,
        atkMult: 1.18,
        fireCooldownMult: 0.85,
        skillPattern: 'aegis_barrier',
        skillName: '稜鏡結晶護盾',
        telegraphWarning: '⚠ 危險預警：【稜鏡結晶護盾】！巨獸準備張開高強度能量護盾，快破招！',
        dialogueLine: '【震地結晶獸・晶】嗡嗡嗡——晶脈護壁全面展開，睇你哋部巨機點打破我個殼！',
      },
      {
        phase: 3,
        hpThresholdRatio: 0.3,
        title: '第三形態・晶核大震盪',
        speedMult: 1.32,
        atkMult: 1.28,
        fireCooldownMult: 0.76,
        skillPattern: 'quake_shockwave',
        skillName: '終焉晶核大地震',
        telegraphWarning: '🚨 終極預警：【終焉晶核大地震】！雙重範圍震波即將爆發！',
        dialogueLine: '【震地結晶獸・晶】晶核極限共振！成個地面都要喺我腳下裂開！！',
      },
    ],
  },
  monster_m06: {
    id: 'monster_m06',
    name: '噬核母巢獸・巢',
    title: '異界母巢狂暴巨獸',
    introLine: '【噬核母巢獸・巢】嘶嘎嘎——！母巢已經鎖定你哋嘅能源核心，全體幼蟲即刻出籠！',
    accentColor: PALETTE_HEX.ROYAL_PURPLE,
    weakPartName: '腹部孵化囊',
    weakPartHeightRatio: 0.42,
    signatureSkillSummary: '召喚母巢小怪／噬核狂暴',
    missionId: 5,
    weaknesses: ['lightning', 'ice'],
    weaknessHint: '「巢」嘅腹部孵化囊最忌高壓雷電癱瘓神經同極寒冰凍，可阻止佢召喚小怪同狂暴！',
    weaknessExposedLine: '【噬核母巢獸・巢】嘶呀——！雷電同寒氣凍住咗我個孵化囊，班幼蟲出唔到嚟呀！',
    defeatLine: '【噬核母巢獸・巢】嘶……母巢核心崩解……所有幼蟲失控四散……',
    baseSkillPattern: 'summon_swarm',
    baseSkillName: '母巢幼蟲湧出',
    baseTelegraphWarning: '⚠ 蓄力警告：【母巢幼蟲湧出】！母巢即將召喚小怪增援，弱點可打斷！',
    telegraphDurationMs: 1650,
    telegraphCooldownMs: 6200,
    phases: [
      {
        phase: 2,
        hpThresholdRatio: 0.65,
        title: '第二形態・噬核狂暴',
        speedMult: 1.26,
        atkMult: 1.22,
        fireCooldownMult: 0.82,
        skillPattern: 'frenzy_enrage',
        skillName: '噬核狂暴覺醒',
        telegraphWarning: '⚠ 危險預警：【噬核狂暴覺醒】！母巢即將進入狂暴狀態，攻速與傷害暴增！',
        dialogueLine: '【噬核母巢獸・巢】嘶嘎嘎！！竟然傷到我個孵化囊？！吞噬核心進入狂暴模式！',
      },
      {
        phase: 3,
        hpThresholdRatio: 0.3,
        title: '第三形態・深淵母巢總暴走',
        speedMult: 1.4,
        atkMult: 1.32,
        fireCooldownMult: 0.72,
        skillPattern: 'summon_swarm',
        skillName: '母巢狂潮總攻擊',
        telegraphWarning: '🚨 終極預警：【母巢狂潮總攻擊】！大量幼蟲召喚＋狂暴衝擊倒數中！',
        dialogueLine: '【噬核母巢獸・巢】全體幼蟲傾巢而出！！同我一齊撕碎部巨機！！',
      },
    ],
  },
  monster_m07: {
    id: 'monster_m07',
    name: '裂淵獸・淵',
    title: '深海裂縫巨獸',
    introLine: '【裂淵獸・淵】嘶嘎嘎——！母巢已經鎖定你哋嘅能源核心，全體幼蟲即刻出籠！',
    accentColor: PALETTE_HEX.ROYAL_PURPLE,
    weakPartName: '腹部孵化囊',
    weakPartHeightRatio: 0.42,
    signatureSkillSummary: '召喚母巢小怪／噬核狂暴',
    missionId: 2,
    weaknesses: ['lightning', 'ice'],
    weaknessHint: '「巢」嘅腹部孵化囊最忌高壓雷電癱瘓神經同極寒冰凍，可阻止佢召喚小怪同狂暴！',
    weaknessExposedLine: '【裂淵獸・淵】嘶呀——！雷電同寒氣凍住咗我個孵化囊，班幼蟲出唔到嚟呀！',
    defeatLine: '【裂淵獸・淵】嘶……母巢核心崩解……所有幼蟲失控四散……',
    baseSkillPattern: 'summon_swarm',
    baseSkillName: '母巢幼蟲湧出',
    baseTelegraphWarning: '⚠ 蓄力警告：【母巢幼蟲湧出】！母巢即將召喚小怪增援，弱點可打斷！',
    telegraphDurationMs: 1650,
    telegraphCooldownMs: 6200,
    phases: [
      {
        phase: 2,
        hpThresholdRatio: 0.65,
        title: '第二形態・噬核狂暴',
        speedMult: 1.26,
        atkMult: 1.22,
        fireCooldownMult: 0.82,
        skillPattern: 'frenzy_enrage',
        skillName: '噬核狂暴覺醒',
        telegraphWarning: '⚠ 危險預警：【噬核狂暴覺醒】！母巢即將進入狂暴狀態，攻速與傷害暴增！',
        dialogueLine: '【裂淵獸・淵】嘶嘎嘎！！竟然傷到我個孵化囊？！吞噬核心進入狂暴模式！',
      },
      {
        phase: 3,
        hpThresholdRatio: 0.3,
        title: '第三形態・深淵母巢總暴走',
        speedMult: 1.4,
        atkMult: 1.32,
        fireCooldownMult: 0.72,
        skillPattern: 'summon_swarm',
        skillName: '母巢狂潮總攻擊',
        telegraphWarning: '🚨 終極預警：【母巢狂潮總攻擊】！大量幼蟲召喚＋狂暴衝擊倒數中！',
        dialogueLine: '【裂淵獸・淵】全體幼蟲傾巢而出！！同我一齊撕碎部巨機！！',
      },
    ],
  },
};

export function getChapterBossProfile(missionId: number): BossAIProfile {
  return CHAPTER_BOSS_PROFILES[missionId] ?? CHAPTER_BOSS_PROFILES[1]!;
}

export function getMonsterBossProfile(monsterId: string): BossAIProfile | undefined {
  return GIANT_MONSTER_BOSS_PROFILES[monsterId];
}

export function resolveBossProfileByNameOrId(
  id: string,
  name: string,
  missionId: number
): BossAIProfile {
  const byMonster = GIANT_MONSTER_BOSS_PROFILES[id];
  if (byMonster) return byMonster;

  for (const profile of Object.values(GIANT_MONSTER_BOSS_PROFILES)) {
    if (name.includes(profile.name) || profile.name.includes(name)) {
      return profile;
    }
  }

  for (const profile of Object.values(CHAPTER_BOSS_PROFILES)) {
    if (id === profile.id || name.includes(profile.name)) {
      return profile;
    }
  }

  const chapterProfile = getChapterBossProfile(missionId);
  return {
    ...chapterProfile,
    id: id || chapterProfile.id,
    name: name.replace(/\s*\[(中Boss|司令)\]\s*/g, '').trim() || chapterProfile.name,
  };
}
