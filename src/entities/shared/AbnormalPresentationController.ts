import { Time, Tweens, Scene } from 'phaser';
import type { AbnormalStateRow } from '../../data/tables/abnormal-state-data';
import type { ActiveAbnormal } from '../../systems/combat/AbnormalStateSystem';
import { BATTLE_WORLD_SCALE } from '../../core/config';

export type AbnormalPoseMode = 'none' | 'airborne' | 'hit' | 'prone';

export interface AbnormalPresentationTarget {
  scene: Scene;
  isPresentationActive(): boolean;
  getCurrentX(): number;
  getCurrentY(): number;
  setCurrentY(value: number): void;
  getBaseScale(): { x: number; y: number };
  setAngle(value: number): void;
  setScale(x: number, y: number): void;
  restoreBasePose(): void;
  restoreBaseTint(): void;
  setTint(value: number): void;
  onPoseModeChange?(poseMode: AbnormalPoseMode): void;
  onPresentationCleared?(previousPoseMode: AbnormalPoseMode | null): void;
  applyPushDisplacement?(dirX: number, dirY: number, distance: number, durationMs: number): void;
}

export class AbnormalPresentationController {
  private presentationStateId: string | null = null;
  private presentationColor: number | null = null;
  private presentationPoseMode: AbnormalPoseMode | null = null;
  private blinkLit = false;
  private hoverBaseY = 0;
  private hoverActive = false;
  private hoverState: { value: number } | null = null;
  private hoverPoseState: { angle: number; scaleX: number; scaleY: number } | null = null;
  private blinkTimer?: Time.TimerEvent;
  private hoverTween?: Tweens.Tween;
  private hoverPoseTween?: Tweens.Tween;

  constructor(private readonly target: AbnormalPresentationTarget) {}

  public hasActivePresentation(): boolean {
    return this.presentationStateId !== null;
  }

  public getActiveStateId(): string | null {
    return this.presentationStateId;
  }

  public refreshTintNow(): void {
    this.refreshTint();
  }

  public clear(): void {
    const previousPoseMode = this.presentationPoseMode;
    const hadHoverDisplacement = this.hoverActive;

    this.blinkTimer?.remove(false);
    this.blinkTimer = undefined;
    this.hoverTween?.stop();
    this.hoverTween = undefined;
    this.hoverPoseTween?.stop();
    this.hoverPoseTween = undefined;
    this.hoverState = null;
    this.hoverPoseState = null;

    if (this.hoverActive) {
      this.target.setCurrentY(this.hoverBaseY);
      this.hoverActive = false;
    }

    this.presentationStateId = null;
    this.presentationColor = null;
    this.presentationPoseMode = null;
    this.blinkLit = false;

    if (!this.target.isPresentationActive()) {
      return;
    }

    this.target.onPresentationCleared?.(previousPoseMode);
    this.target.restoreBasePose();
    this.target.restoreBaseTint();

    if (previousPoseMode === 'airborne' && hadHoverDisplacement) {
      this.playFloatLandingImpact();
    }

    if (previousPoseMode === 'prone') {
      this.playRecoveryRebound();
    }
  }

