/**
 * BattleHUD — 战斗界面 HUD
 *
 * 显示：HP条 / 经验条 / 怒气条 / 等级 / 时间 / 击杀数
 * 固定在摄像机上方，不随世界滚动。
 */

import { Scene, GameObjects, Geom, Input } from 'phaser';
import { GAME_WIDTH, COLORS, scaleUi, scaleX, scaleY, uiBodyFontPx, uiFontPx } from '../../core/config';
import { MONSTER_DATA } from '../../data/tables/monster-data';
import type { MilestoneRow } from '../../data/tables/milestone-data';
import type { SkillRow } from '../../data/tables/skill-data';
import { buildSkillEffectLines } from '../panels/SkillPickPanel';
import { fitImageInBox, getLoadedCharFrameTextureKey, getLoadedSkillIconTextureKey } from '../../utils/ab-resources';

const BAR_WIDTH = scaleX(188);
const BAR_HEIGHT = scaleY(18);
const BAR_X = scaleX(12);
const TOP_Y = scaleY(64);
const BAR_GAP_Y = scaleY(6);
const PROGRESS_GAP_Y = scaleY(10);
const PROGRESS_HEIGHT = scaleY(12);
const RAGE_BUTTON_SIZE = scaleUi(84);
const RAGE_BUTTON_RIGHT = scaleX(28);
const RAGE_BUTTON_BOTTOM = scaleY(72);
const RAGE_RING_WIDTH = scaleUi(8);
const RAGE_RING_RADIUS = RAGE_BUTTON_SIZE / 2 + scaleUi(10);
const RAGE_RING_START = -Math.PI / 2;
const SETTINGS_BUTTON_LEFT = scaleX(18);
const SETTINGS_BUTTON_BOTTOM = scaleY(74);
const SETTINGS_BUTTON_WIDTH = scaleX(124);
const SETTINGS_BUTTON_HEIGHT = scaleY(52);

interface ProgressMilestoneUi {
  progress: number;
  isBoss: boolean;
  marker: GameObjects.Graphics;
  icon: GameObjects.Image | GameObjects.Text;
}

export const BATTLE_HUD_BOTTOM_Y = TOP_Y + BAR_HEIGHT * 2 + BAR_GAP_Y + PROGRESS_GAP_Y + PROGRESS_HEIGHT;

export class BattleHUD {
  private scene: Scene;

  // HP 条
  private hpBarBg!: GameObjects.Graphics;
  private hpBarFill!: GameObjects.Graphics;
  private hpText!: GameObjects.Text;

  // 经验条
  private expBarBg!: GameObjects.Graphics;
  private expBarFill!: GameObjects.Graphics;
  private levelText!: GameObjects.Text;

  // 副本进度条
  private progressBarBg!: GameObjects.Graphics;
  private progressBarFill!: GameObjects.Graphics;
  private progressText!: GameObjects.Text;
  private progressMilestones: ProgressMilestoneUi[] = [];

  // 信息
  private timerText!: GameObjects.Text;
  private killText!: GameObjects.Text;
  private settingsButton!: GameObjects.Container;
  private settingsButtonBg!: GameObjects.Rectangle;
  private settingsButtonIcon!: GameObjects.Text;
  private settingsButtonLabel!: GameObjects.Text;

  // 怒气按钮
  private rageButton!: GameObjects.Graphics;
  private rageRing!: GameObjects.Graphics;
  private rageButtonIcon: GameObjects.Image | GameObjects.Text | null = null;
  private rageReady: boolean = false;
  private rageSkill: SkillRow | null = null;
  private rageTipContainer: GameObjects.Container | null = null;
  private rageTipBounds: { left: number; right: number; top: number; bottom: number } | null = null;
  public onRagePressed: (() => void) | null = null;
  public onSettingsPressed: (() => void) | null = null;

  constructor(scene: Scene) {
    this.scene = scene;
    this.create();
    this.scene.input.on('pointerdown', this.handleGlobalPointerDown, this);
  }

