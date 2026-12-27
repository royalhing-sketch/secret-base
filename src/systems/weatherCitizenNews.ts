import type { FactionId } from '../data/goods';
import { SURFACE_FACILITIES, type SurfaceFacilityId } from '../data/rooms';

/**
 * 批16：天氣・市民反應・新聞跑馬燈／日報連動系統
 * - 4 種天氣（晴朗／大雨／濃霧／颱風），每日換日或敵波來襲時變化
 * - 影響地面戰視野（射程）、命中率、移動速度與地上設施每日收入
 * - 市民滿意度（0..100）與恐慌值（0..100）受戰鬥、地上設施與天氣影響，並反過來影響地上收入與民意
 * - 繁體中文廣東話新聞跑馬燈與《基地日報》快訊，存檔完全向後兼容
 */

export type WeatherId = 'sunny' | 'rain' | 'fog' | 'typhoon';

export type NewsCategory = 'weather' | 'citizen' | 'battle' | 'facility';

export interface WeatherSpec {
  id: WeatherId;
  label: string;
  icon: string;
  accentHex: number;
  accentCss: string;
  /** 地面戰視野／射程倍率 */
  visionMult: number;
  /** 地面戰命中率（<1 時有機會偏斜失手） */
  accuracyMult: number;
  /** 地面戰單位移動速度倍率 */
  moveSpeedMult: number;
  /** 地上偽裝設施收入倍率 */
  surfaceIncomeMult: number;
  /** 每日市民滿意度變化 */
  dailySatisfactionDelta: number;
  /** 每日市民恐慌值變化 */
  dailyPanicDelta: number;
  shortEffect: string;
  cantoneseFlavor: string;
}

export const WEATHER_SPECS: Record<WeatherId, WeatherSpec> = {
  sunny: {
    id: 'sunny',
    label: '晴朗',
    icon: '☀',
    accentHex: 0xf2c14e,
    accentCss: '#f2c14e',
    visionMult: 1.0,
    accuracyMult: 1.0,
    moveSpeedMult: 1.0,
    surfaceIncomeMult: 1.15,
    dailySatisfactionDelta: 2,
    dailyPanicDelta: -3,
    shortEffect: '視野100%・命中100%・移速100%・地上收入+15%',
    cantoneseFlavor: '天朗氣清，街坊出街行街食飯，地上生意旺到爆！',
  },
  rain: {
    id: 'rain',
    label: '大雨',
    icon: '🌧',
    accentHex: 0x38b6d9,
    accentCss: '#38b6d9',
    visionMult: 0.9,
    accuracyMult: 0.92,
    moveSpeedMult: 0.88,
    surfaceIncomeMult: 0.9,
    dailySatisfactionDelta: -1,
    dailyPanicDelta: 1,
    shortEffect: '視野-10%・命中-8%・移速-12%・地上收入-10%',
    cantoneseFlavor: '落狗屎咁大雨，路面濕滑行軍慢，得溫泉同旅館仲有人幫襯。',
  },
  fog: {
    id: 'fog',
    label: '濃霧',
    icon: '🌫',
    accentHex: 0xaebbc9,
    accentCss: '#aebbc9',
    visionMult: 0.7,
    accuracyMult: 0.82,
    moveSpeedMult: 0.92,
    surfaceIncomeMult: 0.95,
    dailySatisfactionDelta: -1,
    dailyPanicDelta: 4,
    shortEffect: '視野-30%・命中-18%・移速-8%・地上收入-5%',
    cantoneseFlavor: '成個市區大霧到伸手不見五指，砲台視野大縮，街坊驚有怪獸摸黑偷襲。',
  },
  typhoon: {
    id: 'typhoon',
    label: '颱風',
    icon: '🌀',
    accentHex: 0xc9363d,
    accentCss: '#c9363d',
    visionMult: 0.75,
    accuracyMult: 0.8,
    moveSpeedMult: 0.76,
    surfaceIncomeMult: 0.7,
    dailySatisfactionDelta: -5,
    dailyPanicDelta: 10,
    shortEffect: '視野-25%・命中-20%・移速-24%・地上收入-30%',
    cantoneseFlavor: '八號風球高掛！狂風暴雨吹到地面部隊企唔穩，商舖落閘客流大減！',
  },
};

export const ALL_WEATHER_IDS: readonly WeatherId[] = ['sunny', 'rain', 'fog', 'typhoon'];

