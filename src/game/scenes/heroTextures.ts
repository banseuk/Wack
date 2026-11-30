import type Phaser from 'phaser';
import { ELEMENT_IDS, type Element } from '../../data/units';
import { archerImage } from './sprites/archerSprite';
import { mageImage } from './sprites/mageSprites';
import type { PixelImage } from './sprites/pixelGrid';

export const archerTexture = (drawn: boolean): string => (drawn ? 'archer-draw' : 'archer-idle');
export const mageTexture = (element: Element, casting: boolean): string =>
  `mage-${element}-${casting ? 'cast' : 'idle'}`;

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

/** Converts the pixel maps into canvas textures once, so each frame only positions images. */
export function registerHeroTextures(scene: Phaser.Scene): void {
  register(scene, archerTexture(false), archerImage(false));
  register(scene, archerTexture(true), archerImage(true));
  for (const element of ELEMENT_IDS) {
    register(scene, mageTexture(element, false), mageImage(element, false));
    register(scene, mageTexture(element, true), mageImage(element, true));
  }
}
