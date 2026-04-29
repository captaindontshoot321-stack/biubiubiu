// Auto-generated from data_excel/Awakening.xlsx (Sheet: HeroBranch) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.333Z

export interface AwakeningBranchRow {
 /** ID */
  id: string;
 /** 英雄ID */
  heroId: string;
 /** 分支名称 */
  name: string;
 /** 随机权重 */
  rollWeight: number;
 /** 攻击百分比 */
  attackPct: number;
 /** 生命百分比 */
  hpPct: number;
 /** 防御百分比 */
  defensePct: number;
 /** 移速固定值 */
  moveSpeedFlat: number;
 /** 怒气技倍率 */
  rageSkillMultiplier: number;
 /** 效果说明 */
  description: string;
}

export const AWAKENING_BRANCH_DATA: Record<string, AwakeningBranchRow> = {
  "awak_shadow_fury": {
    "id": "awak_shadow_fury",
    "heroId": "hero_shadow_knight",
    "name": "影刃觉醒",
    "rollWeight": 50,
    "attackPct": 0.2,
    "hpPct": 0.05,
    "defensePct": 0,
    "moveSpeedFlat": 8,
    "rageSkillMultiplier": 1.2,
    "description": "高攻击与更强怒气斩击"
  },
  "awak_shadow_guard": {
    "id": "awak_shadow_guard",
    "heroId": "hero_shadow_knight",
    "name": "夜幕守护",
    "rollWeight": 35,
    "attackPct": 0.08,
    "hpPct": 0.18,
    "defensePct": 0.15,
    "moveSpeedFlat": 0,
    "rageSkillMultiplier": 1.1,
    "description": "攻防均衡，偏向生存"
  },
  "awak_shadow_divine": {
    "id": "awak_shadow_divine",
    "heroId": "hero_shadow_knight",
    "name": "深渊神选",
    "rollWeight": 15,
    "attackPct": 0.28,
    "hpPct": 0.12,
    "defensePct": 0.08,
    "moveSpeedFlat": 12,
    "rageSkillMultiplier": 1.35,
    "description": "神性强化，全面提升"
  },
  "awak_mage_burst": {
    "id": "awak_mage_burst",
    "heroId": "hero_abyss_mage",
    "name": "虚空共鸣",
    "rollWeight": 50,
    "attackPct": 0.22,
    "hpPct": 0,
    "defensePct": 0,
    "moveSpeedFlat": 6,
    "rageSkillMultiplier": 1.25,
    "description": "爆发法伤增强"
  },
  "awak_mage_barrier": {
    "id": "awak_mage_barrier",
    "heroId": "hero_abyss_mage",
    "name": "暗域壁垒",
    "rollWeight": 35,
    "attackPct": 0.1,
    "hpPct": 0.16,
    "defensePct": 0.12,
    "moveSpeedFlat": 0,
    "rageSkillMultiplier": 1.12,
    "description": "提高站场能力"
  },
  "awak_mage_divine": {
    "id": "awak_mage_divine",
    "heroId": "hero_abyss_mage",
    "name": "星渊神启",
    "rollWeight": 15,
    "attackPct": 0.3,
    "hpPct": 0.1,
    "defensePct": 0.08,
    "moveSpeedFlat": 10,
    "rageSkillMultiplier": 1.4,
    "description": "神性法术觉醒"
  },
  "awak_hunter_blood": {
    "id": "awak_hunter_blood",
    "heroId": "hero_blood_hunter",
    "name": "猩红追猎",
    "rollWeight": 50,
    "attackPct": 0.18,
    "hpPct": 0.08,
    "defensePct": 0,
    "moveSpeedFlat": 14,
    "rageSkillMultiplier": 1.22,
    "description": "移速与输出并重"
  },
  "awak_hunter_predator": {
    "id": "awak_hunter_predator",
    "heroId": "hero_blood_hunter",
    "name": "狩魂本能",
    "rollWeight": 35,
    "attackPct": 0.12,
    "hpPct": 0.12,
    "defensePct": 0.1,
    "moveSpeedFlat": 10,
    "rageSkillMultiplier": 1.15,
    "description": "稳定强化追击"
  },
  "awak_hunter_divine": {
    "id": "awak_hunter_divine",
    "heroId": "hero_blood_hunter",
    "name": "月蚀神裔",
    "rollWeight": 15,
    "attackPct": 0.26,
    "hpPct": 0.12,
    "defensePct": 0.06,
    "moveSpeedFlat": 18,
    "rageSkillMultiplier": 1.38,
    "description": "神性猎杀形态"
  }
};
