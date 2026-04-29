/**
 * MeleeSwing — 近战挥砍效果
 *
 * 用于战士武器（剑盾/大剑）的普攻表现。
 * 在英雄面前生成短暂的扇形攻击区域。
 *
 * 特性：
 * - 存活时间很短（100-200ms）
 * - 在存活期间与敌人碰撞造成伤害
 * - 每个敌人只受一次伤害
 * - 自动消失回收
 */

import { Physics, Scene } from 'phaser';
import { isCircleIntersectingMeleeCone, type MeleeConeGeometry } from '../../utils/melee-cone';

const SWING_DURATION = 150; // ms

export class MeleeSwing extends Physics.Arcade.Sprite {
  /** 伤害值 */
  public damage: number = 0;
  /** AOE 半径 */
  public aoeRadius: number = 0;
  /** 已击中的目标 */
  public hitTargets: Set<number> = new Set();
  /** 来源技能 ID */
  public skillId: string = '';

  private lifetime: number = 0;
  private cone: MeleeConeGeometry | null = null;
  private followTarget: { x: number; y: number } | null = null;

  constructor(scene: Scene, x: number, y: number) {
    super(scene, x, y, '__melee_swing');
    this.createTexture(scene);
  }

  private createTexture(scene: Scene): void {
    const key = '__melee_swing';
    if (scene.textures.exists(key)) {
      this.setTexture(key);
      return;
    }
    // 使用极小透明纹理承载物理体，视觉由 Graphics 实时绘制
    const g = scene.add.graphics();
    g.fillStyle(0xffffff, 0.001);
    g.fillRect(0, 0, 4, 4);
    g.generateTexture(key, 4, 4);
    g.destroy();
    this.setTexture(key);
  }

  /**
   * 激活挥砍
   */
  swing(
    cone: MeleeConeGeometry,
    damage: number,
    skillId: string,
    followTarget?: { x: number; y: number },
  ): void {
    this.setActive(true);
    this.setVisible(true);

    this.cone = { ...cone };
    this.followTarget = followTarget ?? null;

    this.setPosition(cone.centerX, cone.centerY);
    const hitboxSize = cone.radius * 2;
    this.setDisplaySize(hitboxSize, hitboxSize);

    this.damage = damage;
    this.aoeRadius = cone.radius;
    this.skillId = skillId;
    this.lifetime = SWING_DURATION;
    this.hitTargets.clear();

    // 物理体只做粗筛，真实命中由 canHitTarget 的半径和扇角逻辑决定。
    const body = this.body as Physics.Arcade.Body;
    body.setSize(hitboxSize, hitboxSize);
    body.setOffset(0, 0);
    body.updateFromGameObject();

    this.clearTint();
    this.setAlpha(0.001);
    this.setDepth(5);
  }

  preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    if (!this.active) return;

    if (this.followTarget) {
      this.setPosition(this.followTarget.x, this.followTarget.y);
      if (this.cone) {
        this.cone = {
          ...this.cone,
          centerX: this.followTarget.x,
          centerY: this.followTarget.y,
        };
      }
      const body = this.body as Physics.Arcade.Body;
      body.updateFromGameObject();
    }

    this.lifetime -= delta;

    if (this.lifetime <= 0) {
      this.deactivate();
    }
  }

  /** 命中处理 */
  onHitTarget(targetId: number): boolean {
    if (this.hitTargets.has(targetId)) return false;
    this.hitTargets.add(targetId);
    return true;
  }

  canHitTarget(targetX: number, targetY: number, targetRadius: number = 0): boolean {
    return this.cone ? isCircleIntersectingMeleeCone(this.cone, targetX, targetY, targetRadius) : false;
  }

  getConeGeometry(): MeleeConeGeometry | null {
    return this.cone ? { ...this.cone } : null;
  }

  setConeCenter(centerX: number, centerY: number): void {
    if (!this.cone) {
      return;
    }

    this.cone = {
      ...this.cone,
      centerX,
      centerY,
    };
    this.setPosition(centerX, centerY);
    const body = this.body as Physics.Arcade.Body;
    body.updateFromGameObject();
  }

  deactivate(): void {
    this.setActive(false);
    this.setVisible(false);
    this.cone = null;
    this.followTarget = null;
    this.skillId = '';
    this.hitTargets.clear();
  }

  destroy(fromScene?: boolean): void {
    super.destroy(fromScene);
  }
}
