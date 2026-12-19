/**
 * 原創事件池（設計文件 §10 — T10，8 章戰役故事擴充版）
 * 包含固定日數事件、隨機基地事件、R1／R2 原創英雄與反派加盟劇情、巨大機師事件與第 6–8 章戰役事件。
 * 全部角色均為原創致敬名稱，零授權 IP。
 */

export interface GameEventDefinition {
  id: string;
  title: string;
  description: string;
  fundsDelta?: number;
  foodDelta?: number;
  rebellionDelta?: number;
  recruitsDoctor?: boolean;
  recruitUnitId?: string;
  minMission?: number;
  triggerDay?: number;
  storyHeader?: string;
  storyLines?: string[];
}

export const EVENT_POOL: GameEventDefinition[] = [
  {
    id: 'evt_day3_intel',
    title: '通訊員緊急報料',
    description: '通訊員攔截到敵方補給路線情報，奪取資金 +1,500 萬！',
    fundsDelta: 1500,
    triggerDay: 3,
    storyHeader: '■ 緊急通訊 // 敵軍補給攔截',
    storyLines: [
      '【通訊員・小嵐】司令官，好消息！我啱啱截獲暗黑帝國嘅暗號頻道，鎖定咗佢哋嘅地下輸送車！',
      '【司令・雷歐】即刻派巡邏隊攔截！呢筆 1,500 萬軍費正好用嚟擴建動力室同研究室！',
    ],
  },
  {
    id: 'evt_day5_doctor_join',
    title: '流浪博士前來投靠',
    description: '一位崇拜秘密基地嘅原創教授前來加入，研究力大幅上升（+3 博士單位）！',
    recruitsDoctor: true,
    triggerDay: 5,
    storyHeader: '★ 人員加盟 // 流浪教授報到',
    storyLines: [
      '【林教授】司令官，有位我昔日嘅同門教授專登搵到嚟秘密基地，想免費加盟研究室！',
      '【通訊員・小嵐】研究力一口氣加多 3 個博士單位，高階研發計劃而家快得多啦！',
    ],
  },
  {
    id: 'evt_day7_hospital',
    title: '7 號清晨特別事件',
    description: '地上設施人氣急升，市民熱烈支持，獲得資金 +2,500 萬與糧食 +150t！',
    fundsDelta: 2500,
    foodDelta: 150,
    triggerDay: 7,
    storyHeader: '■ 市民應援 // 秘密基地人氣急升',
    storyLines: [
      '【通訊員・小嵐】今朝地上百貨店同醫療站大排長龍，市民仲自發送咗一批慰問軍糧同資金過嚟！',
      '【作業員・阿強】聽到大家咁撐我哋，成班兄弟挖地都零舍有幹勁！',
    ],
  },
  {
    id: 'evt_harvest',
    title: '地下農作大豐收',
    description: '地底水耕試驗成功，額外收成糧食 +200t，全員士氣提升！',
    foodDelta: 200,
    rebellionDelta: -5,
    storyHeader: '■ 基地日常 // 水耕農場豐收',
    storyLines: [
      '【作業員・阿強】司令官快啲嚟睇！地底水耕試驗田大豐收，今餐全基地加餸有餘！',
      '【通訊員・小嵐】糧食存量 +200t，全員士氣上升，反逆度都順手降咗唔少！',
    ],
  },
  {
    id: 'evt_sponsor',
    title: '神秘贊助人捐款',
    description: '收到匿名贊助人匯款 +1,800 萬元支援基地建設！',
    fundsDelta: 1800,
    storyHeader: '■ 秘密匯款 // 匿名支援者',
    storyLines: [
      '【通訊員・小嵐】基地加密戶口突然收到一筆 1,800 萬匿名匯款，附言寫住「守住呢座城市」。',
      '【司令・雷歐】睇嚟地面仲有唔少有心人喺暗中支持我哋，唔可以辜負大家嘅期望！',
    ],
  },
  {
    id: 'evt_minor_fault',
    title: '地下線路小故障',
    description: '緊急搶修開支 -300 萬元，幸好未影響動力室運作。',
    fundsDelta: -300,
    storyHeader: '▲ 維護警報 // 地下電纜搶修',
    storyLines: [
      '【作業員・阿強】大件事——唔係，小事啫！B2 走廊條高壓電纜跳咗掣，搶修費要 300 萬，好彩動力室冇停！',
    ],
  },
  // R1 原創英雄／反派加盟事件（保留舊 id 與 recruitUnitId 向下相容，名稱全面採用原創致敬角色）
  {
    id: 'evt_r1_espionage_spider',
    title: '諜報線報：蛛影遊俠・結現身',
    description: '諜報網聯絡到街頭英雄【蛛影遊俠・結】，成功招募入隊！',
    recruitUnitId: 'hero_spider_man',
    minMission: 1,
    storyHeader: '★ 英雄加盟 // 蛛影遊俠・結',
    storyLines: [
      '【通訊員・小嵐】諜報頻道接通！街頭傳奇「蛛影遊俠・結」已經沿住通風井滑落秘密基地！',
      '【蛛影遊俠・結】哈囉各位！啱啱喺天台綁低咗幾個帝國偵察兵，我嘅「蛛網・天羅」隨時幫手！',
    ],
  },
  {
    id: 'evt_r1_wolverine',
    title: '地底坑道異動：鋼爪浪人・狼牙加盟',
    description: '深層坑道發現神秘浪人【鋼爪浪人・狼牙】，擊退敵方斥候後加入基地！',
    recruitUnitId: 'hero_h01',
    minMission: 1,
    storyHeader: '★ 英雄加盟 // 鋼爪浪人・狼牙',
    storyLines: [
      '【通訊員・小嵐】下層坑道出現高速斬擊反應——唔係敵人，係傳說中嘅鋼爪浪人・狼牙！',
      '【鋼爪浪人・狼牙】暗黑帝國踩過界就唔該預咗挨斬。有得打硬仗，我留低幫你哋手！',
    ],
  },
  {
    id: 'evt_r1_hulk',
    title: '高能脈衝異動：翠嶽巨人・巖加盟',
    description: '第二關緊急事件：【翠嶽巨人・巖】現身基地外圍並同意並肩作戰！',
    recruitUnitId: 'hero_hulk',
    minMission: 2,
    storyHeader: '★ 英雄加盟 // 翠嶽巨人・巖',
    storyLines: [
      '【通訊員・小嵐】警報！基地大門外錄得地震級衝擊波——係翠嶽巨人・巖一拳打飛咗敵軍先鋒！',
      '【翠嶽巨人・巖】壞人……好吵！我幫你哋守住呢度，邊個敢踩入嚟就食我「大地・崩擊」！',
    ],
  },
  {
    id: 'evt_r1_espionage_goblin',
    title: '地下諜報：滑翔妖人・笑接觸',
    description: '暗影諜報成功招攬【滑翔妖人・笑】攜滑翔翼加入陣營！',
    recruitUnitId: 'villain_green_goblin',
    minMission: 1,
    storyHeader: '▲ 惡方諜報 // 滑翔妖人・笑加盟',
    storyLines: [
      '【通訊員・黑咲】暗影情報網成功接觸空中狂徒「滑翔妖人・笑」，對方願意帶同爆彈滑翔翼參戰！',
      '【滑翔妖人・笑】嘻嘻哈哈！天空炸花嘅表演，由我包辦啦！',
    ],
  },
  {
    id: 'evt_r1_espionage_loki',
    title: '地下諜報：詭計之神・詐現身',
    description: '情報通道迎來【詭計之神・詐】現身，以幻術協助基地行動！',
    recruitUnitId: 'villain_loki',
    minMission: 1,
    storyHeader: '▲ 惡方諜報 // 詭計之神・詐加盟',
    storyLines: [
      '【詭計之神・詐】區區正面強攻太無趣啦，不如睇吓我點用「詭計・幻象」玩殘對面成支軍團？',
      '【通訊員・黑咲】詭計之神・詐已經列入作戰編制，戰術選項大幅增加！',
    ],
  },
  {
    id: 'evt_r1_magneto',
    title: '磁場風暴：磁力霸主・磁降臨',
    description: '第四關重大事件：【磁力霸主・磁】介入戰局並加入基地戰力！',
    recruitUnitId: 'villain_magneto',
    minMission: 4,
    storyHeader: '▲ 強者降臨 // 磁力霸主・磁',
    storyLines: [
      '【通訊員・黑咲】基地外圍金屬兵器全部浮起半空——係磁力霸主・磁親臨戰場！',
      '【磁力霸主・磁】只要對手仲係靠鋼鐵作戰，喺我嘅磁場領域入面就只有臣服一條路！',
    ],
  },
  {
    id: 'evt_r1_thanos',
    title: '星海霸主：紫曜暴君・滅降臨',
    description: '第五關終局事件：【紫曜暴君・滅】踏入戰場，解鎖最強反派戰力！',
    recruitUnitId: 'villain_thanos',
    minMission: 5,
    storyHeader: '▲ 霸主降臨 // 紫曜暴君・滅',
    storyLines: [
      '【紫曜暴君・滅】終焉大帝嗰啲小把戲睇到我眼瞓。由今日起，由我親自改寫戰場秩序！',
      '【通訊員・黑咲】紫曜暴君・滅正式入列，全基地戰力讀數突破警戒線！',
    ],
  },
  // R2 原創英雄加盟事件（第 2–5 章）
  {
    id: 'evt_r2_thunder_join',
    title: '雷雲降臨：雷霆戰神・霆加盟',
    description: '雷光劈開黑雲，【雷霆戰神・霆】攜雷霆神鎚加入秘密基地！',
    recruitUnitId: 'hero_h06',
    minMission: 2,
    storyHeader: '★ R2 英雄加盟 // 雷霆戰神・霆',
    storyLines: [
      '【通訊員・小嵐】上空降下金色落雷！傳說中嘅「雷霆戰神・霆」降落喺地上廣場！',
      '【雷霆戰神・霆】聽聞暗黑帝國欺人太甚？我支雷霆神鎚，今日就為秘密基地而揮！',
    ],
  },
  {
    id: 'evt_r2_mystic_join',
    title: '星門開啟：秘術法師・幻加盟',
    description: '【秘術法師・幻】穿越秘術星門現身，協助基地對抗異界威脅！',
    recruitUnitId: 'hero_h07',
    minMission: 2,
    storyHeader: '★ R2 英雄加盟 // 秘術法師・幻',
    storyLines: [
      '【秘術法師・幻】空間裂縫正在擴大，單靠常規兵器難以應付。我會以秘術星門守護呢座基地。',
      '【林教授】秘術與科學並肩作戰，我哋嘅防線而家真係天衣無縫啦！',
    ],
  },
  {
    id: 'evt_r2_shadow_join',
    title: '暗夜情報：黑豹戰士・影加盟',
    description: '【黑豹戰士・影】帶來敵方防線情報，並加入秘密基地先鋒隊！',
    recruitUnitId: 'hero_h08',
    minMission: 2,
    storyHeader: '★ R2 英雄加盟 // 黑豹戰士・影',
    storyLines: [
      '【黑豹戰士・影】暗黑帝國嘅潛入路線我已經查清。我同我嘅振金影爪，正式聽候調遣。',
      '【疾風遊俠・隼】歡迎加入！有你一齊打夜戰，敵人休想偷襲得手！',
    ],
  },
  {
    id: 'evt_r2_starlight_join',
    title: '星際極光：星輝戰姬・耀加盟',
    description: '【星輝戰姬・耀】突破雷雲封鎖降臨基地，大幅強化制空火力！',
    recruitUnitId: 'hero_h09',
    minMission: 3,
    storyHeader: '★ R2 英雄加盟 // 星輝戰姬・耀',
    storyLines: [
      '【通訊員・小嵐】高空雷達出現高速光點——係星輝戰姬・耀突破敵軍防空網飛返嚟支援！',
      '【星輝戰姬・耀】無論係雷穹艦隊定軌道要塞，只要敢擋喺前面，我一發星輝極光砲轟穿佢！',
    ],
  },
  {
    id: 'evt_r2_crimson_join',
    title: '地脈共鳴：緋紅魔女・緋加盟',
    description: '【緋紅魔女・緋】受地脈波動感召而至，以緋紅混沌波助陣！',
    recruitUnitId: 'hero_h10',
    minMission: 3,
    storyHeader: '★ R2 英雄加盟 // 緋紅魔女・緋',
    storyLines: [
      '【緋紅魔女・緋】我感受到地底深處傳嚟嘅危機訊號。唔使擔心，我嘅混沌之力會替大家清場。',
      '【通訊員・小嵐】緋紅魔女・緋編入小隊！我方高爆發必殺火力再上層樓！',
    ],
  },
  // 巨大機器人機師故事事件與第 6–8 章戰役特別事件
  {
    id: 'evt_giant_pilot_briefing',
    title: '格納庫整備日誌：機師・鐵雄誓師',
    description: '機師・鐵雄完成巨大兵器同步校準，全基地士氣大振（反逆 -6%）！',
    rebellionDelta: -6,
    minMission: 1,
    storyHeader: '★ 巨大機師通訊 // 鐵雄整備報告',
    storyLines: [
      '【機師・鐵雄】格納庫油壓系統同火箭飛拳全部校準完畢！下次巨獸再敢埋嚟，睇我一拳轟返佢上天！',
      '【通訊員・小嵐】全體整備班士氣高漲，反逆度下降 6%！',
    ],
  },
  {
    id: 'evt_giant_sentai_sync',
    title: '五色合體同步演習成功',
    description: '五色護衛陣完成合體機同步演習，士氣大升並獲市民贊助 +1,200 萬！',
    fundsDelta: 1200,
    rebellionDelta: -8,
    minMission: 3,
    storyHeader: '★ 巨大機師通訊 // 五色合體同步 100%',
    storyLines: [
      '【蒼穹騎士・零】五機合體同步測試——0.02 秒內完美合體！',
      '【赤炎拳師・烈】地上班市民見到我哋試機仲歡呼到拆天，贊助費又多咗 1,200 萬！',
    ],
  },
  {
    id: 'evt_ch6_stargate_supply',
    title: '深淵星門前線補給打通',
    description: '地底運輸隊成功繞過重力封鎖線，運抵資金 +3,500 萬與糧食 +180t！',
    fundsDelta: 3500,
    foodDelta: 180,
    minMission: 6,
    storyHeader: '■ 第六章戰線 // 星門補給線開通',
    storyLines: [
      '【通訊員・小嵐】好消息！作業班靠瞬移電梯同密道繞過咗重力暴君嘅封鎖，大批軍費同糧食運到啦！',
      '【司令・雷歐】趁物資充足，即刻強化格納庫同砲台，準備總攻星門督軍・虛空！',
    ],
  },
  {
    id: 'evt_ch7_orbital_airdrop',
    title: '軌道護航支援：光輝號空投物資',
    description: '艦長・凱琳駕駛星穹戰艦突破防空網空投支援，資金 +4,500 萬、反逆 -8%！',
    fundsDelta: 4500,
    rebellionDelta: -8,
    minMission: 7,
    storyHeader: '★ 第七章戰線 // 凱琳艦長高空支援',
    storyLines: [
      '【艦長・凱琳】光輝號已穿過軌道要塞火網，補給艙準時空投到基地地上廣場！',
      '【光之守護者・明光】高空護航交畀我，地上各位放心反擊！',
    ],
  },
  {
    id: 'evt_ch8_final_rally',
    title: '秘密基地之光：全城應援總動員',
    description: '全城燈火為秘密基地點亮！獲得資金 +6,000 萬、糧食 +250t，全員反逆 -12%！',
    fundsDelta: 6000,
    foodDelta: 250,
    rebellionDelta: -12,
    minMission: 8,
    storyHeader: '★ 第八章最終誓師 // 全城燈火齊明',
    storyLines: [
      '【通訊員・小嵐】司令官，你睇監控畫面——即使頭頂係永夜黑雲，成座城市嘅市民都開晒燈為我哋打氣！',
      '【司令・雷歐】收齊市民嘅心意同補給！全基地士氣達到頂點，準備向暗黑星核神・永夜發動最後總攻！',
    ],
  },
];

