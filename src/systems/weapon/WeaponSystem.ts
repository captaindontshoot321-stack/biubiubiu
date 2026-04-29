/**
 * WeaponSystem — 武器数据管理与普攻调度
 *
 * 职责：
 * - 管理武器配表数据
 * - 根据职业查询可用武器
 * - 管理当前装备武器
 * - 调度普攻计时（攻速间隔）
 * - 计算普攻伤害（英雄攻击力 × 武器倍率）
 *
 * 不管理弹体/特效渲染（那是 BattleScene 的职责）。
 */

import { WEAPON_AFFIX_DATA, type WeaponAffixRow } from '../../data/tables/weapon-affix-data';
import { WEAPON_DATA, type WeaponRow } from '../../data/tables/weapon-data';
import { WEAPON_STAR_DATA, type WeaponStarRow } from '../../data/tables/weapon-star-data';
import type { BaseStats } from '../../types';
import type { ItemSystem } from '../item/ItemSystem';

/** 普攻发射请求（传给 BattleScene 去创建弹体/特效） */
export interface AttackRequest {
  weaponId: string;
  skillId: string;
  skillLevel: number;
  attackType: string;      // slash / projectile / beam / rapid / charge
  rangeType: string;       // melee / ranged
  damage: number;          // 本次伤害值
  attackRange: number;     // 射程(px)
  projectileCount: number;
  projectileSpeed: number;
  projectilePierce: boolean;
  aoeRadius: number;
  originX: number;
  originY: number;
  facingX: number;         // 方向向量 x
  facingY: number;         // 方向向量 y
}

/** 单条洗炼词缀 */
export interface RefinedAffixState {
  affixId: string;
  name: string;
  statType: string;
  quality: string;
  value: number;
}

/** 武器运行时状态（含升星/洗炼） */
export interface WeaponRuntimeState {
  weaponId: string;
  starLevel: number;
  /** 拥有的同名武器数量（用于升星消耗） */
  duplicateCount: number;
  /** 拥有的升星石数量 */
  starStones: number;
  /** 已消耗的洗炼次数 */
  refineCount: number;
  /** 当前 3 条洗炼词缀 */
  affixes: RefinedAffixState[];
  /** 已锁定的词缀槽位 */
  lockedSlots: number[];
}

export interface WeaponSystemSnapshot {
  equippedWeaponId: string | null;
  weaponStates: WeaponRuntimeState[];
}

export class WeaponSystem {
  private weaponConfigs: Record<string, WeaponRow>;
  private starConfigs: Map<number, WeaponStarRow> = new Map();
  private affixConfigs: WeaponAffixRow[] = [];

  /** 当前装备的武器 ID */
  private equippedWeaponId: string | null = null;

  /** 所有武器的运行时状态 */
  private weaponStates: Map<string, WeaponRuntimeState> = new Map();

  /** 攻击冷却计时器 (ms) */
  private attackCooldown: number = 0;
  private lastAttackTotalCooldown: number = 0;

  private itemSystem: ItemSystem | null = null;
  private onChange: (() => void) | null = null;

  constructor() {
    this.weaponConfigs = WEAPON_DATA;

    // 加载升星配表
    for (const row of Object.values(WEAPON_STAR_DATA)) {
      this.starConfigs.set(row.starLevel, row);
    }

    this.affixConfigs = Object.values(WEAPON_AFFIX_DATA);

    // 初始化所有武器为 1 星
    for (const id of Object.keys(WEAPON_DATA)) {
      this.weaponStates.set(id, {
        weaponId: id,
        starLevel: 1,
        duplicateCount: 0,
        starStones: 0,
        refineCount: 0,
        affixes: [],
        lockedSlots: [],
      });
    }
  }

  bindItemSystem(itemSystem: ItemSystem): void {
    this.itemSystem = itemSystem;
    this.itemSystem.ensureInitialized();
  }

  setChangeListener(listener: (() => void) | null): void {
    this.onChange = listener;
  }

  // ── 配置查询 ─────────────────────────────────────

  /** 获取所有武器 */
  getAllWeapons(): WeaponRow[] {
    return Object.values(this.weaponConfigs);
  }

  /** 获取某职业可用的武器 */
  getWeaponsByJob(job: string): WeaponRow[] {
    return Object.values(this.weaponConfigs).filter(w => w.job === job);
  }

