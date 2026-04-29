// Auto-generated from data_excel/Attribute.xlsx (Sheet: Attribute) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.293Z

export interface AttributeRow {
 /** 属性ID */
  id: string;
 /** 显示名 */
  name: string;
 /** 唯一归属模块 */
  ownerModule: string;
 /** 属性类别 */
  category: string;
 /** 数值类型(flat/percent/mechanic) */
  valueType: string;
 /** 展示单位 */
  displayUnit: string;
 /** 小数位 */
  precision: number;
 /** 是否百分比 */
  isPercent: boolean;
 /** 是否战斗属性 */
  isCombatStat: boolean;
 /** 描述 */
  description: string;
}

export const ATTRIBUTE_DATA: Record<string, AttributeRow> = {
  "attackFlat": {
    "id": "attackFlat",
    "name": "攻击力",
    "ownerModule": "weapon_refine",
    "category": "offense",
    "valueType": "flat",
    "displayUnit": "",
    "precision": 0,
    "isPercent": false,
    "isCombatStat": true,
    "description": "武器洗炼和部分成长消耗读取的固定攻击力条目"
  },
  "critRate": {
    "id": "critRate",
    "name": "暴击率",
    "ownerModule": "weapon_refine",
    "category": "offense",
    "valueType": "percent",
    "displayUnit": "%",
    "precision": 1,
    "isPercent": true,
    "isCombatStat": true,
    "description": "以小数存储，显示时转百分比"
  },
  "critDamage": {
    "id": "critDamage",
    "name": "暴击伤害",
    "ownerModule": "weapon_refine",
    "category": "offense",
    "valueType": "percent",
    "displayUnit": "%",
    "precision": 1,
    "isPercent": true,
    "isCombatStat": true,
    "description": "暴伤增幅"
  },
  "skillDamagePct": {
    "id": "skillDamagePct",
    "name": "技能伤害",
    "ownerModule": "weapon_refine",
    "category": "offense",
    "valueType": "percent",
    "displayUnit": "%",
    "precision": 1,
    "isPercent": true,
    "isCombatStat": true,
    "description": "技能倍率加成"
  },
  "abnormalChance": {
    "id": "abnormalChance",
    "name": "异常触发率",
    "ownerModule": "weapon_refine",
    "category": "mechanic",
    "valueType": "percent",
    "displayUnit": "%",
    "precision": 1,
    "isPercent": true,
    "isCombatStat": true,
    "description": "异常状态附加触发率"
  },
  "attackPct": {
    "id": "attackPct",
    "name": "攻击力%",
    "ownerModule": "equipment_sub",
    "category": "offense",
    "valueType": "percent",
    "displayUnit": "%",
    "precision": 1,
    "isPercent": true,
    "isCombatStat": true,
    "description": "装备副属性提供的攻击百分比"
  },
  "defensePct": {
    "id": "defensePct",
    "name": "防御力%",
    "ownerModule": "equipment_sub",
    "category": "defense",
    "valueType": "percent",
    "displayUnit": "%",
    "precision": 1,
    "isPercent": true,
    "isCombatStat": true,
    "description": "装备副属性提供的防御百分比"
  },
  "hpPct": {
    "id": "hpPct",
    "name": "生命值%",
    "ownerModule": "equipment_sub",
    "category": "survival",
    "valueType": "percent",
    "displayUnit": "%",
    "precision": 1,
    "isPercent": true,
    "isCombatStat": true,
    "description": "装备副属性提供的生命百分比"
  },
  "damageReductionPct": {
    "id": "damageReductionPct",
    "name": "伤害减免",
    "ownerModule": "equipment_sub",
    "category": "survival",
    "valueType": "percent",
    "displayUnit": "%",
    "precision": 1,
    "isPercent": true,
    "isCombatStat": true,
    "description": "百分比伤害减免"
  },
  "cooldownReductionPct": {
    "id": "cooldownReductionPct",
    "name": "冷却缩减",
    "ownerModule": "equipment_sub",
    "category": "utility",
    "valueType": "percent",
    "displayUnit": "%",
    "precision": 1,
    "isPercent": true,
    "isCombatStat": true,
    "description": "技能冷却缩减"
  },
  "hpFlat": {
    "id": "hpFlat",
    "name": "生命值",
    "ownerModule": "gem_stat",
    "category": "survival",
    "valueType": "flat",
    "displayUnit": "",
    "precision": 0,
    "isPercent": false,
    "isCombatStat": true,
    "description": "宝石固定生命条目"
  },
  "defenseFlat": {
    "id": "defenseFlat",
    "name": "防御力",
    "ownerModule": "gem_stat",
    "category": "defense",
    "valueType": "flat",
    "displayUnit": "",
    "precision": 0,
    "isPercent": false,
    "isCombatStat": true,
    "description": "宝石固定防御条目"
  },
  "moveSpeed": {
    "id": "moveSpeed",
    "name": "移动速度",
    "ownerModule": "gem_stat",
    "category": "utility",
    "valueType": "flat",
    "displayUnit": "",
    "precision": 0,
    "isPercent": false,
    "isCombatStat": true,
    "description": "固定移速条目"
  },
  "expGainPct": {
    "id": "expGainPct",
    "name": "经验获取",
    "ownerModule": "gem_stat",
    "category": "utility",
    "valueType": "percent",
    "displayUnit": "%",
    "precision": 1,
    "isPercent": true,
    "isCombatStat": true,
    "description": "经验球与结算经验增益"
  },
  "pickupRange": {
    "id": "pickupRange",
    "name": "拾取范围",
    "ownerModule": "gem_stat",
    "category": "utility",
    "valueType": "flat",
    "displayUnit": "",
    "precision": 0,
    "isPercent": false,
    "isCombatStat": true,
    "description": "经验球自动吸附范围"
  },
  "hpRegen": {
    "id": "hpRegen",
    "name": "生命恢复",
    "ownerModule": "gem_stat",
    "category": "survival",
    "valueType": "flat",
    "displayUnit": "",
    "precision": 0,
    "isPercent": false,
    "isCombatStat": true,
    "description": "持续生命恢复"
  },
  "attackRange": {
    "id": "attackRange",
    "name": "攻击范围",
    "ownerModule": "weapon_star",
    "category": "handling",
    "valueType": "flat",
    "displayUnit": "",
    "precision": 0,
    "isPercent": false,
    "isCombatStat": true,
    "description": "武器升星控制手感半径"
  },
  "attackSpeed": {
    "id": "attackSpeed",
    "name": "攻击速度",
    "ownerModule": "weapon_star",
    "category": "handling",
    "valueType": "percent",
    "displayUnit": "%",
    "precision": 1,
    "isPercent": true,
    "isCombatStat": true,
    "description": "普攻攻速增益"
  },
  "rageGainPct": {
    "id": "rageGainPct",
    "name": "怒气获取",
    "ownerModule": "weapon_star",
    "category": "handling",
    "valueType": "percent",
    "displayUnit": "%",
    "precision": 1,
    "isPercent": true,
    "isCombatStat": true,
    "description": "怒气获取增幅"
  },
  "projectileSplit": {
    "id": "projectileSplit",
    "name": "分裂弹道",
    "ownerModule": "set_affix",
    "category": "mechanic",
    "valueType": "mechanic",
    "displayUnit": "",
    "precision": 0,
    "isPercent": false,
    "isCombatStat": false,
    "description": "套装机制型词缀展示项"
  }
};
