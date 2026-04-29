// Auto-generated from data_excel/Mercenary.xlsx (Sheet: StarUpgrade) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.259Z

export interface MercenaryStarRow {
 /** ID */
  id: string;
 /** 目标星级 */
  starLevel: number;
 /** 所需同名重复卡 */
  requiredDuplicates: number;
 /** 金币消耗 */
  goldCost: number;
 /** 属性总加成% */
  statBonusPct: number;
 /** 异常赋予额外加成 */
  grantRateBonus: number;
 /** CD减少秒数 */
  cdReductionSec: number;
 /** 是否解锁额外攻击 */
  extraAttackUnlocked: boolean;
 /** 是否具备觉醒资格 */
  awakeningEligible: boolean;
 /** 说明 */
  note: string;
}

export const MERCENARY_STAR_DATA: Record<string, MercenaryStarRow> = {
  "merc_star_3": {
    "id": "merc_star_3",
    "starLevel": 3,
    "requiredDuplicates": 0,
    "goldCost": 0,
    "statBonusPct": 0,
    "grantRateBonus": 0,
    "cdReductionSec": 0,
    "extraAttackUnlocked": false,
    "awakeningEligible": false,
    "note": "初始星级"
  },
  "merc_star_4": {
    "id": "merc_star_4",
    "starLevel": 4,
    "requiredDuplicates": 1,
    "goldCost": 3000,
    "statBonusPct": 0.1,
    "grantRateBonus": 0.01,
    "cdReductionSec": 0,
    "extraAttackUnlocked": false,
    "awakeningEligible": false,
    "note": "属性小幅提升"
  },
  "merc_star_5": {
    "id": "merc_star_5",
    "starLevel": 5,
    "requiredDuplicates": 1,
    "goldCost": 6000,
    "statBonusPct": 0.25,
    "grantRateBonus": 0.02,
    "cdReductionSec": 5,
    "extraAttackUnlocked": false,
    "awakeningEligible": false,
    "note": "属性提升并缩短CD"
  },
  "merc_star_6": {
    "id": "merc_star_6",
    "starLevel": 6,
    "requiredDuplicates": 1,
    "goldCost": 10000,
    "statBonusPct": 0.45,
    "grantRateBonus": 0.03,
    "cdReductionSec": 10,
    "extraAttackUnlocked": false,
    "awakeningEligible": false,
    "note": "进一步强化"
  },
  "merc_star_7": {
    "id": "merc_star_7",
    "starLevel": 7,
    "requiredDuplicates": 2,
    "goldCost": 16000,
    "statBonusPct": 0.65,
    "grantRateBonus": 0.05,
    "cdReductionSec": 10,
    "extraAttackUnlocked": true,
    "awakeningEligible": false,
    "note": "解锁额外小型技能"
  },
  "merc_star_8": {
    "id": "merc_star_8",
    "starLevel": 8,
    "requiredDuplicates": 2,
    "goldCost": 24000,
    "statBonusPct": 0.9,
    "grantRateBonus": 0.06,
    "cdReductionSec": 15,
    "extraAttackUnlocked": true,
    "awakeningEligible": false,
    "note": "高阶强化"
  },
  "merc_star_9": {
    "id": "merc_star_9",
    "starLevel": 9,
    "requiredDuplicates": 3,
    "goldCost": 36000,
    "statBonusPct": 1.2,
    "grantRateBonus": 0.08,
    "cdReductionSec": 20,
    "extraAttackUnlocked": true,
    "awakeningEligible": false,
    "note": "接近满配"
  },
  "merc_star_10": {
    "id": "merc_star_10",
    "starLevel": 10,
    "requiredDuplicates": 3,
    "goldCost": 52000,
    "statBonusPct": 1.55,
    "grantRateBonus": 0.1,
    "cdReductionSec": 25,
    "extraAttackUnlocked": true,
    "awakeningEligible": true,
    "note": "解锁觉醒资格"
  }
};
