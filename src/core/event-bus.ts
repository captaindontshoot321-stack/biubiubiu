/**
 * 全局事件总线
 *
 * 使用 Phaser.Events.EventEmitter 实现的发布/订阅系统。
 * 用于跨 Scene、跨 System 的解耦通信。
 *
 * 用法：
 *   import { EventBus, GameEvents } from '@/core/event-bus';
 *   EventBus.emit(GameEvents.HERO_LEVEL_UP, { level: 5 });
 *   EventBus.on(GameEvents.HERO_LEVEL_UP, (data) => { ... });
 */

import { Events } from 'phaser';

/** 全局事件总线单例 */
export const EventBus = new Events.EventEmitter();

/**
 * 游戏事件枚举
 *
 * 按系统分区，每个阶段按需扩展。
 * 命名规则：{SYSTEM}_{ACTION}
 */
export const GameEvents = {
  // ── 场景流转 ──
  SCENE_READY: 'scene:ready',

  // ── 战斗 (Phase 1) ──
  BATTLE_START: 'battle:start',
  BATTLE_END: 'battle:end',
  BATTLE_PAUSE: 'battle:pause',
  BATTLE_RESUME: 'battle:resume',

  // ── 英雄 (Phase 1) ──
  HERO_LEVEL_UP: 'hero:levelUp',
  HERO_TAKE_DAMAGE: 'hero:takeDamage',
  HERO_DIED: 'hero:died',
  HERO_RAGE_FULL: 'hero:rageFull',

  // ── 怪物 (Phase 1) ──
  ENEMY_KILLED: 'enemy:killed',
  ENEMY_SPAWN: 'enemy:spawn',

  // ── 技能 (Phase 1) ──
  SKILL_PICK_REQUEST: 'skill:pickRequest',
  SKILL_PICKED: 'skill:picked',

  // ── 经验 (Phase 1) ──
  EXP_ORB_COLLECTED: 'exp:orbCollected',

  // ── 副本进度 (Phase 1) ──
  DUNGEON_PROGRESS: 'dungeon:progress',
  DUNGEON_BOSS_SPAWN: 'dungeon:bossSpawn',
  DUNGEON_CLEAR: 'dungeon:clear',

  // ── 装备 (Phase 1) ──
  EQUIPMENT_CHANGED: 'equipment:changed',

  // ── 异常状态 (Phase 2) ──
  ABNORMAL_TRIGGERED: 'abnormal:triggered',   // 异常状态触发
  ABNORMAL_EXPIRED: 'abnormal:expired',        // 异常状态过期

  // ── 佣兵 (Phase 2) ──
  MERCENARY_ENTER: 'mercenary:enter',
  MERCENARY_CHAIN: 'mercenary:chain',
  MERCENARY_PERFECT_CHAIN: 'mercenary:perfectChain',

  // ── 觉醒 (Phase 3) ──
  // AWAKENING_TRIGGER: 'awakening:trigger',
} as const;
