// Auto-generated from data_excel/Equipment.xlsx (Sheet: Slot) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.237Z

export interface EquipSlotRow {
 /** ID */
  id: string;
 /** 栏位名 */
  name: string;
 /** 主属性类型(hp/defense/moveSpeed/attack) */
  mainStatType: string;
 /** 图标key */
  icon: string;
}

export const EQUIP_SLOT_DATA: Record<string, EquipSlotRow> = {
  "slot_helmet": {
    "id": "slot_helmet",
    "name": "头盔",
    "mainStatType": "hp",
    "icon": "icon_helmet"
  },
  "slot_chest": {
    "id": "slot_chest",
    "name": "胸甲",
    "mainStatType": "defense",
    "icon": "icon_chest"
  },
  "slot_pants": {
    "id": "slot_pants",
    "name": "护腿",
    "mainStatType": "hp",
    "icon": "icon_pants"
  },
  "slot_boots": {
    "id": "slot_boots",
    "name": "鞋子",
    "mainStatType": "moveSpeed",
    "icon": "icon_boots"
  },
  "slot_accessory": {
    "id": "slot_accessory",
    "name": "饰品",
    "mainStatType": "attack",
    "icon": "icon_accessory"
  }
};