  /** 获取单个武器配置 */
  getWeaponConfig(weaponId: string): WeaponRow | undefined {
    return this.weaponConfigs[weaponId];
  }

  // ── 装备管理 ─────────────────────────────────────

  /** 装备武器 */
  equipWeapon(weaponId: string): void {
    if (!this.weaponConfigs[weaponId]) {
      throw new Error(`Weapon not found: ${weaponId}`);
    }
    this.equippedWeaponId = weaponId;
    this.attackCooldown = 0;
    this.notifyChanged();
  }

  /** 获取当前武器 */
  getEquippedWeapon(): WeaponRow | null {
    if (!this.equippedWeaponId) return null;
    return this.weaponConfigs[this.equippedWeaponId] || null;
  }

  /** 为职业装备默认武器（第一把） */
  equipDefaultForJob(job: string): WeaponRow {
    const weapons = this.getWeaponsByJob(job);
    if (weapons.length === 0) {
      throw new Error(`No weapons for job: ${job}`);
    }
    this.equipWeapon(weapons[0].id);
    return weapons[0];
  }

  // ── 升星系统 ─────────────────────────────────────

  /** 获取武器运行时状态 */
  getWeaponState(weaponId: string): WeaponRuntimeState | undefined {
    return this.weaponStates.get(weaponId);
  }

  /** 获取当前装备武器的星级 */
  getEquippedStarLevel(): number {
    if (!this.equippedWeaponId) return 1;
    return this.weaponStates.get(this.equippedWeaponId)?.starLevel || 1;
  }

  /** 获取升星配置 */
  getStarConfig(starLevel: number): WeaponStarRow | undefined {
    return this.starConfigs.get(starLevel);
  }

  getStarStatBonus(weaponId: string): Partial<BaseStats> {
    const bonuses = this.getStarBonuses(weaponId);
    return {
      moveSpeed: bonuses.moveSpeedBonus,
    };
  }

  getAffixStatBonus(weaponId: string): Partial<BaseStats> {
    const state = this.weaponStates.get(weaponId);
    if (!state) return {};

    let attack = 0;
    for (const affix of state.affixes) {
      if (affix.statType === 'attack_flat') {
        attack += Math.round(affix.value);
      }
    }

    return attack > 0 ? { attack } : {};
  }

  getAffixAbnormalTriggerBonus(weaponId: string): number {
    const state = this.weaponStates.get(weaponId);
    if (!state) return 0;

    let abnormalTriggerBonus = 0;
    for (const affix of state.affixes) {
      if (affix.statType === 'abnormal_trigger') {
        abnormalTriggerBonus += affix.value;
      }
    }

    return abnormalTriggerBonus;
  }

  getRefineQuota(weaponId: string): number {
    const state = this.weaponStates.get(weaponId);
    return Math.max(10, (state?.starLevel || 1) * 10);
  }

  getRefineCost(weaponId: string): number {
    const state = this.weaponStates.get(weaponId);
    const refineCount = state?.refineCount || 0;
    const lockCost = (state?.lockedSlots.length || 0) * 300;
    return 800 + refineCount * 120 + lockCost;
  }

  getAffixes(weaponId: string): RefinedAffixState[] {
    return this.weaponStates.get(weaponId)?.affixes || [];
  }

  isAffixLocked(weaponId: string, index: number): boolean {
    return this.weaponStates.get(weaponId)?.lockedSlots.includes(index) || false;
  }

  toggleAffixLock(weaponId: string, index: number): boolean {
    const state = this.weaponStates.get(weaponId);
    if (!state || !state.affixes[index]) return false;

    if (state.lockedSlots.includes(index)) {
      state.lockedSlots = state.lockedSlots.filter(slot => slot !== index);
    } else {
      state.lockedSlots = [...state.lockedSlots, index].sort((a, b) => a - b);
    }
    this.notifyChanged();
    return true;
  }

  tryRefineWeapon(weaponId: string): boolean {
    const state = this.weaponStates.get(weaponId);
    if (!state) return false;
    if (state.refineCount >= this.getRefineQuota(weaponId)) return false;

    const cost = this.getRefineCost(weaponId);
    if (this.itemSystem && !this.itemSystem.canAfford('gold', cost)) {
      return false;
    }

    const nextAffixes: RefinedAffixState[] = [];
    for (let i = 0; i < 3; i++) {
      if (state.lockedSlots.includes(i) && state.affixes[i]) {
        nextAffixes[i] = state.affixes[i];
      } else {
        nextAffixes[i] = this.rollAffix();
      }
    }

    if (this.itemSystem) {
      this.itemSystem.consumeItem('gold', cost);
    }

    state.affixes = nextAffixes;
    state.refineCount += 1;
    this.notifyChanged();
    return true;
  }

