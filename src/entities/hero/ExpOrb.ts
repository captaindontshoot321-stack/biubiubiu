/**
 * ExpOrb — 经验球实体
 *
 * 怪物死亡时掉落，英雄靠近时自动吸收。
 * 使用对象池复用。
 */

import { Physics, Scene } from 'phaser';
import { EXP_ORB_PICKUP_RADIUS } from '../../core/config';

const ORB_SIZE = 8;
const ORB_BASE_SCALE = 1.3;
const ORB_POP_SCALE = 1.65;
const ORB_PICKUP_GRACE_MS = 1120;

export class ExpOrb extends Physics.Arcade.Sprite {
  public expValue: number = 1;
  private isBeingCollected: boolean = false;
  private pickupGraceRemaining: number = 0;

  constructor(scene: Scene, x: number, y: number) {
    super(scene, x, y, '__exp_orb');
    this.createTexture(scene);
  }

  private createTexture(scene: Scene): void {
    const key = '__exp_orb';
    if (scene.textures.exists(key)) {
      this.setTexture(key);
      return;
    }
    const g = scene.add.graphics();
    g.fillStyle(0x3498db, 1);
    g.fillCircle(ORB_SIZE / 2, ORB_SIZE / 2, ORB_SIZE / 2);
    // 高光
    g.fillStyle(0xffffff, 0.6);
    g.fillCircle(ORB_SIZE / 2 - 1, ORB_SIZE / 2 - 1, 2);
    g.generateTexture(key, ORB_SIZE, ORB_SIZE);
    g.destroy();
    this.setTexture(key);
  }

  /** 激活经验球 */
  drop(x: number, y: number, expValue: number): void {
    this.setActive(true);
    this.setVisible(true);
    // 掉落偏移
    const offsetX = (Math.random() - 0.5) * 30;
    const offsetY = (Math.random() - 0.5) * 30;
    this.setPosition(x + offsetX, y + offsetY);
    this.expValue = expValue;
    this.isBeingCollected = false;
    this.pickupGraceRemaining = ORB_PICKUP_GRACE_MS;
    this.setDepth(12);
    this.setAlpha(1);
    this.setScale(ORB_POP_SCALE);

    this.scene.tweens.add({
      targets: this,
      scaleX: ORB_BASE_SCALE,
      scaleY: ORB_BASE_SCALE,
      duration: 140,
      ease: 'Quad.Out',
    });
  }

  /**
   * 每帧检查是否在英雄吸收范围内
   * @returns 如果成功吸收，返回经验值；否则返回 0
   */
  updateCollection(heroX: number, heroY: number, pickupRadiusBonus: number = 0): number {
    if (!this.active) return 0;

    if (this.pickupGraceRemaining > 0) {
      this.pickupGraceRemaining = Math.max(0, this.pickupGraceRemaining - (this.scene.game.loop.delta || 16));
      return 0;
    }

    const dx = heroX - this.x;
    const dy = heroY - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const pickupRadius = EXP_ORB_PICKUP_RADIUS + pickupRadiusBonus;

    if (dist < pickupRadius) {
      if (!this.isBeingCollected) {
        this.isBeingCollected = true;
      }
      // 飞向英雄
      const speed = 500;
      const body = this.body as Physics.Arcade.Body;
      body.setVelocity(
        (dx / dist) * speed,
        (dy / dist) * speed,
      );

      // 足够近时吸收
      if (dist < 15) {
        const exp = this.expValue;
        this.deactivate();
        return exp;
      }
    }

    return 0;
  }

  deactivate(): void {
    this.setActive(false);
    this.setVisible(false);
    const body = this.body as Physics.Arcade.Body;
    body.setVelocity(0, 0);
    this.isBeingCollected = false;
    this.pickupGraceRemaining = 0;
  }
}
