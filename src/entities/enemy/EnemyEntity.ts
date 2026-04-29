/**
 * EnemyEntity — 怪物游戏实体
 *
 * 职责：
 * - 在战斗场景中代表怪物的 Sprite
 * - 朝英雄方向移动
 * - 持有 hp/attack/defense 运行时数据
 * - 死亡时播放动画并通知事件总线
 *
 * MVP 阶段使用彩色圆形代替美术资源。
 */

import { Physics, Scene, Time, Tweens, Math as PMath, GameObjects } from 'phaser';
import type { AbnormalStateRow } from '../../data/tables/abnormal-state-data';
import type { MonsterRow } from '../../data/tables/monster-data';
import { BATTLE_WORLD_SCALE } from '../../core/config';
import { EventBus, GameEvents } from '../../core/event-bus';
import type { ActiveAbnormal } from '../../systems/combat/AbnormalStateSystem';
import { getLoadedCharVisualSet, type LoadedCharVisualSet } from '../../utils/ab-resources';
import { AbnormalPresentationController, type AbnormalPoseMode } from '../shared/AbnormalPresentationController';

const BATTLE_ENEMY_SCALE_MULTIPLIER = BATTLE_WORLD_SCALE;

/** 运行时怪物状态 */
export interface EnemyRuntimeData {
  config: MonsterRow;
  currentHp: number;
  maxHp: number;
  attack: number;
  defense: number;
  /** 唯一运行时 ID（用于碰撞去重） */
  uid: number;
  /** 当前活跃的异常状态列表 */
  activeAbnormals: ActiveAbnormal[];
  /** 是否正在被击退中 */
  isKnockedBack: boolean;
  /** 远程攻击冷却剩余(ms) */
  rangedAttackCooldownRemaining: number;
  /** 敌方近战技能冷却剩余(ms) */
  meleeAttackCooldownRemaining: number;
}

interface EnemyMeleeAttackOptions {
  dirX: number;
  dirY: number;
  windupMs: number;
  range: number;
  halfAngleRadians: number;
  color: number;
  onStrike: () => void;
}

let nextEnemyUid = 1;

export class EnemyEntity extends Physics.Arcade.Sprite {
  public runtimeData!: EnemyRuntimeData;
  private usingConfiguredTexture = false;
  private baseVisualScale = 1;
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
  private pushAvoidanceVector = new PMath.Vector2(0, 0);
  private pushAvoidanceUntil = 0;
  private pushAvoidanceStrength = 0;
  private knockbackRecoverTimer?: Time.TimerEvent;
  private knockbackTween?: Tweens.Tween;
  private recoverTextureTimer?: Time.TimerEvent;
  private abnormalPresentation: AbnormalPresentationController;
  private overheadHpBar: GameObjects.Graphics;
  private overheadLabel: GameObjects.Text;
  private meleeTelegraph: GameObjects.Graphics;
  private meleeAttackTimer?: Time.TimerEvent;
  private meleeFacing = new PMath.Vector2(1, 0);
  private meleeTelegraphUntil = 0;
  private meleeTelegraphRange = 0;
  private meleeTelegraphHalfAngle = PMath.DegToRad(48);
  private meleeTelegraphColor = 0xff8844;

