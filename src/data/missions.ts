/**
 * 5 關關卡數據表（設計文件 §11）
 * 全部敵方司令與中Boss 均為原創角色，等級與解鎖節奏依設計文件 §11。
 */

export interface MidBossSpec {
  id: string;
  name: string;
  level: number;
  maxHp: number;
  atk: number;
  def: number;
  special: number;
  raidsBeforeDeploy: number;
}

export interface ChapterStoryBriefing {
  chapterTitle: string;
  missionIntroLines: string[];
  waveLines: string[];
  bossEscalationLines: string[];
}

export interface MissionConfig {
  id: number;
  title: string;
  briefing: string;
  story: ChapterStoryBriefing;
  seed: number;
  mapWidth: number;
  mapHeight: number;
  startingFunds: number;
  startingFood: number;
  enemyCommanderName: string;
  enemyCommanderLevel: number;
  enemyCommanderHp: number;
  enemyCommanderAtk: number;
  enemyCommanderDef: number;
  enemyCommanderSpecial: number;
  midBosses: MidBossSpec[];
  unlocks: string[];
}

export const MISSIONS: MissionConfig[] = [
  {
    id: 1,
    title: '第一關：地下起點',
    briefing: '建立地下秘密基地，擊退中Boss 來襲並攻陷敵方前線據點！',
    story: {
      chapterTitle: '第一章・地下堡壘覺醒',
      missionIntroLines: [
        '【第一章・地下堡壘覺醒】司令官！暗黑帝國先鋒已鎖定我方秘密基地座標，地底防線正式啟動！',
        '黑曜司令率領改造兵團步步逼近，請火速開挖地下室、建立動力與砲台網！',
        '英雄小隊與試作型巨大守護機已就位——守住秘密基地，反擊嘅號角由今日吹響！',
      ],
      waveLines: [
        '雷達捕捉到暗黑帝國先遣突擊隊！地面砲台已上膛，英雄小隊由中央入口出擊！',
        '絕唔可以俾敵軍突破秘密入口！全員迎擊，展示正義基地嘅真正實力！',
      ],
      bossEscalationLines: [
        '高能量反應接近中！暗黑帝國投入巨大怪獸兵器，規模遠超常規部隊！',
        '格納庫發射井全開！巨大守護機升空出擊，正面迎戰巨獸威脅！',
      ],
    },
    seed: 20261204,
    mapWidth: 24,
    mapHeight: 24,
    startingFunds: 12000,
    startingFood: 500,
    enemyCommanderName: '暗影司令・黑曜',
    enemyCommanderLevel: 17,
    enemyCommanderHp: 190,
    enemyCommanderAtk: 46,
    enemyCommanderDef: 24,
    enemyCommanderSpecial: 68,
    midBosses: [
      {
        id: 'mb_1_1',
        name: '黑鋼先鋒・鐵牙',
        level: 10,
        maxHp: 130,
        atk: 34,
        def: 16,
        special: 50,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_1_2',
        name: '緋刃刺客・影月',
        level: 14,
        maxHp: 170,
        atk: 45,
        def: 22,
        special: 66,
        raidsBeforeDeploy: 1,
      },
    ],
    unlocks: ['基礎 6 種房間', '基礎單位', '第一關事件池'],
  },
  {
    id: 2,
    title: '第二關：地下暗湧',
    briefing: '敵方主力增援登場，靈活運用屬性相剋與組合技突破防線。',
    story: {
      chapterTitle: '第二章・赤潮暗湧',
      missionIntroLines: [
        '【第二章・赤潮暗湧】前線捷報傳返總部，但暗黑帝國「赤潮軍團」已從地底裂谷展開反撲！',
        '赤潮司令・煉獄召喚出深海與火山系巨獸，地面戰況全面升級！',
        '司令官，請強化研究與變身進化，率領增援英雄粉碎敵軍嘅赤潮攻勢！',
      ],
      waveLines: [
        '地底震動計狂響！赤潮軍團聯同邪派精銳殺到地面，防禦網即時進入臨戰狀態！',
        '英雄們，以屬性相剋與合體技撕破敵陣！絕唔退後半步！',
      ],
      bossEscalationLines: [
        '警告！超巨型怪獸突破煙霧現身，地表裝甲承受極大衝擊！',
        '巨大機器人全出力運轉！用必殺一擊將巨獸徹底擊沉！',
      ],
    },
    seed: 20261205,
    mapWidth: 24,
    mapHeight: 24,
    startingFunds: 15000,
    startingFood: 500,
    enemyCommanderName: '赤潮司令・煉獄',
    enemyCommanderLevel: 45,
    enemyCommanderHp: 320,
    enemyCommanderAtk: 74,
    enemyCommanderDef: 40,
    enemyCommanderSpecial: 110,
    midBosses: [
      {
        id: 'mb_2_1',
        name: '幽火將軍・赤骸',
        level: 32,
        maxHp: 240,
        atk: 62,
        def: 34,
        special: 90,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_2_2',
        name: '毒霧首領・夜梟',
        level: 38,
        maxHp: 270,
        atk: 68,
        def: 36,
        special: 98,
        raidsBeforeDeploy: 1,
      },
    ],
    unlocks: ['進階研究項目', '新原創英雄／怪人'],
  },
  {
    id: 3,
    title: '第三關：地脈爭奪',
    briefing: '瞬移電梯與溫泉正式解鎖！加速基地物流並迎戰三大中Boss。',
    story: {
      chapterTitle: '第三章・雷穹地脈戰',
      missionIntroLines: [
        '【第三章・雷穹地脈戰】暗黑帝國「雷穹艦隊」封鎖上空，企圖奪取我方地底能源地脈！',
        '瞬移電梯與高階設備正式解鎖，我方巨大機器人戰隊亦完成合體系統調整！',
        '迎戰三大中Boss與機械巨獸群——守護地脈，令蒼雷艦隊有來無回！',
      ],
      waveLines: [
        '蒼雷軍團降下雷雲封鎖線，空中與地面同步來襲！支援戰機緊急升空！',
        '五色戰隊能量同步率 100%！秘密基地全戰力總動員，正面迎擊！',
      ],
      bossEscalationLines: [
        '巨大怪獸與重裝機甲雙重壓境！能源爐心正承受極限負荷！',
        '唔好退縮！合體巨大機出陣，以熾熱必殺劍劈開雷雲！',
      ],
    },
    seed: 20261206,
    mapWidth: 24,
    mapHeight: 24,
    startingFunds: 25000,
    startingFood: 500,
    enemyCommanderName: '雷穹司令・蒼雷',
    enemyCommanderLevel: 68,
    enemyCommanderHp: 460,
    enemyCommanderAtk: 105,
    enemyCommanderDef: 58,
    enemyCommanderSpecial: 150,
    midBosses: [
      {
        id: 'mb_3_1',
        name: '疾雷騎士・轟鳴',
        level: 54,
        maxHp: 350,
        atk: 88,
        def: 48,
        special: 125,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_3_2',
        name: '寒霜法師・冰牙',
        level: 60,
        maxHp: 380,
        atk: 94,
        def: 52,
        special: 134,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_3_3',
        name: '重甲狂徒・裂岩',
        level: 64,
        maxHp: 410,
        atk: 98,
        def: 55,
        special: 140,
        raidsBeforeDeploy: 1,
      },
    ],
    unlocks: ['瞬移電梯', '溫泉（地上設施）', '高階食糧與商品'],
  },
  {
    id: 4,
    title: '第四關：鋼鐵要塞',
    briefing: '敵方啟用重裝要塞防線，運用輔助動力室與砲台壓制戰局。',
    story: {
      chapterTitle: '第四章・鋼鐵要塞攻防',
      missionIntroLines: [
        '【第四章・鋼鐵要塞攻防】暗黑帝國總攻倒數！霸王司令・鐵幕起動移動鋼鐵要塞逼近基地！',
        '敵軍已配備鑽地彈與超重型怪獸兵器，地底格納庫面臨前所未有嘅危機！',
        '司令官，築起最強砲台陣線、集結全體英雄與巨大機器人，打破鐵幕防線！',
      ],
      waveLines: [
        '鋼鐵要塞主砲充能完畢，精銳怪人與重機甲軍團蜂擁而至！',
        '防護場展開、砲台全彈齊射！英雄小隊突破火網，殺入敵陣中央！',
      ],
      bossEscalationLines: [
        '超弩級巨獸兵器突入戰區！每一步都震動整個地下基地！',
        '全體巨大兵器出擊！以鋼鐵意志與必殺光線粉碎帝國野望！',
      ],
    },
    seed: 20261207,
    mapWidth: 24,
    mapHeight: 24,
    startingFunds: 40000,
    startingFood: 500,
    enemyCommanderName: '霸王司令・鐵幕',
    enemyCommanderLevel: 80,
    enemyCommanderHp: 580,
    enemyCommanderAtk: 128,
    enemyCommanderDef: 72,
    enemyCommanderSpecial: 185,
    midBosses: [
      {
        id: 'mb_4_1',
        name: '破曉機將・煌',
        level: 72,
        maxHp: 460,
        atk: 112,
        def: 64,
        special: 162,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_4_2',
        name: '暗星統領・蝕',
        level: 76,
        maxHp: 500,
        atk: 118,
        def: 68,
        special: 172,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_4_3',
        name: '冥府戰神・獄',
        level: 78,
        maxHp: 530,
        atk: 122,
        def: 70,
        special: 178,
        raidsBeforeDeploy: 1,
      },
    ],
    unlocks: ['高級巨大兵器', '鑽地彈塔'],
  },
  {
    id: 5,
    title: '第五關：最終決戰',
    briefing: '全部系統解鎖！擊潰最終敵方司令，奪取地下霸權！',
    story: {
      chapterTitle: '第五章・終焉大決戰',
      missionIntroLines: [
        '【第五章・終焉大決戰】決戰時刻降臨！暗黑帝國「終焉大帝・零式」率領四天王親臨戰場！',
        '全系統已經解鎖，所有傳奇英雄與巨大守護機都聚集喺秘密基地之下！',
        '為了守護世界嘅黎明，燃燒最後嘅特攝之魂——終極決戰，全軍出擊！',
      ],
      waveLines: [
        '終焉大帝親衛隊與帝國最強反派傾巢而出，天空已被暗黑戰雲吞噬！',
        '正義嘅火焰永不熄滅！全員覺醒出擊，為世界開創光明未來！',
      ],
      bossEscalationLines: [
        '帝國終極巨獸兵器咆哮登場，戰場進入最高警戒等級！',
        '所有力量匯聚於此！巨大機器人與英雄並肩作戰，斬斷暗黑帝國嘅命運！',
      ],
    },
    seed: 20261208,
    mapWidth: 24,
    mapHeight: 24,
    startingFunds: 60000,
    startingFood: 500,
    enemyCommanderName: '終焉大帝・零式',
    enemyCommanderLevel: 98,
    enemyCommanderHp: 760,
    enemyCommanderAtk: 160,
    enemyCommanderDef: 92,
    enemyCommanderSpecial: 240,
    midBosses: [
      {
        id: 'mb_5_1',
        name: '四天王・炎獄',
        level: 86,
        maxHp: 580,
        atk: 136,
        def: 78,
        special: 198,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_5_2',
        name: '四天王・冥海',
        level: 90,
        maxHp: 620,
        atk: 142,
        def: 82,
        special: 208,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_5_3',
        name: '四天王・裂空',
        level: 93,
        maxHp: 650,
        atk: 148,
        def: 86,
        special: 218,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_5_4',
        name: '四天王・無極',
        level: 96,
        maxHp: 690,
        atk: 154,
        def: 88,
        special: 228,
        raidsBeforeDeploy: 1,
      },
    ],
    unlocks: ['全系統解鎖', '最終決戰評分'],
  },
];

export function getMissionById(id: number): MissionConfig {
  return MISSIONS.find((m) => m.id === id) ?? MISSIONS[0]!;
}

export function getMissionStoryBriefing(id: number): ChapterStoryBriefing {
  return getMissionById(id).story;
}
