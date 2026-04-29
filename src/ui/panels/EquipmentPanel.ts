import { Scene, GameObjects } from 'phaser';
import { scaleUi, uiFontPx } from '../../core/config';
import type { EquipSlotRow } from '../../data/tables/equip-slot-data';
import type { EquipmentItem } from '../../systems/equipment/EquipmentSystem';
import type { GemInstance, GemSystem } from '../../systems/gem/GemSystem';
import { fitImageInBox, getLoadedItemIconTextureKey } from '../../utils/ab-resources';

interface EquipmentPanelOptions {
  slots: EquipSlotRow[];
  equipped: Record<string, EquipmentItem | null>;
  inventory: EquipmentItem[];
  gemSystem: GemSystem;
  onEquip: (uid: number) => void;
  onUnequip: (slotId: string) => void;
  onClose?: () => void;
}

export class EquipmentPanel {
  private scene: Scene;
  private root: GameObjects.Container;

  constructor(scene: Scene) {
    this.scene = scene;
    this.root = scene.add.container(0, 0).setDepth(500).setVisible(false);
  }

  show(options: EquipmentPanelOptions): void {
    const width = this.scene.scale.width;
    const height = this.scene.scale.height;
    const fs = uiFontPx;

    this.root.removeAll(true);
    this.root.setVisible(true);

    const bg = this.scene.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.76)
      .setInteractive();
    this.root.add(bg);

    const panel = this.scene.add.rectangle(width / 2, height / 2, width - scaleUi(70), height - scaleUi(160), 0x162033, 0.98)
      .setStrokeStyle(scaleUi(2), 0x5b7aa0, 0.95);
    this.root.add(panel);

    this.root.add(this.scene.add.text(width / 2, scaleUi(100), 'Equipment Bag', {
      fontSize: fs(26), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
    }).setOrigin(0.5));

    const close = this.scene.add.text(width - scaleUi(80), scaleUi(100), '[ Close ]', {
      fontSize: fs(16), color: '#ffffff', fontFamily: 'Arial',
      backgroundColor: '#7f2f2f', padding: { x: scaleUi(12), y: scaleUi(6) },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });
    close.on('pointerdown', () => {
      this.hide();
      options.onClose?.();
    });
    this.root.add(close);

    this.root.add(this.scene.add.text(scaleUi(90), scaleUi(145), 'Equipped', {
      fontSize: fs(18), color: '#ffdd88', fontFamily: 'Arial', fontStyle: 'bold',
    }));

    let y = scaleUi(180);
    for (const slot of options.slots) {
      const item = options.equipped[slot.id];
      const line = this.scene.add.text(90, y, item
        ? `${slot.name}: ${item.qualityName}${slot.name}  ${item.mainStatType}+${item.mainStatValue}`
        : `${slot.name}: (empty)`, {
        fontSize: fs(13), color: item ? '#ffffff' : '#8899aa', fontFamily: 'Arial',
      });
      this.root.add(line);

      if (item) {
        const btn = this.scene.add.text(width - scaleUi(185), y, 'Unequip', {
          fontSize: fs(12), color: '#ffffff', fontFamily: 'Arial',
          backgroundColor: '#556b2f', padding: { x: scaleUi(8), y: scaleUi(4) },
        }).setInteractive({ useHandCursor: true });
        btn.on('pointerdown', () => options.onUnequip(slot.id));
        this.root.add(btn);

        const socketedGems = item.gemSockets
          .map((socket) => socket.gemUid === null ? null : options.gemSystem.getGem(socket.gemUid))
          .filter(Boolean) as GemInstance[];
        if (socketedGems.length > 0) {
          this.renderGemRow(socketedGems, scaleUi(108), y + scaleUi(18), options.gemSystem);
          y += scaleUi(22);
        }
      }
      y += scaleUi(32);
    }

    const dividerY = y + scaleUi(8);
    this.root.add(this.scene.add.rectangle(width / 2, dividerY, width - scaleUi(120), scaleUi(2), 0x406080, 0.9));
    this.root.add(this.scene.add.text(scaleUi(90), dividerY + scaleUi(18), `Inventory (${options.inventory.length})`, {
      fontSize: fs(18), color: '#8fd3ff', fontFamily: 'Arial', fontStyle: 'bold',
    }));

    const maxShow = 10;
    const visibleItems = options.inventory.slice(0, maxShow);
    let itemY = dividerY + scaleUi(52);

    if (visibleItems.length === 0) {
      this.root.add(this.scene.add.text(scaleUi(90), itemY, 'Bag is empty', {
        fontSize: fs(14), color: '#8899aa', fontFamily: 'Arial',
      }));
      itemY += scaleUi(24);
    }

    if (visibleItems.length > 0) {
      for (const item of visibleItems) {
        const score = item.mainStatValue + item.subStats.reduce((sum, sub) => sum + (sub.isPercent ? sub.value * 100 : sub.value), 0);
        const text = this.scene.add.text(90, itemY,
          `${item.qualityName}${this.slotName(item.slotId)}  ${item.mainStatType}+${item.mainStatValue}  Score:${Math.round(score)}`,
          {
            fontSize: fs(13), color: '#ffffff', fontFamily: 'Arial',
          },
        );
        this.root.add(text);

        const equipBtn = this.scene.add.text(width - scaleUi(185), itemY, 'Equip', {
          fontSize: fs(12), color: '#ffffff', fontFamily: 'Arial',
          backgroundColor: '#2d5b84', padding: { x: scaleUi(10), y: scaleUi(4) },
        }).setInteractive({ useHandCursor: true });
        equipBtn.on('pointerdown', () => options.onEquip(item.uid));
        this.root.add(equipBtn);

        itemY += scaleUi(30);
      }

      if (options.inventory.length > maxShow) {
        this.root.add(this.scene.add.text(scaleUi(90), itemY + scaleUi(8), `... ${options.inventory.length - maxShow} more item(s)`, {
          fontSize: fs(12), color: '#90a0b0', fontFamily: 'Arial',
        }));
        itemY += scaleUi(28);
      }
    }

  }

  hide(): void {
    this.root.setVisible(false);
    this.root.removeAll(true);
  }

  destroy(): void {
    this.hide();
    this.root.destroy();
  }

  private slotName(slotId: string): string {
    const names: Record<string, string> = {
      slot_helmet: '头盔',
      slot_chest: '胸甲',
      slot_pants: '护腿',
      slot_boots: '鞋子',
      slot_accessory: '饰品',
    };
    return names[slotId] || slotId;
  }

  private renderGemRow(gems: GemInstance[], x: number, y: number, gemSystem: GemSystem): void {
    const fs = uiFontPx;
    gems.slice(0, 3).forEach((gem, index) => {
      const iconX = x + index * scaleUi(24);
      const resourceId = gemSystem.getGemIconResourceId(gem.varietyId);
      const iconKey = resourceId ? getLoadedItemIconTextureKey(this.scene, resourceId) : null;
      if (iconKey) {
        const icon = this.scene.add.image(iconX, y, iconKey).setOrigin(0.5);
        fitImageInBox(icon, scaleUi(16), scaleUi(16));
        this.root.add(icon);
        return;
      }

      const fallback = this.scene.add.text(iconX, y, '◈', {
        fontSize: fs(12), color: '#ffffff', fontFamily: 'Arial', fontStyle: 'bold',
      }).setOrigin(0.5);
      this.root.add(fallback);
    });
  }

}
