/**
 * 8 章完整戰役關卡數據表（原創特攝秘密基地戰役：第 1–5 關相容保留，新增第 6–8 關深淵星門終局篇）
 * 全部敵方司令、中Boss、英雄與機師均為原創致敬角色，零授權 IP。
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

export interface HeroJoinStoryBeat {
  id: string;
  unitId?: string;
  unitName: string;
  role: 'r1_hero' | 'r2_hero' | 'giant_pilot' | 'r1_villain' | 'r2_villain';
  header: string;
  lines: string[];
}

export interface ChapterStoryBriefing {
  chapterTitle: string;
  /** 章節過場標題卡氛圍副題（可選擴充欄位） */
  chapterSubtitle?: string;
  missionIntroLines: string[];
  waveLines: string[];
  bossEscalationLines: string[];
  operatorCommsLines?: string[];
  heroJoinScenes?: HeroJoinStoryBeat[];
  bossTauntLines?: string[];
  bossDefeatLines?: string[];
  chapterClearLines?: string[];
  endingLines?: string[];
  epilogueLines?: string[];
}

export interface EnemyBaseGrowthConfig {
  /** 敵方基地基礎開發速率（每遊戲小時累積開發點數） */
  devRatePerHour: number;
  /** 開局初始開發點數（0–100） */
  startingDevPoints: number;
  /** 敵方基地代號 */
  baseCodename: string;
  /** 敵方開發達里程碑（Lv2–Lv5）時嘅壓迫感警告通訊 */
  milestoneWarnings: [string, string, string, string];
}

export interface ChapterWaveComposition {
  /** 本章波次額外邪派反派數量（隨章節由編組擴充難度，非單純堆血） */
  baseVillainCount: number;
  /** 本章波次額外空中／高機動側翼單位數 */
  extraFlyingFlankers: number;
  /** 本章波次重裝前衛機甲護衛數 */
  armoredVanguardCount: number;
  /** 本章 Boss 最高階段數（2 或 3 階段） */
  bossMaxPhases: 2 | 3;
  /** 本章敵軍編組戰術摘要 */
  tacticalNote: string;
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
  enemyGrowth: EnemyBaseGrowthConfig;
  waveComposition?: ChapterWaveComposition;
}