export function findEventStoryByMessage(message: string): GameEventDefinition | undefined {
  if (!message) return undefined;
  return EVENT_POOL.find(
    (evt) =>
      evt.storyLines !== undefined &&
      evt.storyLines.length > 0 &&
      message.includes(evt.title)
  );
}

// ============================================================================
// 難度系統設定（輕鬆／正常／地獄）
// ============================================================================

export type DifficultyId = 'easy' | 'normal' | 'hell';

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  description: string;
  enemyHpMult: number;
  enemyAtkMult: number;
  enemySpeedMult: number;
  enemyFireCooldownMult: number;
  breachDelayMult: number;
  extraEnemyCount: number;
  rewardMult: number;
  eventThreatMult: number;
}

export const DIFFICULTY_STORAGE_KEY = 'secret_base_difficulty_v1';

export const DIFFICULTY_ORDER: readonly DifficultyId[] = ['easy', 'normal', 'hell'];

export const DIFFICULTY_CONFIGS: Readonly<Record<DifficultyId, DifficultyConfig>> = {
  easy: {
    id: 'easy',
    label: '輕鬆',
    description: '敵軍較弱、攻勢較緩，適合輕鬆建設基地（獎勵 ×0.85）',
    enemyHpMult: 0.78,
    enemyAtkMult: 0.78,
    enemySpeedMult: 0.9,
    enemyFireCooldownMult: 1.22,
    breachDelayMult: 1.35,
    extraEnemyCount: 0,
    rewardMult: 0.85,
    eventThreatMult: 0.75,
  },
  normal: {
    id: 'normal',
    label: '正常',
    description: '標準正邪攻防節奏與預設平衡數值（獎勵 ×1.0）',
    enemyHpMult: 1,
    enemyAtkMult: 1,
    enemySpeedMult: 1,
    enemyFireCooldownMult: 1,
    breachDelayMult: 1,
    extraEnemyCount: 0,
    rewardMult: 1,
    eventThreatMult: 1,
  },
  hell: {
    id: 'hell',
    label: '地獄',
    description: '敵軍精銳增援、攻勢猛烈，高風險高回報（獎勵 ×1.55）',
    enemyHpMult: 1.38,
    enemyAtkMult: 1.32,
    enemySpeedMult: 1.15,
    enemyFireCooldownMult: 0.82,
    breachDelayMult: 0.72,
    extraEnemyCount: 1,
    rewardMult: 1.55,
    eventThreatMult: 1.3,
  },
};