export interface NewsItem {
  id: number;
  day: number;
  category: NewsCategory;
  headline: string;
  urgent?: boolean;
}

export interface WeatherCitizenNewsSaveState {
  currentWeather: WeatherId;
  forecastWeather: WeatherId;
  satisfaction: number;
  panic: number;
  news: NewsItem[];
  nextNewsId: number;
}

export interface WeatherCitizenNewsHudSnapshot {
  weather: WeatherSpec;
  forecastWeather: WeatherSpec;
  satisfaction: number;
  panic: number;
  citizenMoodLabel: string;
  citizenMoodColor: string;
  citizenIncomeMult: number;
  combinedSurfaceIncomeMult: number;
  hasBroadcastPr: boolean;
  news: NewsItem[];
  latestHeadline: string;
}

const MAX_NEWS_ITEMS = 16;

function clamp100(v: number): number {
  if (!Number.isFinite(v)) return 50;
  return Math.max(0, Math.min(100, Math.round(v)));
}

export function isWeatherId(value: unknown): value is WeatherId {
  return value === 'sunny' || value === 'rain' || value === 'fog' || value === 'typhoon';
}

/**
 * 批22：市民滿意度對地上設施收入嘅線性倍率（0.70x–1.30x 封底封頂，高恐慌時溫和下修仍保底 0.70x）
 */
export function computeSatisfactionIncomeMult(
  satisfaction: number,
  panic: number
): number {
  const sat = clamp100(satisfaction);
  const pan = clamp100(panic);
  const linearBase = 0.7 + (sat / 100) * 0.6;
  const panicDrag = pan > 50 ? ((pan - 50) / 50) * 0.14 : 0;
  const clamped = Math.max(0.7, Math.min(1.3, linearBase - panicDrag));
  return Number(clamped.toFixed(2));
}

export function getCitizenMoodMeta(
  satisfaction: number,
  panic: number
): { label: string; color: string; incomeMult: number; supportDelta: number } {
  const incomeMult = computeSatisfactionIncomeMult(satisfaction, panic);
  if (panic >= 70) {
    return { label: '全城恐慌', color: '#c9363d', incomeMult, supportDelta: -3 };
  }
  if (panic >= 45) {
    return { label: '人心惶惶', color: '#d96b27', incomeMult, supportDelta: -1 };
  }
  if (satisfaction >= 80 && panic <= 25) {
    return { label: '安居樂業', color: '#3ea85b', incomeMult, supportDelta: 2 };
  }
  if (satisfaction >= 60) {
    return { label: '平穩繁榮', color: '#38b6d9', incomeMult, supportDelta: 1 };
  }
  if (satisfaction < 35) {
    return { label: '怨聲載道', color: '#d96b27', incomeMult, supportDelta: -2 };
  }
  return { label: '尚算平靜', color: '#aebbc9', incomeMult, supportDelta: 0 };
}

export class WeatherCitizenNewsSystem {
  public currentWeather: WeatherId = 'sunny';
  public forecastWeather: WeatherId = 'rain';
  public satisfaction = 65;
  public panic = 15;
  public news: NewsItem[] = [];
  private nextNewsId = 1;
  private hasBroadcastPr = false;

  constructor(rng: () => number = Math.random) {
    this.reset(1, 'justice', rng);
  }

  public reset(day = 1, faction: FactionId = 'justice', rng: () => number = Math.random): void {
    this.currentWeather = 'sunny';
    this.forecastWeather = this.pickNextWeather('sunny', day + 1, rng);
    this.satisfaction = 65;
    this.panic = 15;
    this.hasBroadcastPr = false;
    this.news = [];
    this.nextNewsId = 1;

    const orgTitle = faction === 'evil' ? '神秘財團' : '防衛組織';
    this.pushNews(
      day,
      'weather',
      `【天文台】今日天氣晴朗，預料明日轉為「${WEATHER_SPECS[this.forecastWeather].label}」。`
    );
    this.pushNews(
      day,
      'citizen',
      `【社區日報】市面一片祥和，街坊對地上新建設充滿期待（${orgTitle}偽裝正常運作中）。`
    );
  }

  public getWeatherSpec(): WeatherSpec {
    return WEATHER_SPECS[this.currentWeather];
  }

  public getForecastSpec(): WeatherSpec {
    return WEATHER_SPECS[this.forecastWeather];
  }

