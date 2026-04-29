import { Physics, Math as PMath } from 'phaser';

export interface SweepSegment {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  radius: number;
}

export function getArcadeBodySweepSegment(body: Physics.Arcade.Body): SweepSegment {
  return {
    startX: body.prev.x + body.halfWidth,
    startY: body.prev.y + body.halfHeight,
    endX: body.x + body.halfWidth,
    endY: body.y + body.halfHeight,
    radius: Math.max(body.width, body.height) * 0.5,
  };
}

export function getSweepHitProgress(
  segment: SweepSegment,
  targetX: number,
  targetY: number,
  hitRadius: number,
): number | null {
  const pathDx = segment.endX - segment.startX;
  const pathDy = segment.endY - segment.startY;
  const pathLenSq = pathDx * pathDx + pathDy * pathDy;
  const radiusSq = hitRadius * hitRadius;

  if (pathLenSq <= 1) {
    const dx = targetX - segment.endX;
    const dy = targetY - segment.endY;
    return dx * dx + dy * dy <= radiusSq ? 0 : null;
  }

  const projection = ((targetX - segment.startX) * pathDx + (targetY - segment.startY) * pathDy) / pathLenSq;
  const progress = PMath.Clamp(projection, 0, 1);
  const closestX = segment.startX + pathDx * progress;
  const closestY = segment.startY + pathDy * progress;
  const dx = targetX - closestX;
  const dy = targetY - closestY;

  return dx * dx + dy * dy <= radiusSq ? progress : null;
}