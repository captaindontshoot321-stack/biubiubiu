import { GameObjects, Scene } from 'phaser';
import type { AbnormalStateRow } from '../../data/tables/abnormal-state-data';
import type { MercenaryRow } from '../../data/tables/mercenary-data';
import { BATTLE_WORLD_SCALE, scaleBattle } from '../../core/config';
import type { ActiveAbnormal } from '../../systems/combat/AbnormalStateSystem';
import { fitImageInBox, getLoadedCharVisualSet, type LoadedCharVisualSet } from '../../utils/ab-resources';
import { AbnormalPresentationController, type AbnormalPoseMode } from '../shared/AbnormalPresentationController';

export type MercenarySkillCallback = (
  x: number,
  y: number,
  radius: number,
  damage: number,
  abnormalType: string,
) => void;

export interface MercenaryVisualOptions {
  awakened?: boolean;
  awakeningName?: string;
}

export interface MercenaryTargetInfo {
  x: number;
  y: number;
  distance: number;
}

export class MercenaryEntity extends GameObjects.Container {
  private nameText!: GameObjects.Text;
  private skillCircle: GameObjects.Graphics | null = null;
  private bodyImage: GameObjects.Image | null = null;
  private currentConfig: MercenaryRow | null = null;
  private onSkillHit: MercenarySkillCallback | null = null;
  private baseDamage = 0;
  private lifetimeRemaining = 0;
  private skillCooldownRemaining = 0;
  private visualSize = scaleBattle(80);
  private visualOptions: MercenaryVisualOptions = {};
  private isMoving = false;
  private visualTextureSet: LoadedCharVisualSet = {
    idleTextureKey: null,
    runTextureKey: null,
    hitTextureKey: null,
    airborneTextureKey: null,
    proneTextureKey: null,
    recoverTextureKey: null,
  };
  private abnormalPresentation: AbnormalPresentationController;

  constructor(scene: Scene, x: number, y: number) {
    super(scene, x, y);
    this.abnormalPresentation = new AbnormalPresentationController({
      scene,
      isPresentationActive: () => this.active,
      getCurrentX: () => this.x,
      getCurrentY: () => this.y,
      setCurrentY: (value) => this.setY(value),
      getBaseScale: () => ({ x: this.scaleX || 1, y: this.scaleY || 1 }),
      setAngle: (value) => this.setAngle(value),
      setScale: (x, y) => this.setScale(x, y),
      restoreBasePose: () => this.restoreBasePose(),
      restoreBaseTint: () => this.restoreBaseTint(),
      setTint: (value) => this.bodyImage?.setTint(value),
      onPoseModeChange: (poseMode) => this.applyPoseTexture(poseMode),
      onPresentationCleared: (previousPoseMode) => this.restoreMovementTexture(previousPoseMode),
    });
    scene.add.existing(this);
    this.setDepth(15);
    this.setVisible(false);
    this.setActive(false);
  }

  enter(
    config: MercenaryRow,
    x: number,
    y: number,
    heroDamage: number,
    onSkillHit: MercenarySkillCallback,
    visualOptions: MercenaryVisualOptions = {},
  ): void {
    this.currentConfig = config;
    this.onSkillHit = onSkillHit;
    this.baseDamage = heroDamage;
    this.visualOptions = visualOptions;
    this.visualSize = this.getVisualSize(config, Boolean(visualOptions.awakened));
    this.lifetimeRemaining = this.getLifetimeMs(config, Boolean(visualOptions.awakened));
    this.skillCooldownRemaining = 260;
    this.isMoving = false;

    this.setPosition(x, y);
    this.setVisible(true);
    this.setActive(true);
    this.setAlpha(1);
    this.setScale(1);

    this.removeAll(true);
    this.skillCircle = null;
    this.bodyImage = null;

    this.buildVisuals(config, visualOptions);
    this.setScale(0);
    this.scene.tweens.add({
      targets: this,
      scaleX: 1,
      scaleY: 1,
      duration: 220,
      ease: 'Back.easeOut',
    });
  }

  updateBehavior(
    delta: number,
    resolveTarget: (x: number, y: number) => MercenaryTargetInfo | null,
  ): void {
    if (!this.active || !this.currentConfig || !this.onSkillHit) {
      return;
    }

    this.lifetimeRemaining -= delta;
    if (this.lifetimeRemaining <= 0) {
      this.leave();
      return;
    }

    this.skillCooldownRemaining = Math.max(0, this.skillCooldownRemaining - delta);
    const target = resolveTarget(this.x, this.y);
    const engageDistance = Math.max(scaleBattle(42), scaleBattle(this.currentConfig.skillRadius * 0.42));
    const strikeDistance = Math.max(scaleBattle(52), scaleBattle(this.currentConfig.skillRadius * 0.72));

    if (target && target.distance > engageDistance) {
      this.moveToward(target, delta, engageDistance);
      this.setMovingVisual(true);
    } else {
      this.setMovingVisual(false);
    }

    if (target && target.distance <= strikeDistance && this.skillCooldownRemaining <= 0) {
      this.executeSkill(this.currentConfig, this.baseDamage, this.onSkillHit);
      this.skillCooldownRemaining = this.getSkillIntervalMs(this.currentConfig);
    }
  }

