/**
 * Projectile — 弹体实体
 *
 * 用于远程武器（法杖/法书/十字弩/长弓）的普攻弹体。
 * 近战武器（剑盾/大剑）使用 MeleeSwing 代替。
 *
 * 特性：
 * - 按方向匀速飞行
 * - 穿透模式：击中不销毁，继续飞行
 * - 非穿透模式：击中第一个目标后销毁
 * - 超出射程自动销毁
 * - 支持 AOE 半径（命中后范围伤害）
 *
 * 使用 Phaser 对象池复用。
 */

import { Physics, Scene } from 'phaser';
import { BATTLE_WORLD_SCALE } from '../../core/config';

/** 弹体颜色映射 */
const ATTACK_TYPE_COLORS: Record<string, number> = {
  projectile: 0x9b59b6,   // 紫色 — 法杖追踪弹
  beam: 0x3498db,          // 蓝色 — 法书光束
  rapid: 0x2ecc71,         // 绿色 — 十字弩箭矢
  charge: 0xf39c12,        // 橙色 — 长弓蓄力箭
  frost_spike: 0x7fd8ff,
  holy_orb: 0x9effc7,
  holy_burst: 0xf6ffb1,
  volley_arrow: 0x78da64,
  mana_echo: 0xb794ff,
  crit_kill_arrow: 0x8cff66,
  enemy_projectile: 0xe74c3c,
  enemy_magic: 0xcc44ff,
};

const PROJECTILE_SIZE = 10 * BATTLE_WORLD_SCALE;

function getProjectileDisplaySize(attackType: string): { width: number; height: number; rotateToVelocity: boolean } {
  switch (attackType) {
    case 'projectile':
      return { width: PROJECTILE_SIZE * 1.35, height: PROJECTILE_SIZE * 0.72, rotateToVelocity: true };
    case 'rapid':
      return { width: PROJECTILE_SIZE * 1.15, height: PROJECTILE_SIZE * 0.5, rotateToVelocity: true };
    case 'charge':
    case 'crit_kill_arrow':
      return { width: PROJECTILE_SIZE * 2.35, height: PROJECTILE_SIZE * 0.72, rotateToVelocity: true };
    case 'beam':
      return { width: PROJECTILE_SIZE, height: PROJECTILE_SIZE * 0.5, rotateToVelocity: true };
    default:
      return { width: PROJECTILE_SIZE, height: PROJECTILE_SIZE, rotateToVelocity: false };
  }
}

export class Projectile extends Physics.Arcade.Sprite {
  /** 本次发射的伤害 */
  public damage: number = 0;
  /** 是否穿透 */
  public pierce: boolean = false;
  /** AOE 半径 */
  public aoeRadius: number = 0;
  /** 最大飞行距离 */
  public maxRange: number = 300;
  /** 已飞行距离 */
  public distanceTraveled: number = 0;
  /** 发射起点 */
  public startX: number = 0;
  public startY: number = 0;
  /** 攻击类型 */
  public attackType: string = 'projectile';
  /** 来源技能 ID */
  public skillId: string = '';
  /** 来源技能等级 */
  public skillLevel: number = 1;
  /** 同技能不同弹体变体标记 */
  public variant: string = '';
  /** 敌方弹体来源怪物 UID，玩家弹体保持 null */
  public sourceEnemyUid: number | null = null;

  /** 已击中的目标集合（穿透模式下避免重复伤害） */
  public hitTargets: Set<number> = new Set();

  constructor(scene: Scene, x: number, y: number) {
    super(scene, x, y, '__projectile_default');
    this.createDefaultTexture(scene);
  }

  private createDefaultTexture(scene: Scene): void {
    const key = '__projectile_default';
    if (scene.textures.exists(key)) {
      this.setTexture(key);
      return;
    }
    const g = scene.add.graphics();
    g.fillStyle(0xffffff, 1);
    g.fillCircle(PROJECTILE_SIZE / 2, PROJECTILE_SIZE / 2, PROJECTILE_SIZE / 2);
    g.generateTexture(key, PROJECTILE_SIZE, PROJECTILE_SIZE);
    g.destroy();
    this.setTexture(key);
  }