  constructor(scene: Scene, x: number, y: number) {
    super(scene, x, y, '__enemy_default');
    this.createDefaultTexture(scene);
    this.setOrigin(0.5, 0.5);
    this.overheadHpBar = scene.add.graphics().setDepth(9).setVisible(false);
    this.overheadLabel = scene.add.text(x, y, '', {
      fontSize: '12px',
      fontFamily: 'Arial',
      fontStyle: 'bold',
      color: '#fff5d6',
      stroke: '#1a120d',
      strokeThickness: 3,
    }).setOrigin(0.5, 1).setDepth(10).setVisible(false);
    this.meleeTelegraph = scene.add.graphics().setDepth(8).setVisible(false);
    this.abnormalPresentation = new AbnormalPresentationController({
      scene: this.scene,
      isPresentationActive: () => Boolean(this.active && this.runtimeData),
      getCurrentX: () => this.x,
      getCurrentY: () => this.y,
      setCurrentY: (value) => this.setY(value),
      getBaseScale: () => ({ x: this.baseVisualScale, y: this.baseVisualScale }),
      setAngle: (value) => this.setAngle(value),
      setScale: (x, y) => this.setScale(x, y),
      restoreBasePose: () => this.restoreBasePose(),
      restoreBaseTint: () => this.restoreBaseTint(),
      setTint: (value) => this.setTint(value),
      onPoseModeChange: (poseMode) => this.applyPoseTexture(poseMode),
      onPresentationCleared: (previousPoseMode) => this.restoreAnimatedTexture(previousPoseMode),
      applyPushDisplacement: (dirX, dirY, distance, durationMs) => this.applyKnockback(dirX, dirY, distance, durationMs),
    });
  }

  private createDefaultTexture(scene: Scene): void {
    const key = '__enemy_default';
    if (scene.textures.exists(key)) {
      this.setTexture(key);
      return;
    }
    const size = 28;
    const g = scene.add.graphics();
    g.fillStyle(0xffffff, 1);
    g.fillCircle(size / 2, size / 2, size / 2);
    g.generateTexture(key, size, size);
    g.destroy();
    this.setTexture(key);
  }

  private applyConfiguredTexture(config: MonsterRow): void {
    this.visualTextureSet = getLoadedCharVisualSet(this.scene, {
      idleResourceId: config.charResourceId,
      runResourceId: config.runCharResourceId,
    });
    this.idleTextureKey = this.visualTextureSet.idleTextureKey;
    this.runTextureKey = this.visualTextureSet.runTextureKey;

    if (!this.idleTextureKey) {
      this.createDefaultTexture(this.scene);
      this.usingConfiguredTexture = false;
      this.animationMode = 'placeholder';
      const color = parseInt(config.color, 16) || 0xcccccc;
      this.setTint(color);
      this.baseVisualScale = (config.bodySize / 28) * BATTLE_ENEMY_SCALE_MULTIPLIER;
      this.setScale(this.baseVisualScale);
      this.syncBodyToVisual(config);
      return;
    }

    this.animationMode = 'idle';
    this.applyAnimatedTexture(this.idleTextureKey, config);
  }

  private applyAnimatedTexture(textureKey: string, config: MonsterRow): void {
    this.setTexture(textureKey);
    this.clearTint();
    this.usingConfiguredTexture = true;

    const source = this.scene.textures.get(textureKey).getSourceImage() as {
      width?: number;
      height?: number;
      videoWidth?: number;
      videoHeight?: number;
    };
    const sourceWidth = Number(source?.width ?? source?.videoWidth ?? config.bodySize);
    const sourceHeight = Number(source?.height ?? source?.videoHeight ?? config.bodySize);
    const logicalWidth = sourceWidth;
    const logicalHeight = sourceHeight;
    const visualScaleMultiplier = config.type === 'boss_final'
      ? 2.08
      : config.type === 'elite' || config.type === 'boss_elite'
        ? 1.66
        : 1.08;
    const targetSize = Math.max(config.bodySize * visualScaleMultiplier * BATTLE_ENEMY_SCALE_MULTIPLIER, 56);

    this.baseVisualScale = targetSize / Math.max(logicalWidth, logicalHeight);
    this.setScale(this.baseVisualScale);
    this.syncBodyToVisual(config);
  }

