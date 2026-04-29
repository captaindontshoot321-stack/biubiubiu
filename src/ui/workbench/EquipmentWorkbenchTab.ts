import { Scene, GameObjects } from 'phaser';
import { scaleUi, scaleX, scaleY, uiBodyFontPx, uiFontPx } from '../../core/config';
import { fitImageInBox, getLoadedCharFrameTextureKey } from '../../utils/ab-resources';
import type { WorkbenchBounds } from './HeroWorkbenchTab';

export interface EquipmentWorkbenchSlotView {
  id: string;
  name: string;
  equippedName: string | null;
  gemSummary: string;
  equipped: boolean;
}

export interface EquipmentWorkbenchInventoryView {
  uid: number;
  label: string;
  slotName: string;
  mainStatText: string;
  subStatText: string;
  gemSummary: string;
  equipped: boolean;
  selected: boolean;
  slotId: string;
}

export interface EquipmentWorkbenchTabOptions {
  heroName: string;
  heroResourceId: string;
  powerText: string;
  weaponName: string;
  slots: EquipmentWorkbenchSlotView[];
  inventory: EquipmentWorkbenchInventoryView[];
  selectedItemUid: number | null;
  selectedItemTitle: string;
  selectedItemSlotText: string;
  selectedItemMainStat: string;
  selectedItemSubStat: string;
  selectedItemCompareText: string;
  selectedActionLabel: string;
  selectedActionEnabled: boolean;
  onOpenWeaponTab: () => void;
  onUnequipSlot: (slotId: string) => void;
  onSelectItem: (uid: number) => void;
  onEquipItem: (uid: number) => void;
  onAutoEquip: () => void;
}

export class EquipmentWorkbenchTab {
  constructor(private readonly scene: Scene) {}

