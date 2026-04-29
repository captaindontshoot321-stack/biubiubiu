/**
 * HeroEntity — 英雄游戏实体
 *
 * 职责：
 * - 在战斗场景中代表英雄的 Sprite
 * - 响应虚拟摇杆输入进行移动
 * - 管理面朝方向
 * - 持有碰撞体（Arcade Body）
 * - 不管理属性数据（属性由 HeroSystem 管理）
 *
 * MVP 阶段使用彩色矩形代替美术资源。
 */

import { Scene, Physics, Math as PMath, GameObjects } from 'phaser';
import type { BaseStats, FacingDirection } from '../../types';
import type { HeroRow } from '../../data/tables/hero-data';
import type { AbnormalStateRow } from '../../data/tables/abnormal-state-data';
import { BATTLE_WORLD_SCALE } from '../../core/config';
import type { ActiveAbnormal } from '../../systems/combat/AbnormalStateSystem';
import { getLoadedCharVisualSet, type LoadedCharVisualSet } from '../../utils/ab-resources';
import { AbnormalPresentationController, type AbnormalPoseMode } from '../shared/AbnormalPresentationController';

/** 英雄颜色映射（MVP 占位） */
const JOB_COLORS: Record<string, number> = {
  warrior: 0xe74c3c,  // 红色
  mage: 0x9b59b6,     // 紫色
  ranger: 0x2ecc71,   // 绿色
};

/** 英雄尺寸 */
const HERO_SIZE = 80;
const HERO_COLLISION_WIDTH_RATIO = 0.4;
const HERO_COLLISION_HEIGHT_RATIO = 0.24;
const HERO_COLLISION_BOTTOM_PADDING = 2;
const BATTLE_HERO_MOVE_SPEED_SCALE = 0.85;
const WALK_SWAY_DEGREES = 4;
const WALK_STRETCH = 0.045;

export class HeroEntity extends Physics.Arcade.Sprite {
  /** 当前面朝方向 */
  public facing: FacingDirection = 'right';

  /** 移动输入向量（由虚拟摇杆设置） */
  public moveInput: PMath.Vector2 = new PMath.Vector2(0, 0);

  /** 英雄所属职业（用于占位色） */
  private job: string;
  private idleTextureKey: string | null = null;
  private runTextureKey: string | null = null;
  private visualTextureSet: LoadedCharVisualSet = {
    idleTextureKey: null,
    runTextureKey: null,
    hitTextureKey: null,
    airborneTextureKey: null,
    proneTextureKey: null,
    recoverTextureKey: null,
  };
  private animationMode: 'idle' | 'run' | 'placeholder' = 'placeholder';
  private baseScaleX: number = 1;
  private baseScaleY: number = 1;
  private weight: number;
  private abnormalPresentation: AbnormalPresentationController;
  private overheadHpBar: GameObjects.Graphics;
  private currentHp: number = 1;
  private maxHp: number = 1;
  private overheadHpAlpha: number = 0;

  constructor(scene: Scene, x: number, y: number, config: HeroRow) {
    // 先用默认 key，稍后用生成的纹理替换
    super(scene, x, y, `__hero_${config.job}`);

    this.job = config.job;
    this.weight = Math.max(1, config.weight || 1);
    this.abnormalPresentation = new AbnormalPresentationController({
      scene,
      isPresentationActive: () => this.active,
      getCurrentX: () => this.x,
      getCurrentY: () => this.y,
      setCurrentY: (value) => this.setY(value),
      getBaseScale: () => ({ x: this.baseScaleX, y: this.baseScaleY }),
      setAngle: (value) => this.setAngle(value),
      setScale: (x, y) => this.setScale(x, y),
      restoreBasePose: () => this.restoreBasePose(),
      restoreBaseTint: () => this.clearTint(),
      setTint: (value) => this.setTint(value),
      onPoseModeChange: (poseMode) => this.applyPoseTexture(poseMode),
      onPresentationCleared: (previousPoseMode) => this.restoreMovementTexture(previousPoseMode),
    });

    this.applyConfiguredTexture(scene, config);
    this.overheadHpBar = scene.add.graphics().setDepth(11).setVisible(false);

    // 添加到场景和物理系统
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // 设置物理体
    const body = this.body as Physics.Arcade.Body;
    body.setCollideWorldBounds(true);
    body.pushable = false;
    this.setOrigin(0.5, 0.5);
    this.syncBodyToVisual();

    // 设置深度（确保在怪物之上）
    this.setDepth(10);
  }

  private shouldShowOverheadHpBar(): boolean {
    return this.active && this.visible && this.currentHp > 0 && this.currentHp < this.maxHp;
  }

  private getOverheadHpBarY(): number {
    return this.y - (this.displayHeight * 0.58) - 14;
  }

