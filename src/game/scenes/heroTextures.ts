import type Phaser from 'phaser';
import { ELEMENTS, ELEMENT_IDS, type Element } from '../../data/units';
import { archerImage } from './sprites/archerSprite';
import { elementalImage } from './sprites/elementalSprite';
import { mageImage } from './sprites/mageSprites';
import type { PixelImage } from './sprites/pixelGrid';

export const archerTexture = (drawn: boolean): string => (drawn ? 'archer-draw' : 'archer-idle');
export const mageTexture = (element: Element, casting: boolean): string =>
  `mage-${element}-${casting ? 'cast' : 'idle'}`;
export const ELEMENTAL_TEXTURE = 'mage-elemental';
export const GLOW_TEXTURE = 'soft-glow';
export const GENERATED_ARCHER_TEXTURE = 'generated-archer';
export const GENERATED_GUARDIAN_TEXTURE = 'generated-guardian';
export const GENERATED_ELEMENTAL_TEXTURE = 'generated-elemental';
export const generatedMageTexture = (element: Element): string => `generated-mage-${element}`;
export const mageShadowTexture = (element: Element): string => `mage-shadow-${element}`;

function register(scene: Phaser.Scene, key: string, image: PixelImage): void {
  if (scene.textures.exists(key)) return;
  const texture = scene.textures.createCanvas(key, image.width, image.height);
  if (!texture) return;
  texture.context.putImageData(
    new ImageData(new Uint8ClampedArray(image.data), image.width, image.height),
    0,
    0,
  );
  texture.refresh();
}

/** 매 프레임 반복하던 타원·원 도형을 한 번만 그려 텍스처로 만든다. */
function registerShapes(scene: Phaser.Scene): void {
  const g = scene.make.graphics({}, false);
  for (const element of ELEMENT_IDS) {
    const key = mageShadowTexture(element);
    if (scene.textures.exists(key)) continue;
    g.clear();
    g.fillStyle(0x132723, 0.4).fillEllipse(14, 4, 26, 6);
    g.lineStyle(1, ELEMENTS[element].color, 0.55).strokeEllipse(14, 4, 24, 6);
    g.generateTexture(key, 28, 8);
  }
  if (!scene.textures.exists(GLOW_TEXTURE)) {
    g.clear();
    g.fillStyle(0xffffff).fillCircle(10, 10, 10);
    g.generateTexture(GLOW_TEXTURE, 20, 20);
  }
  g.destroy();
}

/** Converts the pixel maps into canvas textures once, so each frame only positions images. */
export function registerHeroTextures(scene: Phaser.Scene): void {
  register(scene, archerTexture(false), archerImage(false));
  register(scene, archerTexture(true), archerImage(true));
  register(scene, ELEMENTAL_TEXTURE, elementalImage());
  registerShapes(scene);
  for (const element of ELEMENT_IDS) {
    register(scene, mageTexture(element, false), mageImage(element, false));
    register(scene, mageTexture(element, true), mageImage(element, true));
  }
}