export function isDifficultyId(val: unknown): val is DifficultyId {
  return val === 'easy' || val === 'normal' || val === 'hell';
}

export function getDifficultyConfig(id: DifficultyId): DifficultyConfig {
  return DIFFICULTY_CONFIGS[id] ?? DIFFICULTY_CONFIGS.normal;
}

// ============================================================================
// 動態隨機事件系統（怪獸襲城／間諜潛入／隕石／媒體採訪／人員士氣）
// ============================================================================

export type DynamicEventCategory =
  | 'kaiju_attack'
  | 'spy_infiltration'
  | 'meteor_strike'
  | 'media_interview'
  | 'staff_morale';

export type DynamicEventSeverity = 'info' | 'warning' | 'crisis';

export type DynamicEventSfx =
  | 'click'
  | 'victory'
  | 'alert'
  | 'explosion'
  | 'treasure'
  | 'alarm'
  | 'special';

export interface DynamicEventEffect {
  fundsDelta?: number;
  foodDelta?: number;
  ammoDelta?: number;
  goodsDelta?: number;
  rebellionDelta?: number;
  researchHoursDelta?: number;
  roomDamage?: number;
  nextWaveHpMult?: number;
  nextWaveAtkMult?: number;
  sabotageDelta?: number;
  launchSurfaceWave?: boolean;
}

