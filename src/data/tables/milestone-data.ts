// Auto-generated from data_excel/Dungeon.xlsx (Sheet: Milestone) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.226Z

export interface MilestoneRow {
 /** ID */
  id: string;
 /** 触发进度(0-1) */
  progress: number;
 /** 事件类型(elite_boss/final_boss/buff_enemies) */
  eventType: string;
 /** 生成怪物ID */
  spawnMonsterId: string;
 /** 描述 */
  description: string;
}

export const MILESTONE_DATA: Record<string, MilestoneRow> = {
  "ms_elite_1": {
    "id": "ms_elite_1",
    "progress": 0.25,
    "eventType": "elite_boss",
    "spawnMonsterId": "mon_elite_knight",
    "description": "25%进度：骷髅骑士出现"
  },
  "ms_elite_2": {
    "id": "ms_elite_2",
    "progress": 0.5,
    "eventType": "elite_boss",
    "spawnMonsterId": "mon_elite_necro",
    "description": "50%进度：亡灵法师出现+怪物增强"
  },
  "ms_elite_3": {
    "id": "ms_elite_3",
    "progress": 0.75,
    "eventType": "elite_boss",
    "spawnMonsterId": "mon_elite_knight",
    "description": "75%进度：骷髅骑士出现+再增强"
  },
  "ms_final": {
    "id": "ms_final",
    "progress": 1,
    "eventType": "final_boss",
    "spawnMonsterId": "mon_boss_bone_dragon",
    "description": "100%进度：骨龙BOSS"
  }
};
