// Auto-generated from data_excel/Weapon.xlsx (Sheet: Weapon) — DO NOT EDIT
// Generated at: 2026-04-19T13:23:58.173Z

export interface WeaponRow {
 /** ID */
  id: string;
 /** 武器名 */
  name: string;
 /** 绑定职业 */
  job: string;
 /** 攻击类型(slash/projectile/beam/rapid/charge) */
  attackType: string;
 /** 射程类型(melee/ranged) */
  rangeType: string;
 /** 普攻技能ID(引用Skill.id) */
  skillId: string;
 /** 普攻技能名 */
  skillName: string;
 /** 普攻描述 */
  skillDesc: string;
 /** 伤害倍率 */
  baseAttackMultiplier: number;
 /** 攻击间隔(ms) */
  attackSpeed: number;
 /** 攻击范围(px) */
  attackRange: number;
 /** 每次弹体数 */
  projectileCount: number;
 /** 弹体速度(px/s) */
  projectileSpeed: number;
 /** 是否穿透 */
  projectilePierce: boolean;
 /** AOE半径(px,0=无) */
  aoeRadius: number;
}

export const WEAPON_DATA: Record<string, WeaponRow> = {
  "weapon_sword_shield": {
    "id": "weapon_sword_shield",
    "name": "剑盾",
    "job": "warrior",
    "attackType": "slash",
    "rangeType": "melee",
    "skillId": "skill_weapon_sword_shield",
    "skillName": "劈砍技",
    "skillDesc": "前方中扇形连续挥砍，7%概率击退",
    "baseAttackMultiplier": 1,
    "attackSpeed": 600,
    "attackRange": 80,
    "projectileCount": 1,
    "projectileSpeed": 0,
    "projectilePierce": false,
    "aoeRadius": 60
  },
  "weapon_greatsword": {
    "id": "weapon_greatsword",
    "name": "大剑",
    "job": "warrior",
    "attackType": "slash",
    "rangeType": "melee",
    "skillId": "skill_weapon_greatsword",
    "skillName": "重砸技",
    "skillDesc": "前方小范围重击，14%概率触发重击倒地并震屏",
    "baseAttackMultiplier": 1.8,
    "attackSpeed": 1200,
    "attackRange": 90,
    "projectileCount": 1,
    "projectileSpeed": 0,
    "projectilePierce": false,
    "aoeRadius": 50
  },
  "weapon_staff": {
    "id": "weapon_staff",
    "name": "法杖",
    "job": "mage",
    "attackType": "projectile",
    "rangeType": "ranged",
    "skillId": "skill_weapon_staff",
    "skillName": "奥术弹",
    "skillDesc": "发射追踪暗影弹，命中后小范围爆炸，10%概率浮空",
    "baseAttackMultiplier": 1.2,
    "attackSpeed": 800,
    "attackRange": 300,
    "projectileCount": 1,
    "projectileSpeed": 400,
    "projectilePierce": false,
    "aoeRadius": 40
  },
  "weapon_tome": {
    "id": "weapon_tome",
    "name": "法书",
    "job": "mage",
    "attackType": "beam",
    "rangeType": "ranged",
    "skillId": "skill_weapon_tome",
    "skillName": "元素链",
    "skillDesc": "发射穿透光束贯穿直线所有敌人，8%概率击退",
    "baseAttackMultiplier": 1.5,
    "attackSpeed": 1100,
    "attackRange": 350,
    "projectileCount": 1,
    "projectileSpeed": 500,
    "projectilePierce": true,
    "aoeRadius": 0
  },
  "weapon_crossbow": {
    "id": "weapon_crossbow",
    "name": "十字弩",
    "job": "ranger",
    "attackType": "rapid",
    "rangeType": "ranged",
    "skillId": "skill_weapon_crossbow",
    "skillName": "连射",
    "skillDesc": "高频单体箭矢，攻速快，4%概率短促击退",
    "baseAttackMultiplier": 0.5,
    "attackSpeed": 300,
    "attackRange": 280,
    "projectileCount": 1,
    "projectileSpeed": 600,
    "projectilePierce": false,
    "aoeRadius": 0
  },
  "weapon_longbow": {
    "id": "weapon_longbow",
    "name": "长弓",
    "job": "ranger",
    "attackType": "charge",
    "rangeType": "ranged",
    "skillId": "skill_weapon_longbow",
    "skillName": "蓄力射",
    "skillDesc": "自动蓄力穿透箭矢，11%概率将敌人击倒",
    "baseAttackMultiplier": 2.2,
    "attackSpeed": 1500,
    "attackRange": 400,
    "projectileCount": 1,
    "projectileSpeed": 700,
    "projectilePierce": true,
    "aoeRadius": 0
  }
};
