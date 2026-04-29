// Auto-generated from data_excel/Shrine.xlsx (Sheet: ShrineLevel) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.346Z

export interface ShrineLevelRow {
 /** ID */
  id: string;
 /** 神像等级 */
  level: number;
 /** 升级所需信仰值 */
  faithCost: number;
 /** 攻击百分比加成 */
  attackPct: number;
 /** 生命百分比加成 */
  hpPct: number;
 /** 防御百分比加成 */
  defensePct: number;
 /** 怒气获取加成 */
  rageGainPct: number;
 /** 是否解锁神性觉醒 */
  unlockAwakening: boolean;
 /** 效果说明 */
  note: string;
}

export const SHRINE_LEVEL_DATA: Record<string, ShrineLevelRow> = {
  "1": {
    "id": "1",
    "level": 1,
    "faithCost": 20,
    "attackPct": 0.02,
    "hpPct": 0,
    "defensePct": 0,
    "rageGainPct": 0,
    "unlockAwakening": false,
    "note": "全英雄攻击力+2%"
  },
  "2": {
    "id": "2",
    "level": 2,
    "faithCost": 50,
    "attackPct": 0,
    "hpPct": 0.03,
    "defensePct": 0,
    "rageGainPct": 0,
    "unlockAwakening": false,
    "note": "全英雄生命+3%"
  },
  "3": {
    "id": "3",
    "level": 3,
    "faithCost": 100,
    "attackPct": 0,
    "hpPct": 0,
    "defensePct": 0,
    "rageGainPct": 0,
    "unlockAwakening": false,
    "note": "预留暴击率加成入口"
  },
  "4": {
    "id": "4",
    "level": 4,
    "faithCost": 180,
    "attackPct": 0,
    "hpPct": 0,
    "defensePct": 0.05,
    "rageGainPct": 0,
    "unlockAwakening": false,
    "note": "全英雄防御+5%"
  },
  "5": {
    "id": "5",
    "level": 5,
    "faithCost": 300,
    "attackPct": 0.03,
    "hpPct": 0,
    "defensePct": 0,
    "rageGainPct": 0,
    "unlockAwakening": false,
    "note": "补充攻击成长"
  },
  "6": {
    "id": "6",
    "level": 6,
    "faithCost": 500,
    "attackPct": 0,
    "hpPct": 0.05,
    "defensePct": 0,
    "rageGainPct": 0,
    "unlockAwakening": false,
    "note": "补充生命成长"
  },
  "7": {
    "id": "7",
    "level": 7,
    "faithCost": 800,
    "attackPct": 0,
    "hpPct": 0,
    "defensePct": 0,
    "rageGainPct": 0.1,
    "unlockAwakening": false,
    "note": "全英雄怒气获取+10%"
  },
  "8": {
    "id": "8",
    "level": 8,
    "faithCost": 1200,
    "attackPct": 0.04,
    "hpPct": 0,
    "defensePct": 0.03,
    "rageGainPct": 0,
    "unlockAwakening": false,
    "note": "补充攻防成长"
  },
  "9": {
    "id": "9",
    "level": 9,
    "faithCost": 1800,
    "attackPct": 0.08,
    "hpPct": 0,
    "defensePct": 0,
    "rageGainPct": 0,
    "unlockAwakening": false,
    "note": "全英雄攻击力+8%"
  },
  "10": {
    "id": "10",
    "level": 10,
    "faithCost": 2500,
    "attackPct": 0,
    "hpPct": 0.1,
    "defensePct": 0,
    "rageGainPct": 0,
    "unlockAwakening": true,
    "note": "生命+10%并解锁觉醒入口"
  }
};