  private drawOverheadHpBar(): void {
    const shouldShow = this.shouldShowOverheadHpBar();
    if (!shouldShow && this.overheadHpAlpha <= 0.02) {
      this.overheadHpBar.clear();
      this.overheadHpBar.setVisible(false);
      return;
    }

    this.overheadHpBar.clear();

    const width = Math.max(60, this.displayWidth * 0.78);
    const height = 8;
    const x = this.x - width / 2;
    const y = this.getOverheadHpBarY();
    const hpPercent = PMath.Clamp(this.currentHp / Math.max(1, this.maxHp), 0, 1);

    this.overheadHpBar.setVisible(true);
    this.overheadHpBar.setAlpha(this.overheadHpAlpha);
    this.overheadHpBar.fillStyle(0x000000, 0.45);
    this.overheadHpBar.fillRoundedRect(x - 2, y - 2, width + 4, height + 4, 4);
    this.overheadHpBar.fillStyle(0x14341d, 0.92);
    this.overheadHpBar.fillRoundedRect(x, y, width, height, 3);
    this.overheadHpBar.fillStyle(0x4fe06f, 0.98);
    this.overheadHpBar.fillRoundedRect(x, y, Math.max(0, width * hpPercent), height, 3);
    this.overheadHpBar.lineStyle(1, 0xd8ffe1, 0.35);
    this.overheadHpBar.strokeRoundedRect(x, y, width, height, 3);
  }

  private applyConfiguredTexture(scene: Scene, config: HeroRow): void {
    this.visualTextureSet = getLoadedCharVisualSet(scene, {
      idleResourceId: config.charResourceId,
      runResourceId: config.runCharResourceId,
    });
    this.idleTextureKey = this.visualTextureSet.idleTextureKey;
    this.runTextureKey = this.visualTextureSet.runTextureKey;

    if (!this.idleTextureKey) {
      this.createPlaceholderTexture(scene);
      this.animationMode = 'placeholder';
      return;
    }

    this.animationMode = 'idle';
    this.setTexture(this.idleTextureKey);
    this.setDisplaySize(HERO_SIZE, HERO_SIZE);
    this.captureBaseScale();
    this.syncBodyToVisual();
  }

  private syncBodyToVisual(): void {
    if (!this.body) {
      return;
    }

    const body = this.body as Physics.Arcade.Body;
    const hitboxWidth = Math.max(16, Math.round(this.displayWidth * HERO_COLLISION_WIDTH_RATIO));
    const hitboxHeight = Math.max(12, Math.round(this.displayHeight * HERO_COLLISION_HEIGHT_RATIO));
    body.setSize(hitboxWidth, hitboxHeight);
    body.setOffset(
      Math.max(0, (this.displayWidth - hitboxWidth) / 2),
      Math.max(0, this.displayHeight - hitboxHeight - HERO_COLLISION_BOTTOM_PADDING),
    );
    body.updateFromGameObject();
  }

  /** 生成占位纹理（彩色方块 + 方向指示器） */
  private createPlaceholderTexture(scene: Scene): void {
    const key = `__hero_${this.job}`;

    // 避免重复生成
    if (scene.textures.exists(key)) {
      this.setTexture(key);
      return;
    }

    const size = HERO_SIZE;
    const color = JOB_COLORS[this.job] || 0xffffff;

    const graphics = scene.add.graphics();
    // 身体（圆角矩形）
    graphics.fillStyle(color, 1);
    graphics.fillRoundedRect(0, 0, size, size, 6);
    // 方向指示（小三角箭头）
    graphics.fillStyle(0xffffff, 0.8);
    graphics.fillTriangle(
      size - 4, size / 2,      // 尖端
      size - 12, size / 2 - 5, // 左上
      size - 12, size / 2 + 5, // 左下
    );

    graphics.generateTexture(key, size, size);
    graphics.destroy();
    this.setTexture(key);
    this.captureBaseScale();
  }

  private restoreBasePose(): void {
    this.setAngle(0);
    this.setScale(this.baseScaleX, this.baseScaleY);
  }

  private applyPoseTexture(poseMode: AbnormalPoseMode): void {
    const textureKey = poseMode === 'hit'
      ? this.visualTextureSet.hitTextureKey
      : poseMode === 'airborne'
        ? this.visualTextureSet.airborneTextureKey
        : poseMode === 'prone'
          ? this.visualTextureSet.proneTextureKey
          : null;

    if (!textureKey) {
      return;
    }

    this.animationMode = 'idle';
    this.setTexture(textureKey);
    this.setDisplaySize(HERO_SIZE, HERO_SIZE);
    this.captureBaseScale();
    this.syncBodyToVisual();
  }

  private restoreMovementTexture(previousPoseMode: AbnormalPoseMode | null): void {
    const textureKey = previousPoseMode && previousPoseMode !== 'none' && this.visualTextureSet.recoverTextureKey
      ? this.visualTextureSet.recoverTextureKey
      : this.moveInput.length() > 0
        ? this.runTextureKey
        : this.idleTextureKey;

    if (!textureKey || this.animationMode === 'placeholder') {
      return;
    }

    this.animationMode = textureKey === this.runTextureKey ? 'run' : 'idle';
    this.setTexture(textureKey);
    this.setDisplaySize(HERO_SIZE, HERO_SIZE);
    this.captureBaseScale();
    this.syncBodyToVisual();
  }

