import type { GameObjects, Scene } from 'phaser';
import {
  getCharResource,
  getItemIconResource,
  getSkillIconResource,
  listResources,
} from '../data/resource-registry';

const SKILL_ICON_TEXTURE_PREFIX = 'ab-skill-icon:';
const ITEM_ICON_TEXTURE_PREFIX = 'ab-item-icon:';
const CHAR_TEXTURE_PREFIX = 'ab-char:';

function normalizeAssetPath(path: string): string {
  return path.startsWith('/') ? path.slice(1) : path;
}

function buildTextureKey(prefix: string, resourceId: string): string {
  return `${prefix}${resourceId}`;
}

function preloadCategory(scene: Scene, category: 'skillIcon' | 'itemIcon' | 'char'): void {
  const prefix = category === 'skillIcon'
    ? SKILL_ICON_TEXTURE_PREFIX
    : category === 'itemIcon'
      ? ITEM_ICON_TEXTURE_PREFIX
      : CHAR_TEXTURE_PREFIX;

  for (const resource of listResources(category)) {
    const textureKey = buildTextureKey(prefix, resource.id);
    if (scene.textures.exists(textureKey)) {
      continue;
    }
    scene.load.image(textureKey, normalizeAssetPath(resource.path));
  }
}

function resolveLoadedTextureKey(
  scene: Scene,
  resourceId: string,
  lookup: (id: string) => { id: string } | null,
  prefix: string,
): string | null {
  if (!resourceId) {
    return null;
  }

  const resource = lookup(resourceId);
  if (!resource) {
    return null;
  }

  const textureKey = buildTextureKey(prefix, resource.id);
  return scene.textures.exists(textureKey) ? textureKey : null;
}

export function preloadABResources(scene: Scene): void {
  preloadCategory(scene, 'skillIcon');
  preloadCategory(scene, 'itemIcon');
  preloadCategory(scene, 'char');
}

export function getLoadedSkillIconTextureKey(scene: Scene, resourceId: string): string | null {
  return resolveLoadedTextureKey(scene, resourceId, getSkillIconResource, SKILL_ICON_TEXTURE_PREFIX);
}

export function getLoadedItemIconTextureKey(scene: Scene, resourceId: string): string | null {
  return resolveLoadedTextureKey(scene, resourceId, getItemIconResource, ITEM_ICON_TEXTURE_PREFIX);
}

export function getLoadedCharTextureKey(scene: Scene, resourceId: string): string | null {
  return resolveLoadedTextureKey(scene, resourceId, getCharResource, CHAR_TEXTURE_PREFIX);
}

export interface LoadedCharVisualSet {
  idleTextureKey: string | null;
  runTextureKey: string | null;
  hitTextureKey: string | null;
  airborneTextureKey: string | null;
  proneTextureKey: string | null;
  recoverTextureKey: string | null;
}

export type CharVisualVariant = 'idle' | 'run' | 'hit' | 'airborne' | 'prone' | 'recover';

const CHAR_VARIANT_SUFFIXES: Record<Exclude<CharVisualVariant, 'idle'>, string[]> = {
  run: ['_run'],
  hit: ['_hit', '_hurt'],
  airborne: ['_airborne', '_float', '_air'],
  prone: ['_prone', '_down', '_knockdown'],
  recover: ['_recover', '_rise', '_stand'],
};

const CHAR_KNOWN_SUFFIXES = [
  '_run',
  '_hit',
  '_hurt',
  '_airborne',
  '_float',
  '_air',
  '_prone',
  '_down',
  '_knockdown',
  '_recover',
  '_rise',
  '_stand',
];

export function getLoadedCharVariantTextureKey(
  scene: Scene,
  baseResourceId: string,
  variant: Exclude<CharVisualVariant, 'idle'>,
): string | null {
  if (!baseResourceId) {
    return null;
  }

  if (variant === 'run') {
    return getLoadedCharFrameTextureKey(scene, baseResourceId);
  }

  const rootId = stripKnownCharActionSuffix(baseResourceId);
  for (const suffix of CHAR_VARIANT_SUFFIXES[variant]) {
    const textureKey = getLoadedCharFrameTextureKey(scene, `${rootId}${suffix}`);
    if (textureKey) {
      return textureKey;
    }
  }

  return null;
}

export function getLoadedCharVisualSet(
  scene: Scene,
  options: { idleResourceId: string; runResourceId?: string | null },
): LoadedCharVisualSet {
  const idleTextureKey = getLoadedCharFrameTextureKey(scene, options.idleResourceId);
  const runTextureKey = options.runResourceId
    ? getLoadedCharFrameTextureKey(scene, options.runResourceId)
    : getLoadedCharVariantTextureKey(scene, options.idleResourceId, 'run');

  return {
    idleTextureKey,
    runTextureKey: runTextureKey ?? idleTextureKey,
    hitTextureKey: getLoadedCharVariantTextureKey(scene, options.idleResourceId, 'hit'),
    airborneTextureKey: getLoadedCharVariantTextureKey(scene, options.idleResourceId, 'airborne'),
    proneTextureKey: getLoadedCharVariantTextureKey(scene, options.idleResourceId, 'prone'),
    recoverTextureKey: getLoadedCharVariantTextureKey(scene, options.idleResourceId, 'recover'),
  };
}

function stripKnownCharActionSuffix(resourceId: string): string {
  for (const suffix of CHAR_KNOWN_SUFFIXES) {
    if (resourceId.endsWith(suffix)) {
      return resourceId.slice(0, -suffix.length);
    }
  }
  return resourceId;
}

