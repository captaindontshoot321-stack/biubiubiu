// Auto-generated from data_excel/Bond.xlsx (Sheet: Bond) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.342Z

export interface BondRow {
 /** ID */
  id: string;
 /** 对应英雄ID */
  heroId: string;
 /** 羁绊名称 */
  name: string;
 /** 所需佣兵ID列表(;分隔) */
  requiredMercIds: string[] | null;
 /** 所需星级列表(;分隔) */
  requiredStars: number[] | null;
 /** 攻击力加成% */
  attackPct: number;
 /** 生命值加成% */
  hpPct: number;
 /** 防御力加成% */
  defensePct: number;
 /** 解锁条件 */
  unlockCondition: string;
 /** 描述 */
  description: string;
}

export const BOND_DATA: Record<string, BondRow> = {
  "bond_shadow_hound": {
    "id": "bond_shadow_hound",
    "heroId": "hero_shadow_knight",
    "name": "影牙协战",
    "requiredMercIds": [
      "merc_hound_master"
    ],
    "requiredStars": [
      3
    ],
    "attackPct": 0.05,
    "hpPct": 0.06,
    "defensePct": 0.04,
    "unlockCondition": "default",
    "description": "暗影剑士与猎犬师结成默契，提升综合生存与输出"
  },
  "bond_shadow_stone": {
    "id": "bond_shadow_stone",
    "heroId": "hero_shadow_knight",
    "name": "坚壁突进",
    "requiredMercIds": [
      "merc_hound_master",
      "merc_stone_thrower"
    ],
    "requiredStars": [
      3,
      3
    ],
    "attackPct": 0.03,
    "hpPct": 0.04,
    "defensePct": 0.06,
    "unlockCondition": "default",
    "description": "双佣兵协同推进，强化前线压制能力"
  },
  "bond_abyss_wind": {
    "id": "bond_abyss_wind",
    "heroId": "hero_abyss_mage",
    "name": "风息法环",
    "requiredMercIds": [
      "merc_wind_runner"
    ],
    "requiredStars": [
      3
    ],
    "attackPct": 0.06,
    "hpPct": 0.05,
    "defensePct": 0.03,
    "unlockCondition": "clear_chapter_1",
    "description": "深渊法师与风行者联动，增强法术爆发"
  },
  "bond_abyss_stone": {
    "id": "bond_abyss_stone",
    "heroId": "hero_abyss_mage",
    "name": "雷陨共鸣",
    "requiredMercIds": [
      "merc_wind_runner",
      "merc_stone_thrower"
    ],
    "requiredStars": [
      3,
      3
    ],
    "attackPct": 0.04,
    "hpPct": 0.04,
    "defensePct": 0.04,
    "unlockCondition": "clear_chapter_1",
    "description": "双佣兵共鸣，提升持续压制能力"
  },
  "bond_blood_stone": {
    "id": "bond_blood_stone",
    "heroId": "hero_blood_hunter",
    "name": "猎石追袭",
    "requiredMercIds": [
      "merc_stone_thrower"
    ],
    "requiredStars": [
      3
    ],
    "attackPct": 0.05,
    "hpPct": 0.05,
    "defensePct": 0.04,
    "unlockCondition": "clear_chapter_2",
    "description": "血族猎人与投石手配合，提升收割效率"
  },
  "bond_blood_wind": {
    "id": "bond_blood_wind",
    "heroId": "hero_blood_hunter",
    "name": "疾风猎幕",
    "requiredMercIds": [
      "merc_wind_runner",
      "merc_stone_thrower"
    ],
    "requiredStars": [
      3,
      3
    ],
    "attackPct": 0.04,
    "hpPct": 0.03,
    "defensePct": 0.05,
    "unlockCondition": "clear_chapter_2",
    "description": "高速机动与牵制结合，形成追猎节奏"
  }
};
