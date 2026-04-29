import { Scene, GameObjects } from 'phaser';
import { scaleUi, scaleX, scaleY, uiBodyFontPx, uiFontPx } from '../../core/config';
import { fitImageInBox, getLoadedCharFrameTextureKey, getLoadedSkillIconTextureKey } from '../../utils/ab-resources';

export interface WorkbenchBounds {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface HeroWorkbenchHeroView {
  id: string;
  name: string;
  job: string;
  quality: string;
  positioning: string;
  defense: number;
  hp: number;
  awakeningTitle: string;
  awakeningSummary: string;
  bondTitle: string;
  bondSummary: string;
  normalSkillName: string;
  normalSkillDesc: string;
  normalSkillIconResourceId?: string;
  rageSkillName: string;
  rageSkillDesc: string;
  rageSkillIconResourceId?: string;
  charResourceId: string;
  selected: boolean;
  isCurrent: boolean;
  locked: boolean;
  statusText: string;
}

export interface HeroWorkbenchTabOptions {
  heroes: HeroWorkbenchHeroView[];
  onSelectHero: (heroId: string) => void;
  onConfirmHero: (heroId: string) => void;
  onOpenWeaponTab: (heroId: string) => void;
  onOpenAwakening: (heroId: string) => void;
  onOpenBond: (heroId: string) => void;
  onShowSkillTip: (title: string, desc: string, jumpToWeapon?: boolean) => void;
}

const JOB_BADGES: Record<string, string> = {
  warrior: '战',
  mage: '法',
  ranger: '弓',
};

export class HeroWorkbenchTab {
  constructor(private readonly scene: Scene) {}

