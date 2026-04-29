/**
 * SkillPickPanel — 升级3选1技能选择弹窗
 *
 * 升级时全屏暂停，显示3张技能卡供选择。
 * 已拥有的技能卡显示当前等级和升级箭头。
 * 点击后关闭面板并恢复战斗。
 */

import { Scene, GameObjects } from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, scaleUi, scaleY, uiBodyFontPx, uiFontPx } from '../../core/config';
import type { SkillRow } from '../../data/tables/skill-data';
import type { AcquiredSkill } from '../../systems/combat/SkillManager';
import { fitImageInBox, getLoadedSkillIconTextureKey } from '../../utils/ab-resources';

/** 选择回调 */
export type SkillPickCallback = (skillId: string) => void;

// 技能卡尺寸
const CARD_W = scaleUi(208);
const CARD_H = scaleUi(360);
const CARD_GAP = scaleUi(14);
const SKILL_DESC_MAX_UNITS_PER_LINE = 22;
const SKILL_DESC_MAX_LINES = 4;

// 技能类型颜色
const TYPE_COLORS: Record<string, number> = {
  active: 0x3498db,
  passive: 0x2ecc71,
};

const ABNORMAL_LABELS: Record<string, string> = {
  float: '浮空',
  knockback: '击退',
  knockdown: '倒地',
};

export class SkillPickPanel {
  private scene: Scene;
  private root!: GameObjects.Container;
  private blocker!: GameObjects.Zone;
  private onPick: SkillPickCallback;

  constructor(scene: Scene, onPick: SkillPickCallback) {
    this.scene = scene;
    this.onPick = onPick;
  }

  /**
   * 显示3选1面板
   * @param candidates 候选技能列表（1-3个）
   * @param acquiredMap 已拥有技能的等级查询
   * @param heroLevel 英雄当前等级
   */
  show(
    candidates: SkillRow[],
    acquiredMap: Map<string, AcquiredSkill>,
    heroLevel: number,
  ): void {
    const fs = uiFontPx;
    const bodyFs = uiBodyFontPx;

    this.hide();

    // 屏幕中心（固定摄像机坐标）
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    this.scene.input.setTopOnly(true);

    this.root = this.scene.add.container(0, 0).setDepth(10000).setScrollFactor(0);

    // 全屏输入阻挡层，避免底层战斗/摇杆继续响应
    this.blocker = this.scene.add.zone(0, 0, GAME_WIDTH, GAME_HEIGHT)
      .setOrigin(0)
      .setDepth(9999)
      .setScrollFactor(0)
      .setInteractive({ useHandCursor: false });
    this.blocker.on('pointerdown', (_pointer: unknown, _lx: unknown, _ly: unknown, event: { stopPropagation?: () => void }) => {
      event?.stopPropagation?.();
    });

    // 半透明遮罩
    const overlay = this.scene.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x000000, 0.78)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(10000);
    this.root.add(overlay);

