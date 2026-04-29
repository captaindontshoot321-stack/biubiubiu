// Auto-generated from data_excel/Gacha.xlsx (Sheet: RewardPool) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.279Z

export interface GachaRewardPoolRow {
 /** ID */
  id: string;
 /** 所属池 */
  poolId: string;
 /** 奖励类型(resource/hero/weapon/mercenary) */
  rewardType: string;
 /** 奖励ID */
  rewardId: string;
 /** 数量 */
  rewardAmount: number;
 /** 权重 */
  weight: number;
 /** 品质 */
  quality: string;
 /** 展示文案 */
  label: string;
 /** 图标 */
  icon: string;
}

export const GACHA_REWARD_POOL_DATA: Record<string, GachaRewardPoolRow> = {
  "hero_shadow_knight": {
    "id": "hero_shadow_knight",
    "poolId": "pool_hero",
    "rewardType": "hero",
    "rewardId": "hero_shadow_knight",
    "rewardAmount": 1,
    "weight": 22,
    "quality": "SR",
    "label": "暗影剑士",
    "icon": "⚔️"
  },
  "hero_abyss_mage": {
    "id": "hero_abyss_mage",
    "poolId": "pool_hero",
    "rewardType": "hero",
    "rewardId": "hero_abyss_mage",
    "rewardAmount": 1,
    "weight": 22,
    "quality": "SR",
    "label": "深渊法师",
    "icon": "🔮"
  },
  "hero_blood_hunter": {
    "id": "hero_blood_hunter",
    "poolId": "pool_hero",
    "rewardType": "hero",
    "rewardId": "hero_blood_hunter",
    "rewardAmount": 1,
    "weight": 22,
    "quality": "SR",
    "label": "血族猎人",
    "icon": "🏹"
  },
  "hero_diamond_small": {
    "id": "hero_diamond_small",
    "poolId": "pool_hero",
    "rewardType": "resource",
    "rewardId": "diamond",
    "rewardAmount": 120,
    "weight": 18,
    "quality": "R",
    "label": "钻石 x120",
    "icon": "💎"
  },
  "hero_diamond_big": {
    "id": "hero_diamond_big",
    "poolId": "pool_hero",
    "rewardType": "resource",
    "rewardId": "diamond",
    "rewardAmount": 300,
    "weight": 8,
    "quality": "SSR",
    "label": "钻石 x300",
    "icon": "✨"
  },
  "hero_ticket_bonus": {
    "id": "hero_ticket_bonus",
    "poolId": "pool_hero",
    "rewardType": "resource",
    "rewardId": "heroTicket",
    "rewardAmount": 2,
    "weight": 8,
    "quality": "R",
    "label": "英雄券 x2",
    "icon": "🎫"
  },
  "weapon_sword_shield": {
    "id": "weapon_sword_shield",
    "poolId": "pool_weapon",
    "rewardType": "weapon",
    "rewardId": "weapon_sword_shield",
    "rewardAmount": 1,
    "weight": 18,
    "quality": "SR",
    "label": "剑盾",
    "icon": "🛡️"
  },
  "weapon_greatsword": {
    "id": "weapon_greatsword",
    "poolId": "pool_weapon",
    "rewardType": "weapon",
    "rewardId": "weapon_greatsword",
    "rewardAmount": 1,
    "weight": 18,
    "quality": "SR",
    "label": "大剑",
    "icon": "🗡️"
  },
  "weapon_staff": {
    "id": "weapon_staff",
    "poolId": "pool_weapon",
    "rewardType": "weapon",
    "rewardId": "weapon_staff",
    "rewardAmount": 1,
    "weight": 14,
    "quality": "SR",
    "label": "法杖",
    "icon": "🪄"
  },
  "weapon_crossbow": {
    "id": "weapon_crossbow",
    "poolId": "pool_weapon",
    "rewardType": "weapon",
    "rewardId": "weapon_crossbow",
    "rewardAmount": 1,
    "weight": 14,
    "quality": "SR",
    "label": "十字弩",
    "icon": "🏹"
  },
  "weapon_starstone_small": {
    "id": "weapon_starstone_small",
    "poolId": "pool_weapon",
    "rewardType": "resource",
    "rewardId": "starStone",
    "rewardAmount": 15,
    "weight": 22,
    "quality": "R",
    "label": "升星石 x15",
    "icon": "🔷"
  },
  "weapon_starstone_big": {
    "id": "weapon_starstone_big",
    "poolId": "pool_weapon",
    "rewardType": "resource",
    "rewardId": "starStone",
    "rewardAmount": 40,
    "weight": 10,
    "quality": "SSR",
    "label": "升星石 x40",
    "icon": "💠"
  },
  "weapon_ticket_bonus": {
    "id": "weapon_ticket_bonus",
    "poolId": "pool_weapon",
    "rewardType": "resource",
    "rewardId": "weaponTicket",
    "rewardAmount": 2,
    "weight": 4,
    "quality": "R",
    "label": "武器券 x2",
    "icon": "🎟️"
  },
  "merc_wind_runner": {
    "id": "merc_wind_runner",
    "poolId": "pool_mercenary",
    "rewardType": "mercenary",
    "rewardId": "merc_wind_runner",
    "rewardAmount": 1,
    "weight": 18,
    "quality": "R",
    "label": "风行者",
    "icon": "🌪️"
  },
  "merc_hound_master": {
    "id": "merc_hound_master",
    "poolId": "pool_mercenary",
    "rewardType": "mercenary",
    "rewardId": "merc_hound_master",
    "rewardAmount": 1,
    "weight": 18,
    "quality": "R",
    "label": "猎犬师",
    "icon": "🐺"
  },
  "merc_stone_thrower": {
    "id": "merc_stone_thrower",
    "poolId": "pool_mercenary",
    "rewardType": "mercenary",
    "rewardId": "merc_stone_thrower",
    "rewardAmount": 1,
    "weight": 18,
    "quality": "R",
    "label": "投石手",
    "icon": "🪨"
  },
  "merc_iron_shield": {
    "id": "merc_iron_shield",
    "poolId": "pool_mercenary",
    "rewardType": "mercenary",
    "rewardId": "merc_iron_shield",
    "rewardAmount": 1,
    "weight": 12,
    "quality": "SR",
    "label": "铁盾兵",
    "icon": "🛡️"
  },
  "merc_frost_archer": {
    "id": "merc_frost_archer",
    "poolId": "pool_mercenary",
    "rewardType": "mercenary",
    "rewardId": "merc_frost_archer",
    "rewardAmount": 1,
    "weight": 12,
    "quality": "SR",
    "label": "寒冰射手",
    "icon": "❄️"
  },
  "merc_shadow_assassin": {
    "id": "merc_shadow_assassin",
    "poolId": "pool_mercenary",
    "rewardType": "mercenary",
    "rewardId": "merc_shadow_assassin",
    "rewardAmount": 1,
    "weight": 12,
    "quality": "SR",
    "label": "暗影刺客",
    "icon": "🗡️"
  },
  "merc_warhammer_knight": {
    "id": "merc_warhammer_knight",
    "poolId": "pool_mercenary",
    "rewardType": "mercenary",
    "rewardId": "merc_warhammer_knight",
    "rewardAmount": 1,
    "weight": 12,
    "quality": "SR",
    "label": "重锤骑士",
    "icon": "🔨"
  },
  "merc_elf_archer": {
    "id": "merc_elf_archer",
    "poolId": "pool_mercenary",
    "rewardType": "mercenary",
    "rewardId": "merc_elf_archer",
    "rewardAmount": 1,
    "weight": 12,
    "quality": "SR",
    "label": "精灵弓手",
    "icon": "🏹"
  },
  "merc_thunder_mage": {
    "id": "merc_thunder_mage",
    "poolId": "pool_mercenary",
    "rewardType": "mercenary",
    "rewardId": "merc_thunder_mage",
    "rewardAmount": 1,
    "weight": 12,
    "quality": "SR",
    "label": "雷霆法师",
    "icon": "⚡"
  },
  "merc_brute_giant": {
    "id": "merc_brute_giant",
    "poolId": "pool_mercenary",
    "rewardType": "mercenary",
    "rewardId": "merc_brute_giant",
    "rewardAmount": 1,
    "weight": 7,
    "quality": "SSR",
    "label": "蛮力巨人",
    "icon": "🪓"
  },
  "merc_flame_herald": {
    "id": "merc_flame_herald",
    "poolId": "pool_mercenary",
    "rewardType": "mercenary",
    "rewardId": "merc_flame_herald",
    "rewardAmount": 1,
    "weight": 7,
    "quality": "SSR",
    "label": "炎魔使者",
    "icon": "🔥"
  },
  "merc_holy_priest": {
    "id": "merc_holy_priest",
    "poolId": "pool_mercenary",
    "rewardType": "mercenary",
    "rewardId": "merc_holy_priest",
    "rewardAmount": 1,
    "weight": 7,
    "quality": "SSR",
    "label": "圣光牧师",
    "icon": "✨"
  },
  "merc_wolf_rider": {
    "id": "merc_wolf_rider",
    "poolId": "pool_mercenary",
    "rewardType": "mercenary",
    "rewardId": "merc_wolf_rider",
    "rewardAmount": 1,
    "weight": 7,
    "quality": "SSR",
    "label": "狂暴狼骑",
    "icon": "🐾"
  },
  "merc_poison_mage": {
    "id": "merc_poison_mage",
    "poolId": "pool_mercenary",
    "rewardType": "mercenary",
    "rewardId": "merc_poison_mage",
    "rewardAmount": 1,
    "weight": 7,
    "quality": "SSR",
    "label": "毒雾术士",
    "icon": "☠️"
  },
  "merc_eagle_hunter": {
    "id": "merc_eagle_hunter",
    "poolId": "pool_mercenary",
    "rewardType": "mercenary",
    "rewardId": "merc_eagle_hunter",
    "rewardAmount": 1,
    "weight": 7,
    "quality": "SSR",
    "label": "鹰眼猎手",
    "icon": "🦅"
  },
  "merc_undead_knight": {
    "id": "merc_undead_knight",
    "poolId": "pool_mercenary",
    "rewardType": "mercenary",
    "rewardId": "merc_undead_knight",
    "rewardAmount": 1,
    "weight": 7,
    "quality": "SSR",
    "label": "亡灵骑士",
    "icon": "💀"
  },
  "merc_shadow_mage": {
    "id": "merc_shadow_mage",
    "poolId": "pool_mercenary",
    "rewardType": "mercenary",
    "rewardId": "merc_shadow_mage",
    "rewardAmount": 1,
    "weight": 7,
    "quality": "SSR",
    "label": "暗影法师",
    "icon": "🌑"
  },
  "merc_blood_slayer": {
    "id": "merc_blood_slayer",
    "poolId": "pool_mercenary",
    "rewardType": "mercenary",
    "rewardId": "merc_blood_slayer",
    "rewardAmount": 1,
    "weight": 7,
    "quality": "SSR",
    "label": "血刃杀手",
    "icon": "🩸"
  },
  "merc_gold_small": {
    "id": "merc_gold_small",
    "poolId": "pool_mercenary",
    "rewardType": "resource",
    "rewardId": "gold",
    "rewardAmount": 12000,
    "weight": 12,
    "quality": "R",
    "label": "金币 x12000",
    "icon": "🪙"
  },
  "merc_gold_big": {
    "id": "merc_gold_big",
    "poolId": "pool_mercenary",
    "rewardType": "resource",
    "rewardId": "gold",
    "rewardAmount": 30000,
    "weight": 4,
    "quality": "SSR",
    "label": "金币 x30000",
    "icon": "💰"
  }
};
