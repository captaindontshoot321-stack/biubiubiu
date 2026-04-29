/**
 * SpawnSystem — 刷怪系统
 *
 * 按 SpawnRule 配表的时间阶段规则在屏幕边缘生成怪物。
 */

import { SPAWN_RULE_DATA, type SpawnRuleRow } from '../../data/tables/spawn-rule-data';
import { MONSTER_DATA, type MonsterRow } from '../../data/tables/monster-data';
import { MAX_ENEMIES_ON_SCREEN, GAME_WIDTH, GAME_HEIGHT, scaleBattle } from '../../core/config';
import { Math as PMath } from 'phaser';

export interface SpawnRequest {
  config: MonsterRow;
  x: number;
  y: number;
}

export class SpawnSystem {
  private rules: SpawnRuleRow[];
  private elapsed: number = 0;       // 战斗经过时间(s)
  private spawnTimer: number = 0;     // 下次刷怪倒计时(ms)
  private currentEnemyCount: number = 0;

  constructor() {
    this.rules = Object.values(SPAWN_RULE_DATA).sort(
      (a, b) => a.phaseStart - b.phaseStart,
    );
  }

  /** 设置当前屏幕上怪物数量（外部同步） */
  setEnemyCount(count: number): void {
    this.currentEnemyCount = count;
  }

  /** 获取当前应用的刷怪规则 */
  private getCurrentRule(): SpawnRuleRow | null {
    for (let i = this.rules.length - 1; i >= 0; i--) {
      if (this.elapsed >= this.rules[i].phaseStart) {
        return this.rules[i];
      }
    }
    return this.rules[0] || null;
  }

  /**
   * 每帧更新
   * @param delta 帧间隔(ms)
   * @param heroX 英雄位置 x
   * @param heroY 英雄位置 y
   * @returns 本帧需要生成的怪物列表
   */
  update(delta: number, heroX: number, heroY: number): SpawnRequest[] {
    return this.updateWithView(delta, heroX, heroY, GAME_WIDTH, GAME_HEIGHT);
  }

  updateWithView(delta: number, heroX: number, heroY: number, viewWidth: number, viewHeight: number): SpawnRequest[] {
    this.elapsed += delta / 1000;
    this.spawnTimer -= delta;

    if (this.spawnTimer > 0) return [];

    const rule = this.getCurrentRule();
    if (!rule) return [];

    // 重置刷怪计时
    const spawnIntervalScale = this.elapsed < 90 ? 0.78 : this.elapsed < 240 ? 0.68 : 0.58;
    this.spawnTimer = Math.max(420, Math.round(rule.spawnInterval * spawnIntervalScale));

    // 达到上限不刷
    if (this.currentEnemyCount >= MAX_ENEMIES_ON_SCREEN) return [];

    // 随机本波数量
    const pressureBonus = this.elapsed < 90 ? 1 : this.elapsed < 240 ? 2 : 3;
    const count = PMath.Between(rule.countMin + pressureBonus, rule.countMax + pressureBonus);
    const clamped = Math.min(count, MAX_ENEMIES_ON_SCREEN - this.currentEnemyCount);

    return this.buildRequests(rule, heroX, heroY, clamped, viewWidth, viewHeight);
  }

  forceVisibleWave(heroX: number, heroY: number, count: number, viewWidth: number, viewHeight: number): SpawnRequest[] {
    const rule = this.getCurrentRule();
    if (!rule) {
      return [];
    }

    const clamped = Math.max(1, Math.min(count, MAX_ENEMIES_ON_SCREEN - this.currentEnemyCount));
    return this.buildRequests(rule, heroX, heroY, clamped, viewWidth, viewHeight);
  }

  private buildRequests(
    rule: SpawnRuleRow,
    heroX: number,
    heroY: number,
    count: number,
    viewWidth: number,
    viewHeight: number,
  ): SpawnRequest[] {
    const requests: SpawnRequest[] = [];
    const pool = rule.monsterPool as unknown as string[];

    for (let i = 0; i < count; i++) {
      let monsterId: string;
      if (rule.eliteChance > 0 && Math.random() < rule.eliteChance) {
        const elites = Object.values(MONSTER_DATA).filter(m => m.type === 'elite');
        monsterId = elites.length > 0
          ? elites[Math.floor(Math.random() * elites.length)].id
          : pool[Math.floor(Math.random() * pool.length)];
      } else {
        monsterId = pool[Math.floor(Math.random() * pool.length)];
      }

      const config = MONSTER_DATA[monsterId];
      if (!config) continue;

      const pos = this.randomEdgePosition(heroX, heroY, viewWidth, viewHeight);
      requests.push({ config, x: pos.x, y: pos.y });
    }

    return requests;
  }

  /** 在英雄周围的屏幕边缘随机生成位置 */
  private randomEdgePosition(heroX: number, heroY: number, viewWidth: number, viewHeight: number): { x: number; y: number } {
    // 刷怪以当前镜头可见范围为基础，并套一层舒适战斗窗口，避免未来镜头缩放后怪物再次刷到看不见的位置。
    const combatViewWidth = Math.max(scaleBattle(120), Math.min(viewWidth * 0.55, scaleBattle(220)));
    const combatViewHeight = Math.max(scaleBattle(150), Math.min(viewHeight * 0.4, scaleBattle(280)));
    const margin = scaleBattle(18);
    const halfW = combatViewWidth / 2 + margin;
    const halfH = combatViewHeight / 2 + margin;

    const side = Math.floor(Math.random() * 4);
    let x: number, y: number;

    switch (side) {
      case 0: // 上
        x = heroX + (Math.random() - 0.5) * combatViewWidth;
        y = heroY - halfH;
        break;
      case 1: // 下
        x = heroX + (Math.random() - 0.5) * combatViewWidth;
        y = heroY + halfH;
        break;
      case 2: // 左
        x = heroX - halfW;
        y = heroY + (Math.random() - 0.5) * combatViewHeight;
        break;
      default: // 右
        x = heroX + halfW;
        y = heroY + (Math.random() - 0.5) * combatViewHeight;
        break;
    }

    return { x, y };
  }

  /** 获取经过时间(秒) */
  getElapsed(): number {
    return this.elapsed;
  }

  /** 重置 */
  reset(): void {
    this.elapsed = 0;
    this.spawnTimer = 0;
    this.currentEnemyCount = 0;
  }
}
