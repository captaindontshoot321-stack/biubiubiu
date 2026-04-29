// Auto-generated from data_excel/Weapon.xlsx (Sheet: AffixPool) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.186Z

export interface WeaponAffixRow {
 /** ID */
  id: string;
 /** 词缀名称 */
  name: string;
 /** 属性类型 */
  statType: string;
 /** 品质 */
  quality: string;
 /** 最小值 */
  minValue: number;
 /** 最大值 */
  maxValue: number;
 /** 权重 */
  weight: number;
 /** 说明 */
  description: string;
}

export const WEAPON_AFFIX_DATA: Record<string, WeaponAffixRow> = {
  "affix_attack_flat_white": {
    "id": "affix_attack_flat_white",
    "name": "攻击 +",
    "statType": "attack_flat",
    "quality": "white",
    "minValue": 10,
    "maxValue": 25,
    "weight": 30,
    "description": "固定攻击力提升"
  },
  "affix_attack_flat_green": {
    "id": "affix_attack_flat_green",
    "name": "攻击 +",
    "statType": "attack_flat",
    "quality": "green",
    "minValue": 26,
    "maxValue": 45,
    "weight": 24,
    "description": "固定攻击力提升"
  },
  "affix_attack_flat_blue": {
    "id": "affix_attack_flat_blue",
    "name": "攻击 +",
    "statType": "attack_flat",
    "quality": "blue",
    "minValue": 46,
    "maxValue": 65,
    "weight": 18,
    "description": "固定攻击力提升"
  },
  "affix_attack_flat_purple": {
    "id": "affix_attack_flat_purple",
    "name": "攻击 +",
    "statType": "attack_flat",
    "quality": "purple",
    "minValue": 66,
    "maxValue": 85,
    "weight": 10,
    "description": "固定攻击力提升"
  },
  "affix_attack_flat_orange": {
    "id": "affix_attack_flat_orange",
    "name": "攻击 +",
    "statType": "attack_flat",
    "quality": "orange",
    "minValue": 86,
    "maxValue": 100,
    "weight": 4,
    "description": "固定攻击力提升"
  },
  "affix_crit_rate": {
    "id": "affix_crit_rate",
    "name": "暴击率",
    "statType": "crit_rate",
    "quality": "blue",
    "minValue": 0.02,
    "maxValue": 0.08,
    "weight": 16,
    "description": "后续战斗结算扩展字段"
  },
  "affix_crit_damage": {
    "id": "affix_crit_damage",
    "name": "暴伤",
    "statType": "crit_damage",
    "quality": "purple",
    "minValue": 0.08,
    "maxValue": 0.24,
    "weight": 12,
    "description": "后续战斗结算扩展字段"
  },
  "affix_skill_damage": {
    "id": "affix_skill_damage",
    "name": "技能增伤",
    "statType": "skill_damage",
    "quality": "purple",
    "minValue": 0.05,
    "maxValue": 0.18,
    "weight": 12,
    "description": "后续战斗结算扩展字段"
  },
  "affix_abnormal_trigger": {
    "id": "affix_abnormal_trigger",
    "name": "异常触发",
    "statType": "abnormal_trigger",
    "quality": "blue",
    "minValue": 0.01,
    "maxValue": 0.06,
    "weight": 14,
    "description": "后续异常概率扩展字段"
  }
};