export const MISSIONS: MissionConfig[] = [
  {
    id: 1,
    title: '第一關：地下起點',
    briefing: '建立地下秘密基地，擊退中Boss 來襲並攻陷前線據點！（情報：黑曜司令弱點係🔥火／🔫槍械）',
    story: {
      chapterTitle: '第一章・地下堡壘覺醒',
      chapterSubtitle: '地底火種初燃，秘密基地迎戰暗黑帝國先鋒。',
      missionIntroLines: [
        '【通訊員・小嵐】司令官！暗黑帝國先鋒已鎖定我方秘密基地座標，地底防線正式啟動！',
        '【司令・雷歐】黑曜司令率領改造兵團步步逼近，即刻開挖地下室、駁通動力室同保安網！',
        '【林教授】五色護衛陣同試作型巨大守護機都準備好晒——守住秘密基地，反擊嘅號角由今日吹響！',
      ],
      waveLines: [
        '【通訊員・小嵐】雷達捕捉到暗黑帝國先遣突擊隊！地面砲台已經上膛，英雄小隊由中央入口出擊！',
        '【蒼穹騎士・零】絕唔可以畀敵軍突破秘密入口！各位，展示正義基地嘅真正實力啦！',
      ],
      bossEscalationLines: [
        '【通訊員・小嵐】高能量反應接近中！暗黑帝國投入巨大怪獸兵器，規模遠超常規部隊！',
        '【機師・鐵雄】格納庫發射井全開！黑鋼超級機・霸升空出擊，正面硬食巨獸威脅！',
      ],
      operatorCommsLines: [
        '【通訊員・小嵐】司令官，地上百貨店同農田可以穩住資金同軍糧，記住要留足夠電力畀研究室同工場！',
        '【作業員・阿強】地底軟土好快就挖得通，不過見到硬土就要搵返地下寶箱入面嘅特殊裝置先搞得掂！',
      ],
      heroJoinScenes: [
        {
          id: 'join_ch1_h01',
          unitId: 'hero_h01',
          unitName: '鋼爪浪人・狼牙',
          role: 'r1_hero',
          header: '★ 英雄加盟：鋼爪浪人・狼牙',
          lines: [
            '【通訊員・小嵐】地底坑道傳嚟金屬爪擊聲！一位神秘浪人幫我哋斬退咗敵軍斥候！',
            '【鋼爪浪人・狼牙】哼，暗黑帝國班雜兵真係煩。呢度就係傳聞中嘅秘密基地？有得斬怪獸就計我一份！',
            '【司令・雷歐】歡迎加入，狼牙！有你對鋼爪守住前線，地底防線穩陣得多！',
          ],
        },
        {
          id: 'join_ch1_h02',
          unitId: 'hero_h02',
          unitName: '赤金裝甲・曜',
          role: 'r1_hero',
          header: '★ 英雄加盟：赤金裝甲・曜',
          lines: [
            '【林教授】動力裝甲反應爐測試完成！赤金裝甲・曜，正式啟動！',
            '【赤金裝甲・曜】推進器出力 100%，荷電粒子砲校準完畢。空中制空權就交畀我啦，司令官！',
          ],
        },
        {
          id: 'join_ch1_h03',
          unitId: 'hero_h03',
          unitName: '蛛影遊俠・結',
          role: 'r1_hero',
          header: '★ 英雄加盟：蛛影遊俠・結',
          lines: [
            '【通訊員・小嵐】諜報網接通！街頭傳奇「蛛影遊俠・結」已經趕到秘密基地入口！',
            '【蛛影遊俠・結】唔好意思遲到少少，頭先順手幫街坊捉咗兩個改造兵。我嘅蛛網天羅隨時待命！',
          ],
        },
        {
          id: 'join_ch1_h05',
          unitId: 'hero_h05',
          unitName: '星盾隊長・盾',
          role: 'r1_hero',
          header: '★ 英雄加盟：星盾隊長・盾',
          lines: [
            '【星盾隊長・盾】只要仲有市民需要守護，我面盾就絕唔會倒下！星盾隊長・盾，向基地報到！',
            '【赤炎拳師・烈】正呀！有隊長頂喺最前面，我就可以放心衝埋去打爆佢哋！',
          ],
        },
        {
          id: 'join_ch1_giant_g01',
          unitId: 'giant_g01',
          unitName: '黑鋼超級機・霸',
          role: 'giant_pilot',
          header: '★ 巨大機師就位：鐵雄 × 黑鋼超級機・霸',
          lines: [
            '【機師・鐵雄】格納庫主鎖解除！黑鋼超級機・霸，機體整備完畢，隨時可以由垂直井升空！',
            '【通訊員・小嵐】記住保護好格納庫呀鐵雄，如果中咗敵軍鑽地彈就大件事！',
            '【機師・鐵雄】放心！我一發火箭飛拳就會送班巨獸返老家！',
          ],
        },
      ],
      bossTauntLines: [
        '【黑鋼先鋒・鐵牙】哈哈！區區一班藏頭露尾嘅地底老鼠，睇我一爪拆咗你哋個基地！',
        '【緋刃刺客・影月】速度同暗影先係勝負關鍵……你哋嘅防線，漏洞百出。',
        '【暗影司令・黑曜】竟然突破到我前線據點？有啲料到，但暗黑帝國嘅威嚴唔係你哋撼動得到！',
      ],
      bossDefeatLines: [
        '【黑鋼先鋒・鐵牙】唔可能……我嘅黑鋼裝甲竟然頂唔住！先撤退重整！',
        '【緋刃刺客・影月】竟然睇穿我嘅殘影……呢筆數，帝國會加倍討返！',
        '【暗影司令・黑曜】可惡……前線基地失守！但「赤潮軍團」已經喺地底裂谷甦醒，你哋高興得太早啦！',
      ],
      chapterClearLines: [
        '【通訊員・小嵐】目標確認殲滅！暗影司令・黑曜敗走，第一防線全面光復！',
        '【司令・雷歐】幹得好！不過敵方主力先至啱啱開始行動，全員立即休整，準備迎接下一輪攻勢！',
      ],
    },
    seed: 20261204,
    mapWidth: 24,
    mapHeight: 24,
    startingFunds: 12000,
    startingFood: 500,
    enemyCommanderName: '暗影司令・黑曜',
    enemyCommanderLevel: 18,
    enemyCommanderHp: 200,
    enemyCommanderAtk: 46,
    enemyCommanderDef: 24,
    enemyCommanderSpecial: 68,
    midBosses: [
      {
        id: 'mb_1_1',
        name: '黑鋼先鋒・鐵牙',
        level: 10,
        maxHp: 140,
        atk: 34,
        def: 16,
        special: 50,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_1_2',
        name: '緋刃刺客・影月',
        level: 14,
        maxHp: 175,
        atk: 42,
        def: 21,
        special: 64,
        raidsBeforeDeploy: 1,
      },
    ],
    unlocks: ['基礎 6 種房間', '基礎單位', '第一關事件池'],
    enemyGrowth: {
      devRatePerHour: 0.4,
      startingDevPoints: 8,
      baseCodename: '黑曜前哨地穴',
      milestoneWarnings: [
        '地底聲納捕捉到黑曜前哨加速挖掘！敵方動力爐上線，先遣突擊隊規模正在擴大！',
        '警告！敵方暗黑研究室完成初階武裝解析，精銳反派已開始編入來襲部隊！',
        '高能量異常！黑曜前哨地下格納庫完工，巨大怪獸兵器隨時提早投入戰場！',
        '最高警戒！黑曜要塞全面進入戰時體制——若不反攻摧毀其設施，我方防線將面臨壓頂攻勢！',
      ],
    },
    waveComposition: {
      baseVillainCount: 1,
      extraFlyingFlankers: 0,
      armoredVanguardCount: 0,
      bossMaxPhases: 2,
      tacticalNote: '基礎步兵＋試作機甲先鋒，適合熟習砲台與英雄配合。',
    },
  },
  {
    id: 2,
    title: '第二關：地下暗湧',
    briefing: '赤潮軍團增援登場，善用組合技與弱點破防！（情報：煉獄司令弱點係💧水／❄冰）',
    story: {
      chapterTitle: '第二章・赤潮暗湧',
      chapterSubtitle: '熔岩裂谷翻湧，赤潮巨獸自地心迫近防線。',
      missionIntroLines: [
        '【通訊員・小嵐】前線捷報啱啱傳返總部，但暗黑帝國「赤潮軍團」已經從地底裂谷展開反撲！',
        '【司令・雷歐】赤潮司令・煉獄召喚出深海同火山系巨獸，地面戰況全面升級！',
        '【林教授】司令官，趁而家加速研究同變身進化，配合增援英雄一舉粉碎敵軍嘅赤潮攻勢！',
        '【通訊員・小嵐】裂谷深處錄得兩股共生體反應——墨蝕同緋噬。佢哋唔屬於任何軍團，邊個出價高就跟邊個，招募機會唔好錯過！',
        '【司令・雷歐】新任務目標：守住防線、招募共生體雙子，並喺入侵後段迎擊裂淵獸！',
      ],
      waveLines: [
        '【通訊員・小嵐】地底震動計狂響！赤潮軍團聯同邪派精銳殺到地面，防禦網即時進入臨戰狀態！',
        '【銀翼衛士・凪】水火屬性相剋係關鍵，大家配合組合技撕破敵陣，絕唔退後半步！',
      ],
      bossEscalationLines: [
        '【通訊員・小嵐】警告！火山恐龍獸突破濃煙現身，地表裝甲承受極大衝擊！',
        '【機師・凌空】三體合體機・翔升空支援！用高速斬擊將巨獸徹底擊沉！',
        '【通訊員・小嵐】深海裂縫爆開——裂淵獸・淵登陸！背鰭裂紋全亮，集中火力！',
      ],
      operatorCommsLines: [
        '【通訊員・小嵐】第二關開始會有更多 R1 同 R2 英雄透過事件同研究加入，記得留意保安室編隊！',
        '【林教授】英雄升夠級就可以按變身進化，攻防必殺都會大幅躍升，千祈唔好漏咗！',
      ],
      heroJoinScenes: [
        {
          id: 'join_ch2_h04',
          unitId: 'hero_h04',
          unitName: '翠嶽巨人・巖',
          role: 'r1_hero',
          header: '★ 英雄加盟：翠嶽巨人・巖',
          lines: [
            '【通訊員・小嵐】基地外圍錄得超高脈衝反應！一位綠色巨漢一拳震飛咗成排敵方改造兵！',
            '【翠嶽巨人・巖】唔准……搞亂呢度！邊個敢動秘密基地，我就用大地崩擊拍扁邊個！',
            '【大地鐵衛・岳】好強嘅力量！巖兄，一齊守住我哋嘅地底家園！',
          ],
        },
        {
          id: 'join_ch2_h06',
          unitId: 'hero_h06',
          unitName: '雷霆戰神・霆',
          role: 'r2_hero',
          header: '★ R2 英雄加盟：雷霆戰神・霆',
          lines: [
            '【通訊員・小嵐】上空雷雲裂開，一道金光直落地面——係傳說中嘅雷霆戰神・霆！',
            '【雷霆戰神・霆】暗黑帝國嘅孽畜，準備承受雷霆神鎚嘅審判啦！司令官，聽候差遣！',
          ],
        },
        {
          id: 'join_ch2_h07',
          unitId: 'hero_h07',
          unitName: '秘術法師・幻',
          role: 'r2_hero',
          header: '★ R2 英雄加盟：秘術法師・幻',
          lines: [
            '【秘術法師・幻】我喺星界觀測到地底裂谷嘅異常波動，特登開啟秘術星門前來相助。',
            '【林教授】太好啦！秘術同科學結合，研究室嘅進度肯定如虎添翼！',
          ],
        },
        {
          id: 'join_ch2_h08',
          unitId: 'hero_h08',
          unitName: '黑豹戰士・影',
          role: 'r2_hero',
          header: '★ R2 英雄加盟：黑豹戰士・影',
          lines: [
            '【黑豹戰士・影】秘密情報網已經確認赤潮軍團嘅補給點。我以振金影爪為你哋開路。',
            '【疾風遊俠・隼】速度同我有的揮喎！拍住上，睇吓邊個快啲清場！',
          ],
        },
        {
          id: 'join_ch2_giant_g02',
          unitId: 'giant_g02',
          unitName: '三體合體機・翔',
          role: 'giant_pilot',
          header: '★ 巨大機師就位：凌空 × 三體合體機・翔',
          lines: [
            '【機師・凌空】一號機、二號機、三號機——空中合體完成！三體合體機・翔，正式入列！',
            '【通訊員・小嵐】制空機動性比舊機型快咗成倍，敵方飛行怪獸再都冇得囂張！',
          ],
        },
      ],
      bossTauntLines: [
        '【幽火將軍・赤骸】赤潮之火會燒盡你哋每一條地下走廊，準備變做焦炭啦！',
        '【毒霧首領・夜梟】嘻嘻……吸多兩口我嘅毒霧，你哋嘅英雄好快就會連企都企唔穩！',
        '【赤潮司令・煉獄】唔錯，竟然殺到嚟我面前。就畀你哋見識吓地底熔岩嘅真正恐怖！',
      ],
      bossDefeatLines: [
        '【幽火將軍・赤骸】我嘅幽火竟然被撲熄……唔甘心呀！',
        '【毒霧首領・夜梟】嘖，風向變咗……算你好彩，下次再陪你玩！',
        '【赤潮司令・煉獄】赤潮軍團居然會敗喺地下基地手上……蒼雷艦隊，上空封鎖交畀你哋啦！',
      ],
      chapterClearLines: [
        '【通訊員・小嵐】赤潮司令・煉獄撤退，地底裂谷危機解除！',
        '【司令・雷歐】未有得鬆懈——衛星影到「雷穹艦隊」正喺高空集結，下一仗係地脈爭奪戰！',
      ],
    },
    seed: 20261205,
    mapWidth: 24,
    mapHeight: 24,
    startingFunds: 15000,
    startingFood: 500,
    enemyCommanderName: '赤潮司令・煉獄',
    enemyCommanderLevel: 32,
    enemyCommanderHp: 260,
    enemyCommanderAtk: 60,
    enemyCommanderDef: 32,
    enemyCommanderSpecial: 90,
    midBosses: [
      {
        id: 'mb_2_1',
        name: '幽火將軍・赤骸',
        level: 24,
        maxHp: 205,
        atk: 52,
        def: 27,
        special: 76,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_2_2',
        name: '毒霧首領・夜梟',
        level: 28,
        maxHp: 235,
        atk: 56,
        def: 30,
        special: 84,
        raidsBeforeDeploy: 1,
      },
    ],
    unlocks: ['進階研究項目', '新原創英雄／怪人'],
    enemyGrowth: {
      devRatePerHour: 0.48,
      startingDevPoints: 12,
      baseCodename: '赤潮熔岩巢穴',
      milestoneWarnings: [
        '地震儀劇烈震動！赤潮軍團喺地底開闢多層兵營，敵方資金與動能正急速膨脹！',
        '警報！煉獄司令啟動怪人量產工場，接下來嘅襲擊將伴隨高階邪派幹部！',
        '緊急通訊！赤潮地下格納庫偵測到巨獸心跳反應，超巨型威脅已進入發射倒數！',
        '致命壓迫！赤潮巢穴進入完全覺醒狀態，敵方全線火力與怪獸裝甲大幅強化！',
      ],
    },
    waveComposition: {
      baseVillainCount: 1,
      extraFlyingFlankers: 0,
      armoredVanguardCount: 1,
      bossMaxPhases: 2,
      tacticalNote: '開始加入重裝前衛與熔岩巨獸，留意水／冰弱點破防。',
    },
  },
  {
    id: 3,
    title: '第三關：地脈爭奪',
    briefing: '瞬移電梯與溫泉解鎖！迎戰三大中Boss。（情報：蒼雷司令弱點係🍃風／💣火砲）',
    story: {
      chapterTitle: '第三章・雷穹地脈戰',
      chapterSubtitle: '雷雲封鎖天際，死守地脈啟動五機合體王牌。',
      missionIntroLines: [
        '【通訊員・小嵐】暗黑帝國「雷穹艦隊」封鎖上空，企圖強行抽乾我方地底能源地脈！',
        '【林教授】好消息係瞬移電梯同地上溫泉正式解鎖，五色戰隊合體系統亦啱啱調校完成！',
        '【司令・雷歐】迎戰三大中Boss 同機械巨獸群——死守地脈，令蒼雷艦隊有來無回！',
      ],
      waveLines: [
        '【通訊員・小嵐】蒼雷軍團降下雷雲封鎖線，空中同地面同步來襲！支援戰機緊急升空！',
        '【蒼穹騎士・零】五色戰隊能量同步率 100%！秘密基地全戰力總動員，正面迎擊！',
      ],
      bossEscalationLines: [
        '【通訊員・小嵐】巨大機械怪獸同重裝機甲雙重壓境！動力室爐心正承受極限負荷！',
        '【五色護衛陣・全員】唔好退縮！五機合體・王出陣，以熾熱五色必殺劍劈開雷雲！',
      ],
      operatorCommsLines: [
        '【通訊員・小嵐】起咗地上溫泉之後，全員士氣同收入都會大升，記得趁戰間休整降反逆！',
        '【作業員・阿強】瞬移電梯真係神級發明，搬貨同派兵去下層快咗唔止一倍！',
      ],
      heroJoinScenes: [
        {
          id: 'join_ch3_h09',
          unitId: 'hero_h09',
          unitName: '星輝戰姬・耀',
          role: 'r2_hero',
          header: '★ R2 英雄加盟：星輝戰姬・耀',
          lines: [
            '【通訊員・小嵐】高空雷雲被一道金色極光直穿！係巡航星際返嚟支援嘅星輝戰姬・耀！',
            '【星輝戰姬・耀】雷穹艦隊敢封鎖呢片天空？問過我嘅星輝極光砲未呀！司令官，一齊反攻！',
          ],
        },
        {
          id: 'join_ch3_h10',
          unitId: 'hero_h10',
          unitName: '緋紅魔女・緋',
          role: 'r2_hero',
          header: '★ R2 英雄加盟：緋紅魔女・緋',
          lines: [
            '【緋紅魔女・緋】地脈共鳴喚醒咗我體內嘅緋紅混沌之力。唔使擔心，呢股力量只會指向敵人。',
            '【秘術法師・幻】有你嘅混沌波壓制雷穹艦隊嘅護盾，我哋勝算大增！',
          ],
        },
        {
          id: 'join_ch3_giant_g03',
          unitId: 'giant_g03',
          unitName: '五色戰隊合體機・王',
          role: 'giant_pilot',
          header: '★ 五機合體覺醒：五色護衛陣 × 合體機・王',
          lines: [
            '【蒼穹騎士・零】零、烈、隼、凪、岳——五機連結頻道同步完成！',
            '【赤炎拳師・烈】燃燒啦！五色戰隊合體機・王，堂堂誕生！',
            '【通訊員・小嵐】能量輸出突破上限！呢部就係守護地脈嘅終極王牌！',
          ],
        },
      ],
      bossTauntLines: [
        '【疾雷騎士・轟鳴】我嘅雷電速度你哋跟唔切㗎！準備喺雷光入面灰飛煙滅啦！',
        '【寒霜法師・冰牙】凍結你哋嘅動力管線，成個地下基地都會變做冰窖。',
        '【重甲狂徒・裂岩】哈哈！睇我撞碎你哋啲砲台同鋼門，冇嘢擋得住我！',
        '【雷穹司令・蒼雷】三員大將都攔唔住你哋？好，就由我親手將呢條地脈連根拔起！',
      ],
      bossDefeatLines: [
        '【疾雷騎士・轟鳴】點解……我嘅閃電竟然被佢哋預判晒？！',
        '【寒霜法師・冰牙】可惡……呢班人嘅熱血連極寒結界都融化到……',
        '【重甲狂徒・裂岩】我嘅重甲居然裂開咗？！撤……撤退！',
        '【雷穹司令・蒼雷】雷穹艦隊墜落……但霸王司令嘅「鋼鐵要塞」已經開到你哋頭頂啦！',
      ],
      chapterClearLines: [
        '【通訊員・小嵐】蒼雷艦隊全線潰敗，天空重見陽光！地脈能源保住咗！',
        '【司令・雷歐】大家辛苦晒！但雷達已經偵測到超巨大金屬塊逼近——鋼鐵要塞攻防戰即將展開！',
      ],
    },
    seed: 20261206,
    mapWidth: 24,
    mapHeight: 24,
    startingFunds: 25000,
    startingFood: 500,
    enemyCommanderName: '雷穹司令・蒼雷',
    enemyCommanderLevel: 48,
    enemyCommanderHp: 340,
    enemyCommanderAtk: 76,
    enemyCommanderDef: 42,
    enemyCommanderSpecial: 114,
    midBosses: [
      {
        id: 'mb_3_1',
        name: '疾雷騎士・轟鳴',
        level: 38,
        maxHp: 270,
        atk: 66,
        def: 36,
        special: 96,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_3_2',
        name: '寒霜法師・冰牙',
        level: 42,
        maxHp: 295,
        atk: 70,
        def: 38,
        special: 104,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_3_3',
        name: '重甲狂徒・裂岩',
        level: 45,
        maxHp: 320,
        atk: 74,
        def: 40,
        special: 110,
        raidsBeforeDeploy: 1,
      },
    ],
    unlocks: ['瞬移電梯', '溫泉（地上設施）', '高階食糧與商品'],
    enemyGrowth: {
      devRatePerHour: 0.56,
      startingDevPoints: 16,
      baseCodename: '蒼雷地脈樞紐',
      milestoneWarnings: [
        '地脈能量被大量抽離！蒼雷司令已完成高壓動力網，敵軍掘進速度倍增！',
        '警告！敵方雷穹研究所突破武器瓶頸，強襲反派與重裝步兵即將同時壓境！',
        '高危反應！蒼雷地下格納庫開啟能量閘門，巨大怪獸與機甲聯軍即將出擊！',
        '全面危機！蒼雷地脈樞紐達至滿載出力，全戰線正承受窒息般嘅帝國高壓！',
      ],
    },
    waveComposition: {
      baseVillainCount: 1,
      extraFlyingFlankers: 1,
      armoredVanguardCount: 1,
      bossMaxPhases: 3,
      tacticalNote: '空中側翼＋地面重裝混合壓境，善用砲台防空與疾風／火砲破盾。',
    },
  },
  {
    id: 4,
    title: '第四關：鋼鐵要塞',
    briefing: '敵方啟用重裝要塞防線，用輔助動力室與砲台壓制！（情報：鐵幕司令弱點係⚡電／💣火砲）',
    story: {
      chapterTitle: '第四章・鋼鐵要塞攻防',
      chapterSubtitle: '鋼鐵要塞壓境，以光之巨人正面硬撼帝國主力。',
      missionIntroLines: [
        '【通訊員・小嵐】暗黑帝國總攻倒數！霸王司令・鐵幕起動移動鋼鐵要塞逼近秘密基地！',
        '【司令・雷歐】敵軍配備咗鑽地彈同超重型怪獸兵器，地底格納庫面臨前所未有嘅危機！',
        '【林教授】快啲興建輔助動力室加速研發，配合鑽地彈塔同全體巨大機器人打破鐵幕防線！',
      ],
      waveLines: [
        '【通訊員・小嵐】鋼鐵要塞主砲充能完畢，精銳怪人同重機甲軍團蜂擁而至！',
        '【星盾隊長・盾】防護場展開、砲台全彈齊射！英雄小隊突破火網，殺入敵陣中央！',
      ],
      bossEscalationLines: [
        '【通訊員・小嵐】超弩級深海甲殼獸突入戰區！每一步都震動整個地下基地！',
        '【光之守護者・明光】銀紅巨人・光降臨戰場！以鋼鐵意志同必殺光線粉碎帝國野望！',
      ],
      operatorCommsLines: [
        '【通訊員・小嵐】每多一間輔助動力室，研究減 4 小時、生產減 2 小時，呢關千祈要起夠！',
        '【機師・阿豪】泰坦壹號裝甲厚到連要塞主砲都硬頂得住，司令官隨時落令出擊！',
      ],
      heroJoinScenes: [
        {
          id: 'join_ch4_giant_g04',
          unitId: 'giant_g04',
          unitName: '銀紅巨人・光',
          role: 'giant_pilot',
          header: '★ 巨大英雄降臨：明光 × 銀紅巨人・光',
          lines: [
            '【通訊員・小嵐】鋼鐵要塞主砲發射瞬間，一道銀紅閃光從天而降擋住咗成道光束！',
            '【光之守護者・明光】只要地底仲有唔肯放棄嘅希望之火，銀紅巨人・光就會企喺大家前面！',
            '【司令・雷歐】太震撼啦！有光之巨人並肩作戰，我哋一定攻得破鐵幕要塞！',
          ],
        },
        {
          id: 'join_ch4_gw_robot',
          unitId: 'gw_robot_mk1',
          unitName: '鐵甲機神・泰坦壹號',
          role: 'giant_pilot',
          header: '★ 巨大機師就位：阿豪 × 鐵甲機神・泰坦壹號',
          lines: [
            '【機師・阿豪】鐵甲機神・泰坦壹號，重裝反應爐啟動！專門用嚟同鋼鐵要塞硬碰硬！',
            '【林教授】呢部機嘅裝甲係基地最高工藝結晶，記住用完返格納庫通電回血！',
          ],
        },
        {
          id: 'join_ch4_v04',
          unitId: 'villain_v04',
          unitName: '磁力霸主・磁',
          role: 'r1_villain',
          header: '★ 強敵介入：磁力霸主・磁',
          lines: [
            '【磁力霸主・磁】哼，鐵幕個蠢材竟然靠一堆廢鐵就想稱霸？呢場磁場風暴，由我接管！',
            '【通訊員・黑咲】磁力霸主・磁正式加盟我方戰線，全場金屬兵器都喺佢掌控之內！',
          ],
        },
      ],
      bossTauntLines: [
        '【破曉機將・煌】鋼鐵要塞第一防壁，豈容你哋啲土製機甲靠近半步！',
        '【暗星統領・蝕】黑暗會吞噬所有光線，連你哋個銀紅巨人都一樣！',
        '【冥府戰神・獄】殺入嚟就好，我正愁冇足夠強嘅對手試刀！',
        '【霸王司令・鐵幕】移動要塞無懈可擊！喺我嘅絕對火力之下跪低啦！',
      ],
      bossDefeatLines: [
        '【破曉機將・煌】裝甲核心過載……要塞外圍守唔住啦！',
        '【暗星統領・蝕】竟然連暗星領域都被扯破……不可思議……',
        '【冥府戰神・獄】痛快！但真正嘅惡夢仲喺第五戰區等緊你哋！',
        '【霸王司令・鐵幕】我嘅鋼鐵要塞竟然沉沒……終焉大帝，請親手懲罰呢班逆賊！',
      ],
      chapterClearLines: [
        '【通訊員・小嵐】鋼鐵要塞徹底癱瘓！霸王司令・鐵幕敗逃，全基地歡呼震天！',
        '【司令・雷歐】前方就係暗黑帝國地上總部——終焉大帝・零式同四天王正等緊我哋！',
      ],
    },
    seed: 20261207,
    mapWidth: 24,
    mapHeight: 24,
    startingFunds: 40000,
    startingFood: 500,
    enemyCommanderName: '霸王司令・鐵幕',
    enemyCommanderLevel: 64,
    enemyCommanderHp: 430,
    enemyCommanderAtk: 94,
    enemyCommanderDef: 52,
    enemyCommanderSpecial: 140,
    midBosses: [
      {
        id: 'mb_4_1',
        name: '破曉機將・煌',
        level: 54,
        maxHp: 350,
        atk: 82,
        def: 46,
        special: 122,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_4_2',
        name: '暗星統領・蝕',
        level: 58,
        maxHp: 380,
        atk: 86,
        def: 48,
        special: 128,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_4_3',
        name: '冥府戰神・獄',
        level: 61,
        maxHp: 405,
        atk: 90,
        def: 50,
        special: 134,
        raidsBeforeDeploy: 1,
      },
    ],
    unlocks: ['高級巨大兵器', '鑽地彈塔'],
    enemyGrowth: {
      devRatePerHour: 0.64,
      startingDevPoints: 20,
      baseCodename: '鐵幕地下要塞',
      milestoneWarnings: [
        '重型鑽頭聲貫穿岩層！霸王司令・鐵幕正以驚人速度構築鋼鐵地下堡壘！',
        '警報！鐵幕軍工廠全速運轉，敵方精銳怪人與重型裝甲兵已全面升級！',
        '紅色警報！鐵幕巨型格納庫完成超弩級怪獸整備，地面防線危在旦夕！',
        '終極壓制！鋼鐵要塞進入完全武裝模式，必須立即反攻摧毀敵方核心設施！',
      ],
    },
    waveComposition: {
      baseVillainCount: 2,
      extraFlyingFlankers: 1,
      armoredVanguardCount: 1,
      bossMaxPhases: 3,
      tacticalNote: '雙邪派精銳配重裝機甲推線，優先以雷電／火砲破甲。',
    },
  },
  {
    id: 5,
    title: '第五關：最終決戰',
    briefing: '擊潰終焉大帝與四天王，揭開深淵秘密！（情報：終焉大帝弱點係🔥火／⚡電）',
    story: {
      chapterTitle: '第五章・終焉大決戰',
      chapterSubtitle: '四天王傾巢而出，終焉大帝背後暗藏深淵秘密。',
      missionIntroLines: [
        '【通訊員・小嵐】決戰時刻降臨！暗黑帝國「終焉大帝・零式」率領四天王親臨戰場！',
        '【司令・雷歐】全系統已經解鎖，所有傳奇英雄同巨大守護機都聚集喺秘密基地之下！',
        '【蒼穹騎士・零】為了守護世界嘅黎明，燃燒特攝之魂——第一部終極決戰，全軍出擊！',
      ],
      waveLines: [
        '【通訊員・小嵐】終焉大帝親衛隊同帝國最強反派傾巢而出，天空已被暗黑戰雲吞噬！',
        '【赤炎拳師・烈】正義嘅火焰永不熄滅！全員覺醒出擊，打爆四天王防線！',
      ],
      bossEscalationLines: [
        '【通訊員・小嵐】帝國終極巨獸兵器群咆哮登場，戰場進入最高警戒等級！',
        '【艦長・凱琳】星穹戰艦・光輝號突入低空掩護！巨大機器人同英雄並肩作戰，斬斷暗黑命運！',
      ],
      operatorCommsLines: [
        '【通訊員・小嵐】四天王每位都極度棘手，記住趁空檔用保養所同保安室回復，再用 8 博士衝 Lv99 終極研究！',
        '【林教授】唔好大意——我喺終焉大帝嘅裝甲讀數入面，偵測到一股來自地底更深層嘅異常星核訊號……',
      ],
      heroJoinScenes: [
        {
          id: 'join_ch5_gw_ship',
          unitId: 'gw_ship_radiant',
          unitName: '星穹戰艦・光輝號',
          role: 'giant_pilot',
          header: '★ 戰艦指揮就位：凱琳艦長 × 星穹戰艦・光輝號',
          lines: [
            '【艦長・凱琳】星穹戰艦・光輝號完成最終測試，全主砲鎖定暗黑戰雲！',
            '【通訊員・小嵐】高速飛行兼無硬直壓制，四天王嘅防空網喺光輝號面前形同虛設！',
          ],
        },
        {
          id: 'join_ch5_gw_titan',
          unitId: 'gw_justice_titan',
          unitName: '光耀巨神・亞特蘭',
          role: 'giant_pilot',
          header: '★ 巨神覺醒：真光 × 光耀巨神・亞特蘭',
          lines: [
            '【共鳴者・真光】地脈同基地嘅信念合而為一！光耀巨神・亞特蘭，降臨守護戰線！',
            '【司令・雷歐】呢股光輝，足夠照亮最深沉嘅黑夜！',
          ],
        },
        {
          id: 'join_ch5_v01',
          unitId: 'villain_v01',
          unitName: '紫曜暴君・滅',
          role: 'r1_villain',
          header: '★ 終局霸主登場：紫曜暴君・滅',
          lines: [
            '【紫曜暴君・滅】一切秩序終將歸於我掌心。打響指之前，先睇吓你哋有幾多斤兩！',
            '【通訊員・黑咲】紫曜暴君・滅親臨惡方戰線，戰力突破天際！',
          ],
        },
      ],
      bossTauntLines: [
        '【四天王・炎獄】烈焰焚天！企喺四天王首位嘅我，唔會畀你哋行多半步！',
        '【四天王・冥海】深海重壓之下，你哋嘅機甲只會逐寸壓扁！',
        '【四天王・裂空】天空係我嘅領土，任何戰機都會被我撕成碎片！',
        '【四天王・無極】力量嘅盡頭就係無極——接我最後一擊！',
        '【終焉大帝・零式】竟然連四天王都敗陣？好！就由我「終焉大帝・零式」親手為呢場鬧劇畫上句號！',
      ],
      bossDefeatLines: [
        '【四天王・炎獄】我嘅獄炎……竟然輸畀一班人類嘅熱血！',
        '【四天王・冥海】冥海退潮……剩低交畀其餘三位兄弟……',
        '【四天王・裂空】翼折於此……但我帝國仲有最終王牌！',
        '【四天王・無極】無極竟有破綻……大帝，萬望小心！',
        '【終焉大帝・零式】哈哈哈……唔好以為打低我就完咗！我只係「深淵星門」嘅鎖匙——門，已經開咗啦！',
      ],
      chapterClearLines: [
        '【通訊員・小嵐】終焉大帝・零式倒下——等等！地底三千米深處出現巨型空間裂縫！',
        '【林教授】唔妙！嗰度係「深淵星門」——真正操控暗黑帝國嘅幕後勢力「星核帝國」正在降臨！',
        '【司令・雷歐】原來真正嘅總決戰先啱啱開始！全員整備，向第六章・深淵星門進發！',
      ],
    },
    seed: 20261208,
    mapWidth: 24,
    mapHeight: 24,
    startingFunds: 60000,
    startingFood: 500,
    enemyCommanderName: '終焉大帝・零式',
    enemyCommanderLevel: 80,
    enemyCommanderHp: 540,
    enemyCommanderAtk: 114,
    enemyCommanderDef: 64,
    enemyCommanderSpecial: 172,
    midBosses: [
      {
        id: 'mb_5_1',
        name: '四天王・炎獄',
        level: 68,
        maxHp: 440,
        atk: 98,
        def: 56,
        special: 146,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_5_2',
        name: '四天王・冥海',
        level: 72,
        maxHp: 470,
        atk: 104,
        def: 58,
        special: 154,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_5_3',
        name: '四天王・裂空',
        level: 75,
        maxHp: 500,
        atk: 108,
        def: 60,
        special: 162,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_5_4',
        name: '四天王・無極',
        level: 78,
        maxHp: 525,
        atk: 112,
        def: 62,
        special: 168,
        raidsBeforeDeploy: 1,
      },
    ],
    unlocks: ['全系統解鎖', '最終決戰評分', '深淵星門篇章解鎖'],
    enemyGrowth: {
      devRatePerHour: 0.72,
      startingDevPoints: 24,
      baseCodename: '終焉帝國中樞',
      milestoneWarnings: [
        '暗黑能量籠罩地層！終焉大帝・零式嘅帝國中樞正以倍速擴張地下防線！',
        '最高優先警告！帝國研究所完成禁斷武裝同步，四天王親衛與精銳反派傾巢備戰！',
        '滅世級能量讀數！帝國中樞巨獸格納庫全面啟動，巨大怪獸軍團隨時降臨！',
        '終焉倒數！暗黑帝國中樞已達極限戰力——這是一場你死我活嘅善惡總決戰！',
      ],
    },
    waveComposition: {
      baseVillainCount: 2,
      extraFlyingFlankers: 1,
      armoredVanguardCount: 2,
      bossMaxPhases: 3,
      tacticalNote: '四天王親衛混編陣：雙精銳＋雙重裝護衛，把握大招預警破招。',
    },
  },
  {
    id: 6,
    title: '第六關：深淵星門',
    briefing: '封鎖星門裂縫並迎擊重力軍團！（情報：虛空督軍弱點係❄冰／🍃風）',
    story: {
      chapterTitle: '第六章・深淵星門開啟',
      chapterSubtitle: '星門裂縫洞開，異界重力軍團湧入地表戰線。',
      missionIntroLines: [
        '【通訊員・小嵐】緊急狀況！地底深淵星門完全開啟，異界「星核帝國」先鋒艦隊正從裂縫湧入！',
        '【林教授】敵方裝甲帶有超重力干擾場，普通火力會大幅削弱，一定要靠全體英雄同巨大兵器聯手破防！',
        '【司令・雷歐】我哋冇退路——身後就係我哋守護嘅城市！喺深淵星門之前，築起最後一道鋼鐵防線！',
      ],
      waveLines: [
        '【通訊員・小嵐】空間讀數爆錶！星門督軍嘅異界先遣隊穿過裂縫殺到地面！',
        '【秘術法師・幻】我用秘術星門穩住空間亂流，各位英雄即刻反擊，唔好畀佢哋站穩陣腳！',
      ],
      bossEscalationLines: [
        '【通訊員・小嵐】警告！重力暴君聯同變異巨獸穿出星門，連地面防禦塔都受重力牽引！',
        '【機師・鐵雄】黑鋼超級機・霸同三體合體機・翔雙機出擊！合力劈開重力場！',
      ],
      operatorCommsLines: [
        '【通訊員・小嵐】第六章敵軍數值全面升級，建議起齊砲台網＋格納庫滿編 4 架巨大兵器再總攻！',
        '【作業員・阿強】就算對面係異界軍團都唔使怕，我哋秘密基地嘅地基係全宇宙最硬淨㗎！',
      ],
      heroJoinScenes: [
        {
          id: 'join_ch6_r2_duo',
          unitId: 'hero_h06',
          unitName: '雷霆戰神・霆＆秘術法師・幻',
          role: 'r2_hero',
          header: '★ 雙雄聯陣：雷霆與秘術封門戰',
          lines: [
            '【雷霆戰神・霆】異界嘅星門？就由我用神鎚將佢連根敲碎！',
            '【秘術法師・幻】冷靜啲，先由我鎖死空間座標，你再落雷——咁先可以一擊封門！',
            '【通訊員・小嵐】兩位 R2 英雄嘅合擊同步率直衝 100%，前線士氣大振！',
          ],
        },
        {
          id: 'join_ch6_giant_sync',
          unitId: 'giant_g02',
          unitName: '鐵雄＆凌空（雙機聯動）',
          role: 'giant_pilot',
          header: '★ 機師誓師：雙重巨大機聯動出擊',
          lines: [
            '【機師・鐵雄】凌空，你由高空牽制星門砲口，我喺地面正面衝鋒！',
            '【機師・凌空】收到！黑鋼超級機同三體合體機嘅聯動，絕對唔會輸畀任何異界兵器！',
          ],
        },
      ],
      bossTauntLines: [
        '【虛空斥候・裂星】呢個星球嘅防衛比想像中仲頑強……但喺虛空利刃面前，一切都會化為星塵！',
        '【量子機師・白蝕】我嘅量子機甲可以預測你哋 99% 嘅動作，掙扎只係浪費時間。',
        '【重力暴君・沉淵】感受十倍重力啦！你哋嘅秘密基地會連同成片大地一齊沉入深淵！',
        '【星門督軍・虛空】區區地表生命竟然企圖反抗星核帝國？等我親自將呢度抹除！',
      ],
      bossDefeatLines: [
        '【虛空斥候・裂星】竟然跟得上我嘅空間跳躍……不可思議！',
        '【量子機師・白蝕】計算失誤……人類嘅意志點解會超出機率模型？！',
        '【重力暴君・沉淵】重力核心崩潰……星門守唔住啦！',
        '【星門督軍・虛空】可惡……就算關閉深淵星門，頭頂上嘅「軌道要塞」都已經對準咗你哋個星球！',
      ],
      chapterClearLines: [
        '【通訊員・小嵐】星門督軍・虛空伏誅！秘術法師・幻同林教授成功封閉深淵星門！',
        '【星輝戰姬・耀】各位抬頭望！大氣層外出現一座遮天蔽日嘅「軌道要塞」，主砲正對住秘密基地！',
        '【司令・雷歐】既然佢哋喺天上挑釁，我哋就打上軌道！第七章・軌道要塞總攻，即刻啟動！',
      ],
    },
    seed: 20261209,
    mapWidth: 24,
    mapHeight: 24,
    startingFunds: 75000,
    startingFood: 600,
    enemyCommanderName: '星門督軍・虛空',
    enemyCommanderLevel: 96,
    enemyCommanderHp: 660,
    enemyCommanderAtk: 134,
    enemyCommanderDef: 76,
    enemyCommanderSpecial: 204,
    midBosses: [
      {
        id: 'mb_6_1',
        name: '虛空斥候・裂星',
        level: 84,
        maxHp: 540,
        atk: 118,
        def: 66,
        special: 178,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_6_2',
        name: '量子機師・白蝕',
        level: 88,
        maxHp: 575,
        atk: 124,
        def: 70,
        special: 188,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_6_3',
        name: '重力暴君・沉淵',
        level: 92,
        maxHp: 610,
        atk: 129,
        def: 73,
        special: 196,
        raidsBeforeDeploy: 1,
      },
    ],
    unlocks: ['深淵星門戰線', 'R2 英雄全面增援', '超重力防禦協同'],
    enemyGrowth: {
      devRatePerHour: 0.8,
      startingDevPoints: 28,
      baseCodename: '深淵星門橋頭堡',
      milestoneWarnings: [
        '空間潣漪擴大！星門督軍・虛空正嘅裂縫周邊構築異界橋頭堡，先遣部隊持續增援！',
        '警告！星核帝國量子研究艙完成解析，重力裝甲精銳開始編入來襲部隊！',
        '高危反應！星門格納庫開啟超重力閘，變異巨獸隨時穿過裂縫降臨！',
        '臨界狀態！深淵星門橋頭堡全面運作——必須即刻反攻封門，否則異界大軍將傾巢而出！',
      ],
    },
    waveComposition: {
      baseVillainCount: 2,
      extraFlyingFlankers: 2,
      armoredVanguardCount: 2,
      bossMaxPhases: 3,
      tacticalNote: '星門高速空襲編組：雙飛行側翼＋重力護衛，用冰／風壓制節奏。',
    },
  },
  {
    id: 7,
    title: '第七關：軌道要塞',
    briefing: '突破空降防線，擊潰軌道元帥・蒼穹滅！（情報：蒼穹滅弱點係🔫槍械／⚡電）',
    story: {
      chapterTitle: '第七章・軌道要塞總攻',
      chapterSubtitle: '星穹戰艦強襲平流層，直指軌道要塞元帥旗艦。',
      missionIntroLines: [
        '【通訊員・小嵐】軌道要塞開始降下高能轟炸！軌道元帥・蒼穹滅放出四支精英衛隊封鎖空域！',
        '【艦長・凱琳】星穹戰艦・光輝號已進入強襲軌道，隨時接載英雄小隊同合體機突入要塞外圍！',
        '【司令・雷歐】守住地面基地同時發動反攻——只要擊墜軌道要塞，暗黑星核神就再冇屏障！',
      ],
      waveLines: [
        '【通訊員・小嵐】軌道空降艙如雨點落地面！防禦砲台全開，英雄小隊頂住第一波衝擊！',
        '【星輝戰姬・耀】空中目標由我同赤金裝甲・曜包辦，地面兄弟放心壓上去！',
      ],
      bossEscalationLines: [
        '【通訊員・小嵐】雙子核心啟動超大型軌道機械巨獸，地表防護場正承受極限壓力！',
        '【五色護衛陣・全員】五色戰隊合體機・王，極限出力全開！一劍斬斷軌道砲火！',
      ],
      operatorCommsLines: [
        '【通訊員・小嵐】第七章有四位軌道強敵坐鎮，記住善用工場量產彈藥同糧食，打持久戰都絕唔怕！',
        '【林教授】我已經將五機合體同銀紅巨人嘅能量迴路連埋一齊，最後一戰就靠佢哋開路！',
      ],
      heroJoinScenes: [
        {
          id: 'join_ch7_r2_stars',
          unitId: 'hero_h09',
          unitName: '星輝戰姬・耀＆緋紅魔女・緋',
          role: 'r2_hero',
          header: '★ 軌道突破：雙星覺醒出擊',
          lines: [
            '【星輝戰姬・耀】軌道要塞嘅外層護盾好厚，但我嘅星輝極光砲啱啱好可以撕開個缺口！',
            '【緋紅魔女・緋】缺口一開，我就用緋紅混沌波將佢成座砲塔掀翻！',
            '【赤金裝甲・曜】兩位拍檔咁猛，我都唔可以執輸——荷電粒子砲全開跟上！',
          ],
        },
        {
          id: 'join_ch7_giant_escort',
          unitId: 'giant_g04',
          unitName: '明光＆凱琳艦長（軌道護航）',
          role: 'giant_pilot',
          header: '★ 軌道護航：光之巨人與星穹戰艦',
          lines: [
            '【光之守護者・明光】銀紅巨人・光，高速飛升至平流層！光輝號，左翼交畀我掩護！',
            '【艦長・凱琳】收到，明光！全艦推進器最大出力，直衝軌道元帥艦橋！',
          ],
        },
      ],
      bossTauntLines: [
        '【軌道砲將・紅蓮】軌道紅蓮砲蓄能完畢，喺焦土之中化為灰燼啦！',
        '【星盾守衛・銀壁】我嘅銀壁裝甲連隕石都撞唔穿，你哋點破我防？',
        '【電漿斬將・紫電】電漿雙刀一出，鋼鐵同裝甲都只係豆腐！',
        '【雙子核心・鏡影】你哋嘅招式我哋會原封不動反彈返去——絕望啦！',
        '【軌道元帥・蒼穹滅】竟然一路打上我嘅旗艦甲板？好，就喺萬丈高空分個高下！',
      ],
      bossDefeatLines: [
        '【軌道砲將・紅蓮】砲管熔毀……點解佢哋啲戰機咁靈活？！',
        '【星盾守衛・銀壁】不可能……五色必殺劍竟然劈開咗銀壁裝甲！',
        '【電漿斬將・紫電】我嘅紫電斬居然慢過佢哋一步……',
        '【雙子核心・鏡影】鏡像同步崩潰……雙子核心失控！',
        '【軌道元帥・蒼穹滅】旗艦墜落……但你哋睇吓太空深處，暗黑星核神・永夜已經完全蘇醒啦！',
      ],
      chapterClearLines: [
        '【通訊員・小嵐】軌道要塞徹底瓦解！全空域奪回，市民喺地面紛紛歡呼！',
        '【司令・雷歐】仲有最後一場硬仗——星核帝國嘅真正主宰「暗黑星核神・永夜」正降臨決戰之地！',
        '【蒼穹騎士・零】由第一章打到今日，秘密基地嘅每一個人都有份走到呢度。最後一章，一齊贏返嚟！',
      ],
    },
    seed: 20261210,
    mapWidth: 24,
    mapHeight: 24,
    startingFunds: 90000,
    startingFood: 650,
    enemyCommanderName: '軌道元帥・蒼穹滅',
    enemyCommanderLevel: 112,
    enemyCommanderHp: 800,
    enemyCommanderAtk: 156,
    enemyCommanderDef: 88,
    enemyCommanderSpecial: 238,
    midBosses: [
      {
        id: 'mb_7_1',
        name: '軌道砲將・紅蓮',
        level: 98,
        maxHp: 650,
        atk: 138,
        def: 78,
        special: 208,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_7_2',
        name: '星盾守衛・銀壁',
        level: 102,
        maxHp: 690,
        atk: 144,
        def: 82,
        special: 216,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_7_3',
        name: '電漿斬將・紫電',
        level: 106,
        maxHp: 730,
        atk: 148,
        def: 84,
        special: 224,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_7_4',
        name: '雙子核心・鏡影',
        level: 109,
        maxHp: 765,
        atk: 152,
        def: 86,
        special: 232,
        raidsBeforeDeploy: 1,
      },
    ],
    unlocks: ['高空攔截協定', '五機合體極限出力', '軌道反擊作戰'],
    enemyGrowth: {
      devRatePerHour: 0.88,
      startingDevPoints: 32,
      baseCodename: '軌道要塞地面錨點',
      milestoneWarnings: [
        '軌道空降艙持續落地！蒼穹滅嘅地面錨點正急速挖掘擴建，敵軍補給線大幅強化！',
        '警報！軌道四將嘅精英衛隊完成地面部署，高階強敵將同步壓境！',
        '紅色警報！錨點格納庫接收到軌道機械巨獸，超大型威脅已進入出擊倒數！',
        '極限壓制！軌道要塞與地面錨點全面連線——立即反攻摧毀錨點，切斷軌道砲火導引！',
      ],
    },
    waveComposition: {
      baseVillainCount: 3,
      extraFlyingFlankers: 2,
      armoredVanguardCount: 2,
      bossMaxPhases: 3,
      tacticalNote: '軌道三精銳＋空降雙翼聯攻，以槍械點射與雷電癱瘓火控！',
    },
  },
  {
    id: 8,
    title: '第八關：秘密基地之光',
    briefing: '全 8 章最終決戰！擊潰暗黑星核神・永夜！（情報：永夜弱點係🔥火／💣火砲）',
    story: {
      chapterTitle: '第八章・星核終極決戰',
      chapterSubtitle: '極夜籠罩大地，以秘密基地之光斬破永恆黑夜。',
      missionIntroLines: [
        '【通訊員・小嵐】全頻道警報！暗黑星核神・永夜率領永夜近衛同星核代行者降臨地表，天地瞬間化為極夜！',
        '【司令・雷歐】秘密基地由第一日開挖一格軟土起，已經成長為全人類最後嘅堡壘！今日就係決戰之日！',
        '【林教授】全動力室最大出力！無論係英雄、博士、作業員定巨大機師——將我哋全部希望，押喺最後一戰！',
      ],
      waveLines: [
        '【通訊員・小嵐】永夜大軍遮蔽地平線，但基地上空嘅探照燈同砲台依然閃耀！全軍迎擊！',
        '【蒼穹騎士・零】無論黑夜有幾深，只要我哋仲企喺度，黎明就一定會嚟！全員衝鋒！',
      ],
      bossEscalationLines: [
        '【通訊員・小嵐】星核巨獸群同永夜本體同步釋放滅世波動，基地地基劇烈震動！',
        '【全體巨大機師】黑鋼霸、三體翔、五色王、銀紅光、光輝號——全機一齊出擊，以秘密基地之光斬破永夜！',
      ],
      operatorCommsLines: [
        '【通訊員・小嵐】司令官，呢度係最後一關啦！打低暗黑星核神・永夜，就可以為成個戰役寫上最光輝嘅結局！',
        '【作業員・阿強】地底每一條走廊、每一塊鋼板都係我哋親手砌出嚟，絕唔會畀永夜拆爛！',
      ],
      heroJoinScenes: [
        {
          id: 'join_ch8_all_heroes',
          unitId: 'hero_h05',
          unitName: '全體 R1＆R2 英雄總集結',
          role: 'r2_hero',
          header: '★ 最終誓師：傳奇英雄全軍集結',
          lines: [
            '【星盾隊長・盾】狼牙、曜、結、巖、霆、幻、影、耀、緋——所有戰友全部就位！',
            '【鋼爪浪人・狼牙】講咁多廢話做咩，去斬爆個乜鬼星核神返嚟慶功啦！',
            '【蛛影遊俠・結】今次我一定唔會遲到——大家，一齊守住我哋嘅城市！',
          ],
        },
        {
          id: 'join_ch8_all_giants',
          unitId: 'giant_g03',
          unitName: '全體巨大機器人機師總動員',
          role: 'giant_pilot',
          header: '★ 最終誓師：巨大守護機全機升空',
          lines: [
            '【機師・鐵雄】格納庫全部閘門開啟！阿豪、凌空、明光、凱琳艦長，準備好未？',
            '【五色護衛陣・全員】五色合體機・王，全力共鳴！將全基地嘅信念化作最後一劍！',
            '【通訊員・小嵐】全部發射井通暢無阻——各位，一定要平安凱旋返嚟呀！',
          ],
        },
      ],
      bossTauntLines: [
        '【永夜近衛・赤蝕】喺赤蝕之月下，所有抵抗都只係徒勞！',
        '【永夜近衛・蒼凍】時間同熱血都會喺蒼凍之中凝固！',
        '【永夜近衛・金雷】審判之雷落下之時，秘密基地將不復存在！',
        '【星核代行者・真零式】我係超越舊零式嘅完美代行者——睇你哋點跨過我！',
        '【暗黑星核神・永夜】渺小嘅地底守望者……竟然走到神座之前？就用你哋嘅微光，試吓照亮永恆黑夜啦！',
      ],
      bossDefeatLines: [
        '【永夜近衛・赤蝕】赤蝕熄滅……人類點解仲未屈服？！',
        '【永夜近衛・蒼凍】寒冰碎裂……好刺眼嘅光芒……',
        '【永夜近衛・金雷】竟然連神雷都被盾同劍擋晒落嚟……',
        '【星核代行者・真零式】完美機體竟然敗於羈絆……原來呢種力量叫作希望……',
        '【暗黑星核神・永夜】唔可能！區區一個地下秘密基地嘅微光……竟然真係撕裂咗永夜？！星核……崩解中……',
      ],
      chapterClearLines: [
        '【通訊員・小嵐】確認目標徹底消滅！暗黑星核神・永夜崩解，籠罩大地嘅黑雲全面散去！',
        '【司令・雷歐】我哋做到啦！！全八章戰役——秘密基地，完全勝利！',
      ],
      endingLines: [
        '【結局・黎明降臨】隨住最後一道五色必殺劍光劃破天際，暗黑星核徹底化為無害嘅星塵消散於晨風之中。',
        '【通訊員・小嵐】雷達全面歸零！所有敵方信號消失，太陽終於重新照喺我哋座城市上面啦！',
        '【蒼穹騎士・零】五色戰隊合體機安全返航格納庫！各位英雄、各位機師，辛苦晒！',
        '【光之守護者・明光】呢場勝利唔止屬於前線戰士，仲屬於地底每一個挖隧道、起動力室、日夜趕工嘅夥伴。',
        '【司令・雷歐】向全體隊員致敬！從今日起，世界迎嚟真正嘅和平！',
      ],
      epilogueLines: [
        '【後記・秘密基地之光】三個月後——地面嘅百貨店、農田同溫泉人頭湧湧，市民喺陽光下重拾笑臉。',
        '【林教授】研究室已經轉型做和平能源中心，不過為咗以防萬一，格納庫入面啲巨大機器人仲係日日擦到立立令！',
        '【作業員・阿強】係呀！阿輝同我仲喺地底起咗間紀念館，記錄住由第一章到第八章每一場熱血戰役！',
        '【通訊員・小嵐】司令官，下一批新兵今日報到啦！無論將來仲有咩威脅，只要呢度嘅燈火仲著住——',
        '【司令・雷歐】秘密基地，就會永遠喺地底守護呢座城市！感謝遊玩《秘密基地》——全八章・完！',
      ],
    },
    seed: 20261211,
    mapWidth: 24,
    mapHeight: 24,
    startingFunds: 120000,
    startingFood: 750,
    enemyCommanderName: '暗黑星核神・永夜',
    enemyCommanderLevel: 130,
    enemyCommanderHp: 960,
    enemyCommanderAtk: 180,
    enemyCommanderDef: 102,
    enemyCommanderSpecial: 276,
    midBosses: [
      {
        id: 'mb_8_1',
        name: '永夜近衛・赤蝕',
        level: 114,
        maxHp: 780,
        atk: 158,
        def: 90,
        special: 242,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_8_2',
        name: '永夜近衛・蒼凍',
        level: 118,
        maxHp: 825,
        atk: 164,
        def: 94,
        special: 252,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_8_3',
        name: '永夜近衛・金雷',
        level: 122,
        maxHp: 870,
        atk: 170,
        def: 96,
        special: 262,
        raidsBeforeDeploy: 1,
      },
      {
        id: 'mb_8_4',
        name: '星核代行者・真零式',
        level: 126,
        maxHp: 920,
        atk: 176,
        def: 100,
        special: 270,
        raidsBeforeDeploy: 1,
      },
    ],
    unlocks: ['全 8 章制霸稱號', '終極結局與後記', '傳奇秘密基地檔案'],
    enemyGrowth: {
      devRatePerHour: 0.96,
      startingDevPoints: 36,
      baseCodename: '永夜星核神殿',
      milestoneWarnings: [
        '極夜蔓延！暗黑星核神・永夜嘅星核神殿正吞噬地層，敵方開發速度前所未見！',
        '最高警戒！永夜近衛與星核代行者完成覺醒，精銳反派將伴隨每一波襲擊降臨！',
        '滅世波動！神殿格納庫孕育出星核巨獸群，基地地基開始劇烈震動！',
        '永夜降臨！星核神殿已達終極戰力——以秘密基地之光反攻神殿，為全八章寫下結局！',
      ],
    },
    waveComposition: {
      baseVillainCount: 3,
      extraFlyingFlankers: 2,
      armoredVanguardCount: 2,
      bossMaxPhases: 3,
      tacticalNote: '終極星核混編總攻：三精銳＋空地護衛＋三階段巨獸，以烈焰與重砲破核！',
    },
  },
];

