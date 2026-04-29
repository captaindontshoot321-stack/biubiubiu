/**
 * 游戏核心类型定义
 *
 * 所有系统共享的类型放在这里。
 * 系统特有的类型放在对应系统目录下。
 */

// ── 职业枚举 ──────────────────────────────────────

export type Job = 'warrior' | 'mage' | 'ranger';

// ── 品质枚举 ──────────────────────────────────────

export type Quality = 'SR' | 'SSR' | 'UR';

// ── 基础属性（所有战斗单位共享） ──────────────────

export interface BaseStats {
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  moveSpeed: number;
}

// ── 属性来源汇总（六维分离 + 扩展预留） ─────────

export interface StatSources {
  /** 英雄基础属性 */
  base: BaseStats;
  /** 武器升星属性 (Phase 2) */
  weaponStar: Partial<BaseStats>;
  /** 武器洗炼词缀 (Phase 3) */
  weaponAffix: Partial<BaseStats>;
  /** 装备主副属性 (Phase 1) */
  equipment: Partial<BaseStats>;
  /** 宝石加成 (Phase 2) */
  gem: Partial<BaseStats>;
  /** 套装词缀 (Phase 3) — 纯机制，不含数值 */
  // setBonus: MechanicEffects;
  /** 羁绊加成 (Phase 3) */
  bond: Partial<BaseStats>;
  /** 帐篷附加 (Phase 3) */
  tent: Partial<BaseStats>;
  /** 神像加成 (Phase 3) */
  shrine: Partial<BaseStats>;
  /** 觉醒加成 (Phase 3) */
  awakening: Partial<BaseStats>;
  /** 神侍被动 (Phase 4) */
  attendant: Partial<BaseStats>;
}

/**
 * 合算最终属性
 * 所有来源相加后 clamp 到合理范围
 */
export function computeFinalStats(sources: StatSources): BaseStats {
  const result: BaseStats = { ...sources.base };

  // 所有加性来源
  const additiveSources: Partial<BaseStats>[] = [
    sources.weaponStar,
    sources.weaponAffix,
    sources.equipment,
    sources.gem,
    sources.bond,
    sources.tent,
    sources.shrine,
    sources.awakening,
    sources.attendant,
  ];

  for (const src of additiveSources) {
    if (!src) continue;
    if (src.maxHp) result.maxHp += src.maxHp;
    if (src.hp) result.hp += src.hp;
    if (src.attack) result.attack += src.attack;
    if (src.defense) result.defense += src.defense;
    if (src.moveSpeed) result.moveSpeed += src.moveSpeed;
  }

  // 保底：属性不低于 1
  result.maxHp = Math.max(1, result.maxHp);
  result.hp = Math.min(result.hp, result.maxHp);
  result.attack = Math.max(1, result.attack);
  result.defense = Math.max(0, result.defense);
  result.moveSpeed = Math.max(10, result.moveSpeed);

  return result;
}

// ── 空属性来源工厂 ─────────────────────────────────

export function emptyPartialStats(): Partial<BaseStats> {
  return {};
}

export function createStatSources(base: BaseStats): StatSources {
  return {
    base,
    weaponStar: emptyPartialStats(),
    weaponAffix: emptyPartialStats(),
    equipment: emptyPartialStats(),
    gem: emptyPartialStats(),
    bond: emptyPartialStats(),
    tent: emptyPartialStats(),
    shrine: emptyPartialStats(),
    awakening: emptyPartialStats(),
    attendant: emptyPartialStats(),
  };
}

// ── 方向枚举 ──────────────────────────────────────

export type FacingDirection = 'left' | 'right' | 'up' | 'down';
