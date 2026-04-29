/**
 * AbnormalStateSystem — 异常状态系统
 *
 * 职责：
 * - 管理浮空/击退/倒地 3 种异常状态的配置
 * - 判定异常触发（基于触发率 + BOSS抗性）
 * - 在 EnemyEntity 上应用异常效果
 * - 追踪活跃异常的持续时间并到期清除
 *
 * Phase 2.1 — 异常触发来源为固定的基础概率（后续由佣兵/宝石/洗炼提供额外触发率）
 */

import { ABNORMAL_STATE_DATA, type AbnormalStateRow } from '../../data/tables/abnormal-state-data';

// ── 类型定义 ──────────────────────────────────────

/** 一次具体的异常状态应用实例 */
export interface ActiveAbnormal {
  /** 异常状态 ID (float / knockback / knockdown) */
  stateId: string;
  /** 剩余持续时间（ms），击退无持续 */
  remaining: number;
  /** 触发方向 X（用于表现） */
  dirX: number;
  /** 触发方向 Y（用于表现） */
  dirY: number;
  /** 受伤倍率 */
  damageMultiplier: number;
  /** 是否禁止移动 */
  moveDisabled: boolean;
  /** 是否禁止攻击 */
  attackDisabled: boolean;
}

/** 异常触发请求（由攻击碰撞回调调用） */
export interface AbnormalTriggerRequest {
  /** 要尝试触发的异常 ID */
  stateId: string;
  /** 触发概率（0-1），来源于佣兵赋予/宝石/洗炼等 */
  triggerRate: number;
  /** 触发方向（用于击退位移），归一化向量 */
  dirX: number;
  dirY: number;
  /** 目标是否为 BOSS */
  isBoss: boolean;
}

/** 异常触发结果 */
export interface AbnormalTriggerResult {
  triggered: boolean;
  stateId: string;
  /** 实际生效的异常实例（仅 triggered=true 时有值） */
  abnormal?: ActiveAbnormal;
  /** 生效配置 */
  config?: AbnormalStateRow;
  /** 位移距离（px） */
  displacementDistance?: number;
  /** 位移时长（ms） */
  displacementDuration?: number;
}

// ── 系统类 ──────────────────────────────────────

export class AbnormalStateSystem {
  /** 配置缓存 */
  private configs: Map<string, AbnormalStateRow> = new Map();

  constructor() {
    // 加载配表数据
    for (const [id, row] of Object.entries(ABNORMAL_STATE_DATA)) {
      this.configs.set(id, row);
    }
  }

  /** 获取异常状态配置 */
  getConfig(stateId: string): AbnormalStateRow | undefined {
    return this.configs.get(stateId);
  }

  /** 获取所有异常状态 ID 列表 */
  getAllStateIds(): string[] {
    return Array.from(this.configs.keys());
  }

  /**
   * 尝试触发异常状态
   *
   * @param req 触发请求
   * @returns 触发结果
   */
  tryTrigger(req: AbnormalTriggerRequest): AbnormalTriggerResult {
    const config = this.configs.get(req.stateId);
    if (!config) {
      return { triggered: false, stateId: req.stateId };
    }

    // 计算实际触发率（BOSS 抗性衰减）
    let effectiveRate = Math.max(0, Math.min(1, req.triggerRate));
    if (req.isBoss) {
      effectiveRate *= (1 - config.bossResistRate);
    }

    // 随机判定
    if (Math.random() >= effectiveRate) {
      return { triggered: false, stateId: req.stateId };
    }

    // 计算实际持续时间（BOSS 衰减）
    let duration = config.duration * 1000; // 秒 → 毫秒
    if (req.isBoss && duration > 0) {
      duration *= (1 - config.bossResistDuration);
    }

    const abnormal: ActiveAbnormal = {
      stateId: req.stateId,
      remaining: duration,
      dirX: req.dirX,
      dirY: req.dirY,
      damageMultiplier: config.damageMultiplier,
      moveDisabled: config.moveDisabled,
      attackDisabled: config.attackDisabled,
    };

    const result: AbnormalTriggerResult = {
      triggered: true,
      stateId: req.stateId,
      abnormal,
      config,
    };

    if (config.displacementDistance > 0) {
      let dist = config.displacementDistance;
      let displacementDuration = config.displacementDuration * 1000;
      if (req.isBoss) {
        dist *= (1 - config.bossResistDuration);
        displacementDuration *= (1 - config.bossResistDuration);
      }
      result.displacementDistance = dist;
      result.displacementDuration = displacementDuration;
    }

    return result;
  }

  /**
   * 更新一个怪物身上的活跃异常列表（每帧调用）
   *
   * @param activeAbnormals 当前活跃异常列表
   * @param delta 帧间隔（ms）
   * @returns 更新后的活跃异常列表（已移除到期的）
   */
  updateAbnormals(activeAbnormals: ActiveAbnormal[], delta: number): ActiveAbnormal[] {
    for (const ab of activeAbnormals) {
      ab.remaining -= delta;
    }
    return activeAbnormals.filter(ab => ab.remaining > 0);
  }

  /**
   * 判断怪物当前是否被禁止移动（有任一异常禁止移动即为 true）
   */
  isMoveDisabled(activeAbnormals: ActiveAbnormal[]): boolean {
    return activeAbnormals.some(ab => ab.moveDisabled);
  }

  /**
   * 判断怪物当前是否被禁止攻击
   */
  isAttackDisabled(activeAbnormals: ActiveAbnormal[]): boolean {
    return activeAbnormals.some(ab => ab.attackDisabled);
  }

  /**
   * 获取当前最高的受伤倍率加成（多个异常取最高）
   */
  getDamageMultiplier(activeAbnormals: ActiveAbnormal[]): number {
    if (activeAbnormals.length === 0) return 1.0;
    return Math.max(...activeAbnormals.map(ab => ab.damageMultiplier));
  }
}