  render(root: GameObjects.Container, bounds: WorkbenchBounds, options: EquipmentWorkbenchTabOptions): void {
    const fs = uiFontPx;
    const bodyFs = uiBodyFontPx;
    const headerHeight = scaleY(600);
    const filterHeight = scaleY(56);
    const listTop = bounds.top + headerHeight + filterHeight + scaleY(18);
    const centerX = bounds.left + bounds.width / 2;
    const titleFont = fs(30);
    const sectionTitleFont = fs(24);
    const primaryButtonFont = fs(24);
    const contentFont = bodyFs(22);
    const secondaryFont = fs(20);

    root.add(this.scene.add.rectangle(bounds.left + bounds.width / 2, bounds.top + headerHeight / 2, bounds.width, headerHeight, 0x142033, 0.98)
      .setStrokeStyle(scaleUi(2), 0x50698d, 0.92));
    root.add(this.scene.add.text(centerX, bounds.top + scaleY(26), `${options.heroName} · 装备工作台`, {
      fontSize: titleFont, color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5));
    root.add(this.scene.add.text(centerX, bounds.top + scaleY(82), options.powerText, {
      fontSize: contentFont, color: '#f0e2b0', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5));

    const heroTextureKey = getLoadedCharFrameTextureKey(this.scene, options.heroResourceId);
    if (heroTextureKey) {
      const heroImage = this.scene.add.image(centerX, bounds.top + scaleY(266), heroTextureKey).setOrigin(0.5, 0.65);
      fitImageInBox(heroImage, scaleX(200), scaleY(296));
      root.add(heroImage);
    } else {
      root.add(this.scene.add.text(centerX, bounds.top + scaleY(254), options.heroName.charAt(0), {
        fontSize: fs(56), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5));
    }

    root.add(this.scene.add.text(centerX, bounds.top + scaleY(514), options.weaponName, {
      fontSize: primaryButtonFont, color: '#d8e2f4', fontFamily: 'Arial', fontStyle: 'bold',
      backgroundColor: '#35506d', padding: { x: scaleX(18), y: scaleY(12) },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true }).on('pointerdown', options.onOpenWeaponTab));

    options.slots.forEach((slot, index) => {
      const x = bounds.left + scaleX(76);
      const y = bounds.top + scaleY(88) + index * scaleY(78);
      const slotCircle = this.scene.add.circle(x, y, scaleUi(34), slot.equipped ? 0x33213e : 0x221a32, 0.98)
        .setStrokeStyle(scaleUi(2), slot.equipped ? 0xc9a55f : 0x8a73bd, 0.92)
        .setInteractive({ useHandCursor: slot.equipped });
      if (slot.equipped) {
        slotCircle.on('pointerdown', () => options.onUnequipSlot(slot.id));
      }
      root.add(slotCircle);
      root.add(this.scene.add.text(x, y - scaleY(6), slot.name.charAt(0), {
        fontSize: secondaryFont, color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5));
      root.add(this.scene.add.text(x + scaleX(52), y - scaleY(12), slot.equippedName || '未装备', {
        fontSize: secondaryFont, color: '#e6edf9', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0, 0.5));
      root.add(this.scene.add.text(x + scaleX(52), y + scaleY(16), slot.gemSummary, {
        fontSize: secondaryFont, color: '#aebdd6', fontFamily: 'Arial',
      }).setOrigin(0, 0.5));
    });

    for (let index = 0; index < 5; index++) {
      const x = bounds.left + bounds.width - scaleX(88);
      const y = bounds.top + scaleY(88) + index * scaleY(78);
      root.add(this.scene.add.circle(x, y, scaleUi(34), 0x111927, 0.98).setStrokeStyle(scaleUi(2), 0x445067, 0.82));
      root.add(this.scene.add.text(x, y, '锁', {
        fontSize: secondaryFont, color: '#8c95a3', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5));
    }

    const autoEquipButton = this.scene.add.text(bounds.left + bounds.width - scaleX(130), bounds.top + scaleY(510), '自动装备', {
      fontSize: primaryButtonFont, color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      backgroundColor: '#536a3f', padding: { x: scaleX(18), y: scaleY(10) },
    }).setOrigin(0.5).setAlpha(0.92).setInteractive({ useHandCursor: true });
    autoEquipButton.on('pointerdown', options.onAutoEquip);
    root.add(autoEquipButton);

    const previewPanelY = bounds.top + scaleY(590);
    root.add(this.scene.add.rectangle(centerX, previewPanelY, bounds.width - scaleX(292), scaleY(144), 0x111927, 0.98)
      .setStrokeStyle(scaleUi(2), 0x5a7090, 0.88));
    root.add(this.scene.add.text(bounds.left + scaleX(156), previewPanelY - scaleY(42), options.selectedItemTitle, {
      fontSize: contentFont, color: '#f2f5fb', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0, 0.5));
    root.add(this.scene.add.text(bounds.left + scaleX(156), previewPanelY, `${options.selectedItemSlotText} · ${options.selectedItemMainStat}`, {
      fontSize: secondaryFont, color: '#d7e2f3', fontFamily: 'Arial',
    }).setOrigin(0, 0.5));
    root.add(this.scene.add.text(bounds.left + scaleX(156), previewPanelY + scaleY(38), `${options.selectedItemSubStat} · ${options.selectedItemCompareText}`, {
      fontSize: secondaryFont, color: '#aebdd6', fontFamily: 'Arial',
      wordWrap: { width: bounds.width - scaleX(560) },
    }).setOrigin(0, 0.5));

    const equipButton = this.scene.add.text(bounds.left + bounds.width - scaleX(176), previewPanelY, options.selectedActionLabel, {
      fontSize: primaryButtonFont, color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      backgroundColor: options.selectedActionEnabled ? '#7a5832' : '#4b5563', padding: { x: scaleX(18), y: scaleY(12) },
    }).setOrigin(0.5).setAlpha(options.selectedActionEnabled ? 0.96 : 0.72);
    if (options.selectedActionEnabled && options.selectedItemUid !== null) {
      equipButton.setInteractive({ useHandCursor: true });
      equipButton.on('pointerdown', () => options.onEquipItem(options.selectedItemUid as number));
    }
    root.add(equipButton);

    const filterY = bounds.top + headerHeight + scaleY(8);
    [
      `库存 ${options.inventory.length} 件`,
      `已装备 ${options.slots.filter((slot) => slot.equipped).length}/${options.slots.length}`,
      options.selectedItemUid !== null ? '已选中候选' : '下方选择装备',
    ].forEach((label, index) => {
      const x = bounds.left + scaleX(88) + index * scaleX(190);
      const width = index === 2 ? scaleX(152) : scaleX(172);
      root.add(this.scene.add.rectangle(x, filterY + scaleY(14), width, scaleY(48), 0x334862, 0.96)
        .setOrigin(0, 0)
        .setStrokeStyle(scaleUi(2), index === 2 ? 0x6a83a8 : 0x4a5f79, 0.88));
      root.add(this.scene.add.text(x + width / 2, filterY + scaleY(38), label, {
        fontSize: secondaryFont, color: '#e4ecfa', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5));
    });

    const columns = 4;
    const cardWidth = scaleX(144);
    const cardHeight = scaleY(124);
    const gapX = scaleX(14);
    const gapY = scaleY(14);
    const startX = bounds.left + scaleX(24);
    if (options.inventory.length === 0) {
      root.add(this.scene.add.text(centerX, listTop + scaleY(86), '背包暂无可穿戴装备', {
        fontSize: secondaryFont, color: '#aebdd6', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5));
      return;
    }

    options.inventory.slice(0, 12).forEach((item, index) => {
      const col = index % columns;
      const row = Math.floor(index / columns);
      const x = startX + col * (cardWidth + gapX);
      const y = listTop + row * (cardHeight + gapY);
      root.add(this.scene.add.rectangle(x, y, cardWidth, cardHeight, item.selected ? 0x2e2335 : item.equipped ? 0x413620 : 0x1a2435, 0.98)
        .setOrigin(0, 0)
        .setStrokeStyle(scaleUi(2), item.selected ? 0xe1b978 : item.equipped ? 0xc9a55f : 0x51637c, 0.95));
      root.add(this.scene.add.text(x + scaleX(10), y + scaleY(10), item.slotName, {
        fontSize: secondaryFont, color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
        backgroundColor: '#3d536e', padding: { x: scaleX(8), y: scaleY(4) },
      }).setOrigin(0, 0));
      if (item.equipped) {
        root.add(this.scene.add.text(x + cardWidth - scaleX(10), y + scaleY(10), '已装', {
          fontSize: secondaryFont, color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
          backgroundColor: '#8d6b2d', padding: { x: scaleX(8), y: scaleY(4) },
        }).setOrigin(1, 0));
      }
      root.add(this.scene.add.rectangle(x + cardWidth / 2, y + scaleY(44), scaleX(60), scaleY(60), 0x0e1624, 0.98)
        .setStrokeStyle(scaleUi(2), 0x546c8d, 0.92));
      root.add(this.scene.add.text(x + cardWidth / 2, y + scaleY(44), item.label.charAt(0), {
        fontSize: sectionTitleFont, color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5));
      root.add(this.scene.add.text(x + cardWidth / 2, y + scaleY(92), item.mainStatText, {
        fontSize: secondaryFont, color: '#e9eff9', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5));
      root.add(this.scene.add.text(x + cardWidth / 2, y + scaleY(112), item.gemSummary, {
        fontSize: secondaryFont, color: '#c0cadd', fontFamily: 'Arial',
      }).setOrigin(0.5));
      const hit = this.scene.add.zone(x, y, cardWidth, cardHeight).setOrigin(0, 0).setInteractive({ useHandCursor: true });
      hit.on('pointerdown', () => options.onSelectItem(item.uid));
      root.add(hit);
    });
  }
}