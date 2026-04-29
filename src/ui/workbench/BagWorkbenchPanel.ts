import { Scene, GameObjects } from 'phaser';
import { GAME_WIDTH, scaleUi, scaleX, scaleY, uiBodyFontPx, uiFontPx } from '../../core/config';
import { EquipmentWorkbenchTab, type EquipmentWorkbenchTabOptions } from './EquipmentWorkbenchTab';
import { HeroWorkbenchTab, type HeroWorkbenchTabOptions } from './HeroWorkbenchTab';
import { WeaponWorkbenchTab, type WeaponWorkbenchTabOptions } from './WeaponWorkbenchTab';

export type BagWorkbenchTabId = 'equipment' | 'weapon' | 'hero';

export interface BagWorkbenchPanelOptions {
  resourceText: string;
  activeTabId: BagWorkbenchTabId;
  heroTab: HeroWorkbenchTabOptions;
  weaponTab: WeaponWorkbenchTabOptions;
  equipmentTab: EquipmentWorkbenchTabOptions;
  onSelectTab: (tabId: BagWorkbenchTabId) => void;
}

export class BagWorkbenchPanel {
  private readonly root: GameObjects.Container;
  private readonly heroTab: HeroWorkbenchTab;
  private readonly weaponTab: WeaponWorkbenchTab;
  private readonly equipmentTab: EquipmentWorkbenchTab;

  constructor(private readonly scene: Scene) {
    this.root = scene.add.container(0, 0).setDepth(690).setVisible(false);
    this.heroTab = new HeroWorkbenchTab(scene);
    this.weaponTab = new WeaponWorkbenchTab(scene);
    this.equipmentTab = new EquipmentWorkbenchTab(scene);
  }

  show(options: BagWorkbenchPanelOptions): void {
    const fs = uiFontPx;
    const bodyFs = uiBodyFontPx;
    const workbenchBottom = scaleY(1168);
    const tabBarHeight = scaleY(112);
    const headerHeight = scaleY(108);
    const contentTop = scaleY(126);
    const tabBarTop = workbenchBottom - tabBarHeight;

    this.root.removeAll(true);
    this.root.setVisible(true);

    const bg = this.scene.add.rectangle(GAME_WIDTH / 2, workbenchBottom / 2, GAME_WIDTH, workbenchBottom, 0x0a1019, 0.88)
      .setInteractive();
    this.root.add(bg);

    const header = this.scene.add.rectangle(GAME_WIDTH / 2, headerHeight / 2 + scaleY(10), GAME_WIDTH - scaleX(20), headerHeight, 0x101a2a, 0.96)
      .setStrokeStyle(scaleUi(2), 0x3e5578, 0.86);
    this.root.add(header);
    this.root.add(this.scene.add.text(scaleX(30), scaleY(62), '背包', {
      fontSize: fs(28), color: '#f6f8fd', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0, 0.5));
    this.root.add(this.scene.add.text(GAME_WIDTH - scaleX(30), scaleY(62), options.resourceText, {
      fontSize: bodyFs(12), color: '#d6e0f1', fontFamily: 'Arial', align: 'right',
    }).setOrigin(1, 0.5));

    const contentBounds = {
      left: scaleX(24),
      top: contentTop,
      width: GAME_WIDTH - scaleX(48),
      height: tabBarTop - contentTop - scaleY(20),
    };

    switch (options.activeTabId) {
      case 'hero':
        this.heroTab.render(this.root, contentBounds, options.heroTab);
        break;
      case 'weapon':
        this.weaponTab.render(this.root, contentBounds, options.weaponTab);
        break;
      case 'equipment':
      default:
        this.equipmentTab.render(this.root, contentBounds, options.equipmentTab);
        break;
    }

    const tabBg = this.scene.add.rectangle(GAME_WIDTH / 2, tabBarTop + tabBarHeight / 2, GAME_WIDTH, tabBarHeight, 0x1a1820, 0.98)
      .setStrokeStyle(scaleUi(2), 0x473f4d, 0.92);
    this.root.add(tabBg);

    const tabs: Array<{ id: BagWorkbenchTabId; label: string }> = [
      { id: 'equipment', label: '装备' },
      { id: 'weapon', label: '武器' },
      { id: 'hero', label: '英雄' },
    ];
    tabs.forEach((tab, index) => {
      const width = GAME_WIDTH / 3;
      const centerX = width * index + width / 2;
      const selected = tab.id === options.activeTabId;
      const button = this.scene.add.rectangle(centerX, tabBarTop + tabBarHeight / 2, width - scaleX(10), tabBarHeight - scaleY(16), selected ? 0x6a5138 : 0x2a2730, 0.96)
        .setStrokeStyle(scaleUi(2), selected ? 0xc79a64 : 0x584f5d, 0.92)
        .setInteractive({ useHandCursor: true });
      button.on('pointerdown', () => options.onSelectTab(tab.id));
      this.root.add(button);
      this.root.add(this.scene.add.text(centerX, tabBarTop + tabBarHeight / 2, tab.label, {
        fontSize: fs(23), color: selected ? '#fff1d4' : '#cdd6e4', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5));
    });
  }

  hide(): void {
    this.root.setVisible(false);
    this.root.removeAll(true);
  }

  destroy(): void {
    this.hide();
    this.root.destroy();
  }
}