  private buildVisuals(config: MercenaryRow, visualOptions: MercenaryVisualOptions): void {
    const color = parseInt(config.color, 16) || 0x44ddaa;
    const auraColor = visualOptions.awakened ? 0xf6d365 : color;
    this.visualTextureSet = getLoadedCharVisualSet(this.scene, {
      idleResourceId: config.charResourceId,
      runResourceId: config.runCharResourceId,
    });
    const textureKey = this.visualTextureSet.idleTextureKey;

    if (textureKey) {
      const bodyImage = this.scene.add.image(0, 0, textureKey).setOrigin(0.5, 0.72);
      fitImageInBox(bodyImage, this.visualSize, this.visualSize);
      this.bodyImage = bodyImage;
      this.add(bodyImage);
    } else {
      const bodyGraphic = this.scene.add.graphics();
      const width = this.visualSize * 0.5;
      const height = this.visualSize * 0.7;
      bodyGraphic.fillStyle(color, 1);
      bodyGraphic.fillRoundedRect(-width / 2, -height * 0.72, width, height, 8);
      bodyGraphic.lineStyle(2, 0xffffff, 0.85);
      bodyGraphic.strokeRoundedRect(-width / 2, -height * 0.72, width, height, 8);
      this.add(bodyGraphic);
    }

    if (visualOptions.awakened) {
      const aura = this.scene.add.graphics();
      aura.fillStyle(auraColor, 0.2);
      aura.fillCircle(0, 0, this.visualSize * 0.34);
      aura.lineStyle(2, auraColor, 0.92);
      aura.strokeCircle(0, 0, this.visualSize * 0.31);
      this.add(aura);
      this.sendToBack(aura);
    }

    this.nameText = this.scene.add.text(0, -this.visualSize * 0.78, visualOptions.awakened ? `${config.name} · 觉醒` : config.name, {
      fontSize: '14px',
      color: visualOptions.awakened ? '#ffe08a' : '#ffffff',
      fontFamily: 'Arial',
      fontStyle: 'bold',
      backgroundColor: visualOptions.awakened ? '#4a3b1688' : '#00000088',
      padding: { x: 5, y: 2 },
    }).setOrigin(0.5);
    this.add(this.nameText);

    if (visualOptions.awakened && visualOptions.awakeningName) {
      const awakenTag = this.scene.add.text(0, -this.visualSize * 1.04, visualOptions.awakeningName, {
        fontSize: '11px',
        color: '#7fffd4',
        fontFamily: 'Arial',
        backgroundColor: '#163a3acc',
        padding: { x: 4, y: 2 },
      }).setOrigin(0.5);
      this.add(awakenTag);
    }
  }

  private restoreBasePose(): void {
    this.setAngle(0);
    this.setScale(1);
  }

  private restoreBaseTint(): void {
    this.bodyImage?.clearTint();
  }

  private applyPoseTexture(poseMode: AbnormalPoseMode): void {
    const textureKey = poseMode === 'hit'
      ? this.visualTextureSet.hitTextureKey
      : poseMode === 'airborne'
        ? this.visualTextureSet.airborneTextureKey
        : poseMode === 'prone'
          ? this.visualTextureSet.proneTextureKey
          : null;

    if (!textureKey || !this.bodyImage) {
      return;
    }

    this.bodyImage.setTexture(textureKey);
    fitImageInBox(this.bodyImage, this.visualSize, this.visualSize);
  }

  private restoreMovementTexture(previousPoseMode: AbnormalPoseMode | null): void {
    if (!this.bodyImage) {
      return;
    }

    const textureKey = previousPoseMode && previousPoseMode !== 'none' && this.visualTextureSet.recoverTextureKey
      ? this.visualTextureSet.recoverTextureKey
      : this.isMoving
        ? this.visualTextureSet.runTextureKey
        : this.visualTextureSet.idleTextureKey;

    if (!textureKey) {
      return;
    }

    this.bodyImage.setTexture(textureKey);
    fitImageInBox(this.bodyImage, this.visualSize, this.visualSize);
  }