  /**
   * 天氣 × 市民滿意度對地上設施每日收入嘅綜合倍率（封底 0.55x、封頂 1.45x 防經濟崩潰或膨脹）
   */
  public getCombinedSurfaceIncomeMult(): number {
    const wMult = WEATHER_SPECS[this.currentWeather].surfaceIncomeMult;
    const cMult = getCitizenMoodMeta(this.satisfaction, this.panic).incomeMult;
    const clamped = Math.max(0.55, Math.min(1.45, wMult * cMult));
    return Number(clamped.toFixed(2));
  }

  public pushNews(
    day: number,
    category: NewsCategory,
    headline: string,
    urgent = false
  ): void {
    this.news.unshift({
      id: this.nextNewsId++,
      day: Math.max(1, Math.floor(day)),
      category,
      headline,
      ...(urgent ? { urgent: true } : {}),
    });
    if (this.news.length > MAX_NEWS_ITEMS) {
      this.news.length = MAX_NEWS_ITEMS;
    }
  }

  private pickNextWeather(
    prev: WeatherId,
    day: number,
    rng: () => number
  ): WeatherId {
    // 根據季節循環與隨機權重決定下一日天氣，避免連續打風過多
    const r = rng();
    const isTyphoonSeason = day % 8 === 0 || day % 8 === 7;
    if (prev === 'typhoon') {
      if (r < 0.48) return 'rain';
      if (r < 0.78) return 'sunny';
      return 'fog';
    }
    if (isTyphoonSeason && r < 0.28) {
      return 'typhoon';
    }
    if (r < 0.42) return 'sunny';
    if (r < 0.68) return 'rain';
    if (r < 0.87) return 'fog';
    return 'typhoon';
  }

  /**
   * 每日換日更新：切換天氣、結算地上設施與天氣對市民滿意／恐慌嘅影響，並產生《基地日報》短訊
   */
  public onDayAdvance(
    day: number,
    surfaceTypes: readonly SurfaceFacilityId[],
    farmCount: number,
    faction: FactionId,
    rng: () => number
  ): { supportDelta: number; weatherChanged: boolean; summaryEvent: string } {
    const prevWeather = this.currentWeather;
    this.currentWeather = this.forecastWeather;
    this.forecastWeather = this.pickNextWeather(this.currentWeather, day + 1, rng);
    const weatherChanged = prevWeather !== this.currentWeather;

    const wSpec = WEATHER_SPECS[this.currentWeather];
    const countOf = (id: SurfaceFacilityId): number =>
      surfaceTypes.filter((t) => t === id).length;

    const deptCount = countOf('dept_store');
    const onsenCount = countOf('onsen');
    const hotelCount = countOf('hotel');
    const hospitalCount = countOf('hospital');
    const broadcastCount = countOf('broadcast');
    this.hasBroadcastPr = broadcastCount > 0;

    // 1. 天氣對市民滿意／恐慌影響
    let satDelta = wSpec.dailySatisfactionDelta;
    let panicDelta = wSpec.dailyPanicDelta;

    // 落雨有溫泉／旅館可緩和市民不滿
    if (this.currentWeather === 'rain' && (onsenCount > 0 || hotelCount > 0)) {
      satDelta += 2;
    }
    // 打風／濃霧有醫院或放送局可大幅減緩恐慌
    if (panicDelta > 0 && (hospitalCount > 0 || broadcastCount > 0)) {
      panicDelta = Math.max(1, Math.round(panicDelta * 0.5));
    }

    // 2. 地上設施每日正面回饋
    const amenitySat =
      Math.min(4, deptCount + onsenCount * 2 + hotelCount + Math.floor(farmCount / 2));
    const calmBonus = hospitalCount * 3 + broadcastCount * 2;
    satDelta += amenitySat;
    panicDelta -= calmBonus;

    // 自然冷靜回歸：無大事故時恐慌慢慢回落
    if (this.panic > 20 && panicDelta <= 0) {
      panicDelta -= 2;
    }

    this.satisfaction = clamp100(this.satisfaction + satDelta);
    this.panic = clamp100(this.panic + panicDelta);

    const mood = getCitizenMoodMeta(this.satisfaction, this.panic);

    // 3. 產生每日新聞
    const nextSpec = WEATHER_SPECS[this.forecastWeather];
    const weatherNewsMap: Record<WeatherId, string> = {
      sunny: `【天文台】Day ${day} 晴空萬里！地上商戶生意增 15%，預計明日${nextSpec.label}。`,
      rain:
        onsenCount > 0
          ? `【天文台】Day ${day} 大雨滂沱，地面行軍減慢，唔少街坊走去浸溫泉避雨！`
          : `【天文台】Day ${day} 落大雨路面濕滑，地面戰視野與移速下降，商場人流微跌。`,
      fog: `【天文台】Day ${day} 濃霧鎖城！砲台與遠程視野減 30%，街坊擔心怪獸趁霧來襲。`,
      typhoon: `【天文台】Day ${day} 八號風球高掛！地面移速 -24%、命中 -20%，商舖停業收入大減 30%！`,
    };
    this.pushNews(
      day,
      'weather',
      weatherNewsMap[this.currentWeather],
      this.currentWeather === 'typhoon'
    );

    if (this.panic >= 65) {
      this.pushNews(
        day,
        'citizen',
        broadcastCount > 0
          ? `【緊急廣播】放送局呼籲街坊冷靜！目前市面恐慌指數 ${this.panic}，超市罐頭被搶購一空。`
          : `【街坊直擊】全城恐慌指數飆至 ${this.panic}！市民搶購廁紙罐頭，地上商舖客流大跌。`,
        true
      );
    } else if (this.satisfaction >= 80 && this.panic <= 25) {
      this.pushNews(
        day,
        'citizen',
        `【社區專題】街坊滿意度高達 ${this.satisfaction}！大家都讚呢區配套一流，地上設施收入額外 +20%！`
      );
    } else if (deptCount + onsenCount + hotelCount > 0 && day % 2 === 0) {
      const starFac =
        onsenCount > 0 ? '溫泉' : deptCount > 0 ? '百貨店' : '旅館';
      this.pushNews(
        day,
        'facility',
        `【市面直擊】地上【${starFac}】今日客似雲來，市民滿意度 ${this.satisfaction}（${mood.label}）。`
      );
    } else if (faction === 'evil' && day % 3 === 0) {
      this.pushNews(
        day,
        'citizen',
        `【八卦周刊】有市民話地底成日傳來奇怪震動，但偽裝商場照常營業未起疑心。`
      );
    }

    const summaryEvent = `${wSpec.icon} Day ${day} 天氣【${wSpec.label}】｜市民：${mood.label}（滿意 ${this.satisfaction}／恐慌 ${this.panic}，地上收入 ×${this.getCombinedSurfaceIncomeMult().toFixed(2)}）。`;
    return {
      supportDelta: mood.supportDelta,
      weatherChanged,
      summaryEvent,
    };
  }

