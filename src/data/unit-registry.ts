import { getCharResource, type ResourceRef } from './resource-registry';
import { UNIT_DATA, type UnitRow } from './tables/unit-data';

export interface UnitDisplayMeta {
  config: UnitRow;
  portrait: ResourceRef | null;
  idle: ResourceRef | null;
  run: ResourceRef | null;
}

export function getUnitMeta(id: string): UnitRow | null {
  return UNIT_DATA[id] || null;
}

export function getUnitDisplayMeta(id: string): UnitDisplayMeta | null {
  const config = getUnitMeta(id);
  if (!config) return null;

  return {
    config,
    portrait: getCharResource(config.portraitResourceId),
    idle: getCharResource(config.charResourceId),
    run: config.runCharResourceId ? getCharResource(config.runCharResourceId) : null,
  };
}

export function listUnitsByType(unitType: string): UnitRow[] {
  return Object.values(UNIT_DATA).filter((row) => row.unitType === unitType);
}