  formatAffixText(affix: RefinedAffixState): string {
    if (affix.statType === 'attack_flat') {
      return `${affix.name}${Math.round(affix.value)}`;
    }
    return `${affix.name}+${(affix.value * 100).toFixed(1)}%`;
  }

  private rollAffix(): RefinedAffixState {
    const totalWeight = this.affixConfigs.reduce((sum, row) => sum + row.weight, 0);
    let roll = Math.random() * totalWeight;
    let picked = this.affixConfigs[0];

    for (const row of this.affixConfigs) {
      roll -= row.weight;
      if (roll <= 0) {
        picked = row;
        break;
      }
    }

    const rawValue = picked.minValue + Math.random() * (picked.maxValue - picked.minValue);
    const value = picked.statType === 'attack_flat'
      ? Math.round(rawValue)
      : Number(rawValue.toFixed(3));

    return {
      affixId: picked.id,
      name: picked.name,
      statType: picked.statType,
      quality: picked.quality,
      value,
    };
  }

  /** 获取当前星级的属性加成 */
  getStarBonuses(weaponId: string): {
    attackRangeBonus: number;
    attackSpeedReduction: number;
    rageGainBonus: number;
    moveSpeedBonus: number;
    targetCountBonus: number;
  } {
    const state = this.weaponStates.get(weaponId);
    if (!state) return { attackRangeBonus: 0, attackSpeedReduction: 0, rageGainBonus: 0, moveSpeedBonus: 0, targetCountBonus: 0 };

    const config = this.starConfigs.get(state.starLevel);
    if (!config) return { attackRangeBonus: 0, attackSpeedReduction: 0, rageGainBonus: 0, moveSpeedBonus: 0, targetCountBonus: 0 };

    return {
      attackRangeBonus: config.attackRangeBonus,
      attackSpeedReduction: config.attackSpeedReduction,
      rageGainBonus: config.rageGainBonus,
      moveSpeedBonus: config.moveSpeedBonus,
      targetCountBonus: config.targetCountBonus,
    };
  }

  /**
   * 尝试升星
   * @returns 是否成功
   */
  tryUpgradeStar(weaponId: string): boolean {
    const state = this.weaponStates.get(weaponId);
    if (!state) return false;
    if (state.starLevel >= 10) return false;

    const nextStar = state.starLevel + 1;
    const nextConfig = this.starConfigs.get(nextStar);
    if (!nextConfig) return false;

    // 检查消耗
    if (state.duplicateCount < nextConfig.costSameWeapon) return false;

    const availableStarStone = this.itemSystem
      ? this.itemSystem.getCount('starStone')
      : state.starStones;
    if (availableStarStone < nextConfig.costStarStone) return false;

    // 扣除消耗
    state.duplicateCount -= nextConfig.costSameWeapon;
    if (this.itemSystem) {
      this.itemSystem.consumeItem('starStone', nextConfig.costStarStone);
    } else {
      state.starStones -= nextConfig.costStarStone;
    }
    state.starLevel = nextStar;
    this.notifyChanged();

    return true;
  }

  /** 添加同名武器（抽卡获得重复时） */
  addDuplicate(weaponId: string, count: number = 1): void {
    const state = this.weaponStates.get(weaponId);
    if (state) {
      state.duplicateCount += count;
      this.notifyChanged();
    }
  }

  /** 添加升星石 */
  addStarStones(weaponId: string, count: number): void {
    if (this.itemSystem) {
      this.itemSystem.addItem('starStone', count);
      return;
    }

    const state = this.weaponStates.get(weaponId);
    if (state) {
      state.starStones += count;
      this.notifyChanged();
    }
  }

  exportState(): WeaponSystemSnapshot {
    return {
      equippedWeaponId: this.equippedWeaponId,
      weaponStates: Array.from(this.weaponStates.values()).map((state) => ({
        ...state,
        affixes: state.affixes.map((affix) => ({ ...affix })),
        lockedSlots: [...state.lockedSlots],
      })),
    };
  }