  /**
   * 敵波來襲時連動：有機會觸發天氣突變（例如 Boss 波帶嚟濃霧／颱風）、拉高市民恐慌、發佈號外
   */
  public onWaveArrival(
    day: number,
    waveNumber: number,
    isBoss: boolean,
    isCounterattack: boolean,
    faction: FactionId,
    rng: () => number
  ): { weatherShifted: boolean; newWeather: WeatherId } {
    let weatherShifted = false;
    if (!isCounterattack) {
      const shiftChance = isBoss ? 0.55 : 0.25;
      if (rng() < shiftChance) {
        const pool: WeatherId[] = isBoss
          ? ['typhoon', 'fog', 'rain']
          : ['rain', 'fog', 'sunny', 'typhoon'];
        const picked = pool[Math.floor(rng() * pool.length)] ?? 'rain';
        if (picked !== this.currentWeather) {
          this.currentWeather = picked;
          weatherShifted = true;
        }
      }
      const panicGain = isBoss ? 15 : 9;
      const actualPanicGain = this.hasBroadcastPr
        ? Math.max(4, Math.round(panicGain * 0.7))
        : panicGain;
      this.panic = clamp100(this.panic + actualPanicGain);
      this.satisfaction = clamp100(this.satisfaction - (isBoss ? 4 : 2));

      const wSpec = WEATHER_SPECS[this.currentWeather];
      const weatherTag = weatherShifted
        ? `天色突變【${wSpec.icon}${wSpec.label}】！`
        : `目前天氣【${wSpec.icon}${wSpec.label}】。`;
      const enemyWord = faction === 'evil' ? '正義英雄部隊' : '神秘怪獸軍團';
      this.pushNews(
        day,
        'battle',
        `【突發號外】第 ${waveNumber} 波${enemyWord}${isBoss ? '（頭目級）' : ''}逼近市區！${weatherTag}市民恐慌升至 ${this.panic}！`,
        true
      );
    } else {
      this.pushNews(
        day,
        'battle',
        `【前線快報】我方主動出擊反攻敵方據點，街坊透過電視直播緊貼戰況！`
      );
    }
    return { weatherShifted, newWeather: this.currentWeather };
  }