  public apply(abnormal: ActiveAbnormal, config: AbnormalStateRow): void {
    if (!this.target.isPresentationActive()) {
      return;
    }

    this.clear();
    this.presentationStateId = abnormal.stateId;
    this.presentationColor = parseHexColor(config.highlightColor);
    this.presentationPoseMode = normalizePoseMode(config.poseMode);

    this.target.onPoseModeChange?.(this.presentationPoseMode);
    this.applyPoseTransform(this.presentationPoseMode, abnormal);

    if (config.displacementMode === 'hover' && config.displacementDistance > 0) {
      this.playLiftOffBurst();
      const amplitude = Math.max(4, Math.round(config.displacementDistance * BATTLE_WORLD_SCALE));
      const totalDuration = Math.max(
        240,
        Math.round((config.displacementDuration > 0 ? config.displacementDuration * 1000 : abnormal.remaining)),
      );
      this.hoverBaseY = this.target.getCurrentY();
      this.hoverActive = true;
      this.hoverState = { value: this.hoverBaseY };
      this.hoverTween = this.target.scene.tweens.add({
        targets: this.hoverState,
        value: this.hoverBaseY - amplitude,
        duration: Math.max(220, Math.round(totalDuration / 4)),
        ease: 'Sine.InOut',
        yoyo: true,
        repeat: -1,
        onUpdate: () => {
          if (this.hoverState) {
            this.target.setCurrentY(this.hoverState.value);
          }
        },
      });

      const baseScale = this.target.getBaseScale();
      this.hoverPoseState = {
        angle: -5,
        scaleX: baseScale.x * 1.08,
        scaleY: baseScale.y * 0.93,
      };
      this.hoverPoseTween = this.target.scene.tweens.add({
        targets: this.hoverPoseState,
        angle: 5,
        scaleX: baseScale.x * 0.98,
        scaleY: baseScale.y * 1.01,
        duration: Math.max(260, Math.round(totalDuration / 3.5)),
        ease: 'Sine.InOut',
        yoyo: true,
        repeat: -1,
        onUpdate: () => {
          if (this.hoverPoseState) {
            this.target.setAngle(this.hoverPoseState.angle);
            this.target.setScale(this.hoverPoseState.scaleX, this.hoverPoseState.scaleY);
          }
        },
      });
    }

    if (config.visualEffect === 'blink') {
      this.blinkLit = true;
      this.refreshTint();
      this.blinkTimer = this.target.scene.time.addEvent({
        delay: 120,
        loop: true,
        callback: () => {
          this.blinkLit = !this.blinkLit;
          this.refreshTint();
        },
      });
    } else {
      this.blinkLit = true;
      this.refreshTint();
    }

    if (config.displacementMode === 'push' && config.displacementDistance > 0) {
      this.playPushTrail(abnormal.dirX, abnormal.dirY, config.displacementDistance);
      this.target.applyPushDisplacement?.(
        abnormal.dirX,
        abnormal.dirY,
        config.displacementDistance * BATTLE_WORLD_SCALE,
        Math.max(140, Math.round(config.displacementDuration * 1000)),
      );
    }

    if (this.presentationPoseMode === 'prone') {
      this.playKnockdownImpact();
    }
  }

  public sync(
    activeAbnormals: ActiveAbnormal[],
    resolveConfig: (stateId: string) => AbnormalStateRow | undefined,
  ): void {
    if (!this.target.isPresentationActive()) {
      return;
    }

    if (activeAbnormals.length === 0) {
      if (this.presentationStateId) {
        this.clear();
      }
      return;
    }

    if (this.presentationStateId && activeAbnormals.some((ab) => ab.stateId === this.presentationStateId)) {
      return;
    }

    const fallback = activeAbnormals[activeAbnormals.length - 1];
    const fallbackConfig = resolveConfig(fallback.stateId);
    if (!fallbackConfig) {
      this.clear();
      return;
    }

    this.apply(fallback, fallbackConfig);
  }

  private applyPoseTransform(poseMode: AbnormalPoseMode, abnormal: ActiveAbnormal): void {
    const baseScale = this.target.getBaseScale();

    switch (poseMode) {
      case 'airborne':
        this.target.restoreBasePose();
        this.target.setScale(baseScale.x * 1.04, baseScale.y * 0.96);
        break;
      case 'hit':
        this.target.setAngle(abnormal.dirX < 0 ? -10 : 10);
        this.target.setScale(baseScale.x * 0.92, baseScale.y * 1.08);
        break;
      case 'prone':
        this.target.setAngle(abnormal.dirX < 0 ? -100 : 100);
        this.target.setScale(baseScale.x * 1.12, baseScale.y * 0.78);
        break;
      default:
        this.target.restoreBasePose();
        break;
    }
  }

  private refreshTint(): void {
    if (!this.target.isPresentationActive()) {
      return;
    }

    if (!this.presentationStateId) {
      this.target.restoreBaseTint();
      return;
    }

    if (this.blinkTimer) {
      if (this.blinkLit) {
        this.target.setTint(this.presentationColor ?? 0xffffff);
      } else {
        this.target.restoreBaseTint();
      }
      return;
    }

    if (this.presentationColor !== null) {
      this.target.setTint(this.presentationColor);
      return;
    }

    this.target.restoreBaseTint();
  }

  private playPushTrail(dirX: number, dirY: number, distance: number): void {
    const trail = this.target.scene.add.graphics().setDepth(21);
    const startX = this.target.getCurrentX();
    const startY = this.target.getCurrentY();
    const color = this.presentationColor ?? 0xfff1a8;
    const scaledDistance = Math.max(14, Math.round(distance * BATTLE_WORLD_SCALE * 0.5));
    const width = Math.max(3, Math.round(4 * BATTLE_WORLD_SCALE));

    trail.lineStyle(width, color, 0.82);
    trail.beginPath();
    trail.moveTo(startX, startY);
    trail.lineTo(startX - dirX * scaledDistance, startY - dirY * scaledDistance);
    trail.strokePath();

    trail.fillStyle(color, 0.18);
    trail.fillEllipse(startX - dirX * scaledDistance * 0.35, startY - dirY * scaledDistance * 0.35, scaledDistance * 0.9, width * 2.6);

    this.target.scene.tweens.add({
      targets: trail,
      alpha: 0,
      duration: 170,
      onComplete: () => trail.destroy(),
    });
  }

