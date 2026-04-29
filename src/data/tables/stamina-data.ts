// Auto-generated from data_excel/Gacha.xlsx (Sheet: Stamina) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.284Z

export interface StaminaRow {
 /** ID */
  id: string;
 /** 配置项名称 */
  name: string;
 /** 值 */
  value: number;
}

export const STAMINA_DATA: Record<string, StaminaRow> = {
  "sta_max": {
    "id": "sta_max",
    "name": "体力上限",
    "value": 100
  },
  "sta_regen_interval": {
    "id": "sta_regen_interval",
    "name": "自然恢复间隔(秒)",
    "value": 300
  },
  "sta_regen_amount": {
    "id": "sta_regen_amount",
    "name": "每次恢复量",
    "value": 1
  },
  "sta_daily_free": {
    "id": "sta_daily_free",
    "name": "每日免费领取",
    "value": 50
  },
  "sta_daily_free_times": {
    "id": "sta_daily_free_times",
    "name": "免费领取次数",
    "value": 2
  },
  "sta_ad_bonus": {
    "id": "sta_ad_bonus",
    "name": "广告获取",
    "value": 20
  },
  "sta_ad_times": {
    "id": "sta_ad_times",
    "name": "广告次数/天",
    "value": 3
  },
  "sta_diamond_cost": {
    "id": "sta_diamond_cost",
    "name": "钻石购买单价",
    "value": 50
  },
  "sta_diamond_amount": {
    "id": "sta_diamond_amount",
    "name": "钻石购买量",
    "value": 60
  }
};