  /**
   * 地面戰結果連動：勝仗大幅安撫市民、敗仗引發恐慌潮，並更新《基地日報》
   */
  public onBattleResult(
    day: number,
    victory: boolean,
    isCounterattack: boolean,
    wavesCleared: number,
    faction: FactionId
  ): void {
    const heroWord = faction === 'evil' ? '我方王牌怪人' : '英雄部隊';
    if (victory) {
      const panicDrop = isCounterattack ? 15 : 12;
      const satGain = isCounterattack ? 9 : 7;
      this.panic = clamp100(this.panic - panicDrop);
      this.satisfaction = clamp100(this.satisfaction + satGain);
      this.pushNews(
        day,
        'battle',
        isCounterattack
          ? `【大捷號外】${heroWord}反攻凱旋！市民拍爛手掌，滿意度升至 ${this.satisfaction}！`
          : `【戰報】成功擊退第 ${Math.max(1, wavesCleared)} 波來襲！街坊鬆一口氣（恐慌降至 ${this.panic}、滿意 ${this.satisfaction}）。`
      );
    } else {
      this.panic = clamp100(this.panic + (isCounterattack ? 8 : 20));
      this.satisfaction = clamp100(this.satisfaction - (isCounterattack ? 4 : 10));
      this.pushNews(
        day,
        'battle',
        isCounterattack
          ? `【前線消息】反攻受阻撤退，市面氣氛轉趨緊張（恐慌 ${this.panic}）。`
          : `【緊急警報】地面防線失守！市區陷入混亂，市民恐慌飆升至 ${this.panic}！`,
        true
      );
    }
  }

  /**
   * 地上設施建造／拆除連動：直接影響市民滿意度與恐慌值，並發佈社區快訊
   */
  public onSurfaceFacilityChanged(
    day: number,
    action: 'build' | 'demolish',
    facilityType: SurfaceFacilityId,
    surfaceTypesAfter: readonly SurfaceFacilityId[]
  ): void {
    this.hasBroadcastPr = surfaceTypesAfter.includes('broadcast');
    const facName = SURFACE_FACILITIES[facilityType]?.name ?? facilityType;

    if (action === 'build') {
      const satMap: Record<SurfaceFacilityId, number> = {
        dept_store: 6,
        onsen: 8,
        hotel: 6,
        hospital: 7,
        broadcast: 4,
        farm: 3,
      };
      const panicDropMap: Record<SurfaceFacilityId, number> = {
        dept_store: 2,
        onsen: 4,
        hotel: 2,
        hospital: 10,
        broadcast: 8,
        farm: 2,
      };
      this.satisfaction = clamp100(this.satisfaction + (satMap[facilityType] ?? 4));
      this.panic = clamp100(this.panic - (panicDropMap[facilityType] ?? 2));

      const buildLine: Record<SurfaceFacilityId, string> = {
        dept_store: `【開張大吉】全新【百貨店】隆重開幕，街坊排長龍掃貨，滿意度升至 ${this.satisfaction}！`,
        onsen: `【社區喜訊】新【溫泉】正式啟用！街坊大讚浸完舒筋活絡，滿意度 +8！`,
        hotel: `【旅遊快訊】全新【旅館】落成吸引外區旅客，帶旺周邊生意！`,
        hospital: `【民生快訊】新【醫院】投入服務！市民安心晒，恐慌值即跌至 ${this.panic}！`,
        broadcast: `【傳媒動態】【放送局】開台廣播！有助穩定民心及宣傳百貨店銷量！`,
        farm: `【農業消息】地上新開【農田】綠油油一片，街坊讚糧食供應有保障！`,
      };
      this.pushNews(day, 'facility', buildLine[facilityType] ?? `【設施】地上新建【${facName}】。`);
    } else {
      this.satisfaction = clamp100(this.satisfaction - 3);
      this.pushNews(
        day,
        'facility',
        `【社區變動】地上【${facName}】已經清拆，有街坊表示唔捨得（滿意度 ${this.satisfaction}）。`
      );
    }
  }