  private executeSkill(
    config: MercenaryRow,
    heroDamage: number,
    onSkillHit: MercenarySkillCallback,
  ): void {
    const radius = scaleBattle(config.skillRadius);
    const damage = Math.round(heroDamage * config.skillDamageMultiplier);
    const color = parseInt(config.color, 16) || 0x44ddaa;
    const isAwakened = Boolean(this.visualOptions.awakened);

    this.skillCircle?.destroy();
    this.skillCircle = this.scene.add.graphics();
    this.add(this.skillCircle);

    let progress = 0;
    const duration = 340;
    const timer = this.scene.time.addEvent({
      delay: 16,
      loop: true,
      callback: () => {
        if (!this.active || !this.skillCircle) {
          timer.destroy();
          return;
        }

        progress += 16;
        const t = Math.min(progress / duration, 1);
        const currentRadius = radius * t;

        this.skillCircle.clear();
        this.skillCircle.lineStyle(isAwakened ? 4 : 3, isAwakened ? 0xf6d365 : color, 1 - t * 0.45);
        this.skillCircle.strokeCircle(0, 0, currentRadius);
        this.skillCircle.fillStyle(isAwakened ? 0xf6d365 : color, (isAwakened ? 0.2 : 0.12) * (1 - t));
        this.skillCircle.fillCircle(0, 0, currentRadius);

        if (t >= 1) {
          timer.destroy();
          this.skillCircle?.destroy();
          this.skillCircle = null;
        }
      },
    });

    const skillText = this.scene.add.text(this.x, this.y - this.visualSize * 0.92, isAwakened ? `${config.skillName} · 觉醒` : config.skillName, {
      fontSize: isAwakened ? '20px' : '18px',
      color: isAwakened ? '#7fffd4' : '#ffdd00',
      fontFamily: 'Arial',
      fontStyle: 'bold',
      stroke: '#111111',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(20);

    this.scene.tweens.add({
      targets: skillText,
      y: this.y - this.visualSize * 1.25,
      alpha: 0,
      duration: 760,
      onComplete: () => skillText.destroy(),
    });

    onSkillHit(this.x, this.y, radius, damage, config.grantAbnormal);
  }

  private moveToward(target: MercenaryTargetInfo, delta: number, stopDistance: number): void {
    const dx = target.x - this.x;
    const dy = target.y - this.y;
    const dist = Math.max(1, target.distance);
    const travel = Math.max(0, dist - stopDistance);
    if (travel <= 0 || !this.currentConfig) {
      return;
    }

    const maxStep = this.currentConfig.moveSpeed * BATTLE_WORLD_SCALE * (delta / 1000);
    const step = Math.min(travel, maxStep);
    this.setPosition(this.x + (dx / dist) * step, this.y + (dy / dist) * step);
  }

  private setMovingVisual(isMoving: boolean): void {
    if (this.isMoving === isMoving || !this.currentConfig || !this.bodyImage) {
      this.isMoving = isMoving;
      return;
    }
    this.isMoving = isMoving;

    if (this.abnormalPresentation.hasActivePresentation()) {
      return;
    }

    const textureKey = isMoving
      ? this.visualTextureSet.runTextureKey
      : this.visualTextureSet.idleTextureKey;
    if (!textureKey) {
      return;
    }

    this.bodyImage.setTexture(textureKey);
    fitImageInBox(this.bodyImage, this.visualSize, this.visualSize);
  }

  private getVisualSize(config: MercenaryRow, awakened: boolean): number {
    const base = config.quality === 'SSR'
      ? 108
      : config.quality === 'SR'
        ? 96
        : 86;
    return scaleBattle(base + (awakened ? 10 : 0));
  }

  private getLifetimeMs(config: MercenaryRow, awakened: boolean): number {
    const qualityBonus = config.quality === 'SSR'
      ? 1800
      : config.quality === 'SR'
        ? 1200
        : 600;
    return 4200 + qualityBonus + (awakened ? 800 : 0);
  }

  private getSkillIntervalMs(config: MercenaryRow): number {
    return Math.max(650, 1200 - config.moveSpeed * 2);
  }

  private leave(): void {
    this.scene.tweens.add({
      targets: this,
      scaleX: 0,
      scaleY: 0,
      alpha: 0,
      duration: 260,
      onComplete: () => this.deactivate(),
    });
  }

  deactivate(): void {
    this.abnormalPresentation.clear();
    this.currentConfig = null;
    this.onSkillHit = null;
    this.baseDamage = 0;
    this.lifetimeRemaining = 0;
    this.skillCooldownRemaining = 0;
    this.isMoving = false;
    this.skillCircle = null;
    this.bodyImage = null;
    this.visualTextureSet = {
      idleTextureKey: null,
      runTextureKey: null,
      hitTextureKey: null,
      airborneTextureKey: null,
      proneTextureKey: null,
      recoverTextureKey: null,
    };
    this.setVisible(false);
    this.setActive(false);
    this.setAlpha(1);
    this.setScale(1);
    this.removeAll(true);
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
}