  private getCollisionProfile(config: MonsterRow): { widthRatio: number; heightRatio: number; bottomPadding: number } {
    if (!this.usingConfiguredTexture) {
      return { widthRatio: 0.7, heightRatio: 0.68, bottomPadding: 2 };
    }

    if (config.id === 'mon_boss_bone_dragon') {
      return { widthRatio: 0.3, heightRatio: 0.14, bottomPadding: 1 };
    }
    if (config.id === 'mon_boss_forest_king') {
      return { widthRatio: 0.35, heightRatio: 0.16, bottomPadding: 1 };
    }
    if (config.id === 'mon_boss_dragon') {
      return { widthRatio: 0.32, heightRatio: 0.14, bottomPadding: 1 };
    }
    if (/elite_knight|elite_necro|elite_ancient|elite_demon/.test(config.id)) {
      return { widthRatio: 0.38, heightRatio: 0.2, bottomPadding: 1 };
    }
    if (/ghost|fire_bat/.test(config.id)) {
      return { widthRatio: 0.28, heightRatio: 0.12, bottomPadding: 1 };
    }
    if (/slime|vine|spider/.test(config.id)) {
      return { widthRatio: 0.44, heightRatio: 0.18, bottomPadding: 1 };
    }
    if (/golem|treant|ancient/.test(config.id)) {
      return { widthRatio: 0.44, heightRatio: 0.22, bottomPadding: 1 };
    }
    if (/wolf|imp|skeleton|zombie|archer/.test(config.id)) {
      return { widthRatio: 0.38, heightRatio: 0.2, bottomPadding: 1 };
    }
    if (config.type === 'boss_final') {
      return { widthRatio: 0.35, heightRatio: 0.16, bottomPadding: 1 };
    }
    if (config.type === 'elite' || config.type === 'boss_elite') {
      return { widthRatio: 0.4, heightRatio: 0.22, bottomPadding: 1 };
    }
    return { widthRatio: 0.38, heightRatio: 0.2, bottomPadding: 1 };
  }

  private syncBodyToVisual(config: MonsterRow): void {
    if (!this.body) {
      return;
    }

    const body = this.body as Physics.Arcade.Body;
    body.pushable = true;
    const profile = this.getCollisionProfile(config);
    const collisionScale = Math.max(0.2, config.collisionRadiusScale || 1);
    const hitboxWidth = Math.max(6, Math.round(this.displayWidth * profile.widthRatio * collisionScale));
    const hitboxHeight = Math.max(6, Math.round(this.displayHeight * profile.heightRatio * collisionScale));
    body.setSize(hitboxWidth, hitboxHeight);
    body.setOffset(
      Math.max(0, (this.displayWidth - hitboxWidth) / 2),
      Math.max(0, this.displayHeight - hitboxHeight - profile.bottomPadding),
    );
    body.updateFromGameObject();
  }

  private updateAnimation(isMoving: boolean): void {
    if (!this.runtimeData || this.animationMode === 'placeholder' || !this.idleTextureKey) {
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
      this.applyAnimatedTexture(nextTextureKey, this.runtimeData.config);
    }
  }

  private restoreBaseTint(): void {
    if (!this.runtimeData) {
      return;
    }

    if (this.usingConfiguredTexture) {
      this.clearTint();
      return;
    }

    const color = parseInt(this.runtimeData.config.color, 16) || 0xcccccc;
    this.setTint(color);
  }

  private restoreBasePose(): void {
    this.setScale(this.baseVisualScale);
    this.setAngle(0);
  }

  private applyPoseTexture(poseMode: AbnormalPoseMode): void {
    this.recoverTextureTimer?.remove(false);
    this.recoverTextureTimer = undefined;

    const textureKey = poseMode === 'hit'
      ? this.visualTextureSet.hitTextureKey
      : poseMode === 'airborne'
        ? this.visualTextureSet.airborneTextureKey
        : poseMode === 'prone'
          ? this.visualTextureSet.proneTextureKey
          : null;

    if (!textureKey || !this.runtimeData) {
      return;
    }

    this.animationMode = 'idle';
    this.applyAnimatedTexture(textureKey, this.runtimeData.config);
  }

  private restoreAnimatedTexture(previousPoseMode: AbnormalPoseMode | null): void {
    this.recoverTextureTimer?.remove(false);
    this.recoverTextureTimer = undefined;

    if (!this.runtimeData) {
      return;
    }

    if (previousPoseMode && previousPoseMode !== 'none' && this.visualTextureSet.recoverTextureKey) {
      this.animationMode = 'idle';
      this.applyAnimatedTexture(this.visualTextureSet.recoverTextureKey, this.runtimeData.config);
      this.recoverTextureTimer = this.scene.time.delayedCall(180, () => {
        if (this.active && this.runtimeData && !this.abnormalPresentation.hasActivePresentation()) {
          this.refreshBaseAnimationFromMotion();
        }
      });
      return;
    }

    this.refreshBaseAnimationFromMotion();
  }

