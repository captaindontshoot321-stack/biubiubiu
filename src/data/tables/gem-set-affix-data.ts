// Auto-generated from data_excel/Gem.xlsx (Sheet: SetAffix) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.270Z

export interface GemSetAffixRow {
 /** ID */
  id: string;
 /** 套装名 */
  name: string;
 /** 颜色(hex) */
  color: string;
 /** Lv2效果 */
  effectLv2: string;
 /** Lv5效果 */
  effectLv5: string;
 /** Lv8效果 */
  effectLv8: string;
 /** Lv12效果 */
  effectLv12: string;
}

export const GEM_SET_AFFIX_DATA: Record<string, GemSetAffixRow> = {
  "berserker": {
    "id": "berserker",
    "name": "狂战者",
    "color": "ff6633",
    "effectLv2": "普攻第5击触发冲击波",
    "effectLv5": "冲击波范围翻倍并附带击退",
    "effectLv8": "冲击波改为第3击触发",
    "effectLv12": "冲击波附带1秒眩晕表现"
  },
  "immortal": {
    "id": "immortal",
    "name": "不朽者",
    "color": "ffe27a",
    "effectLv2": "致命伤免死1次/局",
    "effectLv5": "触发后回复30%生命",
    "effectLv8": "免死次数+1",
    "effectLv12": "触发后3秒无敌"
  },
  "windwalker": {
    "id": "windwalker",
    "name": "风行者",
    "color": "66ddff",
    "effectLv2": "移动时留下伤害轨迹",
    "effectLv5": "轨迹附带减速/击退表现",
    "effectLv8": "轨迹伤害提升",
    "effectLv12": "轨迹数量翻倍"
  },
  "reaper": {
    "id": "reaper",
    "name": "收割者",
    "color": "c95cff",
    "effectLv2": "怒气技击杀返还20怒气",
    "effectLv5": "返还提升至35怒气",
    "effectLv8": "击杀触发爆炸",
    "effectLv12": "返还50怒气且爆炸翻倍"
  },
  "reflector": {
    "id": "reflector",
    "name": "反噬者",
    "color": "88ffaa",
    "effectLv2": "受击15%概率反伤",
    "effectLv5": "反伤触发率提升",
    "effectLv8": "反伤时附带护体回复",
    "effectLv12": "反伤触发爆裂"
  },
  "splitter": {
    "id": "splitter",
    "name": "裂魂者",
    "color": "ff88dd",
    "effectLv2": "击杀20%概率分裂弱敌",
    "effectLv5": "概率提升至30%",
    "effectLv8": "分裂时爆炸",
    "effectLv12": "概率提升至50%且额外分裂"
  }
};
