import { Scene, GameObjects } from 'phaser';
import { scaleUi, scaleX, scaleY, uiBodyFontPx, uiFontPx } from '../../core/config';
import type { WorkbenchBounds } from './HeroWorkbenchTab';

export interface WeaponWorkbenchWeaponView {
  id: string;
  name: string;
  job: string;
  skillName: string;
  skillDesc: string;
  attack: string;
  bonus: string;
  refineSummary: string[];
  levelText: string;
  statusText: string;
  refineCostText: string;
  upgradeCostText: string;
  selected: boolean;
  isCurrent: boolean;
  compatible: boolean;
}

export interface WeaponWorkbenchTabOptions {
  weapons: WeaponWorkbenchWeaponView[];
  onSelectWeapon: (weaponId: string) => void;
  onConfirmWeapon: (weaponId: string) => void;
  onRefineWeapon: (weaponId: string) => void;
  onUpgradeWeapon: (weaponId: string) => void;
  onEnhanceWeapon: (weaponId: string) => void;
}

const JOB_BADGES: Record<string, string> = {
  warrior: '战',
  mage: '法',
  ranger: '弓',
};

export class WeaponWorkbenchTab {
  constructor(private readonly scene: Scene) {}

  render(root: GameObjects.Container, bounds: WorkbenchBounds, options: WeaponWorkbenchTabOptions): void {
    const fs = uiFontPx;
    const bodyFs = uiBodyFontPx;
    const selectedWeapon = options.weapons.find((weapon) => weapon.selected) || options.weapons[0];
    if (!selectedWeapon) return;

    const headerHeight = scaleY(520);
    const actionHeight = scaleY(76);
    const filterHeight = scaleY(56);
    const listTop = bounds.top + headerHeight + actionHeight + filterHeight + scaleY(18);
    const titleFont = fs(30);
    const sectionTitleFont = fs(24);
    const primaryButtonFont = fs(24);
    const contentFont = bodyFs(22);
    const secondaryFont = fs(20);

    root.add(this.scene.add.rectangle(bounds.left + bounds.width / 2, bounds.top + headerHeight / 2, bounds.width, headerHeight, 0x142033, 0.98)
      .setStrokeStyle(scaleUi(2), 0x50698d, 0.92));

    root.add(this.scene.add.text(bounds.left + scaleX(28), bounds.top + scaleY(28), selectedWeapon.name, {
      fontSize: titleFont, color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }));
    root.add(this.scene.add.text(bounds.left + scaleX(28), bounds.top + scaleY(84), `${selectedWeapon.job} / 当前职业匹配 ${selectedWeapon.compatible ? '是' : '否'}`, {
      fontSize: contentFont, color: '#c1cfe0', fontFamily: 'Arial',
    }));
    root.add(this.scene.add.text(bounds.left + scaleX(28), bounds.top + scaleY(136), selectedWeapon.attack, {
      fontSize: contentFont, color: '#f0e2b0', fontFamily: 'Arial', fontStyle: 'bold',
    }));
    root.add(this.scene.add.text(bounds.left + scaleX(28), bounds.top + scaleY(184), selectedWeapon.bonus, {
      fontSize: secondaryFont, color: '#f0e2b0', fontFamily: 'Arial', fontStyle: 'bold',
    }));
    root.add(this.scene.add.text(bounds.left + scaleX(28), bounds.top + scaleY(244), '词缀概览', {
      fontSize: sectionTitleFont, color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }));
    selectedWeapon.refineSummary.forEach((line, index) => {
      root.add(this.scene.add.text(bounds.left + scaleX(28), bounds.top + scaleY(286 + index * 42), line, {
        fontSize: secondaryFont, color: '#d3def0', fontFamily: 'Arial',
      }));
    });
    root.add(this.scene.add.text(bounds.left + scaleX(28), bounds.top + scaleY(430), `武器技能 · ${selectedWeapon.skillName}`, {
      fontSize: contentFont, color: '#e9efff', fontFamily: 'Arial', fontStyle: 'bold',
    }));
    root.add(this.scene.add.text(bounds.left + scaleX(28), bounds.top + scaleY(478), selectedWeapon.skillDesc, {
      fontSize: secondaryFont, color: '#bfcee3', fontFamily: 'Arial', wordWrap: { width: scaleX(420) },
    }));

    const stageX = bounds.left + bounds.width - scaleX(240);
    root.add(this.scene.add.rectangle(stageX, bounds.top + scaleY(250), scaleX(332), scaleY(408), 0x101a29, 0.98)
      .setStrokeStyle(scaleUi(2), 0x6a83a8, 0.9));
    root.add(this.scene.add.ellipse(stageX, bounds.top + scaleY(260), scaleX(232), scaleY(276), 0x4367b7, 0.16));
    root.add(this.scene.add.text(stageX, bounds.top + scaleY(236), selectedWeapon.name.charAt(0), {
      fontSize: fs(84), color: '#e8eef9', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5));
    root.add(this.scene.add.text(stageX, bounds.top + scaleY(402), selectedWeapon.levelText, {
      fontSize: secondaryFont, color: '#f0e2b0', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5));

    const actionY = bounds.top + headerHeight + scaleY(12);
    const primaryLabel = selectedWeapon.isCurrent ? '当前佩戴' : (selectedWeapon.compatible ? '佩戴武器' : '职业不符');
    const primaryButton = this.scene.add.text(stageX, actionY, primaryLabel, {
      fontSize: primaryButtonFont, color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      backgroundColor: selectedWeapon.isCurrent ? '#665c49' : selectedWeapon.compatible ? '#835734' : '#4b5563',
      padding: { x: scaleX(22), y: scaleY(10) },
    }).setOrigin(0.5).setAlpha(selectedWeapon.isCurrent || !selectedWeapon.compatible ? 0.72 : 1);
    if (!selectedWeapon.isCurrent && selectedWeapon.compatible) {
      primaryButton.setInteractive({ useHandCursor: true });
      primaryButton.on('pointerdown', () => options.onConfirmWeapon(selectedWeapon.id));
    }
    root.add(primaryButton);

    [
      { label: '洗炼', onClick: () => options.onRefineWeapon(selectedWeapon.id) },
      { label: '强化', onClick: () => options.onEnhanceWeapon(selectedWeapon.id) },
      { label: '升星', onClick: () => options.onUpgradeWeapon(selectedWeapon.id) },
    ].forEach((action, index) => {
      const button = this.scene.add.text(bounds.left + scaleX(138 + index * 206), actionY, action.label, {
        fontSize: primaryButtonFont, color: '#d7e3f7', fontFamily: 'Arial', fontStyle: 'bold',
        backgroundColor: '#31465f', padding: { x: scaleX(22), y: scaleY(10) },
      }).setOrigin(0.5).setAlpha(0.92).setInteractive({ useHandCursor: true });
      button.on('pointerdown', action.onClick);
      root.add(button);
    });

    const filterY = bounds.top + headerHeight + actionHeight + scaleY(10);
    const infoWidths = [scaleX(236), scaleX(236), scaleX(260)];
    [selectedWeapon.statusText, selectedWeapon.refineCostText, selectedWeapon.upgradeCostText].forEach((label, index) => {
      const width = infoWidths[index] || scaleX(250);
      const x = bounds.left + scaleX(24) + index * scaleX(248);
      root.add(this.scene.add.rectangle(x, filterY + scaleY(10), width, scaleY(52), 0x334862, 0.96)
        .setOrigin(0, 0)
        .setStrokeStyle(scaleUi(2), index === 2 ? 0x6a83a8 : 0x4a5f79, 0.88));
      root.add(this.scene.add.text(x + scaleX(12), filterY + scaleY(24), label, {
        fontSize: secondaryFont, color: '#e4ecfa', fontFamily: 'Arial', fontStyle: 'bold',
        wordWrap: { width: width - scaleX(24) },
      }).setOrigin(0, 0));
    });

    const columns = 4;
    const cardWidth = scaleX(150);
    const cardHeight = scaleY(140);
    const gapX = scaleX(14);
    const gapY = scaleY(14);
    const startX = bounds.left + scaleX(24);

    options.weapons.forEach((weapon, index) => {
      const col = index % columns;
      const row = Math.floor(index / columns);
      const x = startX + col * (cardWidth + gapX);
      const y = listTop + row * (cardHeight + gapY);
      root.add(this.scene.add.rectangle(x, y, cardWidth, cardHeight, weapon.selected ? 0x413620 : 0x1a2435, 0.98)
        .setOrigin(0, 0)
        .setStrokeStyle(scaleUi(2), weapon.selected ? 0xc9a55f : weapon.compatible ? 0x51637c : 0x4b5563, 0.95));
      root.add(this.scene.add.text(x + scaleX(12), y + scaleY(12), JOB_BADGES[weapon.job] || weapon.job.charAt(0), {
        fontSize: secondaryFont, color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
        backgroundColor: '#395274', padding: { x: scaleX(8), y: scaleY(4) },
      }).setOrigin(0, 0));
      if (weapon.isCurrent) {
        root.add(this.scene.add.text(x + cardWidth - scaleX(12), y + scaleY(12), '当前', {
          fontSize: secondaryFont, color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
          backgroundColor: '#8d6b2d', padding: { x: scaleX(8), y: scaleY(4) },
        }).setOrigin(1, 0));
      }
      root.add(this.scene.add.rectangle(x + cardWidth / 2, y + scaleY(58), scaleX(76), scaleY(76), 0x0e1624, 0.98)
        .setStrokeStyle(scaleUi(2), weapon.selected ? 0xe2c17a : 0x546c8d, 0.92));
      root.add(this.scene.add.text(x + cardWidth / 2, y + scaleY(58), weapon.name.charAt(0), {
        fontSize: sectionTitleFont, color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5));
      root.add(this.scene.add.text(x + cardWidth / 2, y + scaleY(108), weapon.name, {
        fontSize: secondaryFont, color: '#edf2fc', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5));
      root.add(this.scene.add.text(x + cardWidth / 2, y + scaleY(126), weapon.levelText, {
        fontSize: secondaryFont, color: '#e6edf9', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5));
      const hit = this.scene.add.zone(x, y, cardWidth, cardHeight).setOrigin(0, 0).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => options.onSelectWeapon(weapon.id));
      root.add(hit);
    });
  }
}