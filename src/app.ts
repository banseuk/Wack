import Phaser from 'phaser';
import { BALANCE } from './data/balance';
import { GameWorld } from './game/core/GameWorld';
import { BattleScene } from './game/scenes/BattleScene';
import { SoundEngine } from './audio/SoundEngine';
import { createInterface } from './ui/GameInterface';
import './ui/styles.css';
import './ui/hud.css';
import './ui/controls.css';
import './ui/responsive.css';
import './ui/pixel-ui.css';
import './ui/pixel-party.css';

const app = document.querySelector<HTMLElement>('#app');
if (!app) throw new Error('Game root element was not found.');

const world = new GameWorld();
const sound = new SoundEngine();
createInterface(app, world, sound);

new Phaser.Game({
  type: Phaser.AUTO,
  width: BALANCE.fieldWidth,
  height: BALANCE.fieldHeight,
  parent: 'game-canvas',
  backgroundColor: '#182b42',
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [new BattleScene(world, sound)],
});
