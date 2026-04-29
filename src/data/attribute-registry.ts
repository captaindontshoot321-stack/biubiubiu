import { ATTRIBUTE_DATA, type AttributeRow } from './tables/attribute-data';

export function getAttributeMeta(id: string): AttributeRow | null {
  return ATTRIBUTE_DATA[id] || null;
}

export function listAttributesByOwner(ownerModule: string): AttributeRow[] {
  return Object.values(ATTRIBUTE_DATA).filter((row) => row.ownerModule === ownerModule);
}

export function formatAttributeValue(id: string, value: number): string {
  const meta = getAttributeMeta(id);
  if (!meta) return `${value}`;

  const factor = meta.isPercent ? 100 : 1;
  const fixed = Math.max(0, meta.precision || 0);
  const suffix = meta.displayUnit || '';
  return `${(value * factor).toFixed(fixed)}${suffix}`;
}