  private refreshBaseAnimationFromMotion(): void {
    if (!this.runtimeData || this.animationMode === 'placeholder') {
      return;
    }

    const body = this.body as Physics.Arcade.Body | undefined;
    const isMoving = Boolean(body && (Math.abs(body.velocity.x) > 0.1 || Math.abs(body.velocity.y) > 0.1));
    this.updateAnimation(isMoving);
  }

  private isPriorityEnemyType(config: Pick<MonsterRow, 'type'>): boolean {
    return config.type === 'elite' || config.type === 'boss_elite' || config.type === 'boss_final';
  }

  private shouldShowOverheadHpBar(): boolean {
    return Boolean(this.active && this.runtimeData && this.runtimeData.currentHp > 0 && this.runtimeData.currentHp < this.runtimeData.maxHp);
  }

  private getPriorityEnemyHpMultiplier(config: Pick<MonsterRow, 'type'>): number {
    return this.isPriorityEnemyType(config) ? 2 : 1;
  }

  private getOverheadHpBarWidth(): number {
    if (this.runtimeData && this.isPriorityEnemyType(this.runtimeData.config)) {
      return Math.max(42, this.displayWidth * 0.56);
    }
    return Math.max(26, this.displayWidth * 0.4);
  }

  private getOverheadHpBarY(): number {
    if (this.runtimeData && this.isPriorityEnemyType(this.runtimeData.config)) {
      return this.y - (this.displayHeight * 0.62) - 14;
    }
    return this.y - (this.displayHeight * 0.54) - 8;
  }

  private drawOverheadHpBar(): void {
    this.overheadHpBar.clear();

    if (!this.shouldShowOverheadHpBar()) {
      this.overheadHpBar.setVisible(false);
      this.overheadLabel.setVisible(false);
      return;
    }

    const width = this.getOverheadHpBarWidth();
    const height = 3;
    const x = this.x - width / 2;
    const y = this.getOverheadHpBarY();
    const hpPercent = this.getHpPercent();

    this.overheadHpBar.setVisible(true);
    this.overheadLabel.setVisible(false);
    this.overheadHpBar.fillStyle(0x000000, 0.42);
    this.overheadHpBar.fillRoundedRect(x - 1, y - 1, width + 2, height + 2, 2);
    this.overheadHpBar.fillStyle(0x2f1010, 0.96);
    this.overheadHpBar.fillRoundedRect(x, y, width, height, 2);
    this.overheadHpBar.fillStyle(0xd94848, 0.98);
    this.overheadHpBar.fillRoundedRect(x, y, Math.max(0, width * hpPercent), height, 2);
  }

