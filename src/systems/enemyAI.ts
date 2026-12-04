import { getMissionById, MidBossSpec, MissionConfig } from '../data/missions';
import type { Combatant } from './combat';

/**
 * 敵方 AI 系統（設計文件 §9、§11 — T6）：
 * 管理每關嘅中Boss 流程（預告宣戰 → 派小隊來襲 → 瓦解後親自出動 → 擊敗撤退）
 * 以及敵方主基地與敵方司令攻防戰（殺死敵方司令＝過關＋評分）。
 */

export type MidBossStage = 'announced' | 'raiding' | 'boss_deployed' | 'defeated';

export interface MidBossRuntime {
  spec: MidBossSpec;
  stage: MidBossStage;
  raidsRepelled: number;
}

export interface MissionClearScore {
  missionId: number;
  missionTitle: string;
  daysTaken: number;
  fundsRemaining: number;
  casualties: number;
  grade: 'S' | 'A' | 'B' | 'C';
  hasNextMission: boolean;
}

export interface EnemyAIState {
  missionId: number;
  midBosses: MidBossRuntime[];
  enemyBaseHp: number;
  enemyBaseMaxHp: number;
  enemyCommanderDefeated: boolean;
  missionCleared: boolean;
  clearScore: MissionClearScore | null;
}

export class EnemyAISystem {
  public state: EnemyAIState;

  constructor(missionId = 1) {
    this.state = this.createInitialState(missionId);
  }

  public createInitialState(missionId: number): EnemyAIState {
    const mission = getMissionById(missionId);
    return {
      missionId: mission.id,
      midBosses: mission.midBosses.map((spec, idx) => ({
        spec,
        stage: idx === 0 ? 'raiding' : 'announced',
        raidsRepelled: 0,
      })),
      enemyBaseHp: 100,
      enemyBaseMaxHp: 100,
      enemyCommanderDefeated: false,
      missionCleared: false,
      clearScore: null,
    };
  }

  public getMission(): MissionConfig {
    return getMissionById(this.state.missionId);
  }

  public getActiveMidBoss(): MidBossRuntime | null {
    return this.state.midBosses.find((m) => m.stage !== 'defeated') ?? null;
  }

  public getDefeatedMidBossCount(): number {
    return this.state.midBosses.filter((m) => m.stage === 'defeated').length;
  }

  /**
   * 建構當前中Boss 流程嘅敵方出擊部隊（先小隊、後中Boss 親自出馬）
   */
  public buildNextIncomingWave(turretBonusDamage = 0): {
    label: string;
    isMidBossDirect: boolean;
    enemies: Combatant[];
    announcement: string;
  } {
    const mb = this.getActiveMidBoss();
    const mission = this.getMission();
    const scale = 1 + (mission.id - 1) * 0.25;
    const turretFactor = Math.max(0.55, 1 - turretBonusDamage * 0.05);

    if (mb && mb.stage === 'boss_deployed') {
      const bossHp = Math.max(40, Math.round(mb.spec.maxHp * turretFactor));
      return {
        label: `中Boss 親征：${mb.spec.name} (Lv${mb.spec.level})`,
        isMidBossDirect: true,
        announcement: `通訊員・小嵐：緊急警報！中Boss【${mb.spec.name}】親自出動（免疫捕獲／即死陷阱）！`,
        enemies: [
          {
            id: mb.spec.id,
            name: `${mb.spec.name} [中Boss]`,
            side: 'enemy',
            size: 'small',
            flying: false,
            element: 'dark',
            hp: bossHp,
            maxHp: mb.spec.maxHp,
            atk: mb.spec.atk,
            def: mb.spec.def,
            special: mb.spec.special,
            staggerRemaining: 0,
            canTriggerGiantHit: true,
          },
          {
            id: `${mb.spec.id}_escort`,
            name: '黑鐵試作機・護衛',
            side: 'enemy',
            size: 'giant',
            flying: false,
            element: 'earth',
            hp: Math.round(115 * scale * turretFactor),
            maxHp: Math.round(115 * scale),
            atk: Math.round(38 * scale),
            def: Math.round(20 * scale),
            special: Math.round(54 * scale),
            staggerRemaining: 0,
            canTriggerGiantHit: true,
          },
        ],
      };
    }

    const leaderName = mb ? mb.spec.name : mission.enemyCommanderName;
    return {
      label: `${leaderName} 派遺先遣小隊`,
      isMidBossDirect: false,
      announcement: `通訊員・小嵐：${leaderName} 派出先遣部隊襲擊基地！`,
      enemies: [
        {
          id: `raid_shadow_${mission.id}`,
          name: '暗影突擊兵・甲',
          side: 'enemy',
          size: 'small',
          flying: false,
          element: 'dark',
          hp: Math.round(75 * scale * turretFactor),
          maxHp: Math.round(75 * scale),
          atk: Math.round(32 * scale),
          def: Math.round(13 * scale),
          special: Math.round(45 * scale),
          staggerRemaining: 0,
          canTriggerGiantHit: false,
        },
        {
          id: `raid_aqua_${mission.id}`,
          name: '深海改造兵・乙',
          side: 'enemy',
          size: 'small',
          flying: false,
          element: 'water',
          hp: Math.round(80 * scale * turretFactor),
          maxHp: Math.round(80 * scale),
          atk: Math.round(30 * scale),
          def: Math.round(15 * scale),
          special: Math.round(44 * scale),
          staggerRemaining: 0,
          canTriggerGiantHit: false,
        },
        {
          id: `raid_giant_${mission.id}`,
          name: '黑鐵試作機・壹式',
          side: 'enemy',
          size: 'giant',
          flying: false,
          element: 'earth',
          hp: Math.round(125 * scale * turretFactor),
          maxHp: Math.round(125 * scale),
          atk: Math.round(40 * scale),
          def: Math.round(20 * scale),
          special: Math.round(58 * scale),
          staggerRemaining: 0,
          canTriggerGiantHit: true,
        },
      ],
    };
  }

