// Auto-generated from data_excel/Hero.xlsx (Sheet: Hero) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.157Z

export interface HeroRow {
 /** ID */
  id: string;
 /** 英雄名称 */
  name: string;
 /** 职业(warrior/mage/ranger) */
  job: string;
 /** 品质(SR/SSR/UR) */
  quality: string;
 /** 定位描述 */
  positioning: string;
 /** 基础生命值 */
  baseHp: number;
 /** 基础攻击力 */
  baseAttack: number;
 /** 基础防御力 */
  baseDefense: number;
 /** 基础移动速度 */
  baseMoveSpeed: number;
 /** 体重(决定能否推开怪物) */
  weight: number;
 /** 怒气技能ID */
  rageSkillId: string;
 /** 怒气技能名称 */
  rageSkillName: string;
 /** 怒气技能描述 */
  rageSkillDesc: string;
 /** 解锁条件 */
  unlockCondition: string;
 /** 重复获得转信仰值 */
  faithValue: number;
 /** 角色资源ID(引用ABFileConfig_Char.id) */
  charResourceId: string;
 /** 跑动资源ID(引用ABFileConfig_Char.id) */
  runCharResourceId: string;
}

export const HERO_DATA: Record<string, HeroRow> = {
  "hero_shadow_knight": {
    "id": "hero_shadow_knight",
    "name": "暗影剑士",
    "job": "warrior",
    "quality": "SR",
    "positioning": "近战/均衡",
    "baseHp": 1000,
    "baseAttack": 120,
    "baseDefense": 80,
    "baseMoveSpeed": 200,
    "weight": 3,
    "rageSkillId": "rage_sword_storm",
    "rageSkillName": "剑气风暴",
    "rageSkillDesc": "以自身为中心释放高速旋转斩持续3秒大范围伤害，命中100%击退",
    "unlockCondition": "default",
    "faithValue": 10,
    "charResourceId": "char_hero_shadow_knight",
    "runCharResourceId": "char_hero_shadow_knight_run"
  },
  "hero_abyss_mage": {
    "id": "hero_abyss_mage",
    "name": "深渊法师",
    "job": "mage",
    "quality": "SR",
    "positioning": "远程/高攻低防",
    "baseHp": 700,
    "baseAttack": 150,
    "baseDefense": 50,
    "baseMoveSpeed": 180,
    "weight": 1,
    "rageSkillId": "rage_meteor_rain",
    "rageSkillName": "陨石天降",
    "rageSkillDesc": "屏幕内随机召唤8颗陨石轰炸每颗范围伤害，命中100%倒地",
    "unlockCondition": "default",
    "faithValue": 10,
    "charResourceId": "char_hero_abyss_mage",
    "runCharResourceId": "char_hero_abyss_mage_run"
  },
  "hero_blood_hunter": {
    "id": "hero_blood_hunter",
    "name": "血族猎人",
    "job": "ranger",
    "quality": "SR",
    "positioning": "远程/高攻速",
    "baseHp": 800,
    "baseAttack": 100,
    "baseDefense": 60,
    "baseMoveSpeed": 220,
    "weight": 2,
    "rageSkillId": "rage_arrow_rain",
    "rageSkillName": "血之箭雨",
    "rageSkillDesc": "向天空射出箭雨全屏覆盖2秒附带吸血，命中100%浮空",
    "unlockCondition": "default",
    "faithValue": 10,
    "charResourceId": "char_hero_blood_hunter",
    "runCharResourceId": "char_hero_blood_hunter_run"
  }
};