  importState(snapshot: WeaponSystemSnapshot | null | undefined): void {
    if (!snapshot) return;

    for (const state of snapshot.weaponStates || []) {
      if (!this.weaponStates.has(state.weaponId)) continue;
      this.weaponStates.set(state.weaponId, {
        ...state,
        affixes: (state.affixes || []).map((affix) => ({ ...affix })),
        lockedSlots: [...(state.lockedSlots || [])],
      });
    }

    this.equippedWeaponId = snapshot.equippedWeaponId && this.weaponConfigs[snapshot.equippedWeaponId]
      ? snapshot.equippedWeaponId
      : this.equippedWeaponId;
    this.attackCooldown = 0;
  }

  // ── 攻击调度 ─────────────────────────────────────

  /**
   * 每帧更新，返回是否应该发起攻击
   * @param delta 帧间隔 (ms)
   * @returns 如果冷却结束且有目标，返回 true
   */
  updateCooldown(delta: number): boolean {
    if (!this.equippedWeaponId) return false;

    this.attackCooldown -= delta;
    if (this.attackCooldown <= 0) {
      return true;
    }
    return false;
  }

  getCooldownState(): { remaining: number; total: number } {
    const weapon = this.getEquippedWeapon();
    if (!weapon) {
      return { remaining: 0, total: 0 };
    }

    const starBonuses = this.equippedWeaponId
      ? this.getStarBonuses(this.equippedWeaponId)
      : { attackRangeBonus: 0, attackSpeedReduction: 0, rageGainBonus: 0, moveSpeedBonus: 0, targetCountBonus: 0 };
    const total = this.lastAttackTotalCooldown > 0
      ? this.lastAttackTotalCooldown
      : Math.max(100, weapon.attackSpeed - starBonuses.attackSpeedReduction);
    return {
      remaining: Math.max(0, this.attackCooldown),
      total,
    };
  }

  /**
   * 生成一次攻击请求并重置冷却
   * @param heroStats 英雄最终属性
   * @param originX   英雄 x
   * @param originY   英雄 y
   * @param facingX   面朝方向 x（-1/0/1）
   * @param facingY   面朝方向 y（-1/0/1）
   */
  createAttackRequest(
    heroStats: BaseStats,
    originX: number,
    originY: number,
    facingX: number,
    facingY: number,
    damageMultiplier?: number,
    skillLevel: number = 1,
    skillAttackSpeedReduction: number = 0,
    attackCooldownOverrideMs?: number,
  ): AttackRequest | null {
    const weapon = this.getEquippedWeapon();
    if (!weapon) return null;

    // 获取升星加成
    const starBonuses = this.equippedWeaponId
      ? this.getStarBonuses(this.equippedWeaponId)
      : { attackRangeBonus: 0, attackSpeedReduction: 0, rageGainBonus: 0, moveSpeedBonus: 0, targetCountBonus: 0 };

    // 重置冷却（应用攻速减少）
    const baseAttackCooldown = attackCooldownOverrideMs && attackCooldownOverrideMs > 0
      ? attackCooldownOverrideMs
      : weapon.attackSpeed;
    this.lastAttackTotalCooldown = Math.max(100, baseAttackCooldown - starBonuses.attackSpeedReduction - skillAttackSpeedReduction);
    this.attackCooldown = this.lastAttackTotalCooldown;

    // 伤害 = 英雄攻击力 × 武器倍率
    const damage = Math.round(heroStats.attack * (damageMultiplier ?? weapon.baseAttackMultiplier));

    return {
      weaponId: weapon.id,
      skillId: weapon.skillId,
      skillLevel,
      attackType: weapon.attackType,
      rangeType: weapon.rangeType,
      damage,
      attackRange: weapon.attackRange + starBonuses.attackRangeBonus,
      projectileCount: weapon.projectileCount + starBonuses.targetCountBonus,
      projectileSpeed: weapon.projectileSpeed,
      projectilePierce: weapon.projectilePierce,
      aoeRadius: weapon.aoeRadius,
      originX,
      originY,
      facingX,
      facingY,
    };
  }

  /** 获取攻击冷却进度 (0=就绪, 1=刚攻击完) */
  getCooldownProgress(): number {
    const cooldownState = this.getCooldownState();
    if (cooldownState.total <= 0) return 0;
    return Math.max(0, cooldownState.remaining / cooldownState.total);
  }

  private notifyChanged(): void {
    this.onChange?.();
  }
}