  /**
   * 建構「攻打敵方主基地＋斬首敵方司令」決戰隊伍（殺死敵方司令＝過關）
   */
  public buildEnemyBaseAssault(turretBombardBonus = 0): {
    label: string;
    enemies: Combatant[];
    announcement: string;
  } {
    const mission = this.getMission();
    const weaken = Math.max(0.6, 1 - turretBombardBonus * 0.08);
    return {
      label: `決戰敵方主基地：${mission.enemyCommanderName} (Lv${mission.enemyCommanderLevel})`,
      announcement: `通訊員・小嵐：我方小隊突入敵方基地核心，直取【${mission.enemyCommanderName}】！`,
      enemies: [
        {
          id: `cmd_enemy_${mission.id}`,
          name: `${mission.enemyCommanderName} [司令]`,
          side: 'enemy',
          size: 'small',
          flying: false,
          element: 'dark',
          hp: Math.max(50, Math.round(mission.enemyCommanderHp * weaken)),
          maxHp: mission.enemyCommanderHp,
          atk: mission.enemyCommanderAtk,
          def: mission.enemyCommanderDef,
          special: mission.enemyCommanderSpecial,
          staggerRemaining: 0,
          canTriggerGiantHit: true,
        },
        {
          id: `cmd_guard_${mission.id}`,
          name: '司令直屬護衛兵',
          side: 'enemy',
          size: 'small',
          flying: false,
          element: 'water',
          hp: Math.max(30, Math.round(90 * (1 + (mission.id - 1) * 0.25) * weaken)),
          maxHp: Math.round(90 * (1 + (mission.id - 1) * 0.25)),
          atk: Math.round(34 * (1 + (mission.id - 1) * 0.25)),
          def: Math.round(18 * (1 + (mission.id - 1) * 0.25)),
          special: Math.round(50 * (1 + (mission.id - 1) * 0.25)),
          staggerRemaining: 0,
          canTriggerGiantHit: false,
        },
      ],
    };
  }

  public recordWaveVictory(wasMidBossDirect: boolean): string {
    const mb = this.getActiveMidBoss();
    if (!mb) {
      return '全數中Boss 經已撤退，而家可以直接出擊攻陷敵方主基地！';
    }
    if (wasMidBossDirect || mb.stage === 'boss_deployed') {
      mb.stage = 'defeated';
      const next = this.getActiveMidBoss();
      if (next) {
        next.stage = 'raiding';
        return `中Boss【${mb.spec.name}】被擊敗撤退！下一位中Boss【${next.spec.name}】已宣戰！`;
      }
      return `最後一位中Boss【${mb.spec.name}】被擊敗！敵方外圍防線瓦解，可總攻敵方司令！`;
    }

    mb.raidsRepelled += 1;
    if (mb.raidsRepelled >= mb.spec.raidsBeforeDeploy) {
      mb.stage = 'boss_deployed';
      return `先遣小隊瓦解！中Boss【${mb.spec.name}】決定下次親自出動！`;
    }
    return `擊退【${mb.spec.name}】先遣部隊！`;
  }

  public recordEnemyCommanderDefeated(
    daysTaken: number,
    fundsRemaining: number,
    casualties: number
  ): MissionClearScore {
    const mission = this.getMission();
    this.state.enemyBaseHp = 0;
    this.state.enemyCommanderDefeated = true;
    this.state.missionCleared = true;

    let scorePoints = 100;
    if (daysTaken > 15) scorePoints -= 15;
    if (daysTaken > 30) scorePoints -= 15;
    if (casualties > 0) scorePoints -= casualties * 10;
    if (fundsRemaining >= 15000) scorePoints += 10;

    const grade: 'S' | 'A' | 'B' | 'C' =
      scorePoints >= 95 ? 'S' : scorePoints >= 80 ? 'A' : scorePoints >= 65 ? 'B' : 'C';

    const score: MissionClearScore = {
      missionId: mission.id,
      missionTitle: mission.title,
      daysTaken,
      fundsRemaining,
      casualties,
      grade,
      hasNextMission: mission.id < 5,
    };
    this.state.clearScore = score;
    return score;
  }
}
