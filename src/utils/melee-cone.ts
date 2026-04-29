import { Math as PMath } from 'phaser';

export interface MeleeConeGeometry {
  centerX: number;
  centerY: number;
  facingX: number;
  facingY: number;
  radius: number;
  halfAngleRad: number;
}

export function createMeleeConeGeometry(
  centerX: number,
  centerY: number,
  facingX: number,
  facingY: number,
  radius: number,
  arcDegrees: number,
): MeleeConeGeometry {
  const length = Math.sqrt(facingX * facingX + facingY * facingY) || 1;
  return {
    centerX,
    centerY,
    facingX: facingX / length,
    facingY: facingY / length,
    radius: Math.max(0, radius),
    halfAngleRad: PMath.DegToRad(Math.max(1, arcDegrees) * 0.5),
  };
}

export function isCircleIntersectingMeleeCone(
  cone: MeleeConeGeometry,
  targetX: number,
  targetY: number,
  targetRadius: number = 0,
): boolean {
  const dx = targetX - cone.centerX;
  const dy = targetY - cone.centerY;
  const dist = Math.sqrt(dx * dx + dy * dy);
  const effectiveRange = cone.radius + Math.max(6, targetRadius * 0.9);
  if (dist > effectiveRange) {
    return false;
  }

  if (dist <= Math.max(8, targetRadius * 0.7)) {
    return true;
  }

  const dirX = dx / dist;
  const dirY = dy / dist;
  const dot = PMath.Clamp(dirX * cone.facingX + dirY * cone.facingY, -1, 1);
  const angularPadding = Math.asin(PMath.Clamp(targetRadius / Math.max(dist, 1), 0, 0.98));
  return Math.acos(dot) <= cone.halfAngleRad + angularPadding;
}