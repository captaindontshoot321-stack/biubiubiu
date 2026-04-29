/**
 * SkillBarHUD — 战斗中已获得技能图标栏
 *
 * 在战斗界面进度条下方显示已获得的技能图标和等级。
 * 主动技能显示 CD 冷却遮罩。
 */

import { Scene, GameObjects, Input } from 'phaser';
import { GAME_WIDTH, scaleUi, scaleY, uiBodyFontPx, uiFontPx } from '../../core/config';
import type { AcquiredSkill } from '../../systems/combat/SkillManager';
import { buildSkillEffectLines } from '../panels/SkillPickPanel';
import { fitImageInBox, getLoadedSkillIconTextureKey } from '../../utils/ab-resources';
import { BATTLE_HUD_BOTTOM_Y } from './BattleHUD';

const ICON_SIZE = scaleUi(46);
const ICON_GAP = scaleUi(8);
const ICON_Y = BATTLE_HUD_BOTTOM_Y + scaleY(18);
const MAX_DISPLAY = 10;

interface SkillSlotUi {
  bg: GameObjects.Graphics;
  cdOverlay: GameObjects.Graphics;
  levelText: GameObjects.Text;
  cdText: GameObjects.Text;
  hitZone: GameObjects.Zone;
  iconDisplay: GameObjects.Image | GameObjects.Text | null;
  skill: AcquiredSkill | null;
  centerX: number;
  centerY: number;
}

export class SkillBarHUD {
  private scene: Scene;
  private container!: GameObjects.Container;
  private tipContainer: GameObjects.Container | null = null;
  private selectedSkillId: string | null = null;
  private displayedSkills: AcquiredSkill[] = [];
  private tipBounds: { left: number; right: number; top: number; bottom: number } | null = null;
  private slots: SkillSlotUi[] = [];

  constructor(scene: Scene) {
    this.scene = scene;
    this.container = scene.add.container(0, 0).setDepth(200).setScrollFactor(0);
    this.scene.input.on('pointerdown', this.handleGlobalPointerDown, this);

    for (let i = 0; i < MAX_DISPLAY; i++) {
      this.slots.push(this.createSlotUi());
    }
  }

  /**
   * 刷新显示
   * @param skills 已获得技能列表
   */
  refresh(skills: AcquiredSkill[]): void {
    const fs = uiFontPx;
    this.displayedSkills = skills.slice(0, MAX_DISPLAY);
    const displayed = this.displayedSkills;
    const totalWidth = displayed.length * (ICON_SIZE + ICON_GAP) - ICON_GAP;
    const startX = (GAME_WIDTH - totalWidth) / 2;

    this.slots.forEach((slot, index) => {
      if (index >= displayed.length) {
        this.hideSlot(slot);
        return;
      }

      const skill = displayed[index];
      const x = startX + index * (ICON_SIZE + ICON_GAP) + ICON_SIZE / 2;
      const y = ICON_Y + ICON_SIZE / 2;
      const isActive = skill.config.skillType === 'active';

      slot.skill = skill;
      slot.centerX = x;
      slot.centerY = y;
      slot.hitZone.setPosition(x, y).setSize(ICON_SIZE, ICON_SIZE).setActive(true).setVisible(true);

      slot.bg.setVisible(true).clear();
      slot.bg.fillStyle(isActive ? 0x1a3050 : 0x1a4030, 0.9);
      slot.bg.fillRoundedRect(x - ICON_SIZE / 2, y - ICON_SIZE / 2, ICON_SIZE, ICON_SIZE, 4);

      const iconColor = parseInt(skill.config.color, 16) || 0xffffff;
      slot.bg.fillStyle(iconColor, 0.8);
      slot.bg.fillCircle(x, y, ICON_SIZE / 2 - 4);

      const borderColor = isActive ? 0x3498db : 0x2ecc71;
      slot.bg.lineStyle(1.5, borderColor, 0.8);
      slot.bg.strokeRoundedRect(x - ICON_SIZE / 2, y - ICON_SIZE / 2, ICON_SIZE, ICON_SIZE, 4);

      slot.cdOverlay.setVisible(false).clear();
      slot.cdText.setVisible(false);
      const cooldownTotalMs = skill.cooldownTotalMs ?? skill.config.cooldown * 1000;
      if (isActive && skill.cdRemaining > 0 && cooldownTotalMs > 0) {
        const cdPct = Math.min(1, skill.cdRemaining / cooldownTotalMs);
        slot.cdOverlay.setVisible(true);
        slot.cdOverlay.fillStyle(0x5f6975, 0.78);
        slot.cdOverlay.fillRoundedRect(
          x - ICON_SIZE / 2,
          y - ICON_SIZE / 2,
          ICON_SIZE,
          ICON_SIZE * cdPct,
          scaleUi(6),
        );

        const cdSec = Math.max(1, Math.ceil(skill.cdRemaining / 1000));
        slot.cdText
          .setVisible(true)
          .setPosition(x, y + ICON_SIZE / 2 - scaleUi(3))
          .setText(`${cdSec}s`);
      }

      slot.levelText
        .setVisible(true)
        .setPosition(x + ICON_SIZE / 2 - 2, y + ICON_SIZE / 2 - 2)
        .setText(`${skill.level}`);

      if (slot.iconDisplay) {
        this.container.remove(slot.iconDisplay, true);
        slot.iconDisplay = null;
      }

      const skillIconTexture = getLoadedSkillIconTextureKey(this.scene, skill.config.iconResourceId);
      if (skillIconTexture) {
        const iconImage = this.scene.add.image(x, y, skillIconTexture).setOrigin(0.5);
        fitImageInBox(iconImage, ICON_SIZE - 10, ICON_SIZE - 10);
        slot.iconDisplay = iconImage;
      } else {
        slot.iconDisplay = this.scene.add.text(x, y, skill.config.name.charAt(0), {
          fontSize: fs(16), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
        }).setOrigin(0.5);
      }
      this.container.add(slot.iconDisplay);
      this.container.bringToTop(slot.cdOverlay);
      this.container.bringToTop(slot.cdText);
      this.container.bringToTop(slot.levelText);
    });

    if (this.selectedSkillId) {
      const selected = displayed.find(skill => skill.config.id === this.selectedSkillId);
      if (selected) {
        this.showTip(selected);
      } else {
        this.hideTip();
      }
    }
  }