export interface DynamicEventChoice {
  id: string;
  label: string;
  hint: string;
  outcomeText: string;
  sfx?: DynamicEventSfx;
  effect: DynamicEventEffect;
}

export interface DynamicEventDefinition {
  id: string;
  category: DynamicEventCategory;
  severity: DynamicEventSeverity;
  header: string;
  title: string;
  description: string;
  minDay: number;
  minMission?: number;
  choices: readonly [DynamicEventChoice, DynamicEventChoice, ...DynamicEventChoice[]];
}

export interface DynamicEventPromptPayload {
  eventId: string;
  category: DynamicEventCategory;
  severity: DynamicEventSeverity;
  header: string;
  title: string;
  description: string;
  choices: Array<{
    id: string;
    label: string;
    hint: string;
  }>;
}

export const DYNAMIC_EVENT_POOL: readonly DynamicEventDefinition[] = [
  // 1. 怪獸襲城（市中心緊急警報）
  {
    id: 'dyn_kaiju_city_attack',
    category: 'kaiju_attack',
    severity: 'crisis',
    header: '▲ EMERGENCY // 怪獸襲城警報',
    title: '巨大怪獸襲擊市中心',
    description:
      '緊急通報！維港沿岸突然冒出不明巨大怪獸，正肆虐商業區，全城防空警報大作！敵方勢力似乎趁亂調動前線部隊。',
    minDay: 2,
    choices: [
      {
        id: 'intercept',
        label: '派隊緊急出擊牽制怪獸',
        hint: '耗費資金與糧食，但削弱下波敵軍並大幅提振士氣',
        outcomeText: '我方先鋒成功擊退怪獸並重創敵方外圍部隊，市民歡呼致敬！',
        sfx: 'special',
        effect: {
          fundsDelta: -400,
          foodDelta: -40,
          rebellionDelta: -10,
          nextWaveHpMult: 0.85,
        },
      },
      {
        id: 'cover_evac',
        label: '遠程火力掩護市民疏散',
        hint: '支出防衛資金，收集怪獸生體數據加速研究並穩住士氣',
        outcomeText: '掩護疏散大成功！研究團隊順勢採集到珍貴怪獸能量樣本。',
        sfx: 'victory',
        effect: {
          fundsDelta: -550,
          rebellionDelta: -6,
          researchHoursDelta: 4,
        },
      },
      {
        id: 'lockdown',
        label: '緊閉裝甲閘門按兵不動',
        hint: '保住現金，但震波損毀設施且下波敵軍士氣高漲',
        outcomeText: '基地保持靜默避過主衝擊，但外圍設施受震受損、敵勢更盛！',
        sfx: 'alert',
        effect: {
          roomDamage: 25,
          rebellionDelta: 8,
          nextWaveHpMult: 1.15,
          nextWaveAtkMult: 1.1,
        },
      },
    ],
  },
  // 2. 怪獸襲城（地底巨獸震盪）
  {
    id: 'dyn_kaiju_suburb_tremor',
    category: 'kaiju_attack',
    severity: 'crisis',
    header: '▲ KAIJU ALERT // 地底震波警報',
    title: '地底怪獸逼近外圍隧道',
    description:
      '地震儀狂響！一頭潛伏地層嘅巨獸沿住廢棄隧道逼近基地外圍，岩層碎石不斷落下，必須即刻應對！',
    minDay: 4,
    choices: [
      {
        id: 'seismic_charge',
        label: '引爆阻截炸藥迫退巨獸',
        hint: '耗資爆破，回收高能結晶加速研究兼削弱下波敵軍',
        outcomeText: '阻截彈精準引爆迫退巨獸，仲喺碎石堆搵到高能礦晶！',
        sfx: 'explosion',
        effect: {
          fundsDelta: -500,
          researchHoursDelta: 6,
          nextWaveHpMult: 0.9,
        },
      },
      {
        id: 'direct_sortie',
        label: '主動開閘・即時迎擊怪獸先鋒',
        hint: '即時觸發地面防衛戰，獲得戰備津貼並提振士氣',
        outcomeText: '全體戰鬥員熱血沸騰，立即出動迎戰來襲怪獸部隊！',
        sfx: 'alarm',
        effect: {
          fundsDelta: 450,
          rebellionDelta: -8,
          launchSurfaceWave: true,
        },
      },
    ],
  },
  // 3. 間諜潛入（秘密通道滲透）
  {
    id: 'dyn_spy_infiltration',
    category: 'spy_infiltration',
    severity: 'crisis',
    header: '▲ SECURITY BREACH // 間諜潛入警報',
    title: '敵方間諜潛入後勤通道',
    description:
      '保安雷達攔截到不明加密訊號！敵方間諜疑似喬裝成維修員潛入地下樓層，企圖竊取機密藍圖並安放炸藥！',
    minDay: 2,
    choices: [
      {
        id: 'lockdown_sweep',
        label: '全基地封鎖搜捕',
        hint: '花費資金並短暫影響研究，生擒間諜並削弱下波敵軍火力',
        outcomeText: '保安小隊極速收網生擒間諜，並從佢身上起出敵方突擊佈防圖！',
        sfx: 'victory',
        effect: {
          fundsDelta: -420,
          researchHoursDelta: -3,
          rebellionDelta: -5,
          nextWaveAtkMult: 0.88,
        },
      },
      {
        id: 'false_intel',
        label: '將計就計・植入假情報',
        hint: '削弱敵方主基地與下波敵軍，但間諜撤退時會破壞設施',
        outcomeText: '間諜中計帶走假座標，但逃走時引爆微型炸彈震損咗一間設施！',
        sfx: 'explosion',
        effect: {
          roomDamage: 35,
          nextWaveHpMult: 0.88,
          sabotageDelta: 1,
        },
      },
      {
        id: 'stay_normal',
        label: '維持運作、暗中戒備',
        hint: '不影響研究排程，但資金被盜兼軍心微動',
        outcomeText: '間諜趁亂盜走一筆秘密經費逃之夭夭，後勤人員人心惶惶。',
        sfx: 'alert',
        effect: {
          fundsDelta: -650,
          rebellionDelta: 6,
        },
      },
    ],
  },
  // 4. 間諜潛入（設計圖竊密反追蹤）
  {
    id: 'dyn_spy_blueprint_leak',
    category: 'spy_infiltration',
    severity: 'warning',
    header: '▲ INTEL ALERT // 機密外洩危機',
    title: '深夜兵器設計圖竊密疑雲',
    description:
      '情報室偵測到有人喺深夜嘗試複製秘密兵器檔案！電梯井道仍留有陌生足跡，好可能係敵方商業間諜所為。',
    minDay: 5,
    choices: [
      {
        id: 'counter_trace',
        label: '啟動反追蹤・截獲敵方黑金',
        hint: '先投入反情報經費，順藤摸瓜大賺敵方資金並加速研究',
        outcomeText: '反追蹤大獲全勝！不但鎖死內線，仲反向截獲敵方秘密匯款！',
        sfx: 'treasure',
        effect: {
          fundsDelta: 700,
          researchHoursDelta: 4,
          rebellionDelta: -4,
        },
      },
      {
        id: 'purge_copies',
        label: '即刻銷毀副本並重置密鑰',
        hint: '保住機密安全，代價係少量研究延誤與士氣微降',
        outcomeText: '所有外洩風險即時清除，但系統重置令研究進度稍為受阻。',
        sfx: 'click',
        effect: {
          researchHoursDelta: -4,
          rebellionDelta: 4,
        },
      },
    ],
  },
  // 5. 隕石墜落
  {
    id: 'dyn_meteor_strike',
    category: 'meteor_strike',
    severity: 'crisis',
    header: '▲ SPACE HAZARD // 赤紅隕石墜落',
    title: '高能隕石直撲基地山谷',
    description:
      '天文台急報！一顆夾帶未知宇宙礦物嘅赤紅隕石劃破夜空，正向秘密基地上方山谷高速墜落，預計數分鐘後撞擊！',
    minDay: 3,
    choices: [
      {
        id: 'air_intercept',
        label: '全功率啟動防空網高空攔截',
        hint: '支出彈藥與防衛費，零損傷並回收隕石碎片大幅加速研究',
        outcomeText: '防空網成功喺半空擊碎隕石，科研組回收稀有星塵令研究突飛猛進！',
        sfx: 'special',
        effect: {
          fundsDelta: -300,
          ammoDelta: -10,
          researchHoursDelta: 8,
        },
      },
      {
        id: 'mine_impact',
        label: '冒險放行並搶先開採星核礦',
        hint: '地下設施受震損毀且耗損糧食，但可賣出天價宇宙礦石',
        outcomeText: '撞擊震裂咗地下設施，但團隊搶先挖出稀世星核礦石，大發橫財！',
        sfx: 'explosion',
        effect: {
          fundsDelta: 1500,
          foodDelta: -40,
          roomDamage: 45,
        },
      },
      {
        id: 'deep_shelter',
        label: '全員撤入深層掩體避難',
        hint: '確保全員零傷亡並提升士氣，但需付修繕費與輕微設施受損',
        outcomeText: '人員安然無恙、對司令指揮充滿信心，僅外圍設施受震待修。',
        sfx: 'alert',
        effect: {
          fundsDelta: -250,
          roomDamage: 28,
          rebellionDelta: -6,
        },
      },
    ],
  },
  // 6. 媒體採訪
  {
    id: 'dyn_media_interview',
    category: 'media_interview',
    severity: 'info',
    header: '■ MEDIA COMMS // 電視台突擊採訪',
    title: '新聞台直擊地上偽裝設施',
    description:
      '電視台採訪車突然駛到地上設施門外，記者舉咪追問「神秘巨大機械人同地下秘密基地嘅內幕」，直播鏡頭已經對準門口！',
    minDay: 2,
    choices: [
      {
        id: 'pr_charm',
        label: '大方受訪・大打公關宣傳牌',
        hint: '吸粉大賺贊助資金兼提振士氣，但敵方會摸清動向強化下波',
        outcomeText: '專訪播出後全城熱話！贊助商紛紛落注，不過敵軍亦加強咗戒備。',
        sfx: 'treasure',
        effect: {
          fundsDelta: 1050,
          rebellionDelta: -8,
          nextWaveHpMult: 1.12,
        },
      },
      {
        id: 'gift_smooth',
        label: '派發限定紀念品低調打圓場',
        hint: '少量公關費，額外收穫周邊商品並溫和提升士氣',
        outcomeText: '記者收下紀念品滿意離開，基地秘密絲毫未洩，大家鬆咗一口氣。',
        sfx: 'click',
        effect: {
          fundsDelta: -180,
          goodsDelta: 15,
          rebellionDelta: -4,
        },
      },
      {
        id: 'jam_signal',
        label: '強硬驅離並干擾直播訊號',
        hint: '徹底封鎖情報削弱下波敵軍火力，但輿論微詞令士氣微降',
        outcomeText: '訊號即時切斷，敵方完全無從入手，但基地內部覺得手法太強硬。',
        sfx: 'alert',
        effect: {
          rebellionDelta: 6,
          nextWaveAtkMult: 0.9,
        },
      },
    ],
  },
  // 7. 人員士氣：慶功宴
  {
    id: 'dyn_morale_banquet',
    category: 'staff_morale',
    severity: 'info',
    header: '■ STAFF MORALE // 基地慶功宴提案',
    title: '全員提議舉辦秘密基地慶功宴',
    description:
      '連日苦戰兼趕工之後，作業員、博士同英雄小隊都想喺食堂搞返場熱鬧嘅「秘密基地慶功宴」，慰勞大家嘅辛勞！',
    minDay: 3,
    choices: [
      {
        id: 'grand_feast',
        label: '豪氣包場・任飲任食！',
        hint: '支出資金與糧食，大幅降低反逆度並激發研究靈感',
        outcomeText: '全場氣氛爆棚！博士飲到興起仲即席畫出新改良草圖，士氣滿分！',
        sfx: 'victory',
        effect: {
          fundsDelta: -480,
          foodDelta: -75,
          rebellionDelta: -18,
          researchHoursDelta: 5,
        },
      },
      {
        id: 'tea_party',
        label: '準備精緻茶點簡單慰勞',
        hint: '低成本穩步安撫士氣',
        outcomeText: '一杯熱奶茶配菠蘿油已經好醒神，大家笑住返去繼續開工。',
        sfx: 'click',
        effect: {
          fundsDelta: -180,
          foodDelta: -25,
          rebellionDelta: -8,
        },
      },
      {
        id: 'postpone',
        label: '戰況緊迫，押後慶功',
        hint: '省下資源，但人員失望令反逆度上升',
        outcomeText: '大家雖然口頭遵命，但食堂氣氛明顯冷清咗唔少。',
        sfx: 'alert',
        effect: {
          rebellionDelta: 10,
        },
      },
    ],
  },
  // 8. 人員士氣：罷工威脅
  {
    id: 'dyn_morale_strike_threat',
    category: 'staff_morale',
    severity: 'warning',
    header: '▲ STAFF MORALE // 罷工威脅通牒',
    title: '後勤與研究部聯署罷工威脅',
    description:
      '地下工場同研究室傳出強烈怨言！作業員同博士代表遞交聯署信，抗議加班過度同伙食單調，揚言唔改善就即刻罷工！',
    minDay: 3,
    choices: [
      {
        id: 'bonus_raise',
        label: '加發緊急津貼兼升級伙食',
        hint: '投入較高資金與少量糧食，徹底平息風波並加速研究',
        outcomeText: '津貼即時到帳兼加餸，全員怨氣一掃而空，工作效率大升！',
        sfx: 'victory',
        effect: {
          fundsDelta: -620,
          foodDelta: -30,
          rebellionDelta: -16,
          researchHoursDelta: 3,
        },
      },
      {
        id: 'negotiate',
        label: '司令落區談心兼派慰問金',
        hint: '中等開支，溫和降低反逆度',
        outcomeText: '司令誠懇聆聽訴求並微調更表，工會代表答應暫緩罷工。',
        sfx: 'click',
        effect: {
          fundsDelta: -240,
          rebellionDelta: -7,
        },
      },
      {
        id: 'crackdown',
        label: '強硬下令即刻復工',
        hint: '不花分文，但反逆度飆升且研究進度遭消極怠工拖慢',
        outcomeText: '強硬壓制引發反彈，大家陽奉陰違，研究同生產明顯慢咗落嚟！',
        sfx: 'alert',
        effect: {
          rebellionDelta: 16,
          researchHoursDelta: -5,
        },
      },
    ],
  },
  // 9. 人員士氣：英雄戀愛傳聞
  {
    id: 'dyn_morale_romance_rumor',
    category: 'staff_morale',
    severity: 'info',
    header: '■ BASE GOSSIP // 英雄戀愛傳聞',
    title: '主力英雄深夜觀星戀愛傳聞',
    description:
      '茶水間瘋傳大八卦！有主力英雄同通訊員深夜一齊喺地下觀景廊睇星，戀愛傳聞一夜之間傳遍成個秘密基地！',
    minDay: 2,
    choices: [
      {
        id: 'bless_couple',
        label: '大方祝福・全基地派甜品',
        hint: '少量開支，換來溫馨氣氛與大幅士氣提升',
        outcomeText: '全基地齊聲起哄祝福，士氣意外咁高昂，連加班都零怨言！',
        sfx: 'victory',
        effect: {
          fundsDelta: -150,
          rebellionDelta: -12,
        },
      },
      {
        id: 'merch_cp',
        label: '借勢推出「英雄 CP」限定周邊',
        hint: '大賺一筆資金與商品庫存，但當事人有啲尷尬微升反逆',
        outcomeText: '限定應援精品一上架即刻掃光，財源滾滾，兩位主角面都紅晒！',
        sfx: 'treasure',
        effect: {
          fundsDelta: 920,
          goodsDelta: 20,
          rebellionDelta: 3,
        },
      },
      {
        id: 'strict_ban',
        label: '下令嚴禁基地內辦公室戀情',
        hint: '紀律收緊令下波應戰更專注，但大家覺得司令太古板',
        outcomeText: '軍紀即時收緊、戰備更專注，不過茶水間人人私底下話司令冇人情味。',
        sfx: 'click',
        effect: {
          rebellionDelta: 9,
          nextWaveAtkMult: 0.94,
        },
      },
    ],
  },
];