export function getMissionById(id: number): MissionConfig {
  return MISSIONS.find((m) => m.id === id) ?? MISSIONS[0]!;
}

export function getMissionStoryBriefing(id: number): ChapterStoryBriefing {
  return getMissionById(id).story;
}

export function getHeroJoinStoryBeat(unitIdOrName: string): HeroJoinStoryBeat | undefined {
  const key = unitIdOrName.trim();
  if (!key) return undefined;
  for (const mission of MISSIONS) {
    const scenes = mission.story.heroJoinScenes;
    if (!scenes) continue;
    const found = scenes.find(
      (s) =>
        s.id === key ||
        (s.unitId !== undefined && s.unitId === key) ||
        key.includes(s.unitName) ||
        s.unitName.includes(key)
    );
    if (found) return found;
  }
  return undefined;
}

export type OnboardingStepId = 'dig' | 'build' | 'research' | 'factory' | 'sortie';

export interface OnboardingStepSpec {
  id: OnboardingStepId;
  shortTitle: string;
  checklistLabel: string;
  prompt: string;
  commsLine: string;
}

export interface EarlyMonsterSpec {
  id: string;
  name: string;
  hp: number;
  atk: number;
  def: number;
  special: number;
  commsAlertLines: string[];
  victoryLine: string;
  retreatLine: string;
}