  /**
   * 每帧更新
   * @param stats 英雄当前最终属性（由外部传入）
   */
  public updateMovement(stats: BaseStats): void {
    const body = this.body as Physics.Arcade.Body;
    const isMoving = this.moveInput.length() > 0;

    if (isMoving) {
      // 标准化并乘以移速
      const normalized = this.moveInput.clone().normalize();
      body.setVelocity(
        normalized.x * stats.moveSpeed * BATTLE_WORLD_SCALE * BATTLE_HERO_MOVE_SPEED_SCALE,
        normalized.y * stats.moveSpeed * BATTLE_WORLD_SCALE * BATTLE_HERO_MOVE_SPEED_SCALE,
      );

      // 更新面朝方向
      if (Math.abs(normalized.x) > Math.abs(normalized.y)) {
        this.facing = normalized.x > 0 ? 'right' : 'left';
      } else {
        this.facing = normalized.y > 0 ? 'down' : 'up';
      }

      // 顶视角资源不做左右镜像，避免前视人物被翻成反相；仅占位图保留翻转提示
      this.setFlipX(this.animationMode === 'placeholder' && this.facing === 'left');
    } else {
      body.setVelocity(0, 0);
    }

    this.updateAnimation(isMoving);
    this.applyMovementFeel(isMoving);
  }

  public syncHp(currentHp: number, maxHp: number): void {
    this.currentHp = Math.max(0, currentHp);
    this.maxHp = Math.max(1, maxHp);
  }

  preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    const targetAlpha = this.shouldShowOverheadHpBar() ? 1 : 0;
    const fadeStep = Math.min(1, delta / 120);
    this.overheadHpAlpha = PMath.Linear(this.overheadHpAlpha, targetAlpha, fadeStep);
    this.drawOverheadHpBar();
  }

  public getContactRadius(): number {
    const body = this.body as Physics.Arcade.Body | undefined;
    if (!body) {
      return HERO_SIZE * 0.2;
    }

    return Math.max(body.width, body.height) * 0.5;
  }

  public getWeight(): number {
    return this.weight;
  }

  private updateAnimation(isMoving: boolean): void {
    if (this.animationMode === 'placeholder') {
      return;
    }

    if (this.abnormalPresentation.hasActivePresentation()) {
      return;
    }

    const nextMode: 'idle' | 'run' = isMoving && this.runTextureKey ? 'run' : 'idle';
    const nextTextureKey = nextMode === 'run' ? this.runTextureKey : this.idleTextureKey;
    if (!nextTextureKey) {
      return;
    }

    if (this.animationMode !== nextMode || this.texture.key !== nextTextureKey) {
      this.animationMode = nextMode;
      this.setTexture(nextTextureKey);
      this.setDisplaySize(HERO_SIZE, HERO_SIZE);
      this.captureBaseScale();
      this.syncBodyToVisual();
    }
  }

  private applyMovementFeel(isMoving: boolean): void {
    if (this.abnormalPresentation.hasActivePresentation()) {
      return;
    }

    if (!isMoving) {
      this.setAngle(0);
      this.setScale(this.baseScaleX, this.baseScaleY);
      return;
    }

    const t = this.scene.time.now / 120;
    const sway = Math.sin(t) * WALK_SWAY_DEGREES;
    const stretch = Math.max(-1, Math.min(1, Math.cos(t * 1.9))) * WALK_STRETCH;
    this.setAngle(sway);
    this.setScale(
      this.baseScaleX * (1 - stretch * 0.65),
      this.baseScaleY * (1 + stretch),
    );
  }

  private captureBaseScale(): void {
    this.baseScaleX = this.scaleX;
    this.baseScaleY = this.scaleY;
  }

  /** 受伤闪烁效果 */
  public flashDamage(): void {
    this.scene.tweens.add({
      targets: this,
      alpha: 0.3,
      duration: 80,
      yoyo: true,
      repeat: 2,
    });
  }

  /** 死亡效果 */
  public playDeath(): void {
    this.abnormalPresentation.clear();
    this.overheadHpAlpha = 0;
    this.overheadHpBar.clear();
    this.overheadHpBar.setVisible(false);
    this.scene.tweens.add({
      targets: this,
      alpha: 0,
      scaleX: 0.5,
      scaleY: 0.5,
      duration: 500,
      onComplete: () => {
        this.setActive(false);
        this.setVisible(false);
      },
    });
  }

  public applyAbnormalPresentation(abnormal: ActiveAbnormal, config: AbnormalStateRow): void {
    this.abnormalPresentation.apply(abnormal, config);
  }

  public syncAbnormalPresentation(
    activeAbnormals: ActiveAbnormal[],
    resolveConfig: (stateId: string) => AbnormalStateRow | undefined,
  ): void {
    this.abnormalPresentation.sync(activeAbnormals, resolveConfig);
  }

  public clearAbnormalPresentation(): void {
    this.abnormalPresentation.clear();
  }

  destroy(fromScene?: boolean): void {
    this.overheadHpBar.destroy();
    super.destroy(fromScene);
  }
}