export interface PickDynamicEventParams {
  missionId: number;
  day: number;
  lastEventId: string | null;
  lastCategory: DynamicEventCategory | null;
  rng: () => number;
}

/**
 * 從動態隨機事件池中挑選事件：
 * - 依關卡／日數篩選
 * - 避免連續兩次出現同一事件，並優先避開剛出現過嘅同類別事件
 */
export function pickDynamicEvent(
  params: PickDynamicEventParams
): DynamicEventDefinition | null {
  const { missionId, day, lastEventId, lastCategory, rng } = params;
  const eligible = DYNAMIC_EVENT_POOL.filter(
    (e) => e.minDay <= day && (e.minMission ?? 1) <= missionId
  );
  if (eligible.length === 0) return null;

  const noSameId = eligible.filter((e) => e.id !== lastEventId);
  const noSameCategory = noSameId.filter((e) => e.category !== lastCategory);
  const pool =
    noSameCategory.length > 0
      ? noSameCategory
      : noSameId.length > 0
        ? noSameId
        : eligible;

  const idx = Math.floor(rng() * pool.length);
  return pool[idx] ?? pool[0] ?? null;
}

/**
 * 依關卡、日數與難度動態縮放事件效果數值
 */
export function scaleDynamicEffect(
  effect: DynamicEventEffect,
  missionId: number,
  day: number,
  difficulty: DifficultyId
): DynamicEventEffect {
  const diff = getDifficultyConfig(difficulty);
  const progressScale = 1 + (missionId - 1) * 0.25 + Math.min(0.6, Math.max(0, day - 2) * 0.04);

  const scaled: DynamicEventEffect = {};
  if (effect.fundsDelta !== undefined) {
    const mult = effect.fundsDelta >= 0 ? diff.rewardMult : diff.eventThreatMult;
    scaled.fundsDelta = Math.round((effect.fundsDelta * progressScale * mult) / 10) * 10;
  }
  if (effect.foodDelta !== undefined) {
    const mult = effect.foodDelta >= 0 ? diff.rewardMult : diff.eventThreatMult;
    scaled.foodDelta = Math.round(effect.foodDelta * (1 + (missionId - 1) * 0.15) * mult);
  }
  if (effect.ammoDelta !== undefined) {
    scaled.ammoDelta = effect.ammoDelta;
  }
  if (effect.goodsDelta !== undefined) {
    scaled.goodsDelta = Math.round(effect.goodsDelta * diff.rewardMult);
  }
  if (effect.rebellionDelta !== undefined) {
    const mult = effect.rebellionDelta > 0 ? diff.eventThreatMult : 1;
    scaled.rebellionDelta = Math.round(effect.rebellionDelta * mult);
  }
  if (effect.researchHoursDelta !== undefined) {
    scaled.researchHoursDelta = effect.researchHoursDelta;
  }
  if (effect.roomDamage !== undefined) {
    scaled.roomDamage = Math.max(
      15,
      Math.round(effect.roomDamage * (1 + (missionId - 1) * 0.15) * diff.eventThreatMult)
    );
  }
  if (effect.nextWaveHpMult !== undefined) {
    scaled.nextWaveHpMult = effect.nextWaveHpMult;
  }
  if (effect.nextWaveAtkMult !== undefined) {
    scaled.nextWaveAtkMult = effect.nextWaveAtkMult;
  }
  if (effect.sabotageDelta !== undefined) {
    scaled.sabotageDelta = effect.sabotageDelta;
  }
  if (effect.launchSurfaceWave !== undefined) {
    scaled.launchSurfaceWave = effect.launchSurfaceWave;
  }
  return scaled;
}