  private drawMeleeTelegraph(): void {
    this.meleeTelegraph.clear();

    if (!this.active || !this.runtimeData || this.meleeTelegraphUntil <= this.scene.time.now || this.meleeTelegraphRange <= 0) {
      this.meleeTelegraph.setVisible(false);
      return;
    }

    const duration = Math.max(1, this.meleeAttackTimer?.delay ?? 1);
    const timeLeftRatio = PMath.Clamp((this.meleeTelegraphUntil - this.scene.time.now) / duration, 0, 1);
    const range = this.meleeTelegraphRange;
    const halfAngle = this.meleeTelegraphHalfAngle;
    const centerAngle = Math.atan2(this.meleeFacing.y, this.meleeFacing.x);
    const color = this.meleeTelegraphColor;
    const alpha = 0.16 + (1 - timeLeftRatio) * 0.18;
    const edgeX1 = this.x + Math.cos(centerAngle - halfAngle) * range;
    const edgeY1 = this.y + Math.sin(centerAngle - halfAngle) * range;
    const edgeX2 = this.x + Math.cos(centerAngle + halfAngle) * range;
    const edgeY2 = this.y + Math.sin(centerAngle + halfAngle) * range;
    const pulseRadius = range * (0.78 + (1 - timeLeftRatio) * 0.18);

    this.meleeTelegraph.setVisible(true);
    this.meleeTelegraph.fillStyle(color, alpha);
    this.meleeTelegraph.lineStyle(3, color, 0.85);
    this.meleeTelegraph.beginPath();
    this.meleeTelegraph.moveTo(this.x, this.y);
    this.meleeTelegraph.arc(this.x, this.y, range, centerAngle - halfAngle, centerAngle + halfAngle, false);
    this.meleeTelegraph.closePath();
    this.meleeTelegraph.fillPath();
    this.meleeTelegraph.strokePath();
    this.meleeTelegraph.lineStyle(2, 0xfff1d6, 0.72);
    this.meleeTelegraph.beginPath();
    this.meleeTelegraph.moveTo(this.x, this.y);
    this.meleeTelegraph.lineTo(edgeX1, edgeY1);
    this.meleeTelegraph.moveTo(this.x, this.y);
    this.meleeTelegraph.lineTo(edgeX2, edgeY2);
    this.meleeTelegraph.moveTo(this.x, this.y);
    this.meleeTelegraph.lineTo(this.x + Math.cos(centerAngle) * pulseRadius, this.y + Math.sin(centerAngle) * pulseRadius);
    this.meleeTelegraph.strokePath();

    if (this.runtimeData.config.type === 'boss_final') {
      const outerRadius = range * (0.92 + (1 - timeLeftRatio) * 0.12);
      const bossPulseRadius = Math.max(12, this.displayWidth * 0.18 + (1 - timeLeftRatio) * 8);

      this.meleeTelegraph.lineStyle(5, color, 0.48 + (1 - timeLeftRatio) * 0.18);
      this.meleeTelegraph.beginPath();
      this.meleeTelegraph.arc(this.x, this.y, outerRadius, centerAngle - halfAngle, centerAngle + halfAngle, false);
      this.meleeTelegraph.strokePath();

      this.meleeTelegraph.lineStyle(2, 0xffffff, 0.32 + (1 - timeLeftRatio) * 0.2);
      this.meleeTelegraph.strokeCircle(this.x, this.y, bossPulseRadius);
      this.meleeTelegraph.fillStyle(color, 0.12 + (1 - timeLeftRatio) * 0.08);
      this.meleeTelegraph.fillCircle(this.x, this.y, bossPulseRadius * 0.6);
    }
  }