  private create(): void {
    const depth = 200;
    const fs = uiFontPx;

    // ── HP 条 ──
    this.hpBarBg = this.scene.add.graphics().setDepth(depth).setScrollFactor(0);
    this.hpBarBg.fillStyle(0x333333, 0.8);
    this.hpBarBg.fillRoundedRect(BAR_X, TOP_Y, BAR_WIDTH, BAR_HEIGHT, 3);

    this.hpBarFill = this.scene.add.graphics().setDepth(depth).setScrollFactor(0);

    this.hpText = this.scene.add.text(BAR_X + BAR_WIDTH + 6, TOP_Y, '', {
      fontSize: fs(15), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setDepth(depth).setScrollFactor(0);

    // ── 经验条 ──
    const expY = TOP_Y + BAR_HEIGHT + BAR_GAP_Y;
    this.expBarBg = this.scene.add.graphics().setDepth(depth).setScrollFactor(0);
    this.expBarBg.fillStyle(0x333333, 0.8);
    this.expBarBg.fillRoundedRect(BAR_X, expY, BAR_WIDTH, BAR_HEIGHT, 3);

    this.expBarFill = this.scene.add.graphics().setDepth(depth).setScrollFactor(0);

    this.levelText = this.scene.add.text(BAR_X + BAR_WIDTH + 6, expY, 'Lv.1', {
      fontSize: fs(15), color: '#3498db', fontFamily: 'Arial', fontStyle: 'bold',
    }).setDepth(depth).setScrollFactor(0);

    // ── 副本进度条（顶部全宽） ──
    const progY = expY + BAR_HEIGHT + PROGRESS_GAP_Y;
    const progWidth = GAME_WIDTH - scaleX(110);
    this.progressBarBg = this.scene.add.graphics().setDepth(depth).setScrollFactor(0);
    this.progressBarBg.fillStyle(0x333333, 0.8);
    this.progressBarBg.fillRoundedRect(BAR_X, progY, progWidth, scaleY(12), 4);

    this.progressBarFill = this.scene.add.graphics().setDepth(depth).setScrollFactor(0);

    this.progressText = this.scene.add.text(BAR_X + progWidth / 2, progY - 2, '0%', {
      fontSize: fs(13), color: '#2ecc71', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5, 1).setDepth(depth).setScrollFactor(0);

    // ── 怒气按钮 ──
    const { centerX, centerY } = this.getRageButtonLayout();
    this.rageButton = this.scene.add.graphics().setDepth(depth).setScrollFactor(0);
    this.rageRing = this.scene.add.graphics().setDepth(depth + 1).setScrollFactor(0);
    this.rageButton.setInteractive(
      new Geom.Circle(centerX, centerY, RAGE_BUTTON_SIZE / 2),
      Geom.Circle.Contains,
    );
    this.rageButton.on('pointerdown', (
      _pointer: Input.Pointer,
      _localX: number,
      _localY: number,
      event: { stopPropagation?: () => void },
    ) => {
      event.stopPropagation?.();
      if (this.rageReady && this.onRagePressed) {
        this.hideRageTip();
        this.onRagePressed();
        return;
      }
      if (this.rageSkill) {
        this.showRageTip();
      }
    });
    this.rageButton.on('pointerover', () => {
      if (this.rageSkill) {
        this.showRageTip();
      }
    });
    this.rageButton.on('pointerout', (pointer: Input.Pointer) => {
      if (!this.rageTipBounds) {
        return;
      }
      const insideTip = pointer.x >= this.rageTipBounds.left
        && pointer.x <= this.rageTipBounds.right
        && pointer.y >= this.rageTipBounds.top
        && pointer.y <= this.rageTipBounds.bottom;
      if (!insideTip) {
        this.hideRageTip();
      }
    });

    this.syncRageButtonIcon(centerX, centerY, depth);

    // ── 计时器和击杀数 ──
    this.timerText = this.scene.add.text(GAME_WIDTH - scaleX(250), TOP_Y, '0:00', {
      fontSize: fs(18), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setDepth(depth).setScrollFactor(0);

    this.killText = this.scene.add.text(GAME_WIDTH - scaleX(250), TOP_Y + scaleY(22), 'Kill: 0', {
      fontSize: fs(14), color: '#d0d7e6', fontFamily: 'Arial', fontStyle: 'bold',
    }).setDepth(depth).setScrollFactor(0);

    const settingsX = SETTINGS_BUTTON_LEFT + SETTINGS_BUTTON_WIDTH / 2;
    const settingsY = this.scene.scale.height - SETTINGS_BUTTON_BOTTOM - SETTINGS_BUTTON_HEIGHT / 2;
    this.settingsButton = this.scene.add.container(0, 0).setDepth(depth + 2).setScrollFactor(0);
    this.settingsButtonBg = this.scene.add.rectangle(
      settingsX,
      settingsY,
      SETTINGS_BUTTON_WIDTH,
      SETTINGS_BUTTON_HEIGHT,
      0x192738,
      0.98,
    )
      .setStrokeStyle(scaleUi(3), 0xa6c4ea, 0.96)
      .setInteractive({ useHandCursor: true })
      .setScrollFactor(0);
    this.settingsButtonIcon = this.scene.add.text(settingsX - scaleX(28), settingsY, '⚙', {
      fontSize: fs(22), color: '#dfefff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5).setScrollFactor(0);
    this.settingsButtonLabel = this.scene.add.text(settingsX + scaleX(12), settingsY, '设置', {
      fontSize: fs(16), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5).setScrollFactor(0);
    this.settingsButtonBg.on('pointerdown', (
      _pointer: Input.Pointer,
      _localX: number,
      _localY: number,
      event: { stopPropagation?: () => void },
    ) => {
      event.stopPropagation?.();
      this.hideRageTip();
      this.onSettingsPressed?.();
    });
    this.settingsButton.add([this.settingsButtonBg, this.settingsButtonIcon, this.settingsButtonLabel]);
  }

  /** 每帧更新 */
  update(data: {
    hpPercent: number;
    expPercent: number;
    ragePercent: number;
    level: number;
    elapsed: number;
    kills: number;
    rageReady: boolean;
    dungeonProgress: number;
  }): void {
    // HP
    this.hpBarFill.clear();
    this.hpBarFill.fillStyle(COLORS.HP_BAR, 1);
    this.hpBarFill.fillRoundedRect(BAR_X, TOP_Y, BAR_WIDTH * data.hpPercent, BAR_HEIGHT, 3);
    this.hpText.setText(`${Math.round(data.hpPercent * 100)}%`);

    // EXP
    const expY = TOP_Y + BAR_HEIGHT + BAR_GAP_Y;
    this.expBarFill.clear();
    this.expBarFill.fillStyle(COLORS.EXP_BAR, 1);
    this.expBarFill.fillRoundedRect(BAR_X, expY, BAR_WIDTH * data.expPercent, BAR_HEIGHT, 3);
    this.levelText.setText(`Lv.${data.level}`);

    // 怒气按钮
    this.rageReady = data.rageReady;
    const { centerX, centerY } = this.getRageButtonLayout();
    this.rageRing.clear();
    this.rageRing.lineStyle(RAGE_RING_WIDTH, 0x1c2430, 0.85);
    this.rageRing.strokeCircle(centerX, centerY, RAGE_RING_RADIUS);
    const rageArc = Math.max(0.001, Math.min(1, data.ragePercent)) * Math.PI * 2;
    this.rageRing.lineStyle(RAGE_RING_WIDTH, data.rageReady ? 0xffef9a : COLORS.RAGE_BAR, 0.98);
    this.rageRing.beginPath();
    this.rageRing.arc(centerX, centerY, RAGE_RING_RADIUS, RAGE_RING_START, RAGE_RING_START + rageArc, false);
    this.rageRing.strokePath();
    if (data.rageReady) {
      const pulseAlpha = 0.2 + ((Math.sin(this.scene.time.now / 120) + 1) * 0.5) * 0.35;
      const pulseRadius = RAGE_RING_RADIUS + scaleUi(4) + ((Math.sin(this.scene.time.now / 120) + 1) * 0.5) * scaleUi(6);
      this.rageRing.lineStyle(scaleUi(3), 0xffef9a, pulseAlpha);
      this.rageRing.strokeCircle(centerX, centerY, pulseRadius);
    }

    this.rageButton.clear();
    this.rageButton.fillStyle(0x10151f, 0.82);
    this.rageButton.fillCircle(centerX, centerY, RAGE_BUTTON_SIZE / 2);
    if (data.rageReady) {
      this.rageButton.fillStyle(COLORS.RAGE_BAR, 0.96);
      this.rageButton.fillCircle(centerX, centerY, RAGE_BUTTON_SIZE / 2 - scaleUi(4));
      this.rageButton.lineStyle(scaleUi(3), 0xffef9a, 1);
    } else {
      this.rageButton.fillStyle(0x555555, 0.72);
      this.rageButton.fillCircle(centerX, centerY, RAGE_BUTTON_SIZE / 2 - scaleUi(4));
      this.rageButton.lineStyle(scaleUi(2), 0x7b838f, 0.9);
    }
    this.rageButton.strokeCircle(centerX, centerY, RAGE_BUTTON_SIZE / 2 - scaleUi(2));

    if (this.rageButtonIcon) {
      this.rageButtonIcon.setAlpha(data.rageReady ? 1 : 0.58);
      if (this.rageButtonIcon instanceof GameObjects.Text) {
        this.rageButtonIcon.setColor(data.rageReady ? '#ffffff' : '#ced4dd');
      }
    }

    // 时间
    const min = Math.floor(data.elapsed / 60);
    const sec = Math.floor(data.elapsed % 60);
    this.timerText.setText(`${min}:${sec.toString().padStart(2, '0')}`);

    // 击杀
    this.killText.setText(`Kill: ${data.kills}`);

    // 副本进度
    const progY = TOP_Y + BAR_HEIGHT + BAR_GAP_Y + BAR_HEIGHT + PROGRESS_GAP_Y;
    const progWidth = GAME_WIDTH - scaleX(110);
    this.progressBarFill.clear();
    this.progressBarFill.fillStyle(COLORS.PROGRESS_BAR, 1);
    this.progressBarFill.fillRoundedRect(BAR_X, progY, progWidth * data.dungeonProgress, PROGRESS_HEIGHT, 4);
    this.progressText.setText(`${Math.round(data.dungeonProgress * 100)}%`);
    this.syncProgressMilestones(data.dungeonProgress);
  }

  setProgressMilestones(milestones: Pick<MilestoneRow, 'progress' | 'eventType' | 'spawnMonsterId'>[]): void {
    for (const milestone of this.progressMilestones) {
      milestone.marker.destroy();
      milestone.icon.destroy();
    }
    this.progressMilestones = [];

    const depth = 202;
    const progY = TOP_Y + BAR_HEIGHT + BAR_GAP_Y + BAR_HEIGHT + PROGRESS_GAP_Y;
    const progWidth = GAME_WIDTH - scaleX(110);

    for (const milestone of milestones) {
      const x = Math.max(BAR_X + scaleUi(6), Math.min(BAR_X + progWidth - scaleUi(6), BAR_X + progWidth * milestone.progress));
      const marker = this.scene.add.graphics().setDepth(depth).setScrollFactor(0);
      const monster = MONSTER_DATA[milestone.spawnMonsterId];
      const textureKey = monster ? getLoadedCharFrameTextureKey(this.scene, monster.charResourceId) : null;
      const iconY = progY - scaleY(14);
      let icon: GameObjects.Image | GameObjects.Text;

      if (textureKey) {
        const image = this.scene.add.image(x, iconY, textureKey)
          .setOrigin(0.5, 1)
          .setDepth(depth + 1)
          .setScrollFactor(0);
        fitImageInBox(image, scaleUi(22), scaleUi(22));
        icon = image;
      } else {
        icon = this.scene.add.text(x, iconY, milestone.eventType === 'final_boss' ? 'B' : 'E', {
          fontSize: uiFontPx(13), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
          backgroundColor: milestone.eventType === 'final_boss' ? '#7a1313cc' : '#6a3d0acc', padding: { x: 3, y: 1 },
        }).setOrigin(0.5, 1).setDepth(depth + 1).setScrollFactor(0);
      }

      this.progressMilestones.push({
        progress: milestone.progress,
        isBoss: milestone.eventType === 'final_boss',
        marker,
        icon,
      });
    }

    this.syncProgressMilestones(0);
  }

  setRageSkill(skill: SkillRow | null): void {
    this.rageSkill = skill;
    const { centerX, centerY } = this.getRageButtonLayout();
    this.syncRageButtonIcon(centerX, centerY, 201);
    if (!skill) {
      this.hideRageTip();
    }
  }

  private showRageTip(): void {
    if (!this.rageSkill) {
      return;
    }

    const fs = uiFontPx;
    const bodyFs = uiBodyFontPx;
    this.hideRageTip();

    const panelWidth = scaleUi(304);
    const panelHeight = scaleUi(212);
    const { left, top, centerX } = this.getRageButtonLayout();
    const x = left - panelWidth / 2 - scaleUi(16);
    const y = top - panelHeight / 2 + scaleUi(18);
    this.rageTipBounds = {
      left: x - panelWidth / 2,
      right: x + panelWidth / 2,
      top: y - panelHeight / 2,
      bottom: y + panelHeight / 2,
    };

    this.rageTipContainer = this.scene.add.container(0, 0).setDepth(260).setScrollFactor(0);

    const bg = this.scene.add.graphics();
    bg.fillStyle(0x101826, 0.96);
    bg.fillRoundedRect(x - panelWidth / 2, y - panelHeight / 2, panelWidth, panelHeight, scaleUi(14));
    bg.lineStyle(scaleUi(2), this.rageReady ? 0xffef9a : COLORS.RAGE_BAR, 0.95);
    bg.strokeRoundedRect(x - panelWidth / 2, y - panelHeight / 2, panelWidth, panelHeight, scaleUi(14));
    this.rageTipContainer.add(bg);

    const title = this.scene.add.text(x, y - panelHeight / 2 + scaleUi(18), this.rageSkill.name, {
      fontSize: fs(20), color: '#fff6d5', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5, 0);
    this.rageTipContainer.add(title);

    const stateLabel = this.rageReady ? '怒气已满 · 点击释放' : '怒气未满 · 悬停查看';
    const subTitle = this.scene.add.text(x, y - panelHeight / 2 + scaleUi(46), stateLabel, {
      fontSize: bodyFs(12), color: '#f5c36a', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5, 0);
    this.rageTipContainer.add(subTitle);

    const desc = this.scene.add.text(x, y - panelHeight / 2 + scaleUi(70), this.rageSkill.description, {
      fontSize: bodyFs(13), color: '#d8dfeb', fontFamily: 'Arial', align: 'center',
      wordWrap: { width: panelWidth - scaleUi(30) }, lineSpacing: scaleUi(3),
    }).setOrigin(0.5, 0);
    this.rageTipContainer.add(desc);

    const infoLines = buildSkillEffectLines(this.rageSkill);
    const infoText = this.scene.add.text(x, y + scaleUi(46), infoLines.join('\n'), {
      fontSize: bodyFs(13), color: '#ffdd88', fontFamily: 'Arial', fontStyle: 'bold', align: 'center', lineSpacing: scaleUi(3),
    }).setOrigin(0.5);
    this.rageTipContainer.add(infoText);

    const anchor = this.scene.add.graphics();
    anchor.fillStyle(0x101826, 0.96);
    anchor.fillTriangle(
      this.rageTipBounds.right - scaleUi(14),
      y + scaleUi(20),
      this.rageTipBounds.right + scaleUi(8),
      y + scaleUi(10),
      this.rageTipBounds.right + scaleUi(8),
      y + scaleUi(30),
    );
    anchor.lineStyle(scaleUi(2), this.rageReady ? 0xffef9a : COLORS.RAGE_BAR, 0.95);
    anchor.strokeTriangle(
      this.rageTipBounds.right - scaleUi(14),
      y + scaleUi(20),
      this.rageTipBounds.right + scaleUi(8),
      y + scaleUi(10),
      this.rageTipBounds.right + scaleUi(8),
      y + scaleUi(30),
    );
    this.rageTipContainer.add(anchor);

    if (centerX < this.rageTipBounds.right) {
      this.rageTipContainer.bringToTop(anchor);
    }
  }

  private hideRageTip(): void {
    this.rageTipBounds = null;
    this.rageTipContainer?.destroy(true);
    this.rageTipContainer = null;
  }

  private handleGlobalPointerDown(pointer: Input.Pointer): void {
    if (!this.rageTipBounds) {
      return;
    }
    const insideTip = pointer.x >= this.rageTipBounds.left
      && pointer.x <= this.rageTipBounds.right
      && pointer.y >= this.rageTipBounds.top
      && pointer.y <= this.rageTipBounds.bottom;
    if (!insideTip) {
      this.hideRageTip();
    }
  }

  private getRageButtonLayout(): { left: number; top: number; centerX: number; centerY: number } {
    const left = GAME_WIDTH - RAGE_BUTTON_SIZE - RAGE_BUTTON_RIGHT;
    const top = this.scene.scale.height - RAGE_BUTTON_SIZE - RAGE_BUTTON_BOTTOM;
    return {
      left,
      top,
      centerX: left + RAGE_BUTTON_SIZE / 2,
      centerY: top + RAGE_BUTTON_SIZE / 2,
    };
  }

  private syncRageButtonIcon(
    centerX: number,
    centerY: number,
    depth: number,
  ): void {
    this.rageButtonIcon?.destroy();
    this.rageButtonIcon = null;

    const textureKey = this.rageSkill
      ? getLoadedSkillIconTextureKey(this.scene, this.rageSkill.iconResourceId)
      : null;

    if (textureKey) {
      const icon = this.scene.add.image(centerX, centerY, textureKey)
        .setOrigin(0.5)
        .setDepth(depth + 1)
        .setScrollFactor(0);
      fitImageInBox(icon, RAGE_BUTTON_SIZE - scaleUi(18), RAGE_BUTTON_SIZE - scaleUi(18));
      this.rageButtonIcon = icon;
      return;
    }

    const fallbackText = this.rageSkill?.name?.charAt(0) || '怒';
    this.rageButtonIcon = this.scene.add.text(centerX, centerY, fallbackText, {
      fontSize: `${scaleUi(28)}px`, color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(depth + 1).setScrollFactor(0);
  }

  private syncProgressMilestones(progress: number): void {
    const progY = TOP_Y + BAR_HEIGHT + BAR_GAP_Y + BAR_HEIGHT + PROGRESS_GAP_Y;
    const centerY = progY + PROGRESS_HEIGHT / 2;

    for (const milestone of this.progressMilestones) {
      const reached = progress >= milestone.progress;
      const baseColor = milestone.isBoss ? 0xd63031 : 0xf39c12;

      milestone.marker.clear();
      milestone.marker.lineStyle(scaleUi(2), baseColor, reached ? 0.95 : 0.55);
      milestone.marker.beginPath();
      milestone.marker.moveTo(milestone.icon.x, centerY - scaleY(5));
      milestone.marker.lineTo(milestone.icon.x, centerY + scaleY(7));
      milestone.marker.strokePath();
      milestone.marker.fillStyle(baseColor, reached ? 0.95 : 0.35);
      milestone.marker.fillCircle(milestone.icon.x, centerY + scaleY(1), scaleUi(milestone.isBoss ? 4.5 : 4));
      milestone.icon.setAlpha(reached ? 1 : 0.72);
      if (milestone.icon instanceof GameObjects.Text) {
        milestone.icon.setColor(reached ? '#fff8dd' : '#d7dde8');
      }
    }
  }

  destroy(): void {
    this.hideRageTip();
    this.scene.input.off('pointerdown', this.handleGlobalPointerDown, this);
    this.hpBarBg.destroy();
    this.hpBarFill.destroy();
    this.hpText.destroy();
    this.expBarBg.destroy();
    this.expBarFill.destroy();
    this.levelText.destroy();
    this.rageButton.destroy();
    this.rageRing.destroy();
    this.rageButtonIcon?.destroy();
    this.timerText.destroy();
    this.killText.destroy();
    this.progressBarBg.destroy();
    this.progressBarFill.destroy();
    this.progressText.destroy();
    this.settingsButton.destroy(true);
    for (const milestone of this.progressMilestones) {
      milestone.marker.destroy();
      milestone.icon.destroy();
    }
  }
}