  private ensureArrowTexture(scene: Scene): void {
    const key = '__projectile_arrow';
    if (scene.textures.exists(key)) {
      return;
    }

    const width = Math.max(18, Math.round(PROJECTILE_SIZE * 2.4));
    const height = Math.max(8, Math.round(PROJECTILE_SIZE * 0.9));
    const midY = height / 2;
    const shaftStartX = Math.round(width * 0.12);
    const shaftEndX = Math.round(width * 0.64);
    const headBaseX = Math.round(width * 0.62);
    const tipX = width - 1;
    const shaftHalf = Math.max(1, Math.round(height * 0.14));
    const featherInset = Math.max(2, Math.round(width * 0.12));

    const g = scene.add.graphics();
    g.fillStyle(0xffffff, 1);

    g.fillRect(shaftStartX, midY - shaftHalf, shaftEndX - shaftStartX, shaftHalf * 2);

    g.beginPath();
    g.moveTo(headBaseX, 1);
    g.lineTo(tipX, midY);
    g.lineTo(headBaseX, height - 1);
    g.closePath();
    g.fillPath();

    g.beginPath();
    g.moveTo(shaftStartX, midY);
    g.lineTo(featherInset, 1);
    g.lineTo(shaftStartX + Math.max(2, Math.round(width * 0.08)), midY);
    g.lineTo(featherInset, height - 1);
    g.closePath();
    g.fillPath();

    g.generateTexture(key, width, height);
    g.destroy();
  }

  /**
   * 激活弹体并发射
   */
  fire(
    x: number,
    y: number,
    dirX: number,
    dirY: number,
    speed: number,
    damage: number,
    maxRange: number,
    pierce: boolean,
    aoeRadius: number,
    attackType: string,
    skillId: string,
    sourceEnemyUid: number | null = null,
    skillLevel: number = 1,
    variant: string = '',
  ): void {
    this.setActive(true);
    this.setVisible(true);
    this.setPosition(x, y);

    this.damage = damage;
    this.pierce = pierce;
    this.aoeRadius = aoeRadius;
    this.maxRange = maxRange;
    this.distanceTraveled = 0;
    this.startX = x;
    this.startY = y;
    this.attackType = attackType;
    this.skillId = skillId;
    this.sourceEnemyUid = sourceEnemyUid;
    this.skillLevel = skillLevel;
    this.variant = variant;
    this.hitTargets.clear();

    if (attackType === 'charge' || attackType === 'crit_kill_arrow') {
      this.ensureArrowTexture(this.scene);
      this.setTexture('__projectile_arrow');
    } else {
      this.setTexture('__projectile_default');
    }

    // 设置颜色
    const color = ATTACK_TYPE_COLORS[attackType] || 0xffffff;
    this.setTint(color);
    const display = getProjectileDisplaySize(attackType);
    this.setDisplaySize(display.width, display.height);
    this.setAngle(display.rotateToVelocity ? (Math.atan2(dirY, dirX) * 180) / Math.PI : 0);
    this.setAlpha(attackType === 'projectile' ? 0.92 : 1);

    // 设置物理速度
    const body = this.body as Physics.Arcade.Body;
    body.setSize(PROJECTILE_SIZE, PROJECTILE_SIZE);
    body.setVelocity(dirX * speed, dirY * speed);

    this.setDepth(5);
  }

  /** 每帧检查是否超出射程 */
  preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);

    if (!this.active) return;

    // 计算飞行距离
    const dx = this.x - this.startX;
    const dy = this.y - this.startY;
    this.distanceTraveled = Math.sqrt(dx * dx + dy * dy);

    // 超出射程销毁
    if (this.distanceTraveled >= this.maxRange) {
      this.deactivate();
    }
  }

  /** 命中处理 */
  onHitTarget(targetId: number): boolean {
    if (this.hitTargets.has(targetId)) return false; // 已击中过
    this.hitTargets.add(targetId);

    if (!this.pierce) {
      this.deactivate();
    }
    return true;
  }

  /** 回收到对象池 */
  deactivate(): void {
    this.setActive(false);
    this.setVisible(false);
    const body = this.body as Physics.Arcade.Body;
    body.setVelocity(0, 0);
    this.setAngle(0);
    this.setAlpha(1);
    this.skillId = '';
    this.skillLevel = 1;
    this.variant = '';
    this.sourceEnemyUid = null;
    this.hitTargets.clear();
  }
}
