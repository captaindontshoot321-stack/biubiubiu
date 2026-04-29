// Auto-generated from data_excel/Dungeon.xlsx (Sheet: Difficulty) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.220Z

export interface DifficultyRow {
 /** ID */
  id: string;
 /** 难度名 */
  name: string;
 /** 数值倍率 */
  statMultiplier: number;
 /** 奖励倍率 */
  rewardMultiplier: number;
 /** 解锁条件 */
  unlockCondition: string;
 /** 体力消耗 */
  staminaCost: number;
}

export const DIFFICULTY_DATA: Record<string, DifficultyRow> = {
  "diff_easy": {
    "id": "diff_easy",
    "name": "简单",
    "statMultiplier": 1,
    "rewardMultiplier": 1,
    "unlockCondition": "default",
    "staminaCost": 5
  },
  "diff_normal": {
    "id": "diff_normal",
    "name": "普通",
    "statMultiplier": 1.5,
    "rewardMultiplier": 1.5,
    "unlockCondition": "clear_easy",
    "staminaCost": 8
  },
  "diff_hard": {
    "id": "diff_hard",
    "name": "困难",
    "statMultiplier": 2.5,
    "rewardMultiplier": 2.5,
    "unlockCondition": "clear_normal",
    "staminaCost": 10
  },
  "diff_hell": {
    "id": "diff_hell",
    "name": "地狱",
    "statMultiplier": 4,
    "rewardMultiplier": 4,
    "unlockCondition": "clear_hard",
    "staminaCost": 15
  }
};
