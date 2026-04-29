// Auto-generated from data_excel/Task.xlsx (Sheet: TaskMain) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.324Z

export interface TaskMainRow {
 /** 任务ID */
  id: string;
 /** 前置任务ID */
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
 /** 任务名 */
  name: string;
 /** 描述 */
  description: string;
 /** 图标资源ID */
  iconResourceId: string;
 /** 跳转目标 */
  jumpTarget: string;
 /** 解锁条件 */
  unlockCondition: string;
}

export const TASK_MAIN_DATA: Record<string, TaskMainRow> = {
  "task_main_001": {
    "id": "task_main_001",
    "taskPost": "",
    "behaviorType": "clearDungeon",
    "targetCount": 1,
    "param1": "chapter_1",
    "param2": "",
    "rewardItemIds": [
      "gold",
      "expBook"
    ],
    "rewardAmounts": [
      1200,
      3
    ],
    "name": "首次远征",
    "description": "完成1次副本挑战，建立基础养成循环",
    "iconResourceId": "icon_item_bag",
    "jumpTarget": "battle",
    "unlockCondition": "default"
  },
  "task_main_002": {
    "id": "task_main_002",
    "taskPost": "task_main_001",
    "behaviorType": "gachaPull",
    "targetCount": 3,
    "param1": "",
    "param2": "",
    "rewardItemIds": [
      "mercTicket",
      "gold"
    ],
    "rewardAmounts": [
      2,
      1500
    ],
    "name": "补充兵员",
    "description": "累计进行3次抽卡或招募",
    "iconResourceId": "icon_item_bag",
    "jumpTarget": "gacha",
    "unlockCondition": "default"
  },
  "task_main_003": {
    "id": "task_main_003",
    "taskPost": "task_main_002",
    "behaviorType": "upgradeWeaponStar",
    "targetCount": 1,
    "param1": "",
    "param2": "",
    "rewardItemIds": [
      "starStone",
      "gold"
    ],
    "rewardAmounts": [
      12,
      2000
    ],
    "name": "武器强化",
    "description": "成功完成1次武器升星",
    "iconResourceId": "icon_item_bag",
    "jumpTarget": "weapon",
    "unlockCondition": "default"
  },
  "task_main_004": {
    "id": "task_main_004",
    "taskPost": "task_main_003",
    "behaviorType": "forgeGem",
    "targetCount": 2,
    "param1": "",
    "param2": "",
    "rewardItemIds": [
      "staminaPotion",
      "gold"
    ],
    "rewardAmounts": [
      1,
      2200
    ],
    "name": "镶嵌准备",
    "description": "累计锻造2颗宝石",
    "iconResourceId": "icon_item_bag",
    "jumpTarget": "bag",
    "unlockCondition": "default"
  },
  "task_main_005": {
    "id": "task_main_005",
    "taskPost": "task_main_004",
    "behaviorType": "upgradeShrine",
    "targetCount": 1,
    "param1": "",
    "param2": "",
    "rewardItemIds": [
      "shrineCrystal",
      "diamond"
    ],
    "rewardAmounts": [
      2,
      40
    ],
    "name": "神像祈愿",
    "description": "将神像升到下一等级",
    "iconResourceId": "icon_item_bag",
    "jumpTarget": "shrine",
    "unlockCondition": "shrine_lv_1"
  },
  "task_main_006": {
    "id": "task_main_006",
    "taskPost": "task_main_005",
    "behaviorType": "upgradeTent",
    "targetCount": 1,
    "param1": "",
    "param2": "",
    "rewardItemIds": [
      "tentManual",
      "gold"
    ],
    "rewardAmounts": [
      3,
      2600
    ],
    "name": "整备驻扎",
    "description": "帐篷升级1次以提高驻扎转化",
    "iconResourceId": "icon_item_bag",
    "jumpTarget": "mercenary",
    "unlockCondition": "default"
  }
};