  /**
   * 批22：怪獸／敵軍破壞城市地上設施或入口時直接影響市民滿意度與恐慌，並觸發號外新聞
   */
  public onCityDamaged(
    day: number,
    facilityName: string,
    destroyed: boolean,
    isMonsterAttack = false
  ): void {
    const satDrop = destroyed ? (isMonsterAttack ? 8 : 6) : 2;
    const rawPanicGain = destroyed ? (isMonsterAttack ? 12 : 9) : 3;
    const panicGain = this.hasBroadcastPr
      ? Math.max(1, Math.round(rawPanicGain * 0.72))
      : rawPanicGain;

    this.satisfaction = clamp100(this.satisfaction - satDrop);
    this.panic = clamp100(this.panic + panicGain);

    if (destroyed) {
      const mult = this.getCombinedSurfaceIncomeMult();
      this.pushNews(
        day,
        'battle',
        `【災情快報】${isMonsterAttack ? '怪獸' : '敵軍'}摧毀地上【${facilityName}】！市民滿意度跌至 ${this.satisfaction}（地上收入倍率 ×${mult.toFixed(2)}）！`,
        true
      );
    }
  }

  public getHudSnapshot(): WeatherCitizenNewsHudSnapshot {
    const weather = WEATHER_SPECS[this.currentWeather];
    const forecastWeather = WEATHER_SPECS[this.forecastWeather];
    const mood = getCitizenMoodMeta(this.satisfaction, this.panic);
    const combinedSurfaceIncomeMult = this.getCombinedSurfaceIncomeMult();
    return {
      weather,
      forecastWeather,
      satisfaction: this.satisfaction,
      panic: this.panic,
      citizenMoodLabel: mood.label,
      citizenMoodColor: mood.color,
      citizenIncomeMult: mood.incomeMult,
      combinedSurfaceIncomeMult,
      hasBroadcastPr: this.hasBroadcastPr,
      news: this.news.slice(0, MAX_NEWS_ITEMS),
      latestHeadline: this.news[0]?.headline ?? '【基地日報】市面一切正常。',
    };
  }

  public toSaveState(): WeatherCitizenNewsSaveState {
    return {
      currentWeather: this.currentWeather,
      forecastWeather: this.forecastWeather,
      satisfaction: this.satisfaction,
      panic: this.panic,
      news: this.news.slice(0, MAX_NEWS_ITEMS).map((n) => ({ ...n })),
      nextNewsId: this.nextNewsId,
    };
  }

  public hydrateFromSave(
    raw: Partial<WeatherCitizenNewsSaveState> | undefined,
    day: number,
    faction: FactionId,
    surfaceTypes: readonly SurfaceFacilityId[],
    rng: () => number
  ): void {
    this.hasBroadcastPr = surfaceTypes.includes('broadcast');
    if (!raw || typeof raw !== 'object') {
      this.reset(day, faction, rng);
      this.hasBroadcastPr = surfaceTypes.includes('broadcast');
      return;
    }
    this.currentWeather = isWeatherId(raw.currentWeather) ? raw.currentWeather : 'sunny';
    this.forecastWeather = isWeatherId(raw.forecastWeather)
      ? raw.forecastWeather
      : this.pickNextWeather(this.currentWeather, day + 1, rng);
    this.satisfaction =
      typeof raw.satisfaction === 'number' ? clamp100(raw.satisfaction) : 65;
    this.panic = typeof raw.panic === 'number' ? clamp100(raw.panic) : 15;

    if (Array.isArray(raw.news) && raw.news.length > 0) {
      this.news = raw.news
        .filter(
          (item): item is NewsItem =>
            Boolean(item) &&
            typeof item.headline === 'string' &&
            typeof item.day === 'number'
        )
        .slice(0, MAX_NEWS_ITEMS)
        .map((item, idx) => ({
          id: typeof item.id === 'number' ? item.id : idx + 1,
          day: Math.max(1, Math.floor(item.day)),
          category:
            item.category === 'weather' ||
            item.category === 'citizen' ||
            item.category === 'battle' ||
            item.category === 'facility'
              ? item.category
              : 'citizen',
          headline: item.headline,
          ...(item.urgent ? { urgent: true } : {}),
        }));
      const maxId = this.news.reduce((m, n) => Math.max(m, n.id), 0);
      this.nextNewsId =
        typeof raw.nextNewsId === 'number' && raw.nextNewsId > maxId
          ? raw.nextNewsId
          : maxId + 1;
    } else {
      this.news = [];
      this.nextNewsId = 1;
      this.pushNews(
        day,
        'weather',
        `【天文台】目前天氣「${WEATHER_SPECS[this.currentWeather].label}」，明日預測「${WEATHER_SPECS[this.forecastWeather].label}」。`
      );
    }
  }
}
