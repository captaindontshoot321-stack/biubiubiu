// Auto-generated from data_excel/Dungeon.xlsx (Sheet: Chapter) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.216Z

export interface ChapterRow {
 /** ID */
  id: string;
 /** 章节名 */
  name: string;
 /** 主题怪物ID(;分隔) */
  themeEnemies: string[] | null;
 /** 最终BOSS ID */
  finalBossId: string;
 /** 解锁条件 */
  unlockCondition: string;
 /** 单局时长(秒) */
  duration: number;
}

export const CHAPTER_DATA: Record<string, ChapterRow> = {
  "chapter_1": {
    "id": "chapter_1",
    "name": "黑暗墓地",
    "themeEnemies": [
      "mon_skeleton",
      "mon_zombie",
      "mon_skeleton_archer",
      "mon_ghost"
    ],
    "finalBossId": "mon_boss_bone_dragon",
    "unlockCondition": "default",
    "duration": 300
  },
  "chapter_2": {
    "id": "chapter_2",
    "name": "诅咒森林",
    "themeEnemies": [
      "mon_treant",
      "mon_wolf",
      "mon_vine",
      "mon_spider"
    ],
    "finalBossId": "mon_boss_forest_king",
    "unlockCondition": "clear_chapter_1",
    "duration": 360
  },
  "chapter_3": {
    "id": "chapter_3",
    "name": "熔岩地牢",
    "themeEnemies": [
      "mon_imp",
      "mon_golem",
      "mon_fire_bat",
      "mon_lava_slime"
    ],
    "finalBossId": "mon_boss_dragon",
    "unlockCondition": "clear_chapter_2",
    "duration": 420
  }
};
