/**
 * 惡方專屬作戰系統（設計文件 §3、§9 — T9）：
 * 惡方總統可發動作戰計劃：破壞敵方設施／偷錢／拐走博士；有機會被正義方諜報阻止。
 */

export type EvilOperationType = 'steal_funds' | 'kidnap_doctor' | 'sabotage';

export interface OperationResult {
  ok: boolean;
  blockedByEspionage: boolean;
  message: string;
  fundsDelta?: number;
  recruitedDoctor?: boolean;
  enemyWeakened?: boolean;
}

export function executeEvilOperation(
  type: EvilOperationType,
  rng: () => number
): OperationResult {
  // 20% 機率被正義方諜報阻止
  if (rng() < 0.2) {
    return {
      ok: false,
      blockedByEspionage: true,
      message: '⚠ 作戰失敗！被正義方諜報部隊識破並阻止咗今次行動！',
    };
  }

  if (type === 'steal_funds') {
    return {
      ok: true,
      blockedByEspionage: false,
      message: '😈 惡方作戰【暗影劫金】成功！從正義方金庫偷取 +2,500 萬元！',
      fundsDelta: 2500,
    };
  }

  if (type === 'kidnap_doctor') {
    return {
      ok: true,
      blockedByEspionage: false,
      message: '😈 惡方作戰【擄拐學者】成功！成功拐來 1 名教授（研究力 +3 博士單位）！',
      recruitedDoctor: true,
    };
  }

  return {
    ok: true,
    blockedByEspionage: false,
    message: '😈 惡方作戰【潛入爆破】成功！破壞敵方防線，下次攻堅敵軍弱化！',
    enemyWeakened: true,
  };
}