  private playKnockdownImpact(): void {
    const impact = this.target.scene.add.graphics().setDepth(20);
    const x = this.target.getCurrentX();
    const y = this.target.getCurrentY();
    const color = this.presentationColor ?? 0xd8d8d8;
    const ringRadius = Math.max(10, Math.round(18 * BATTLE_WORLD_SCALE));

    impact.lineStyle(Math.max(2, Math.round(2 * BATTLE_WORLD_SCALE)), color, 0.85);
    impact.strokeEllipse(x, y + ringRadius * 0.18, ringRadius * 2.2, ringRadius * 0.9);
    impact.fillStyle(color, 0.14);
    impact.fillEllipse(x, y + ringRadius * 0.18, ringRadius * 1.6, ringRadius * 0.5);

    this.target.scene.tweens.add({
      targets: impact,
      alpha: 0,
      scaleX: 1.16,
      scaleY: 1.16,
      duration: 220,
      onComplete: () => impact.destroy(),
    });
  }

  private playLiftOffBurst(): void {
    const burst = this.target.scene.add.graphics().setDepth(22);
    const x = this.target.getCurrentX();
    const y = this.target.getCurrentY();
    const color = this.presentationColor ?? 0xf6ecff;
    const radius = Math.max(8, Math.round(14 * BATTLE_WORLD_SCALE));

    burst.fillStyle(color, 0.2);
    burst.fillCircle(x, y + radius * 0.15, radius * 0.9);
    burst.lineStyle(Math.max(2, Math.round(2 * BATTLE_WORLD_SCALE)), color, 0.9);

    for (let i = 0; i < 4; i++) {
      const angle = -Math.PI * 0.5 + ((i - 1.5) * Math.PI) / 7;
      const innerX = x + Math.cos(angle) * radius * 0.4;
      const innerY = y + Math.sin(angle) * radius * 0.28;
      const outerX = x + Math.cos(angle) * radius * 1.45;
      const outerY = y + Math.sin(angle) * radius * 1.3;
      burst.beginPath();
      burst.moveTo(innerX, innerY);
      burst.lineTo(outerX, outerY);
      burst.strokePath();
    }

    this.target.scene.tweens.add({
      targets: burst,
      alpha: 0,
      scaleX: 1.2,
      scaleY: 1.25,
      duration: 160,
      onComplete: () => burst.destroy(),
    });
  }

  private playRecoveryRebound(): void {
    const baseScale = this.target.getBaseScale();
    const reboundState = {
      angle: 0,
      scaleX: baseScale.x * 0.94,
      scaleY: baseScale.y * 1.08,
    };

    this.target.setAngle(reboundState.angle);
    this.target.setScale(reboundState.scaleX, reboundState.scaleY);

    this.target.scene.tweens.add({
      targets: reboundState,
      angle: 0,
      scaleX: baseScale.x,
      scaleY: baseScale.y,
      duration: 180,
      ease: 'Back.easeOut',
      onUpdate: () => {
        this.target.setAngle(reboundState.angle);
        this.target.setScale(reboundState.scaleX, reboundState.scaleY);
      },
    });
  }

  private playFloatLandingImpact(): void {
    const pulse = this.target.scene.add.graphics().setDepth(21);
    const x = this.target.getCurrentX();
    const y = this.target.getCurrentY();
    const color = this.presentationColor ?? 0xf6ecff;
    const radius = Math.max(8, Math.round(14 * BATTLE_WORLD_SCALE));

    pulse.lineStyle(Math.max(2, Math.round(2 * BATTLE_WORLD_SCALE)), color, 0.8);
    pulse.strokeEllipse(x, y + radius * 0.1, radius * 2.1, radius * 0.8);
    pulse.fillStyle(color, 0.14);
    pulse.fillEllipse(x, y + radius * 0.1, radius * 1.4, radius * 0.42);

    this.target.scene.tweens.add({
      targets: pulse,
      alpha: 0,
      scaleX: 1.22,
      scaleY: 1.12,
      duration: 180,
      onComplete: () => pulse.destroy(),
    });
  }
}

function normalizePoseMode(value: string): AbnormalPoseMode {
  switch (value) {
    case 'airborne':
    case 'hit':
    case 'prone':
      return value;
    default:
      return 'none';
  }
}

function parseHexColor(value: string): number | null {
  const normalized = value.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) {
    return null;
  }
  return parseInt(normalized, 16);
}