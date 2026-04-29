// Auto-generated from data_excel/Gacha.xlsx (Sheet: GachaPool) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.274Z

export interface GachaPoolRow {
 /** ID */
  id: string;
 /** 池名 */
  name: string;
 /** 单抽货币类型 */
  singleCostType: string;
 /** 单抽消耗 */
  singleCostAmount: number;
 /** 十连货币类型 */
  tenCostType: string;
 /** 十连消耗 */
  tenCostAmount: number;
 /** 十连保底 */
  tenGuarantee: string;
 /** R概率 */
  rateR: number;
 /** SR概率 */
  rateSR: number;
 /** SSR概率 */
  rateSSR: number;
 /** UR概率 */
  rateUR: number;
 /** 保底抽数 */
  pityCount: number;
 /** 保底结果 */
  pityResult: string;
 /** 轮盘格数 */
  segmentCount: number;
 /** 主题色 */
  themeColor: string;
}

export const GACHA_POOL_DATA: Record<string, GachaPoolRow> = {
  "pool_hero": {
    "id": "pool_hero",
    "name": "英雄召唤",
    "singleCostType": "diamond",
    "singleCostAmount": 200,
    "tenCostType": "diamond",
    "tenCostAmount": 1800,
    "tenGuarantee": "SR以上×1",
    "rateR": 0.5,
    "rateSR": 0.35,
    "rateSSR": 0.12,
    "rateUR": 0.03,
    "pityCount": 60,
    "pityResult": "高品质英雄/钻石",
    "segmentCount": 8,
    "themeColor": "#6C5CE7"
  },
  "pool_weapon": {
    "id": "pool_weapon",
    "name": "武器锻造",
    "singleCostType": "diamond",
    "singleCostAmount": 150,
    "tenCostType": "diamond",
    "tenCostAmount": 1350,
    "tenGuarantee": "SR以上×1",
    "rateR": 0.55,
    "rateSR": 0.3,
    "rateSSR": 0.12,
    "rateUR": 0.03,
    "pityCount": 40,
    "pityResult": "高品质武器/升星石",
    "segmentCount": 8,
    "themeColor": "#E67E22"
  },
  "pool_mercenary": {
    "id": "pool_mercenary",
    "name": "佣兵招募",
    "singleCostType": "gold",
    "singleCostAmount": 10000,
    "tenCostType": "gold",
    "tenCostAmount": 90000,
    "tenGuarantee": "SR以上×1",
    "rateR": 0.75,
    "rateSR": 0.2,
    "rateSSR": 0.05,
    "rateUR": 0,
    "pityCount": 0,
    "pityResult": "",
    "segmentCount": 8,
    "themeColor": "#16A085"
  }
};
