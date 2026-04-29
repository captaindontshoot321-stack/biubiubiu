/**
 * 资源注册表查询层
 *
 * 用途：
 * - 对接 ABFileConfig 导表产物
 * - 统一提供 Skill / Item / Char 等“易变资源”的路径查询
 * - 让系统配置只引用资源 id，而不直接写死路径
 */

import { AB_FILE_CONFIG_SKILL_DATA } from './tables/ab-file-config-skill-data';
import { AB_FILE_CONFIG_ITEM_DATA } from './tables/ab-file-config-item-data';
import { AB_FILE_CONFIG_CHAR_DATA } from './tables/ab-file-config-char-data';

export type ResourceCategory = 'skillIcon' | 'itemIcon' | 'char';

export interface ResourceRef {
  id: string;
  name: string;
  path: string;
}

function mapRowsToRefs<T extends ResourceRef>(rows: Record<string, T>): ResourceRef[] {
  return Object.values(rows).map((row) => ({
    id: row.id,
    name: row.name,
    path: row.path,
  }));
}

export function getSkillIconResource(id: string): ResourceRef | null {
  const row = AB_FILE_CONFIG_SKILL_DATA[id];
  if (!row) return null;
  return { id: row.id, name: row.name, path: row.path };
}

export function getItemIconResource(id: string): ResourceRef | null {
  const row = AB_FILE_CONFIG_ITEM_DATA[id];
  if (!row) return null;
  return { id: row.id, name: row.name, path: row.path };
}

export function getCharResource(id: string): ResourceRef | null {
  const row = AB_FILE_CONFIG_CHAR_DATA[id];
  if (!row) return null;
  return { id: row.id, name: row.name, path: row.path };
}

export function getResource(category: ResourceCategory, id: string): ResourceRef | null {
  switch (category) {
    case 'skillIcon': return getSkillIconResource(id);
    case 'itemIcon': return getItemIconResource(id);
    case 'char': return getCharResource(id);
    default: return null;
  }
}

export function listResources(category: ResourceCategory): ResourceRef[] {
  switch (category) {
    case 'skillIcon':
      return mapRowsToRefs(AB_FILE_CONFIG_SKILL_DATA);
    case 'itemIcon':
      return mapRowsToRefs(AB_FILE_CONFIG_ITEM_DATA);
    case 'char':
      return mapRowsToRefs(AB_FILE_CONFIG_CHAR_DATA);
    default:
      return [];
  }
}
