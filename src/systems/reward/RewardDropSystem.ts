import { DROP_GROUP_DATA } from '../../data/tables/drop-group-data';
import { DROP_PACK_DATA, type DropPackRow } from '../../data/tables/drop-pack-data';
import type { EquipmentItem, EquipmentSystem } from '../equipment/EquipmentSystem';
import type { GemInstance, GemSystem } from '../gem/GemSystem';
import type { ItemGrantInput, ItemGrantResult, ItemSystem } from '../item/ItemSystem';

export interface RewardDropSummary {
  items: ItemGrantResult[];
  equipments: EquipmentItem[];
  gems: GemInstance[];
}

interface RewardDropDeps {
  itemSystem: ItemSystem;
  equipmentSystem: EquipmentSystem;
  gemSystem: GemSystem;
}

function randomInt(min: number, max: number): number {
  const from = Math.floor(min || 0);
  const to = Math.floor(max || 0);
  if (to <= from) return from;
  return from + Math.floor(Math.random() * (to - from + 1));
}

function pickWeighted<T>(entries: T[], weightOf: (entry: T) => number): T | null {
  if (entries.length === 0) return null;
  const total = entries.reduce((sum, entry) => sum + Math.max(1, weightOf(entry)), 0);
  let roll = Math.random() * total;
  for (const entry of entries) {
    roll -= Math.max(1, weightOf(entry));
    if (roll <= 0) return entry;
  }
  return entries[entries.length - 1] || null;
}

function hitProbability(entry: DropPackRow): boolean {
  const probability = Math.max(0, Math.min(1, entry.probability));
  return probability >= 1 || Math.random() <= probability;
}

function rollDropGroup(groupId: string, times: number): ItemGrantInput[] {
  const entries = Object.values(DROP_GROUP_DATA).filter((row) => row.groupId === groupId);
  const results: ItemGrantInput[] = [];

  for (let index = 0; index < Math.max(1, times); index++) {
    const picked = pickWeighted(entries, (entry) => entry.weight);
    if (!picked) continue;
    results.push({
      itemId: picked.itemId,
      amount: randomInt(picked.minCount, Math.max(picked.minCount, picked.maxCount)),
    });
  }

  return results;
}

export function rollConfiguredDropPack(packId: string, deps: RewardDropDeps, times: number = 1): RewardDropSummary {
  const entries = Object.values(DROP_PACK_DATA).filter((row) => row.packId === packId);
  if (entries.length === 0) {
    return { items: [], equipments: [], gems: [] };
  }

  const itemInputs: ItemGrantInput[] = [];
  const equipments: EquipmentItem[] = [];
  const gems: GemInstance[] = [];

  for (let packIndex = 0; packIndex < Math.max(1, times); packIndex++) {
    const usedTargetIds = new Set<string>();
    const rollType = entries[0]?.rollType || 'multi';
    const resolvingEntries = rollType === 'single'
      ? (() => {
          const candidates = entries.filter((entry) => hitProbability(entry));
          const picked = pickWeighted(candidates, (entry) => entry.weight);
          return picked ? [picked] : [];
        })()
      : entries.filter((entry) => hitProbability(entry));

    for (const entry of resolvingEntries) {
      if (entry.noRepeat && usedTargetIds.has(entry.targetId)) continue;
      usedTargetIds.add(entry.targetId);
      const count = randomInt(entry.minTimes, Math.max(entry.minTimes, entry.maxTimes));
      if (count <= 0) continue;

      switch (entry.targetType) {
        case 'item':
          itemInputs.push({ itemId: entry.targetId, amount: count });
          break;
        case 'group':
          itemInputs.push(...rollDropGroup(entry.targetId, count));
          break;
        case 'equipment': {
          const qualityId = entry.targetId && entry.targetId !== 'random' ? entry.targetId : undefined;
          for (let index = 0; index < count; index++) {
            const equipment = deps.equipmentSystem.generateEquipment(undefined, qualityId);
            if (deps.equipmentSystem.addToInventory(equipment)) {
              equipments.push(equipment);
            }
          }
          break;
        }
        case 'gem':
          for (let index = 0; index < count; index++) {
            const gem = deps.gemSystem.generateGem();
            if (gem) {
              gems.push(gem);
            }
          }
          break;
        default:
          break;
      }
    }
  }

  return {
    items: deps.itemSystem.grantItems(itemInputs),
    equipments,
    gems,
  };
}