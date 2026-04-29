/**
 * HeroSystem — 英雄数据管理系统
 *
 * 职责：
 * - 管理英雄配表数据读取
 * - 管理当前选中英雄和等级
 * - 计算英雄最终属性（汇总所有来源）
 * - 处理经验和升级
 *
 * 不管理英雄实体的物理/渲染（那是 HeroEntity 的职责）。
 */

import { HERO_DATA, type HeroRow } from '../../data/tables/hero-data';
import { LEVEL_EXP_DATA, type LevelExpRow } from '../../data/tables/level-exp-data';
import {
  type BaseStats,
  type StatSources,
  createStatSources,
  computeFinalStats,
} from '../../types';
import { EventBus, GameEvents } from '../../core/event-bus';
import { RAGE_MAX } from '../../core/config';

/** 英雄运行时状态 */
export interface HeroRuntimeState {
  heroId: string;
  level: number;
  currentExp: number;
  currentHp: number;
  currentRage: number;
  statSources: StatSources;
}

export class HeroSystem {
  /** 所有英雄配置 */
  private heroConfigs: Record<string, HeroRow>;

  /** 等级经验配置 */
  private levelConfigs: Record<string, LevelExpRow>;

  /** 当前英雄运行时状态 */
  private state: HeroRuntimeState | null = null;

  constructor() {
    this.heroConfigs = HERO_DATA;
    this.levelConfigs = LEVEL_EXP_DATA;
  }

  // ── 配置查询 ─────────────────────────────────────

  /** 获取所有可用英雄列表 */
  getAllHeroes(): HeroRow[] {
    return Object.values(this.heroConfigs);
  }

  /** 获取单个英雄配置 */
  getHeroConfig(heroId: string): HeroRow | undefined {
    return this.heroConfigs[heroId];
  }

  /** 获取等级配置 */
  getLevelConfig(level: number): LevelExpRow | undefined {
    return this.levelConfigs[String(level)];
  }

  // ── 英雄初始化 ───────────────────────────────────

  /** 选择英雄并初始化运行时状态（进入战斗时调用） */
  initHero(heroId: string): HeroRuntimeState {
    const config = this.heroConfigs[heroId];
    if (!config) {
      throw new Error(`Hero not found: ${heroId}`);
    }

    const baseStats: BaseStats = {
      hp: config.baseHp,
      maxHp: config.baseHp,
      attack: config.baseAttack,
      defense: config.baseDefense,
      moveSpeed: config.baseMoveSpeed,
    };

    this.state = {
      heroId,
      level: 1,
      currentExp: 0,
      currentHp: baseStats.hp,
      currentRage: 0,
      statSources: createStatSources(baseStats),
    };

    return this.state;
  }

  /** 获取当前英雄状态 */
  getState(): HeroRuntimeState | null {
    return this.state;
  }

  // ── 属性计算 ─────────────────────────────────────

  /** 获取当前英雄的最终属性 */
  getFinalStats(): BaseStats {
    if (!this.state) {
      throw new Error('No hero initialized');
    }
    return computeFinalStats(this.state.statSources);
  }

  /** 更新某个属性来源（供其他系统调用） */
  updateStatSource(
    source: keyof Omit<StatSources, 'base'>,
    partialStats: Partial<BaseStats>,
  ): void {
    if (!this.state) return;
    this.state.statSources[source] = partialStats;
  }

  // ── 等级与经验 ───────────────────────────────────

  /** 增加经验值，返回是否升级 */
  addExp(amount: number): boolean {
    if (!this.state) return false;

    this.state.currentExp += amount;

    const levelConfig = this.getLevelConfig(this.state.level);
    if (!levelConfig || levelConfig.expRequired <= 0) return false; // 满级

    let didLevelUp = false;

    while (this.state.currentExp >= levelConfig.expRequired) {
      this.state.currentExp -= levelConfig.expRequired;
      this.state.level++;
      didLevelUp = true;

      // 应用等级成长到基础属性
      this.applyLevelGrowth();

      EventBus.emit(GameEvents.HERO_LEVEL_UP, {
        heroId: this.state.heroId,
        level: this.state.level,
      });

      // 检查下一级
      const nextConfig = this.getLevelConfig(this.state.level);
      if (!nextConfig || nextConfig.expRequired <= 0) break; // 满级
    }

    return didLevelUp;
  }

  /** 应用等级成长 */
  private applyLevelGrowth(): void {
    if (!this.state) return;

    const config = this.getLevelConfig(this.state.level);
    if (!config) return;

    // 直接累加到 base stats
    this.state.statSources.base.maxHp += config.hpGrowth;
    this.state.statSources.base.attack += config.attackGrowth;
    this.state.statSources.base.defense += config.defenseGrowth;

    // 升级时回满血
    const finalStats = this.getFinalStats();
    this.state.currentHp = finalStats.maxHp;
  }

  /** 获取当前等级升级进度 (0~1) */
  getExpProgress(): number {
    if (!this.state) return 0;
    const config = this.getLevelConfig(this.state.level);
    if (!config || config.expRequired <= 0) return 1; // 满级
    return this.state.currentExp / config.expRequired;
  }

  // ── 生命值 ───────────────────────────────────────

  /** 扣血，返回是否死亡 */
  takeDamage(amount: number): boolean {
    if (!this.state) return true;

    this.state.currentHp = Math.max(0, this.state.currentHp - amount);

    EventBus.emit(GameEvents.HERO_TAKE_DAMAGE, {
      heroId: this.state.heroId,
      damage: amount,
      currentHp: this.state.currentHp,
    });

    if (this.state.currentHp <= 0) {
      EventBus.emit(GameEvents.HERO_DIED, { heroId: this.state.heroId });
      return true;
    }
    return false;
  }

  /** 回血 */
  heal(amount: number): void {
    if (!this.state) return;
    const finalStats = this.getFinalStats();
    this.state.currentHp = Math.min(finalStats.maxHp, this.state.currentHp + amount);
  }

  // ── 怒气 ─────────────────────────────────────────

  /** 增加怒气 */
  addRage(amount: number): void {
    if (!this.state) return;
    this.state.currentRage = Math.min(RAGE_MAX, this.state.currentRage + amount);

    if (this.state.currentRage >= RAGE_MAX) {
      EventBus.emit(GameEvents.HERO_RAGE_FULL, { heroId: this.state.heroId });
    }
  }

  /** 消费满怒气，返回是否成功 */
  consumeRage(): boolean {
    if (!this.state || this.state.currentRage < RAGE_MAX) return false;
    this.state.currentRage = 0;
    return true;
  }

  /** 获取怒气进度 (0~1) */
  getRageProgress(): number {
    if (!this.state) return 0;
    return this.state.currentRage / RAGE_MAX;
  }
}
