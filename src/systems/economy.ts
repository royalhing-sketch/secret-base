/**
 * 經濟系統（資金／糧食／薪金／保養）— 預留 T3 實作
 */
export interface EconomyState {
  funds: number;
  food: number;
  ammo: number;
  goods: number;
}

export function createInitialEconomy(funds = 10000, food = 500): EconomyState {
  return { funds, food, ammo: 0, goods: 0 };
}