  private refreshFloatingPresentation(): void {
    this.drawOverheadHpBar();
    this.drawMeleeTelegraph();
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

  /** 初始化怪物（从对象池取出时调用） */
  spawn(config: MonsterRow, x: number, y: number, statMultiplier: number = 1): void {
    const hpMultiplier = statMultiplier * this.getPriorityEnemyHpMultiplier(config);
    const maxHp = Math.max(1, Math.round(config.hp * hpMultiplier));
    const attack = Math.max(1, Math.round(config.attack * Math.sqrt(statMultiplier)));
    const defense = Math.max(0, Math.round(config.defense * Math.sqrt(statMultiplier)));

    this.runtimeData = {
      config,
      currentHp: maxHp,
      maxHp,
      attack,
      defense,
      uid: nextEnemyUid++,
      activeAbnormals: [],
      isKnockedBack: false,
      rangedAttackCooldownRemaining: 0,
      meleeAttackCooldownRemaining: 0,
    };

    this.setActive(true);
    this.setVisible(true);
    this.setPosition(x, y);
    this.pushAvoidanceVector.set(0, 0);
    this.pushAvoidanceUntil = 0;
    this.pushAvoidanceStrength = 0;
    this.applyConfiguredTexture(config);

    // 设置物理体
    this.syncBodyToVisual(config);

    this.setDepth(5);
    this.refreshFloatingPresentation();
  }

  preUpdate(time: number, delta: number): void {
    super.preUpdate(time, delta);
    this.refreshFloatingPresentation();
  }

  /** 每帧朝目标移动 */
  moveToward(targetX: number, targetY: number, stopDistance: number = 0): void {
    if (!this.active || !this.runtimeData) return;

    // 被异常状态禁止移动或正在击退中时不追踪
    if (this.runtimeData.isKnockedBack) {
      this.updateAnimation(false);
      return;
    }
    if (this.isPreparingSpecialMelee()) {
      const body = this.body as Physics.Arcade.Body;
      body.setVelocity(0, 0);
      this.updateAnimation(false);
      return;
    }
    if (this.runtimeData.activeAbnormals.some(ab => ab.moveDisabled)) {
      const body = this.body as Physics.Arcade.Body;
      body.setVelocity(0, 0);
      this.updateAnimation(false);
      return;
    }

    const dx = targetX - this.x;
    const dy = targetY - this.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const desiredDistance = Math.max(0, stopDistance);
    const now = this.scene.time.now;
    const avoidanceRemainingMs = Math.max(0, this.pushAvoidanceUntil - now);
    const hasAvoidance = avoidanceRemainingMs > 0 && this.pushAvoidanceStrength > 0;

    if (dist > Math.max(1, desiredDistance + 2) || hasAvoidance) {
      const speed = this.runtimeData.config.moveSpeed * BATTLE_WORLD_SCALE;
      const body = this.body as Physics.Arcade.Body;
      const travelDistance = Math.max(0, dist - desiredDistance);
      let steerX = dist > 0 ? dx / dist : 0;
      let steerY = dist > 0 ? dy / dist : 0;

      if (hasAvoidance) {
        const avoidanceRatio = PMath.Clamp(avoidanceRemainingMs / 160, 0, 1) * this.pushAvoidanceStrength;
        steerX += this.pushAvoidanceVector.x * avoidanceRatio;
        steerY += this.pushAvoidanceVector.y * avoidanceRatio;
      }

      const steerLength = Math.sqrt(steerX * steerX + steerY * steerY) || 1;
      steerX /= steerLength;
      steerY /= steerLength;

      let slowDownRatio = PMath.Clamp(travelDistance / Math.max(18, desiredDistance + 12), 0.35, 1);
      if (hasAvoidance && dist <= desiredDistance + 2) {
        slowDownRatio = Math.max(slowDownRatio, 0.4 + this.pushAvoidanceStrength * 0.2);
      }

      body.setVelocity(
        steerX * speed * slowDownRatio,
        steerY * speed * slowDownRatio,
      );
      this.updateAnimation(true);
      return;
    }

    const body = this.body as Physics.Arcade.Body;
    body.setVelocity(0, 0);
    this.updateAnimation(false);
  }

  public applyHeroPushAvoidance(heroX: number, heroY: number, pushDirX: number, pushDirY: number, alignment: number): void {
    if (!this.active || !this.runtimeData || this.runtimeData.isKnockedBack) {
      return;
    }

    const toEnemyX = this.x - heroX;
    const toEnemyY = this.y - heroY;
    const toEnemyLength = Math.sqrt(toEnemyX * toEnemyX + toEnemyY * toEnemyY) || 1;
    const awayX = toEnemyX / toEnemyLength;
    const awayY = toEnemyY / toEnemyLength;
    const cross = pushDirX * awayY - pushDirY * awayX;
    const sideSign = Math.abs(cross) > 0.08 ? Math.sign(cross) : (this.runtimeData.uid % 2 === 0 ? 1 : -1);

    this.pushAvoidanceVector.set(
      -pushDirY * sideSign + awayX * 0.35,
      pushDirX * sideSign + awayY * 0.35,
    ).normalize();
    this.pushAvoidanceStrength = PMath.Clamp(0.45 + alignment * 0.45, 0.45, 0.9);
    this.pushAvoidanceUntil = this.scene.time.now + 150;
  }

  public getContactRadius(): number {
    const body = this.body as Physics.Arcade.Body | undefined;
    if (!body) {
      return Math.max(this.displayWidth, this.displayHeight) * 0.18;
    }

    return Math.max(body.width, body.height) * 0.5;
  }

  public getWeight(): number {
    return Math.max(1, this.runtimeData?.config.weight || 1);
  }

  public isPriorityEnemy(): boolean {
    return Boolean(this.runtimeData && this.isPriorityEnemyType(this.runtimeData.config));
  }

  public isPreparingSpecialMelee(): boolean {
    return Boolean(this.meleeAttackTimer && this.meleeTelegraphUntil > this.scene.time.now);
  }

  public beginSpecialMeleeAttack(options: EnemyMeleeAttackOptions): boolean {
    if (!this.active || !this.runtimeData || this.meleeAttackTimer) {
      return false;
    }

    const { dirX, dirY, windupMs, range, halfAngleRadians, color, onStrike } = options;
    const len = Math.sqrt(dirX * dirX + dirY * dirY) || 1;
    this.meleeFacing.set(dirX / len, dirY / len);
    const attackUid = this.runtimeData.uid;
    this.meleeTelegraphRange = Math.max(0, range);
    this.meleeTelegraphHalfAngle = Math.max(PMath.DegToRad(16), halfAngleRadians);
    this.meleeTelegraphColor = color;

    if (windupMs <= 0) {
      onStrike();
      return true;
    }

    this.meleeTelegraphUntil = this.scene.time.now + windupMs;
    this.drawMeleeTelegraph();

    this.meleeAttackTimer = this.scene.time.delayedCall(windupMs, () => {
      this.meleeAttackTimer = undefined;
      this.meleeTelegraphUntil = 0;
      this.meleeTelegraphRange = 0;
      this.drawMeleeTelegraph();

      if (!this.active || !this.runtimeData || this.runtimeData.uid !== attackUid) {
        return;
      }

      onStrike();
    });

    return true;
  }

  /**
   * 受到伤害
   * @param amount 原始伤害值
   * @param abnormalMultiplier 异常状态受伤倍率（默认1.0，由外部传入）
   * @returns true 如果已死亡
   */
  takeDamage(amount: number, abnormalMultiplier: number = 1.0): boolean {
    if (!this.active || !this.runtimeData) return false;

    // 简化伤害公式: damage - defense * 0.5, 最低 1
    const def = this.runtimeData.defense;
    const baseDamage = Math.max(1, Math.round(amount - def * 0.5));
    // 应用异常状态受伤倍率
    const finalDamage = Math.round(baseDamage * abnormalMultiplier);
    this.runtimeData.currentHp -= finalDamage;

    // 受击闪白
    this.setTint(0xffffff);
    this.scene.time.delayedCall(60, () => {
      if (this.active && this.runtimeData) {
        this.abnormalPresentation.refreshTintNow();
      }
    });

    if (this.runtimeData.currentHp <= 0) {
      this.die();
      return true;
    }

    this.refreshFloatingPresentation();
    return false;
  }

  /** 获取 HP 百分比 */
  getHpPercent(): number {
    if (!this.runtimeData) return 0;
    return Math.max(0, this.runtimeData.currentHp / this.runtimeData.maxHp);
  }

  /** 应用击退效果 */
  applyKnockback(dirX: number, dirY: number, distance: number, durationMs: number = 300): void {
    if (!this.active || !this.runtimeData) return;
    this.runtimeData.isKnockedBack = true;

    this.knockbackRecoverTimer?.remove(false);
    this.knockbackTween?.stop();
    this.knockbackTween = undefined;

    const body = this.body as Physics.Arcade.Body;
    const clampedDurationMs = Math.max(60, durationMs);
    const velocityState = { speed: distance / (clampedDurationMs / 1000) };
    body.setVelocity(dirX * velocityState.speed, dirY * velocityState.speed);

    this.knockbackTween = this.scene.tweens.add({
      targets: velocityState,
      speed: 0,
      duration: clampedDurationMs,
      ease: 'Quad.Out',
      onUpdate: () => {
        if (this.active && this.runtimeData) {
          body.setVelocity(dirX * velocityState.speed, dirY * velocityState.speed);
        }
      },
      onComplete: () => {
        body.setVelocity(0, 0);
        this.knockbackTween = undefined;
        this.knockbackRecoverTimer = this.scene.time.delayedCall(70, () => {
          if (this.active && this.runtimeData) {
            body.setVelocity(0, 0);
            this.runtimeData.isKnockedBack = false;
          }
        });
      },
    });
  }

  public applyKnockdownVisual(duration: number): void {
    const temporaryConfig: AbnormalStateRow = {
      id: '__temp_knockdown',
      name: '倒地',
      duration: duration / 1000,
      damageMultiplier: 1,
      moveDisabled: false,
      attackDisabled: false,
      displacementMode: 'none',
      displacementDistance: 0,
      displacementDuration: 0,
      poseMode: 'prone',
      visualEffect: 'blink',
      highlightColor: 'd8d8d8',
      bossResistRate: 0,
      bossResistDuration: 0,
    };

    this.applyAbnormalPresentation({
      stateId: '__temp_knockdown',
      remaining: duration,
      dirX: 1,
      dirY: 0,
      damageMultiplier: 1,
      moveDisabled: false,
      attackDisabled: false,
    }, temporaryConfig);

    this.scene.time.delayedCall(duration, () => {
      if (this.active && this.abnormalPresentation.getActiveStateId() === '__temp_knockdown') {
        this.abnormalPresentation.clear();
      }
    });
  }

  /** 死亡处理 */
  private die(): void {
    EventBus.emit(GameEvents.ENEMY_KILLED, {
      uid: this.runtimeData.uid,
      config: this.runtimeData.config,
      x: this.x,
      y: this.y,
    });

    // 死亡缩小消失
    this.scene.tweens.add({
      targets: this,
      scaleX: 0,
      scaleY: 0,
      alpha: 0,
      duration: 200,
      onComplete: () => {
        this.deactivate();
      },
    });
  }

  /** 回收到对象池 */
  deactivate(): void {
    this.abnormalPresentation.clear();
    this.knockbackRecoverTimer?.remove(false);
    this.knockbackRecoverTimer = undefined;
    this.knockbackTween?.stop();
    this.knockbackTween = undefined;
    this.recoverTextureTimer?.remove(false);
    this.recoverTextureTimer = undefined;
    this.meleeAttackTimer?.remove(false);
    this.meleeAttackTimer = undefined;
    this.setActive(false);
    this.setVisible(false);
    this.setScale(1);
    this.setAlpha(1);
    this.setAngle(0);
    this.clearTint();
    this.usingConfiguredTexture = false;
    this.idleTextureKey = null;
    this.runTextureKey = null;
    this.visualTextureSet = {
      idleTextureKey: null,
      runTextureKey: null,
      hitTextureKey: null,
      airborneTextureKey: null,
      proneTextureKey: null,
      recoverTextureKey: null,
    };
    this.animationMode = 'placeholder';
    const body = this.body as Physics.Arcade.Body;
    body.setVelocity(0, 0);
    this.pushAvoidanceVector.set(0, 0);
    this.pushAvoidanceUntil = 0;
    this.pushAvoidanceStrength = 0;
    this.meleeTelegraphUntil = 0;
    this.meleeTelegraphRange = 0;
    this.overheadHpBar.clear();
    this.overheadHpBar.setVisible(false);
    this.overheadLabel.setVisible(false);
    this.meleeTelegraph.clear();
    this.meleeTelegraph.setVisible(false);
    // 清理异常状态
    if (this.runtimeData) {
      this.runtimeData.activeAbnormals = [];
      this.runtimeData.isKnockedBack = false;
      this.runtimeData.rangedAttackCooldownRemaining = 0;
      this.runtimeData.meleeAttackCooldownRemaining = 0;
    }
  }

  destroy(fromScene?: boolean): void {
    this.overheadHpBar.destroy();
    this.overheadLabel.destroy();
    this.meleeTelegraph.destroy();
    super.destroy(fromScene);
  }
}