/**
 * 產生精簡嘅繁體中文效果摘要，顯示於事件按鈕提示與 HUD 記錄
 */
export function formatDynamicEffectSummary(effect: DynamicEventEffect): string {
  const parts: string[] = [];
  if (effect.fundsDelta) {
    const sign = effect.fundsDelta > 0 ? '+' : '';
    parts.push(`資金${sign}${effect.fundsDelta.toLocaleString()}萬`);
  }
  if (effect.foodDelta) {
    const sign = effect.foodDelta > 0 ? '+' : '';
    parts.push(`糧食${sign}${effect.foodDelta}t`);
  }
  if (effect.ammoDelta) {
    const sign = effect.ammoDelta > 0 ? '+' : '';
    parts.push(`彈藥${sign}${effect.ammoDelta}`);
  }
  if (effect.goodsDelta) {
    const sign = effect.goodsDelta > 0 ? '+' : '';
    parts.push(`商品${sign}${effect.goodsDelta}`);
  }
  if (effect.rebellionDelta) {
    const sign = effect.rebellionDelta > 0 ? '+' : '';
    parts.push(`反逆${sign}${effect.rebellionDelta}%`);
  }
  if (effect.researchHoursDelta) {
    parts.push(
      effect.researchHoursDelta > 0
        ? `研究加速+${effect.researchHoursDelta}h`
        : `研究延誤${effect.researchHoursDelta}h`
    );
  }
  if (effect.roomDamage) {
    parts.push(`設施受損-${effect.roomDamage}HP`);
  }
  if (effect.nextWaveHpMult && effect.nextWaveHpMult !== 1) {
    const pct = Math.round((effect.nextWaveHpMult - 1) * 100);
    parts.push(`下波敵軍HP${pct > 0 ? `+${pct}` : pct}%`);
  }
  if (effect.nextWaveAtkMult && effect.nextWaveAtkMult !== 1) {
    const pct = Math.round((effect.nextWaveAtkMult - 1) * 100);
    parts.push(`下波敵軍攻${pct > 0 ? `+${pct}` : pct}%`);
  }
  if (effect.sabotageDelta) {
    parts.push(`敵基地弱化+${effect.sabotageDelta}`);
  }
  if (effect.launchSurfaceWave) {
    parts.push('即時開戰');
  }
  return parts.join('｜');
}