    // 标题
    const title = this.scene.add.text(cx, cy - scaleY(260), `LEVEL UP! (Lv.${heroLevel})`, {
      fontSize: fs(40), color: '#ffdd00', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(2001).setScrollFactor(0);
    this.root.add(title);

    const subtitle = this.scene.add.text(cx, cy - scaleY(212), 'Choose a skill:', {
      fontSize: bodyFs(22), color: '#d2d8e6', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5).setDepth(2001).setScrollFactor(0);
    this.root.add(subtitle);

    // 技能卡
    const totalWidth = candidates.length * CARD_W + (candidates.length - 1) * CARD_GAP;
    const startX = cx - totalWidth / 2 + CARD_W / 2;

    candidates.forEach((skill, i) => {
      const cardX = startX + i * (CARD_W + CARD_GAP);
      const cardY = cy + scaleY(12);
      this.createCard(skill, cardX, cardY, acquiredMap.get(skill.id));
    });
  }

  private createCard(
    skill: SkillRow,
    x: number,
    y: number,
    existing: AcquiredSkill | undefined,
  ): void {
    const fs = uiFontPx;
    const bodyFs = uiBodyFontPx;
    const card = this.scene.add.container(0, 0).setDepth(10002).setScrollFactor(0);

    // 卡片背景
    const bg = this.scene.add.graphics();
    const typeColor = TYPE_COLORS[skill.skillType] || 0x444444;
    bg.fillStyle(0x1a1a2e, 0.95);
    bg.fillRoundedRect(x - CARD_W / 2, y - CARD_H / 2, CARD_W, CARD_H, 14);
    bg.lineStyle(2, typeColor, 1);
    bg.strokeRoundedRect(x - CARD_W / 2, y - CARD_H / 2, CARD_W, CARD_H, 14);
    card.add(bg);

    // 类型标签（顶部色条）
    const typeBar = this.scene.add.graphics();
    typeBar.fillStyle(typeColor, 0.8);
    typeBar.fillRoundedRect(x - CARD_W / 2, y - CARD_H / 2, CARD_W, scaleUi(34), { tl: 14, tr: 14, bl: 0, br: 0 });
    card.add(typeBar);

    const typeLabel = skill.skillType === 'active' ? 'ACTIVE' : 'PASSIVE';
    const typeText = this.scene.add.text(x, y - CARD_H / 2 + 14, typeLabel, {
      fontSize: fs(14), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5);
    card.add(typeText);

    const abnormalLabel = getSkillAbnormalLabel(skill);
    if (abnormalLabel) {
      const badgeY = y - CARD_H / 2 + scaleUi(46);
      const badgeBg = this.scene.add.graphics();
      badgeBg.fillStyle(0x20110f, 0.94);
      badgeBg.lineStyle(2, 0xffc14a, 0.95);
      badgeBg.fillRoundedRect(x - scaleUi(42), badgeY - scaleUi(12), scaleUi(84), scaleUi(24), scaleUi(10));
      badgeBg.strokeRoundedRect(x - scaleUi(42), badgeY - scaleUi(12), scaleUi(84), scaleUi(24), scaleUi(10));
      card.add(badgeBg);

      const badgeText = this.scene.add.text(x, badgeY, abnormalLabel, {
        fontSize: fs(12), color: '#ffd67a', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5);
      card.add(badgeText);
    }

    // 技能图标
    const iconColor = parseInt(skill.color, 16) || 0xffffff;
    const icon = this.scene.add.graphics();
    icon.fillStyle(iconColor, 1);
    icon.fillCircle(x, y - CARD_H / 2 + scaleUi(76), scaleUi(30));
    icon.lineStyle(2, 0xffffff, 0.5);
    icon.strokeCircle(x, y - CARD_H / 2 + scaleUi(76), scaleUi(30));
    card.add(icon);

    const skillIconTexture = getLoadedSkillIconTextureKey(this.scene, skill.iconResourceId);
    if (skillIconTexture) {
      const iconImage = this.scene.add.image(x, y - CARD_H / 2 + scaleUi(76), skillIconTexture)
        .setOrigin(0.5);
      fitImageInBox(iconImage, scaleUi(46), scaleUi(46));
      card.add(iconImage);
    } else {
      const iconMark = this.getSkillIconMark(skill);
      const iconText = this.scene.add.text(x, y - CARD_H / 2 + scaleUi(76), iconMark, {
        fontSize: fs(22), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5);
      card.add(iconText);
    }

    // 技能名
    const nameText = this.scene.add.text(x, y - CARD_H / 2 + scaleUi(116), skill.name, {
      fontSize: fs(22), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5);
    card.add(nameText);

    // 等级显示
    if (existing) {
      const currentLv = existing.level;
      const nextLv = currentLv + 1;
      const maxLv = skill.maxLevel > 0 ? skill.maxLevel : '∞';
      const lvText = this.scene.add.text(x, y - CARD_H / 2 + scaleUi(148), `Lv.${currentLv} → Lv.${nextLv} / ${maxLv}`, {
        fontSize: fs(15), color: '#ffaa00', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5);
      card.add(lvText);
    } else {
      const maxLv = skill.maxLevel > 0 ? skill.maxLevel : '∞';
      const lvText = this.scene.add.text(x, y - CARD_H / 2 + scaleUi(148), `NEW! (Max: ${maxLv})`, {
        fontSize: fs(15), color: '#44ff44', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5);
      card.add(lvText);
    }

    // 描述
    const desc = this.scene.add.text(x, y - CARD_H / 2 + scaleUi(186), wrapSkillCardDescription(skill.description), {
      fontSize: bodyFs(14), color: '#d2d7e0', fontFamily: 'Arial',
      wordWrap: { width: CARD_W - scaleUi(28) }, align: 'center', lineSpacing: scaleUi(4),
    }).setOrigin(0.5, 0);
    card.add(desc);

    // 效果数值：显示当前 -> 下一等级
    const effectLines = buildSkillEffectLines(skill, existing);
    const effectText = this.scene.add.text(x, y + CARD_H / 2 - scaleUi(72), effectLines.join('\n'), {
      fontSize: bodyFs(15), color: '#ffdd88', fontFamily: 'Arial', fontStyle: 'bold', align: 'center', lineSpacing: scaleUi(4),
    }).setOrigin(0.5);
    card.add(effectText);

    // 点击热区
    const hitZone = this.scene.add.rectangle(x, y, CARD_W, CARD_H, 0xffffff, 0.001)
      .setDepth(10003)
      .setScrollFactor(0)
      .setInteractive({ useHandCursor: true });
    card.add(hitZone);

    // hover效果
    hitZone.on('pointerover', () => {
      bg.clear();
      bg.fillStyle(0x2a2a4e, 0.95);
      bg.fillRoundedRect(x - CARD_W / 2, y - CARD_H / 2, CARD_W, CARD_H, 14);
      bg.lineStyle(3, 0xffdd00, 1);
      bg.strokeRoundedRect(x - CARD_W / 2, y - CARD_H / 2, CARD_W, CARD_H, 14);
    });

    hitZone.on('pointerout', () => {
      bg.clear();
      bg.fillStyle(0x1a1a2e, 0.95);
      bg.fillRoundedRect(x - CARD_W / 2, y - CARD_H / 2, CARD_W, CARD_H, 14);
      bg.lineStyle(2, typeColor, 1);
      bg.strokeRoundedRect(x - CARD_W / 2, y - CARD_H / 2, CARD_W, CARD_H, 14);
    });

    hitZone.on('pointerdown', () => {
      this.onPick(skill.id);
      this.hide();
    });

    this.root.add(card);
  }

  hide(): void {
    this.scene.input.setTopOnly(true);
    this.blocker?.destroy();
    if (this.root) {
      this.root.destroy(true);
    }
  }

  isVisible(): boolean {
    return !!this.root && this.root.visible;
  }

  private getSkillIconMark(skill: SkillRow): string {
    if (skill.effectType === 'damage') return '!';
    if (skill.effectType === 'heal') return '+';
    if (skill.effectType === 'buff') return '^';
    return '*';
  }

}

export function buildSkillEffectLines(skill: SkillRow, existing?: AcquiredSkill): string[] {
  const isRageSkill = skill.triggerType === 'manual_rage' || skill.poolType === 'rage';
  const currentLevel = existing ? existing.level : 0;
  const nextLevel = existing ? existing.level + 1 : 1;
  const currentVal = currentLevel > 0
    ? skill.effectValue + skill.effectScaling * (currentLevel - 1)
    : 0;
  const nextVal = skill.effectValue + skill.effectScaling * (nextLevel - 1);

  const lines: string[] = [];
  const abnormalLabel = getSkillAbnormalLabel(skill);

  const formatValue = (val: number): string => {
    if (skill.triggerType === 'weapon_attack' || skill.poolType === 'weapon') {
      return `${val.toFixed(2)}x`;
    }
    if (skill.effectType === 'buff' || skill.effectType === 'heal' && skill.id === 'skill_blood_instinct') {
      return `${Math.round(val * 100)}%`;
    }
    return `${Math.round(val)}`;
  };

  if (existing) {
    lines.push(`效果: ${formatValue(currentVal)} -> ${formatValue(nextVal)}`);
  } else {
    lines.push(`效果: ${formatValue(nextVal)}`);
  }

  if (skill.cooldown > 0) {
    lines.push(`CD: ${skill.cooldown}s`);
  }
  if (skill.radius > 0) {
    lines.push(`范围: ${skill.radius}px`);
  }
  if (skill.duration > 0) {
    lines.push(`持续: ${skill.duration}s`);
  }
  if (!isRageSkill && skill.upgradeSummary) {
    lines.push(`成长: ${skill.upgradeSummary}`);
  }
  if (skill.maxUpgradeSummary) {
    const prefix = isRageSkill
      ? '终结段'
      : existing && existing.level + 1 >= skill.maxLevel ? '满级质变: 本次生效' : '满级质变';
    lines.push(`${prefix}: ${skill.maxUpgradeSummary}`);
  }
  if (skill.abnormalType && skill.abnormalTriggerRate > 0) {
    const abnormalRateLabel = skill.abnormalTriggerRate >= 1
      ? '必定'
      : `${Math.round(skill.abnormalTriggerRate * 100)}%`;
    const shakeLabel = skill.abnormalShakeDuration > 0 ? ' · 命中震屏' : '';
    lines.push(`异常: ${abnormalLabel} ${abnormalRateLabel}${shakeLabel}`);
  }
  if (!skill.targetingMode && skill.effectType === 'damage' && skill.radius > 0) {
    lines.push('施放: 以自身为中心');
  } else if (skill.targetingMode === 'type1') {
    lines.push('施放: 自动锁定最近敌人');
  } else if (skill.targetingMode === 'type2') {
    lines.push(skill.id === 'skill_shadow_dash' ? '施放: 向前冲刺并扫过路径' : '施放: 按当前面朝方向扇形命中');
  }

  return lines;
}

function getSkillAbnormalLabel(skill: Pick<SkillRow, 'abnormalType' | 'abnormalTriggerRate'>): string {
  if (!skill.abnormalType || skill.abnormalTriggerRate <= 0) {
    return '';
  }
  return ABNORMAL_LABELS[skill.abnormalType] || skill.abnormalType;
}

function wrapSkillCardDescription(description: string): string {
  const logicalLines = description.split(/\r?\n/);
  const wrappedLines: string[] = [];

  for (const logicalLine of logicalLines) {
    if (!logicalLine) {
      wrappedLines.push('');
      continue;
    }

    let currentLine = '';
    let currentUnits = 0;

    for (const char of logicalLine) {
      const charUnits = /[\u0000-\u00ff]/.test(char) ? 1 : 2;
      if (currentLine && currentUnits + charUnits > SKILL_DESC_MAX_UNITS_PER_LINE) {
        wrappedLines.push(currentLine);
        currentLine = char;
        currentUnits = charUnits;
      } else {
        currentLine += char;
        currentUnits += charUnits;
      }
    }

    if (currentLine) {
      wrappedLines.push(currentLine);
    }
  }

  if (wrappedLines.length <= SKILL_DESC_MAX_LINES) {
    return wrappedLines.join('\n');
  }

  const clippedLines = wrappedLines.slice(0, SKILL_DESC_MAX_LINES);
  const lastLine = clippedLines[SKILL_DESC_MAX_LINES - 1];
  clippedLines[SKILL_DESC_MAX_LINES - 1] = `${lastLine.slice(0, Math.max(0, lastLine.length - 1))}…`;
  return clippedLines.join('\n');
}
