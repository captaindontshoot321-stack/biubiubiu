// Auto-generated from data_excel/Gem.xlsx (Sheet: GemVariety) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.263Z

export interface GemVarietyRow {
 /** ID */
  id: string;
 /** 名称 */
  name: string;
 /** 形状(triangle/diamond/pentagon/hexagon/circle) */
  shape: string;
 /** 属性类型 */
  statType: string;
 /** 基础属性值(品质1.0x时) */
  baseValue: number;
 /** 单位(flat/percent) */
  statUnit: string;
 /** 颜色(hex) */
  color: string;
}

export const GEM_VARIETY_DATA: Record<string, GemVarietyRow> = {
  "gem_flame": {
    "id": "gem_flame",
    "name": "烈焰石",
    "shape": "triangle",
    "statType": "attack",
    "baseValue": 10,
    "statUnit": "flat",
    "color": "ff4444"
  },
  "gem_sharp": {
    "id": "gem_sharp",
    "name": "锋锐石",
    "shape": "triangle",
    "statType": "abnormalRate",
    "baseValue": 0.01,
    "statUnit": "percent",
    "color": "ff8844"
  },
  "gem_rock": {
    "id": "gem_rock",
    "name": "磐石",
    "shape": "diamond",
    "statType": "defense",
    "baseValue": 8,
    "statUnit": "flat",
    "color": "4488ff"
  },
  "gem_life": {
    "id": "gem_life",
    "name": "生命石",
    "shape": "diamond",
    "statType": "hp",
    "baseValue": 50,
    "statUnit": "flat",
    "color": "44ff44"
  },
  "gem_wind": {
    "id": "gem_wind",
    "name": "疾风石",
    "shape": "pentagon",
    "statType": "moveSpeed",
    "baseValue": 5,
    "statUnit": "flat",
    "color": "88ddff"
  },
  "gem_spirit": {
    "id": "gem_spirit",
    "name": "聚灵石",
    "shape": "pentagon",
    "statType": "expGain",
    "baseValue": 0.05,
    "statUnit": "percent",
    "color": "dddd44"
  },
  "gem_gravity": {
    "id": "gem_gravity",
    "name": "引力石",
    "shape": "pentagon",
    "statType": "pickupRange",
    "baseValue": 10,
    "statUnit": "flat",
    "color": "aa44ff"
  },
  "gem_spring": {
    "id": "gem_spring",
    "name": "回春石",
    "shape": "pentagon",
    "statType": "hpRegen",
    "baseValue": 2,
    "statUnit": "flat",
    "color": "44ff88"
  },
  "gem_float": {
    "id": "gem_float",
    "name": "浮空石",
    "shape": "hexagon",
    "statType": "floatRate",
    "baseValue": 0.02,
    "statUnit": "percent",
    "color": "cc88ff"
  },
  "gem_knockback": {
    "id": "gem_knockback",
    "name": "击退石",
    "shape": "hexagon",
    "statType": "knockbackRate",
    "baseValue": 0.02,
    "statUnit": "percent",
    "color": "ffaa44"
  },
  "gem_quake": {
    "id": "gem_quake",
    "name": "震地石",
    "shape": "hexagon",
    "statType": "knockdownRate",
    "baseValue": 0.02,
    "statUnit": "percent",
    "color": "888844"
  }
};