  private showTip(skill: AcquiredSkill): void {
    const fs = uiFontPx;
    const bodyFs = uiBodyFontPx;
    this.hideTip();
    this.selectedSkillId = skill.config.id;

    const panelWidth = scaleUi(380);
    const panelHeight = scaleUi(268);
    const x = GAME_WIDTH / 2;
    const y = ICON_Y + ICON_SIZE + scaleUi(126);
    this.tipBounds = {
      left: x - panelWidth / 2,
      right: x + panelWidth / 2,
      top: y - panelHeight / 2,
      bottom: y + panelHeight / 2,
    };
    this.tipContainer = this.scene.add.container(0, 0).setDepth(260).setScrollFactor(0);

    const bg = this.scene.add.graphics();
    bg.fillStyle(0x11192c, 0.96);
    bg.fillRoundedRect(x - panelWidth / 2, y - panelHeight / 2, panelWidth, panelHeight, scaleUi(14));
    bg.lineStyle(2, skill.config.skillType === 'active' ? 0x3498db : 0x2ecc71, 0.9);
    bg.strokeRoundedRect(x - panelWidth / 2, y - panelHeight / 2, panelWidth, panelHeight, scaleUi(14));
    this.tipContainer.add(bg);

    const title = this.scene.add.text(x, y - panelHeight / 2 + scaleUi(24), skill.config.name, {
      fontSize: fs(22), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5, 0);
    this.tipContainer.add(title);

    const subTitle = this.scene.add.text(x, y - panelHeight / 2 + scaleUi(54), `${skill.config.skillType === 'active' ? 'ACTIVE' : 'PASSIVE'} · Lv.${skill.level}`, {
      fontSize: bodyFs(13), color: '#d7e0ef', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5, 0);
    this.tipContainer.add(subTitle);

    const desc = this.scene.add.text(x, y - panelHeight / 2 + scaleUi(84), skill.config.description, {
      fontSize: bodyFs(14), color: '#d0d7e6', fontFamily: 'Arial', align: 'center',
      wordWrap: { width: panelWidth - scaleUi(28) }, lineSpacing: scaleUi(4),
    }).setOrigin(0.5, 0);
    this.tipContainer.add(desc);

    const infoLines = buildSkillEffectLines(skill.config, skill);
    if (skill.config.skillType === 'active') {
      const cdRemainingSec = Math.max(0, skill.cdRemaining / 1000);
      const totalCdSec = Math.max(0, (skill.cooldownTotalMs ?? skill.config.cooldown * 1000) / 1000);
      infoLines.push(`当前CD: ${cdRemainingSec.toFixed(1)} / ${totalCdSec.toFixed(1)}s`);
    }

    const infoText = this.scene.add.text(x, y + scaleUi(44), infoLines.join('\n'), {
      fontSize: bodyFs(14), color: '#ffdd88', fontFamily: 'Arial', fontStyle: 'bold', align: 'center', lineSpacing: scaleUi(4),
    }).setOrigin(0.5);
    this.tipContainer.add(infoText);

    const closeHint = this.scene.add.text(x, y + panelHeight / 2 - scaleUi(18), 'Click icon again to close', {
      fontSize: bodyFs(11), color: '#9fb0cc', fontFamily: 'Arial',
    }).setOrigin(0.5, 1);
    this.tipContainer.add(closeHint);
  }

  private hideTip(): void {
    this.selectedSkillId = null;
    this.tipBounds = null;
    this.tipContainer?.destroy(true);
    this.tipContainer = null;
  }

  private createSlotUi(): SkillSlotUi {
    const bg = this.scene.add.graphics().setScrollFactor(0);
    const cdOverlay = this.scene.add.graphics().setScrollFactor(0);
    const levelText = this.scene.add.text(0, 0, '', {
      fontSize: `${scaleUi(12)}px`, color: '#ffdd00', fontFamily: 'Arial', fontStyle: 'bold',
      backgroundColor: '#00000088', padding: { x: 2, y: 0 },
    }).setOrigin(1, 1).setScrollFactor(0).setVisible(false);
    const cdText = this.scene.add.text(0, 0, '', {
      fontSize: `${scaleUi(18)}px`, color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      stroke: '#111111', strokeThickness: scaleUi(5),
      backgroundColor: '#00000066', padding: { x: scaleUi(3), y: scaleUi(1) },
    }).setOrigin(0.5, 1).setScrollFactor(0).setVisible(false);
    const hitZone = this.scene.add.zone(0, 0, ICON_SIZE, ICON_SIZE)
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setInteractive({ useHandCursor: true })
      .setVisible(false);

    hitZone.on('pointerdown', (
      _pointer: Input.Pointer,
      _localX: number,
      _localY: number,
      event: Phaser.Types.Input.EventData,
    ) => {
      event.stopPropagation();
      const slot = this.slots.find(entry => entry.hitZone === hitZone);
      if (!slot?.skill) {
        return;
      }

      if (this.selectedSkillId === slot.skill.config.id) {
        this.hideTip();
      } else {
        this.showTip(slot.skill);
      }
    });

    this.container.add([bg, cdOverlay, levelText, cdText]);

    return {
      bg,
      cdOverlay,
      levelText,
      cdText,
      hitZone,
      iconDisplay: null,
      skill: null,
      centerX: 0,
      centerY: 0,
    };
  }

  private hideSlot(slot: SkillSlotUi): void {
    slot.skill = null;
    slot.bg.setVisible(false).clear();
    slot.cdOverlay.setVisible(false).clear();
    slot.levelText.setVisible(false);
    slot.cdText.setVisible(false);
    slot.hitZone.setActive(false).setVisible(false).setPosition(-9999, -9999);
    if (slot.iconDisplay) {
      this.container.remove(slot.iconDisplay, true);
      slot.iconDisplay = null;
    }
  }

  private handleGlobalPointerDown(pointer: Input.Pointer): void {
    if (this.tipBounds) {
      const insideTip = pointer.x >= this.tipBounds.left
        && pointer.x <= this.tipBounds.right
        && pointer.y >= this.tipBounds.top
        && pointer.y <= this.tipBounds.bottom;
      if (!insideTip) {
        this.hideTip();
      }
    }
  }

  destroy(): void {
    this.hideTip();
    this.scene.input.off('pointerdown', this.handleGlobalPointerDown, this);
    for (const slot of this.slots) {
      slot.hitZone.destroy();
    }
    this.container.destroy(true);
  }
}
