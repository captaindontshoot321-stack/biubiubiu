// Auto-generated from data_excel/Monster.xlsx (Sheet: SpawnRule) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.198Z

export interface SpawnRuleRow {
 /** ID */
  id: string;
 /** 阶段开始时间(s) */
  phaseStart: number;
 /** 阶段结束时间(s) */
  phaseEnd: number;
 /** 刷新间隔(ms) */
  spawnInterval: number;
 /** 每波最少 */
  countMin: number;
 /** 每波最多 */
  countMax: number;
 /** 怪物池(;分隔) */
  monsterPool: string[] | null;
 /** 精英出现概率 */
  eliteChance: number;
}

export const SPAWN_RULE_DATA: Record<string, SpawnRuleRow> = {
  "phase_1": {
    "id": "phase_1",
    "phaseStart": 0,
    "phaseEnd": 120,
    "spawnInterval": 2000,
    "countMin": 3,
    "countMax": 5,
    "monsterPool": [
      "mon_skeleton",
      "mon_zombie"
    ],
    "eliteChance": 0
  },
  "phase_2": {
    "id": "phase_2",
    "phaseStart": 120,
    "phaseEnd": 300,
    "spawnInterval": 1500,
    "countMin": 5,
    "countMax": 10,
    "monsterPool": [
      "mon_skeleton",
      "mon_zombie",
      "mon_skeleton_archer"
    ],
    "eliteChance": 0.05
  },
  "phase_3": {
    "id": "phase_3",
    "phaseStart": 300,
    "phaseEnd": 600,
    "spawnInterval": 1000,
    "countMin": 10,
    "countMax": 15,
    "monsterPool": [
      "mon_skeleton",
      "mon_zombie",
      "mon_skeleton_archer",
      "mon_ghost"
    ],
    "eliteChance": 0.1
  }
};
