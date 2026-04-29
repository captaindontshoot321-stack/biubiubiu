// Auto-generated from data_excel/Unit.xlsx (Sheet: Unit) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.312Z

export interface UnitRow {
 /** 单位ID */
  id: string;
 /** 名称 */
  name: string;
 /** 类型(hero/mercenary/enemy) */
  unitType: string;
 /** 品质 */
  quality: string;
 /** 职业 */
  job: string;
 /** 头像资源ID */
  portraitResourceId: string;
 /** 站立资源ID */
  charResourceId: string;
 /** 跑动资源ID */
  runCharResourceId: string;
 /** 描述 */
  description: string;
}

export const UNIT_DATA: Record<string, UnitRow> = {
  "unit_hero_shadow_knight": {
    "id": "unit_hero_shadow_knight",
    "name": "暗影剑士",
    "unitType": "hero",
    "quality": "SR",
    "job": "warrior",
    "portraitResourceId": "char_hero_shadow_knight",
    "charResourceId": "char_hero_shadow_knight",
    "runCharResourceId": "char_hero_shadow_knight_run",
    "description": "默认初始英雄展示资源"
  },
  "unit_hero_abyss_mage": {
    "id": "unit_hero_abyss_mage",
    "name": "深渊法师",
    "unitType": "hero",
    "quality": "SR",
    "job": "mage",
    "portraitResourceId": "char_hero_abyss_mage",
    "charResourceId": "char_hero_abyss_mage",
    "runCharResourceId": "char_hero_abyss_mage_run",
    "description": "法师英雄展示资源"
  },
  "unit_hero_blood_hunter": {
    "id": "unit_hero_blood_hunter",
    "name": "血族猎人",
    "unitType": "hero",
    "quality": "SR",
    "job": "ranger",
    "portraitResourceId": "char_hero_blood_hunter",
    "charResourceId": "char_hero_blood_hunter",
    "runCharResourceId": "char_hero_blood_hunter_run",
    "description": "射手英雄展示资源"
  },
  "unit_merc_wind_runner": {
    "id": "unit_merc_wind_runner",
    "name": "风行者",
    "unitType": "mercenary",
    "quality": "R",
    "job": "all",
    "portraitResourceId": "char_merc_wind_runner",
    "charResourceId": "char_merc_wind_runner",
    "runCharResourceId": "char_merc_wind_runner_run",
    "description": "R品质佣兵"
  },
  "unit_merc_hound_master": {
    "id": "unit_merc_hound_master",
    "name": "猎犬师",
    "unitType": "mercenary",
    "quality": "R",
    "job": "all",
    "portraitResourceId": "char_merc_hound_master",
    "charResourceId": "char_merc_hound_master",
    "runCharResourceId": "char_merc_hound_master_run",
    "description": "R品质佣兵"
  },
  "unit_merc_stone_thrower": {
    "id": "unit_merc_stone_thrower",
    "name": "投石手",
    "unitType": "mercenary",
    "quality": "R",
    "job": "all",
    "portraitResourceId": "char_merc_stone_thrower",
    "charResourceId": "char_merc_stone_thrower",
    "runCharResourceId": "char_merc_stone_thrower_run",
    "description": "R品质佣兵"
  },
  "unit_merc_iron_shield": {
    "id": "unit_merc_iron_shield",
    "name": "铁盾兵",
    "unitType": "mercenary",
    "quality": "SR",
    "job": "warrior",
    "portraitResourceId": "char_merc_iron_shield",
    "charResourceId": "char_merc_iron_shield",
    "runCharResourceId": "char_merc_iron_shield_run",
    "description": "SR防御佣兵"
  },
  "unit_merc_frost_archer": {
    "id": "unit_merc_frost_archer",
    "name": "寒冰射手",
    "unitType": "mercenary",
    "quality": "SR",
    "job": "ranger",
    "portraitResourceId": "char_merc_frost_archer",
    "charResourceId": "char_merc_frost_archer",
    "runCharResourceId": "char_merc_frost_archer_run",
    "description": "SR射手佣兵"
  },
  "unit_merc_shadow_assassin": {
    "id": "unit_merc_shadow_assassin",
    "name": "暗影刺客",
    "unitType": "mercenary",
    "quality": "SR",
    "job": "all",
    "portraitResourceId": "char_merc_shadow_assassin",
    "charResourceId": "char_merc_shadow_assassin",
    "runCharResourceId": "char_merc_shadow_assassin_run",
    "description": "SR刺客佣兵"
  },
  "unit_merc_brute_giant": {
    "id": "unit_merc_brute_giant",
    "name": "蛮力巨人",
    "unitType": "mercenary",
    "quality": "SSR",
    "job": "warrior",
    "portraitResourceId": "char_merc_brute_giant",
    "charResourceId": "char_merc_brute_giant",
    "runCharResourceId": "char_merc_brute_giant_run",
    "description": "SSR巨人佣兵"
  },
  "unit_mon_skeleton": {
    "id": "unit_mon_skeleton",
    "name": "骷髅",
    "unitType": "enemy",
    "quality": "normal",
    "job": "none",
    "portraitResourceId": "char_mon_skeleton",
    "charResourceId": "char_mon_skeleton",
    "runCharResourceId": "",
    "description": "第一章普通怪"
  },
  "unit_mon_zombie": {
    "id": "unit_mon_zombie",
    "name": "僵尸",
    "unitType": "enemy",
    "quality": "normal",
    "job": "none",
    "portraitResourceId": "char_mon_zombie",
    "charResourceId": "char_mon_zombie",
    "runCharResourceId": "",
    "description": "第一章普通怪"
  },
  "unit_mon_treant": {
    "id": "unit_mon_treant",
    "name": "树妖",
    "unitType": "enemy",
    "quality": "normal",
    "job": "none",
    "portraitResourceId": "char_mon_treant",
    "charResourceId": "char_mon_treant",
    "runCharResourceId": "char_mon_treant_run",
    "description": "第二章普通怪"
  },
  "unit_mon_wolf": {
    "id": "unit_mon_wolf",
    "name": "狼人",
    "unitType": "enemy",
    "quality": "normal",
    "job": "none",
    "portraitResourceId": "char_mon_wolf",
    "charResourceId": "char_mon_wolf",
    "runCharResourceId": "",
    "description": "第二章普通怪"
  },
  "unit_mon_imp": {
    "id": "unit_mon_imp",
    "name": "小恶魔",
    "unitType": "enemy",
    "quality": "normal",
    "job": "none",
    "portraitResourceId": "char_mon_imp",
    "charResourceId": "char_mon_imp",
    "runCharResourceId": "char_mon_imp_run",
    "description": "第三章普通怪"
  },
  "unit_mon_golem": {
    "id": "unit_mon_golem",
    "name": "石像鬼",
    "unitType": "enemy",
    "quality": "elite",
    "job": "none",
    "portraitResourceId": "char_mon_golem",
    "charResourceId": "char_mon_golem",
    "runCharResourceId": "char_mon_golem_run",
    "description": "第三章精英怪"
  },
  "unit_mon_boss_bone_dragon": {
    "id": "unit_mon_boss_bone_dragon",
    "name": "骨龙",
    "unitType": "enemy",
    "quality": "boss",
    "job": "none",
    "portraitResourceId": "char_mon_boss_bone_dragon",
    "charResourceId": "char_mon_boss_bone_dragon",
    "runCharResourceId": "char_mon_boss_bone_dragon_run",
    "description": "第一章Boss"
  },
  "unit_mon_boss_forest_king": {
    "id": "unit_mon_boss_forest_king",
    "name": "远古树精",
    "unitType": "enemy",
    "quality": "boss",
    "job": "none",
    "portraitResourceId": "char_mon_boss_forest_king",
    "charResourceId": "char_mon_boss_forest_king",
    "runCharResourceId": "char_mon_boss_forest_king_run",
    "description": "第二章Boss"
  },
  "unit_mon_boss_dragon": {
    "id": "unit_mon_boss_dragon",
    "name": "岩浆巨龙",
    "unitType": "enemy",
    "quality": "boss",
    "job": "none",
    "portraitResourceId": "char_mon_boss_dragon",
    "charResourceId": "char_mon_boss_dragon",
    "runCharResourceId": "char_mon_boss_dragon_run",
    "description": "第三章Boss"
  }
};