  render(root: GameObjects.Container, bounds: WorkbenchBounds, options: HeroWorkbenchTabOptions): void {
    const fs = uiFontPx;
    const bodyFs = uiBodyFontPx;
    const selectedHero = options.heroes.find((hero) => hero.selected) || options.heroes[0];
    if (!selectedHero) return;

    const headerHeight = scaleY(408);
    const filterHeight = scaleY(52);
    const listTop = bounds.top + headerHeight + filterHeight + scaleY(18);
    const leftPanelX = bounds.left + scaleX(24);
    const leftColumnWidth = Math.round(bounds.width * 0.4);
    const infoCardWidth = leftColumnWidth;
    const infoCardHeight = scaleY(116);
    const stageWidth = Math.round(bounds.width * 0.28);
    const stageHeight = scaleY(300);
    const stageX = bounds.left + bounds.width - scaleX(36) - stageWidth / 2;
    const stageTop = bounds.top + scaleY(30);

    const headerBg = this.scene.add.rectangle(
      bounds.left + bounds.width / 2,
      bounds.top + headerHeight / 2,
      bounds.width,
      headerHeight,
      0x142033,
      0.98,
    ).setStrokeStyle(scaleUi(2), 0x50698d, 0.92);
    root.add(headerBg);

    root.add(this.scene.add.text(leftPanelX, bounds.top + scaleY(22), selectedHero.name, {
      fontSize: fs(36), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }));
    root.add(this.scene.add.text(leftPanelX, bounds.top + scaleY(72), `${selectedHero.job} / ${selectedHero.quality} / ${selectedHero.positioning}`, {
      fontSize: bodyFs(17), color: '#b7c7de', fontFamily: 'Arial',
    }));
    root.add(this.scene.add.text(leftPanelX, bounds.top + scaleY(122), `防御 ${selectedHero.defense}   HP ${selectedHero.hp}`, {
      fontSize: bodyFs(17), color: '#f0e2b0', fontFamily: 'Arial', fontStyle: 'bold',
    }));

    const awakeningCard = this.scene.add.rectangle(leftPanelX, bounds.top + scaleY(160), infoCardWidth, infoCardHeight, 0x1a2940, 0.94)
      .setOrigin(0, 0)
      .setStrokeStyle(scaleUi(2), 0x6c59cf, 0.9)
      .setInteractive({ useHandCursor: true });
    awakeningCard.on('pointerdown', () => options.onOpenAwakening(selectedHero.id));
    root.add(awakeningCard);
    root.add(this.scene.add.text(leftPanelX + scaleX(18), bounds.top + scaleY(178), '觉醒方向', {
      fontSize: fs(20), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }));
    root.add(this.scene.add.text(leftPanelX + scaleX(18), bounds.top + scaleY(220), selectedHero.awakeningTitle, {
      fontSize: bodyFs(16), color: '#e6ecff', fontFamily: 'Arial', fontStyle: 'bold',
    }));
    root.add(this.scene.add.text(leftPanelX + scaleX(18), bounds.top + scaleY(254), selectedHero.awakeningSummary, {
      fontSize: bodyFs(12), color: '#c1cfea', fontFamily: 'Arial', lineSpacing: scaleY(2), wordWrap: { width: infoCardWidth - scaleX(40) },
    }));

    const bondCard = this.scene.add.rectangle(leftPanelX, bounds.top + scaleY(286), infoCardWidth, infoCardHeight, 0x1a2940, 0.94)
      .setOrigin(0, 0)
      .setStrokeStyle(scaleUi(2), 0x4f8e78, 0.9)
      .setInteractive({ useHandCursor: true });
    bondCard.on('pointerdown', () => options.onOpenBond(selectedHero.id));
    root.add(bondCard);
    root.add(this.scene.add.text(leftPanelX + scaleX(18), bounds.top + scaleY(304), '羁绊信息', {
      fontSize: fs(20), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }));
    root.add(this.scene.add.text(leftPanelX + scaleX(18), bounds.top + scaleY(346), selectedHero.bondTitle, {
      fontSize: bodyFs(16), color: '#e6ecff', fontFamily: 'Arial', fontStyle: 'bold',
    }));
    root.add(this.scene.add.text(leftPanelX + scaleX(18), bounds.top + scaleY(380), selectedHero.bondSummary, {
      fontSize: bodyFs(12), color: '#c1cfea', fontFamily: 'Arial', lineSpacing: scaleY(2), wordWrap: { width: infoCardWidth - scaleX(40) },
    }));

    const stage = this.scene.add.rectangle(stageX, stageTop + stageHeight / 2, stageWidth, stageHeight, 0x101a29, 0.98)
      .setStrokeStyle(scaleUi(2), 0x6a83a8, 0.9);
    root.add(stage);
    const stageGlow = this.scene.add.ellipse(stageX, stageTop + stageHeight / 2, stageWidth * 0.74, stageHeight * 0.78, 0x4367b7, 0.16);
    root.add(stageGlow);

    const heroTextureKey = getLoadedCharFrameTextureKey(this.scene, selectedHero.charResourceId);
    if (heroTextureKey) {
      const heroImage = this.scene.add.image(stageX, stageTop + stageHeight * 0.58, heroTextureKey).setOrigin(0.5, 0.65);
      fitImageInBox(heroImage, stageWidth * 0.7, stageHeight * 0.68);
      root.add(heroImage);
    } else {
      const fallback = this.scene.add.text(stageX, stageTop + stageHeight * 0.46, selectedHero.name.charAt(0), {
        fontSize: fs(56), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5);
      root.add(fallback);
    }

    const primaryLabel = selectedHero.isCurrent ? '当前出战' : '设为出战';
    const stageActionButton = this.scene.add.text(stageX, stageTop + stageHeight - scaleY(24), primaryLabel, {
      fontSize: fs(19), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      backgroundColor: selectedHero.isCurrent ? '#665c49' : '#835734', padding: { x: scaleX(20), y: scaleY(10) },
    }).setOrigin(0.5).setAlpha(selectedHero.isCurrent ? 0.82 : 1);
    if (!selectedHero.isCurrent) {
      stageActionButton.setInteractive({ useHandCursor: true });
      stageActionButton.on('pointerdown', () => options.onConfirmHero(selectedHero.id));
    }
    root.add(stageActionButton);

    const skillIconY = stageTop + stageHeight + scaleY(16);
    const skillGap = scaleX(92);
    const skillIcons = [
      {
        short: '普',
        label: '普攻',
        title: selectedHero.normalSkillName,
        desc: selectedHero.normalSkillDesc,
        color: 0x456182,
        jump: true,
        resourceId: selectedHero.normalSkillIconResourceId,
      },
      {
        short: '怒',
        label: '怒气',
        title: selectedHero.rageSkillName,
        desc: selectedHero.rageSkillDesc,
        color: 0x8a5a3b,
        jump: false,
        resourceId: selectedHero.rageSkillIconResourceId,
      },
    ];
    skillIcons.forEach((skill, index) => {
      const iconX = stageX + (index === 0 ? -skillGap / 2 : skillGap / 2);
      const openSkillTip = () => options.onShowSkillTip(skill.title, skill.desc, skill.jump);
      const skillFrame = this.scene.add.rectangle(iconX, skillIconY, scaleX(64), scaleY(64), 0x162235, 0.98)
        .setStrokeStyle(scaleUi(2), skill.color, 0.95)
        .setInteractive({ useHandCursor: true });
      skillFrame.on('pointerdown', openSkillTip);
      root.add(skillFrame);

      const iconTextureKey = skill.resourceId ? getLoadedSkillIconTextureKey(this.scene, skill.resourceId) : null;
      if (iconTextureKey) {
        const skillImage = this.scene.add.image(iconX, skillIconY, iconTextureKey)
          .setOrigin(0.5)
          .setInteractive({ useHandCursor: true });
        fitImageInBox(skillImage, scaleX(42), scaleY(42));
        skillImage.on('pointerdown', openSkillTip);
        root.add(skillImage);
      } else {
        const fallback = this.scene.add.text(iconX, skillIconY, skill.short, {
          fontSize: fs(20), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });
        fallback.on('pointerdown', openSkillTip);
        root.add(fallback);
      }

      root.add(this.scene.add.text(iconX, skillIconY + scaleY(44), skill.label, {
        fontSize: fs(16), color: '#d9e6f7', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5, 0));
    });

    const filterY = bounds.top + headerHeight + scaleY(10);
    const filterItems = [
      { label: '英雄进阶', width: scaleX(148) },
      { label: '持有效果', width: scaleX(148) },
      { label: '全部 ▼', width: scaleX(112) },
    ];
    let currentX = bounds.left + scaleX(24);
    filterItems.forEach((item, index) => {
      const filter = this.scene.add.rectangle(currentX, filterY, item.width, scaleY(42), 0x334862, 0.96)
        .setOrigin(0, 0)
        .setStrokeStyle(scaleUi(2), index === 2 ? 0x6a83a8 : 0x4a5f79, 0.9);
      root.add(filter);
      root.add(this.scene.add.text(currentX + item.width / 2, filterY + scaleY(24), item.label, {
        fontSize: fs(12), color: '#e4ecfa', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5));
      currentX += item.width + scaleX(16);
    });

    const unlockedHeroes = options.heroes.filter((hero) => !hero.locked);
    const lockedHeroes = options.heroes.filter((hero) => hero.locked);
    const columns = 6;
    const cardWidth = scaleX(116);
    const cardHeight = scaleY(96);
    const gapX = scaleX(10);
    const gapY = scaleY(8);
    const startX = bounds.left + scaleX(18);

    unlockedHeroes.forEach((hero, index) => {
      const col = index % columns;
      const row = Math.floor(index / columns);
      const x = startX + col * (cardWidth + gapX);
      const y = listTop + row * (cardHeight + gapY);
      const bg = this.scene.add.rectangle(x, y, cardWidth, cardHeight, hero.selected ? 0x413620 : 0x1a2435, 0.98)
        .setOrigin(0, 0)
        .setStrokeStyle(scaleUi(2), hero.selected ? 0xc9a55f : 0x51637c, 0.95);
      root.add(bg);

      root.add(this.scene.add.text(x + scaleX(8), y + scaleY(8), JOB_BADGES[hero.job] || hero.job.charAt(0).toUpperCase(), {
        fontSize: fs(10), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
        backgroundColor: '#395274', padding: { x: scaleX(6), y: scaleY(3) },
      }).setOrigin(0, 0));

      if (hero.isCurrent) {
        root.add(this.scene.add.text(x + cardWidth - scaleX(8), y + scaleY(8), '当前', {
          fontSize: fs(9), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
          backgroundColor: '#8d6b2d', padding: { x: scaleX(6), y: scaleY(3) },
        }).setOrigin(1, 0));
      }

      const iconFrame = this.scene.add.rectangle(x + cardWidth / 2, y + scaleY(44), scaleX(60), scaleY(60), 0x0e1624, 0.98)
        .setStrokeStyle(scaleUi(2), hero.selected ? 0xe2c17a : 0x546c8d, 0.92);
      root.add(iconFrame);
      const heroIconKey = getLoadedCharFrameTextureKey(this.scene, hero.charResourceId);
      if (heroIconKey) {
        const icon = this.scene.add.image(x + cardWidth / 2, y + scaleY(44), heroIconKey).setOrigin(0.5);
        fitImageInBox(icon, scaleX(54), scaleY(54));
        root.add(icon);
      } else {
        root.add(this.scene.add.text(x + cardWidth / 2, y + scaleY(44), hero.name.charAt(0), {
          fontSize: fs(18), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
        }).setOrigin(0.5));
      }

      root.add(this.scene.add.text(x + cardWidth / 2, y + scaleY(82), hero.name, {
        fontSize: fs(13), color: '#edf2fc', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5));

      const hit = this.scene.add.zone(x, y, cardWidth, cardHeight).setOrigin(0, 0).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => options.onSelectHero(hero.id));
      root.add(hit);
    });

    if (lockedHeroes.length > 0) {
      root.add(this.scene.add.text(bounds.left + scaleX(20), bounds.top + bounds.height - scaleY(16), `未解锁英雄 ${lockedHeroes.length} 名`, {
        fontSize: fs(11), color: '#aab6c8', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0, 1));
    }
  }
}