// Auto-generated from data_excel/Awakening.xlsx (Sheet: MercenaryBranch) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.338Z

export interface MercenaryAwakeningRow {
 /** ID */
  id: string;
 /** 佣兵ID */
  mercenaryId: string;
 /** 分支名称 */
  name: string;
 /** 随机权重 */
  rollWeight: number;
 /** 全属性加成 */
  statBonusPct: number;
 /** 登场技额外倍率 */
  skillDamagePct: number;
 /** 异常赋予额外概率 */
  grantRateBonus: number;
 /** 额外追击次数 */
  extraHits: number;
 /** 效果说明 */
  description: string;
}

export const MERCENARY_AWAKENING_DATA: Record<string, MercenaryAwakeningRow> = {
  "merc_awak_wind_blade": {
    "id": "merc_awak_wind_blade",
    "mercenaryId": "merc_wind_runner",
    "name": "疾风战魂",
    "rollWeight": 60,
    "statBonusPct": 0.3,
    "skillDamagePct": 0.22,
    "grantRateBonus": 0.05,
    "extraHits": 1,
    "description": "强化旋风追击，偏输出"
  },
  "merc_awak_wind_guard": {
    "id": "merc_awak_wind_guard",
    "mercenaryId": "merc_wind_runner",
    "name": "青岚庇护",
    "rollWeight": 40,
    "statBonusPct": 0.35,
    "skillDamagePct": 0.1,
    "grantRateBonus": 0.03,
    "extraHits": 2,
    "description": "持续支援，追击次数更多"
  },
  "merc_awak_hound_fang": {
    "id": "merc_awak_hound_fang",
    "mercenaryId": "merc_hound_master",
    "name": "猎月獠牙",
    "rollWeight": 60,
    "statBonusPct": 0.3,
    "skillDamagePct": 0.24,
    "grantRateBonus": 0.04,
    "extraHits": 1,
    "description": "突袭伤害提高，倒地更稳定"
  },
  "merc_awak_hound_pack": {
    "id": "merc_awak_hound_pack",
    "mercenaryId": "merc_hound_master",
    "name": "群猎号令",
    "rollWeight": 40,
    "statBonusPct": 0.32,
    "skillDamagePct": 0.12,
    "grantRateBonus": 0.05,
    "extraHits": 2,
    "description": "支援型强化，连锁更容易触发"
  },
  "merc_awak_stone_break": {
    "id": "merc_awak_stone_break",
    "mercenaryId": "merc_stone_thrower",
    "name": "碎岩怒啸",
    "rollWeight": 60,
    "statBonusPct": 0.3,
    "skillDamagePct": 0.26,
    "grantRateBonus": 0.05,
    "extraHits": 1,
    "description": "巨石伤害和击退强化"
  },
  "merc_awak_stone_wall": {
    "id": "merc_awak_stone_wall",
    "mercenaryId": "merc_stone_thrower",
    "name": "山岳守望",
    "rollWeight": 40,
    "statBonusPct": 0.38,
    "skillDamagePct": 0.08,
    "grantRateBonus": 0.03,
    "extraHits": 2,
    "description": "防守支援向，驻扎收益更高"
  },
  "merc_awak_iron_wall": {
    "id": "merc_awak_iron_wall",
    "mercenaryId": "merc_iron_shield",
    "name": "钢垒战意",
    "rollWeight": 60,
    "statBonusPct": 0.34,
    "skillDamagePct": 0.18,
    "grantRateBonus": 0.05,
    "extraHits": 1,
    "description": "护盾反击与击退强化"
  },
  "merc_awak_iron_guard": {
    "id": "merc_awak_iron_guard",
    "mercenaryId": "merc_iron_shield",
    "name": "守御军魂",
    "rollWeight": 40,
    "statBonusPct": 0.4,
    "skillDamagePct": 0.1,
    "grantRateBonus": 0.03,
    "extraHits": 2,
    "description": "更厚驻扎增益与群体护持"
  },
  "merc_awak_frost_burst": {
    "id": "merc_awak_frost_burst",
    "mercenaryId": "merc_frost_archer",
    "name": "霜华骤雨",
    "rollWeight": 60,
    "statBonusPct": 0.3,
    "skillDamagePct": 0.24,
    "grantRateBonus": 0.04,
    "extraHits": 1,
    "description": "箭雨爆发更强"
  },
  "merc_awak_frost_support": {
    "id": "merc_awak_frost_support",
    "mercenaryId": "merc_frost_archer",
    "name": "寒星援护",
    "rollWeight": 40,
    "statBonusPct": 0.34,
    "skillDamagePct": 0.12,
    "grantRateBonus": 0.05,
    "extraHits": 2,
    "description": "更稳定的浮空连携"
  },
  "merc_awak_shadow_kill": {
    "id": "merc_awak_shadow_kill",
    "mercenaryId": "merc_shadow_assassin",
    "name": "绝影诛杀号",
    "rollWeight": 60,
    "statBonusPct": 0.32,
    "skillDamagePct": 0.25,
    "grantRateBonus": 0.04,
    "extraHits": 1,
    "description": "斩杀爆发路线"
  },
  "merc_awak_shadow_help": {
    "id": "merc_awak_shadow_help",
    "mercenaryId": "merc_shadow_assassin",
    "name": "夜幕援袭",
    "rollWeight": 40,
    "statBonusPct": 0.34,
    "skillDamagePct": 0.12,
    "grantRateBonus": 0.05,
    "extraHits": 2,
    "description": "追击和支援强化"
  },
  "merc_awak_hammer_break": {
    "id": "merc_awak_hammer_break",
    "mercenaryId": "merc_warhammer_knight",
    "name": "裂地战锤",
    "rollWeight": 60,
    "statBonusPct": 0.33,
    "skillDamagePct": 0.24,
    "grantRateBonus": 0.05,
    "extraHits": 1,
    "description": "震地与倒地增强"
  },
  "merc_awak_hammer_hold": {
    "id": "merc_awak_hammer_hold",
    "mercenaryId": "merc_warhammer_knight",
    "name": "堡垒援阵",
    "rollWeight": 40,
    "statBonusPct": 0.4,
    "skillDamagePct": 0.1,
    "grantRateBonus": 0.03,
    "extraHits": 2,
    "description": "坦向驻扎强化"
  },
  "merc_awak_elf_pierce": {
    "id": "merc_awak_elf_pierce",
    "mercenaryId": "merc_elf_archer",
    "name": "森语穿云",
    "rollWeight": 60,
    "statBonusPct": 0.3,
    "skillDamagePct": 0.22,
    "grantRateBonus": 0.04,
    "extraHits": 1,
    "description": "穿透箭幕更密集"
  },
  "merc_awak_elf_wind": {
    "id": "merc_awak_elf_wind",
    "mercenaryId": "merc_elf_archer",
    "name": "逐风灵弦",
    "rollWeight": 40,
    "statBonusPct": 0.34,
    "skillDamagePct": 0.1,
    "grantRateBonus": 0.05,
    "extraHits": 2,
    "description": "频繁触发击退与追击"
  },
  "merc_awak_thunder_chain": {
    "id": "merc_awak_thunder_chain",
    "mercenaryId": "merc_thunder_mage",
    "name": "雷殛回响",
    "rollWeight": 60,
    "statBonusPct": 0.32,
    "skillDamagePct": 0.24,
    "grantRateBonus": 0.05,
    "extraHits": 1,
    "description": "闪电链爆发强化"
  },
  "merc_awak_thunder_field": {
    "id": "merc_awak_thunder_field",
    "mercenaryId": "merc_thunder_mage",
    "name": "感电法环",
    "rollWeight": 40,
    "statBonusPct": 0.36,
    "skillDamagePct": 0.1,
    "grantRateBonus": 0.04,
    "extraHits": 2,
    "description": "支援控场更稳定"
  },
  "merc_awak_brute_crush": {
    "id": "merc_awak_brute_crush",
    "mercenaryId": "merc_brute_giant",
    "name": "山崩巨怒",
    "rollWeight": 60,
    "statBonusPct": 0.36,
    "skillDamagePct": 0.28,
    "grantRateBonus": 0.05,
    "extraHits": 1,
    "description": "大范围重击路线"
  },
  "merc_awak_brute_hold": {
    "id": "merc_awak_brute_hold",
    "mercenaryId": "merc_brute_giant",
    "name": "巨灵守望",
    "rollWeight": 40,
    "statBonusPct": 0.42,
    "skillDamagePct": 0.12,
    "grantRateBonus": 0.04,
    "extraHits": 2,
    "description": "更强驻扎与连锁支援"
  },
  "merc_awak_flame_burst": {
    "id": "merc_awak_flame_burst",
    "mercenaryId": "merc_flame_herald",
    "name": "炎狱君临",
    "rollWeight": 60,
    "statBonusPct": 0.35,
    "skillDamagePct": 0.28,
    "grantRateBonus": 0.05,
    "extraHits": 1,
    "description": "火焰爆发更高"
  },
  "merc_awak_flame_aid": {
    "id": "merc_awak_flame_aid",
    "mercenaryId": "merc_flame_herald",
    "name": "焰痕庇佑",
    "rollWeight": 40,
    "statBonusPct": 0.4,
    "skillDamagePct": 0.1,
    "grantRateBonus": 0.04,
    "extraHits": 2,
    "description": "浮空支援和持续伤害增强"
  },
  "merc_awak_holy_judge": {
    "id": "merc_awak_holy_judge",
    "mercenaryId": "merc_holy_priest",
    "name": "圣裁光辉",
    "rollWeight": 60,
    "statBonusPct": 0.32,
    "skillDamagePct": 0.22,
    "grantRateBonus": 0.05,
    "extraHits": 1,
    "description": "治疗与惩戒并重"
  },
  "merc_awak_holy_guard": {
    "id": "merc_awak_holy_guard",
    "mercenaryId": "merc_holy_priest",
    "name": "神佑赞歌",
    "rollWeight": 40,
    "statBonusPct": 0.42,
    "skillDamagePct": 0.1,
    "grantRateBonus": 0.03,
    "extraHits": 2,
    "description": "更偏长期支援"
  },
  "merc_awak_wolf_raid": {
    "id": "merc_awak_wolf_raid",
    "mercenaryId": "merc_wolf_rider",
    "name": "狂狼撕袭",
    "rollWeight": 60,
    "statBonusPct": 0.34,
    "skillDamagePct": 0.26,
    "grantRateBonus": 0.05,
    "extraHits": 1,
    "description": "高速突袭路线"
  },
  "merc_awak_wolf_pack": {
    "id": "merc_awak_wolf_pack",
    "mercenaryId": "merc_wolf_rider",
    "name": "群狼号角",
    "rollWeight": 40,
    "statBonusPct": 0.38,
    "skillDamagePct": 0.1,
    "grantRateBonus": 0.04,
    "extraHits": 2,
    "description": "支援连携更强"
  },
  "merc_awak_poison_mist": {
    "id": "merc_awak_poison_mist",
    "mercenaryId": "merc_poison_mage",
    "name": "蚀骨毒云",
    "rollWeight": 60,
    "statBonusPct": 0.33,
    "skillDamagePct": 0.27,
    "grantRateBonus": 0.05,
    "extraHits": 1,
    "description": "毒伤持续强化"
  },
  "merc_awak_poison_field": {
    "id": "merc_awak_poison_field",
    "mercenaryId": "merc_poison_mage",
    "name": "瘴域扶持",
    "rollWeight": 40,
    "statBonusPct": 0.4,
    "skillDamagePct": 0.1,
    "grantRateBonus": 0.04,
    "extraHits": 2,
    "description": "群体支援向"
  },
  "merc_awak_eagle_shot": {
    "id": "merc_awak_eagle_shot",
    "mercenaryId": "merc_eagle_hunter",
    "name": "鹰袭绝狙",
    "rollWeight": 60,
    "statBonusPct": 0.35,
    "skillDamagePct": 0.28,
    "grantRateBonus": 0.05,
    "extraHits": 1,
    "description": "狙击极限爆发"
  },
  "merc_awak_eagle_watch": {
    "id": "merc_awak_eagle_watch",
    "mercenaryId": "merc_eagle_hunter",
    "name": "天穹猎视",
    "rollWeight": 40,
    "statBonusPct": 0.38,
    "skillDamagePct": 0.1,
    "grantRateBonus": 0.04,
    "extraHits": 2,
    "description": "持续压制与协防"
  },
  "merc_awak_undead_charge": {
    "id": "merc_awak_undead_charge",
    "mercenaryId": "merc_undead_knight",
    "name": "亡魂铁骑",
    "rollWeight": 60,
    "statBonusPct": 0.35,
    "skillDamagePct": 0.26,
    "grantRateBonus": 0.05,
    "extraHits": 1,
    "description": "冲锋与倒地强化"
  },
  "merc_awak_undead_guard": {
    "id": "merc_awak_undead_guard",
    "mercenaryId": "merc_undead_knight",
    "name": "冥域护主",
    "rollWeight": 40,
    "statBonusPct": 0.42,
    "skillDamagePct": 0.1,
    "grantRateBonus": 0.03,
    "extraHits": 2,
    "description": "防守援护路线"
  },
  "merc_awak_shadow_void": {
    "id": "merc_awak_shadow_void",
    "mercenaryId": "merc_shadow_mage",
    "name": "虚狱黑潮",
    "rollWeight": 60,
    "statBonusPct": 0.34,
    "skillDamagePct": 0.28,
    "grantRateBonus": 0.05,
    "extraHits": 1,
    "description": "牢笼伤害显著提高"
  },
  "merc_awak_shadow_night": {
    "id": "merc_awak_shadow_night",
    "mercenaryId": "merc_shadow_mage",
    "name": "夜潮共鸣",
    "rollWeight": 40,
    "statBonusPct": 0.39,
    "skillDamagePct": 0.1,
    "grantRateBonus": 0.04,
    "extraHits": 2,
    "description": "控制链更加稳定"
  },
  "merc_awak_blood_edge": {
    "id": "merc_awak_blood_edge",
    "mercenaryId": "merc_blood_slayer",
    "name": "绯刃狂舞",
    "rollWeight": 60,
    "statBonusPct": 0.35,
    "skillDamagePct": 0.27,
    "grantRateBonus": 0.05,
    "extraHits": 1,
    "description": "飞刃爆发路线"
  },
  "merc_awak_blood_hunt": {
    "id": "merc_awak_blood_hunt",
    "mercenaryId": "merc_blood_slayer",
    "name": "赤月追命",
    "rollWeight": 40,
    "statBonusPct": 0.39,
    "skillDamagePct": 0.1,
    "grantRateBonus": 0.04,
    "extraHits": 2,
    "description": "支援型追猎路线"
  }
};