export const ONBOARDING_STEP_ORDER: readonly OnboardingStepId[] = [
  'dig',
  'build',
  'research',
  'factory',
  'sortie',
] as const;

export const ONBOARDING_STEPS: readonly OnboardingStepSpec[] = [
  {
    id: 'dig',
    shortTitle: '挖地',
    checklistLabel: '挖地開闢空間',
    prompt: '揀底欄 [2]挖地，點擊發光地下軟土開闢空間！',
    commsLine: '司令官！歡迎進駐秘密基地！第一步請揀底欄 [2]挖地，點擊地下軟土開闢擴建空間！',
  },
  {
    id: 'build',
    shortTitle: '起房',
    checklistLabel: '興建地下房間',
    prompt: '開右上「建造」起【動力室】同相鄰【研究室】！',
    commsLine: '開挖漂亮！第二步打開右上角「建造」，先起【動力室】供電，再喺旁邊起【研究室】！',
  },
  {
    id: 'research',
    shortTitle: '研發',
    checklistLabel: '啟動一項研發',
    prompt: '去右上「研產」分頁，點擊任何項目啟動研發！',
    commsLine: '地下房間已經動工！第三步確保有通電【研究室】後，去「研產」啟動一項研發！',
  },
  {
    id: 'factory',
    shortTitle: '產彈',
    checklistLabel: '起工場生產彈藥',
    prompt: '喺動力室旁起【工場】，再入「研產→專項生產」產彈！',
    commsLine: '研發啟動成功！第四步請於「建造」在動力室旁起【工場】，再去「研產→專項生產」生產彈藥，為砲台同反攻備戰！',
  },
  {
    id: 'sortie',
    shortTitle: '出擊',
    checklistLabel: '出擊迎戰怪獸',
    prompt: '小型怪獸迫近地面！按 [K] 或去「戰略」出擊！',
    commsLine: '緊急通報！雷達捕捉到小型先遣怪獸迫近地面入口！請按 [K] 或開「戰略」出擊迎敵！',
  },
] as const;

export const EARLY_ONBOARDING_MONSTER: EarlyMonsterSpec = {
  id: 'early_scout_monster',
  name: '小型斥候怪獸・牙獸',
  hp: 165,
  atk: 18,
  def: 10,
  special: 28,
  commsAlertLines: [
    '⚠ 緊急警報！暗黑帝國派出【小型斥候怪獸・牙獸】突襲秘密基地地面入口！',
    '呢隻先遣怪獸體型較細，正好俾英雄小隊熱身！全員出擊，守住秘密基地！',
  ],
  victoryLine:
    '🎉 漂亮一仗！成功擊退【小型斥候怪獸・牙獸】（戰利品 +1,500 萬、繳獲彈藥 +10 發）！新手引導完成，司令官可以自由擴建基地！',
  retreatLine:
    '⚠ 劇情通報：先遣怪獸【牙獸】完成外圍火力試探後暫時撤回暗影據點！我方英雄已安全返入基地重整，擴建設施後隨時可按 [K] 或於「戰略」主動出擊！',
};

export function getOnboardingStepSpec(id: OnboardingStepId): OnboardingStepSpec {
  return ONBOARDING_STEPS.find((s) => s.id === id) ?? ONBOARDING_STEPS[0]!;
}
