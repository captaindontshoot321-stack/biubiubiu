// Auto-generated from data_excel/Task.xlsx (Sheet: TaskAchievement) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.328Z

export interface TaskAchievementRow {
 /** 成就ID */
  id: string;
 /** 分类(growth/combat/collection) */
  category: string;
 /** 前置成就ID */
  taskPost: string;
 /** 行为类型 */
  behaviorType: string;
 /** 目标数量 */
  targetCount: number;
 /** 参数1 */
  param1: string;
 /** 参数2 */
  param2: string;
 /** 奖励道具ID列表 */
  rewardItemIds: string[] | null;
 /** 奖励数量列表 */
  rewardAmounts: number[] | null;
 /** 标题 */
  name: string;
 /** 描述 */
  description: string;
 /** 图标资源ID */
  iconResourceId: string;
 /** 解锁条件 */
  unlockCondition: string;
}

export const TASK_ACHIEVEMENT_DATA: Record<string, TaskAchievementRow> = {
  "task_ach_growth_001": {
    "id": "task_ach_growth_001",
    "category": "growth",
    "taskPost": "",
    "behaviorType": "upgradeWeaponStar",
    "targetCount": 3,
    "param1": "",
    "param2": "",
    "rewardItemIds": [
      "starStone",
      "diamond"
    ],
    "rewardAmounts": [
      30,
      60
    ],
    "name": "锻造学徒",
    "description": "累计完成3次武器升星",
    "iconResourceId": "icon_item_bag",
    "unlockCondition": "default"
  },
  "task_ach_growth_002": {
    "id": "task_ach_growth_002",
    "category": "growth",
    "taskPost": "task_ach_growth_001",
    "behaviorType": "upgradeWeaponStar",
    "targetCount": 8,
    "param1": "",
    "param2": "",
    "rewardItemIds": [
      "refineHammer",
      "diamond"
    ],
    "rewardAmounts": [
      4,
      120
    ],
    "name": "锻造专家",
    "description": "累计完成8次武器升星",
    "iconResourceId": "icon_item_bag",
    "unlockCondition": "default"
  },
  "task_ach_combat_001": {
    "id": "task_ach_combat_001",
    "category": "combat",
    "taskPost": "",
    "behaviorType": "clearDungeon",
    "targetCount": 5,
    "param1": "",
    "param2": "",
    "rewardItemIds": [
      "gold",
      "heroTicket"
    ],
    "rewardAmounts": [
      5000,
      2
    ],
    "name": "清剿先锋",
    "description": "累计完成5次副本挑战",
    "iconResourceId": "icon_item_bag",
    "unlockCondition": "default"
  },
  "task_ach_combat_002": {
    "id": "task_ach_combat_002",
    "category": "combat",
    "taskPost": "task_ach_combat_001",
    "behaviorType": "clearDungeon",
    "targetCount": 15,
    "param1": "",
    "param2": "",
    "rewardItemIds": [
      "gold",
      "weaponTicket"
    ],
    "rewardAmounts": [
      12000,
      3
    ],
    "name": "终局推进者",
    "description": "累计完成15次副本挑战",
    "iconResourceId": "icon_item_bag",
    "unlockCondition": "default"
  },
  "task_ach_collection_001": {
    "id": "task_ach_collection_001",
    "category": "collection",
    "taskPost": "",
    "behaviorType": "gachaPull",
    "targetCount": 10,
    "param1": "",
    "param2": "",
    "rewardItemIds": [
      "mercTicket",
      "diamond"
    ],
    "rewardAmounts": [
      5,
      80
    ],
    "name": "招募新血",
    "description": "累计进行10次招募或抽卡",
    "iconResourceId": "icon_item_bag",
    "unlockCondition": "default"
  },
  "task_ach_collection_002": {
    "id": "task_ach_collection_002",
    "category": "collection",
    "taskPost": "task_ach_collection_001",
    "behaviorType": "gachaPull",
    "targetCount": 30,
    "param1": "",
    "param2": "",
    "rewardItemIds": [
      "bondSeal",
      "diamond"
    ],
    "rewardAmounts": [
      3,
      180
    ],
    "name": "命运交汇",
    "description": "累计进行30次招募或抽卡",
    "iconResourceId": "icon_item_bag",
    "unlockCondition": "default"
  }
};
