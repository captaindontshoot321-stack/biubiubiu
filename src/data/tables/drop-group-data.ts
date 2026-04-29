// Auto-generated from data_excel/Drop.xlsx (Sheet: DropGroup) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.308Z

export interface DropGroupRow {
 /** 条目ID */
  id: string;
 /** 掉落组ID */
  groupId: string;
 /** 道具ID */
  itemId: string;
 /** 最小数量 */
  minCount: number;
 /** 最大数量 */
  maxCount: number;
 /** 权重 */
  weight: number;
 /** 备注 */
  label: string;
}

export const DROP_GROUP_DATA: Record<string, DropGroupRow> = {
  "group_ticket_low_hero": {
    "id": "group_ticket_low_hero",
    "groupId": "drop_group_ticket_low",
    "itemId": "heroTicket",
    "minCount": 1,
    "maxCount": 1,
    "weight": 45,
    "label": "英雄券"
  },
  "group_ticket_low_weapon": {
    "id": "group_ticket_low_weapon",
    "groupId": "drop_group_ticket_low",
    "itemId": "weaponTicket",
    "minCount": 1,
    "maxCount": 1,
    "weight": 35,
    "label": "武器券"
  },
  "group_ticket_low_merc": {
    "id": "group_ticket_low_merc",
    "groupId": "drop_group_ticket_low",
    "itemId": "mercTicket",
    "minCount": 1,
    "maxCount": 1,
    "weight": 20,
    "label": "佣兵券"
  },
  "group_ticket_mid_hero": {
    "id": "group_ticket_mid_hero",
    "groupId": "drop_group_ticket_mid",
    "itemId": "heroTicket",
    "minCount": 1,
    "maxCount": 2,
    "weight": 40,
    "label": "英雄券"
  },
  "group_ticket_mid_weapon": {
    "id": "group_ticket_mid_weapon",
    "groupId": "drop_group_ticket_mid",
    "itemId": "weaponTicket",
    "minCount": 1,
    "maxCount": 2,
    "weight": 35,
    "label": "武器券"
  },
  "group_ticket_mid_merc": {
    "id": "group_ticket_mid_merc",
    "groupId": "drop_group_ticket_mid",
    "itemId": "mercTicket",
    "minCount": 1,
    "maxCount": 2,
    "weight": 25,
    "label": "佣兵券"
  },
  "group_ticket_high_hero": {
    "id": "group_ticket_high_hero",
    "groupId": "drop_group_ticket_high",
    "itemId": "heroTicket",
    "minCount": 2,
    "maxCount": 3,
    "weight": 36,
    "label": "英雄券"
  },
  "group_ticket_high_weapon": {
    "id": "group_ticket_high_weapon",
    "groupId": "drop_group_ticket_high",
    "itemId": "weaponTicket",
    "minCount": 2,
    "maxCount": 3,
    "weight": 34,
    "label": "武器券"
  },
  "group_ticket_high_merc": {
    "id": "group_ticket_high_merc",
    "groupId": "drop_group_ticket_high",
    "itemId": "mercTicket",
    "minCount": 2,
    "maxCount": 3,
    "weight": 30,
    "label": "佣兵券"
  },
  "group_prog1_book": {
    "id": "group_prog1_book",
    "groupId": "drop_group_progression_1",
    "itemId": "expBook",
    "minCount": 2,
    "maxCount": 4,
    "weight": 45,
    "label": "经验书"
  },
  "group_prog1_star": {
    "id": "group_prog1_star",
    "groupId": "drop_group_progression_1",
    "itemId": "starStone",
    "minCount": 4,
    "maxCount": 8,
    "weight": 35,
    "label": "升星石"
  },
  "group_prog1_tent": {
    "id": "group_prog1_tent",
    "groupId": "drop_group_progression_1",
    "itemId": "tentManual",
    "minCount": 1,
    "maxCount": 2,
    "weight": 20,
    "label": "驻扎手册"
  },
  "group_prog2_star": {
    "id": "group_prog2_star",
    "groupId": "drop_group_progression_2",
    "itemId": "starStone",
    "minCount": 8,
    "maxCount": 14,
    "weight": 42,
    "label": "升星石"
  },
  "group_prog2_refine": {
    "id": "group_prog2_refine",
    "groupId": "drop_group_progression_2",
    "itemId": "refineHammer",
    "minCount": 1,
    "maxCount": 3,
    "weight": 28,
    "label": "精炼锤"
  },
  "group_prog2_shrine": {
    "id": "group_prog2_shrine",
    "groupId": "drop_group_progression_2",
    "itemId": "shrineCrystal",
    "minCount": 1,
    "maxCount": 2,
    "weight": 18,
    "label": "神像结晶"
  },
  "group_prog2_bond": {
    "id": "group_prog2_bond",
    "groupId": "drop_group_progression_2",
    "itemId": "bondSeal",
    "minCount": 1,
    "maxCount": 2,
    "weight": 12,
    "label": "羁绊印记"
  },
  "group_prog3_star": {
    "id": "group_prog3_star",
    "groupId": "drop_group_progression_3",
    "itemId": "starStone",
    "minCount": 14,
    "maxCount": 22,
    "weight": 38,
    "label": "升星石"
  },
  "group_prog3_refine": {
    "id": "group_prog3_refine",
    "groupId": "drop_group_progression_3",
    "itemId": "refineHammer",
    "minCount": 2,
    "maxCount": 4,
    "weight": 24,
    "label": "精炼锤"
  },
  "group_prog3_shrine": {
    "id": "group_prog3_shrine",
    "groupId": "drop_group_progression_3",
    "itemId": "shrineCrystal",
    "minCount": 2,
    "maxCount": 4,
    "weight": 18,
    "label": "神像结晶"
  },
  "group_prog3_bond": {
    "id": "group_prog3_bond",
    "groupId": "drop_group_progression_3",
    "itemId": "bondSeal",
    "minCount": 2,
    "maxCount": 4,
    "weight": 20,
    "label": "羁绊印记"
  }
};
