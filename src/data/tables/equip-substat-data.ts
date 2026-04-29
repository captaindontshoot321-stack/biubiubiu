// Auto-generated from data_excel/Equipment.xlsx (Sheet: SubStatPool) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.243Z

export interface EquipSubStatRow {
 /** ID */
  id: string;
 /** 副属性名 */
  name: string;
 /** 属性key */
  statKey: string;
 /** 是否百分比 */
  isPercent: boolean;
 /** 最小值 */
  minValue: number;
 /** 最大值 */
  maxValue: number;
}

export const EQUIP_SUBSTAT_DATA: Record<string, EquipSubStatRow> = {
  "sub_attack_pct": {
    "id": "sub_attack_pct",
    "name": "攻击力%",
    "statKey": "attack",
    "isPercent": true,
    "minValue": 0.02,
    "maxValue": 0.1
  },
  "sub_defense_pct": {
    "id": "sub_defense_pct",
    "name": "防御力%",
    "statKey": "defense",
    "isPercent": true,
    "minValue": 0.02,
    "maxValue": 0.1
  },
  "sub_hp_pct": {
    "id": "sub_hp_pct",
    "name": "生命值%",
    "statKey": "hp",
    "isPercent": true,
    "minValue": 0.03,
    "maxValue": 0.12
  },
  "sub_dmg_reduce": {
    "id": "sub_dmg_reduce",
    "name": "伤害减免%",
    "statKey": "damageReduction",
    "isPercent": true,
    "minValue": 0.01,
    "maxValue": 0.06
  },
  "sub_cd_reduce": {
    "id": "sub_cd_reduce",
    "name": "CD缩减%",
    "statKey": "cdReduction",
    "isPercent": true,
    "minValue": 0.02,
    "maxValue": 0.08
  }
};
