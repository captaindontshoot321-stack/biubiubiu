// Auto-generated from data_excel/Weapon.xlsx (Sheet: WeaponStar) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.181Z

export interface WeaponStarRow {
 /** ID */
  id: string;
 /** 星级 */
  starLevel: number;
 /** 攻击范围+ */
  attackRangeBonus: number;
 /** 攻击间隔减少(ms) */
  attackSpeedReduction: number;
 /** 怒气获取+ */
  rageGainBonus: number;
 /** 移速+ */
  moveSpeedBonus: number;
 /** 普攻目标数+ */
  targetCountBonus: number;
 /** 需要同名武器数 */
  costSameWeapon: number;
 /** 需要升星石数 */
  costStarStone: number;
 /** 是否关键星级 */
  isKeyStar: boolean;
 /** 关键星级描述 */
  keyStarDesc: string;
}

export const WEAPON_STAR_DATA: Record<string, WeaponStarRow> = {
  "star_1": {
    "id": "star_1",
    "starLevel": 1,
    "attackRangeBonus": 0,
    "attackSpeedReduction": 0,
    "rageGainBonus": 0,
    "moveSpeedBonus": 0,
    "targetCountBonus": 0,
    "costSameWeapon": 0,
    "costStarStone": 0,
    "isKeyStar": false,
    "keyStarDesc": ""
  },
  "star_2": {
    "id": "star_2",
    "starLevel": 2,
    "attackRangeBonus": 5,
    "attackSpeedReduction": 10,
    "rageGainBonus": 1,
    "moveSpeedBonus": 2,
    "targetCountBonus": 0,
    "costSameWeapon": 1,
    "costStarStone": 20,
    "isKeyStar": false,
    "keyStarDesc": ""
  },
  "star_3": {
    "id": "star_3",
    "starLevel": 3,
    "attackRangeBonus": 10,
    "attackSpeedReduction": 20,
    "rageGainBonus": 2,
    "moveSpeedBonus": 4,
    "targetCountBonus": 0,
    "costSameWeapon": 1,
    "costStarStone": 40,
    "isKeyStar": false,
    "keyStarDesc": ""
  },
  "star_4": {
    "id": "star_4",
    "starLevel": 4,
    "attackRangeBonus": 15,
    "attackSpeedReduction": 30,
    "rageGainBonus": 3,
    "moveSpeedBonus": 6,
    "targetCountBonus": 1,
    "costSameWeapon": 1,
    "costStarStone": 80,
    "isKeyStar": true,
    "keyStarDesc": "解锁普攻附加效果"
  },
  "star_5": {
    "id": "star_5",
    "starLevel": 5,
    "attackRangeBonus": 20,
    "attackSpeedReduction": 40,
    "rageGainBonus": 4,
    "moveSpeedBonus": 8,
    "targetCountBonus": 0,
    "costSameWeapon": 2,
    "costStarStone": 120,
    "isKeyStar": false,
    "keyStarDesc": ""
  },
  "star_6": {
    "id": "star_6",
    "starLevel": 6,
    "attackRangeBonus": 25,
    "attackSpeedReduction": 50,
    "rageGainBonus": 5,
    "moveSpeedBonus": 10,
    "targetCountBonus": 0,
    "costSameWeapon": 2,
    "costStarStone": 180,
    "isKeyStar": false,
    "keyStarDesc": ""
  },
  "star_7": {
    "id": "star_7",
    "starLevel": 7,
    "attackRangeBonus": 35,
    "attackSpeedReduction": 70,
    "rageGainBonus": 7,
    "moveSpeedBonus": 14,
    "targetCountBonus": 1,
    "costSameWeapon": 2,
    "costStarStone": 260,
    "isKeyStar": true,
    "keyStarDesc": "解锁额外普攻逻辑"
  },
  "star_8": {
    "id": "star_8",
    "starLevel": 8,
    "attackRangeBonus": 40,
    "attackSpeedReduction": 80,
    "rageGainBonus": 8,
    "moveSpeedBonus": 16,
    "targetCountBonus": 0,
    "costSameWeapon": 3,
    "costStarStone": 360,
    "isKeyStar": false,
    "keyStarDesc": ""
  },
  "star_9": {
    "id": "star_9",
    "starLevel": 9,
    "attackRangeBonus": 50,
    "attackSpeedReduction": 100,
    "rageGainBonus": 10,
    "moveSpeedBonus": 20,
    "targetCountBonus": 0,
    "costSameWeapon": 3,
    "costStarStone": 500,
    "isKeyStar": false,
    "keyStarDesc": ""
  },
  "star_10": {
    "id": "star_10",
    "starLevel": 10,
    "attackRangeBonus": 60,
    "attackSpeedReduction": 120,
    "rageGainBonus": 12,
    "moveSpeedBonus": 24,
    "targetCountBonus": 1,
    "costSameWeapon": 3,
    "costStarStone": 700,
    "isKeyStar": true,
    "keyStarDesc": "解锁觉醒资格+最终普攻强化"
  }
};