export function getStripFrameTextureKey(scene: Scene, textureKey: string, frameIndex: number): string {
  if (!scene.textures.exists(textureKey)) {
    return textureKey;
  }

  const texture = scene.textures.get(textureKey);
  const source = texture.getSourceImage() as CanvasImageSource & {
    width?: number;
    height?: number;
    videoWidth?: number;
    videoHeight?: number;
  };
  const sourceWidth = Number(source?.width ?? source?.videoWidth ?? 0);
  const sourceHeight = Number(source?.height ?? source?.videoHeight ?? 0);

  if (sourceWidth <= 0 || sourceHeight <= 0 || sourceWidth <= sourceHeight || sourceWidth % sourceHeight !== 0) {
    return textureKey;
  }

  const frameCount = sourceWidth / sourceHeight;
  const normalizedIndex = ((frameIndex % frameCount) + frameCount) % frameCount;
  const frameTextureKey = `${textureKey}::frame:${normalizedIndex}`;
  if (scene.textures.exists(frameTextureKey)) {
    return frameTextureKey;
  }

  const canvasTexture = scene.textures.createCanvas(frameTextureKey, sourceHeight, sourceHeight);
  if (!canvasTexture) {
    return textureKey;
  }
  const context = canvasTexture.context;
  if (!context) {
    scene.textures.remove(frameTextureKey);
    return textureKey;
  }

  const tempCanvas = document.createElement('canvas');
  tempCanvas.width = sourceHeight;
  tempCanvas.height = sourceHeight;
  const tempContext = tempCanvas.getContext('2d');
  if (!tempContext) {
    return textureKey;
  }

  tempContext.clearRect(0, 0, sourceHeight, sourceHeight);
  tempContext.drawImage(
    source,
    normalizedIndex * sourceHeight,
    0,
    sourceHeight,
    sourceHeight,
    0,
    0,
    sourceHeight,
    sourceHeight,
  );

  const pixels = tempContext.getImageData(0, 0, sourceHeight, sourceHeight).data;
  let minX = sourceHeight;
  let minY = sourceHeight;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < sourceHeight; y++) {
    for (let x = 0; x < sourceHeight; x++) {
      const alpha = pixels[(y * sourceHeight + x) * 4 + 3];
      if (alpha > 8) {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
    }
  }

  context.clearRect(0, 0, sourceHeight, sourceHeight);

  if (maxX >= minX && maxY >= minY) {
    const cropWidth = maxX - minX + 1;
    const cropHeight = maxY - minY + 1;
    const destX = Math.floor((sourceHeight - cropWidth) / 2);
    const destY = Math.max(0, sourceHeight - cropHeight);
    context.drawImage(
      tempCanvas,
      minX,
      minY,
      cropWidth,
      cropHeight,
      destX,
      destY,
      cropWidth,
      cropHeight,
    );
  } else {
    context.drawImage(tempCanvas, 0, 0);
  }

  canvasTexture.refresh();
  return frameTextureKey;
}

export function getLoadedCharFrameTextureKey(scene: Scene, resourceId: string, frameIndex: number = 0): string | null {
  const textureKey = getLoadedCharTextureKey(scene, resourceId);
  if (!textureKey) {
    return null;
  }

  return getStripFrameTextureKey(scene, textureKey, frameIndex);
}

export function fitImageInBox(image: GameObjects.Image, maxWidth: number, maxHeight: number): void {
  const source = image.texture.getSourceImage() as {
    width?: number;
    height?: number;
    videoWidth?: number;
    videoHeight?: number;
  };
  const sourceWidth = Number(source?.width ?? source?.videoWidth ?? maxWidth);
  const sourceHeight = Number(source?.height ?? source?.videoHeight ?? maxHeight);
  const logicalWidth = sourceWidth > sourceHeight && sourceWidth % sourceHeight === 0
    ? sourceHeight
    : sourceWidth;
  const logicalHeight = sourceHeight;
  const scale = Math.min(maxWidth / logicalWidth, maxHeight / logicalHeight);

  image.setDisplaySize(
    Math.max(1, logicalWidth * scale),
    Math.max(1, logicalHeight * scale),
  );
}

export interface StripFrameInfo {
  frameWidth: number;
  frameHeight: number;
  frameCount: number;
}

export function getStripFrameInfo(
  target: GameObjects.Image | Phaser.Physics.Arcade.Sprite,
): StripFrameInfo | null {
  const source = target.texture.getSourceImage() as {
    width?: number;
    height?: number;
    videoWidth?: number;
    videoHeight?: number;
  };
  const sourceWidth = Number(source?.width ?? source?.videoWidth ?? 0);
  const sourceHeight = Number(source?.height ?? source?.videoHeight ?? 0);

  if (sourceWidth <= 0 || sourceHeight <= 0) {
    return null;
  }

  if (sourceWidth > sourceHeight && sourceWidth % sourceHeight === 0) {
    return {
      frameWidth: sourceHeight,
      frameHeight: sourceHeight,
      frameCount: sourceWidth / sourceHeight,
    };
  }

  return null;
}

export function applyStripFrame(
  target: GameObjects.Image | Phaser.Physics.Arcade.Sprite,
  frameIndex: number,
): StripFrameInfo | null {
  const info = getStripFrameInfo(target);
  if (!info) {
    target.setCrop();
    return null;
  }

  const normalizedIndex = ((frameIndex % info.frameCount) + info.frameCount) % info.frameCount;
  target.setCrop(
    normalizedIndex * info.frameWidth,
    0,
    info.frameWidth,
    info.frameHeight,
  );
  return info;
}

export function cropImageToFirstFrameIfStrip(image: GameObjects.Image | Phaser.Physics.Arcade.Sprite): void {
  const frameTextureKey = getStripFrameTextureKey(image.scene, image.texture.key, 0);
  if (frameTextureKey !== image.texture.key) {
    image.setCrop();
    image.setTexture(frameTextureKey);
    return;
  }

  applyStripFrame(image, 0);
}