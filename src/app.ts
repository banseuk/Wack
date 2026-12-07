import { connectProgressSave } from './game/state/progressSave';
import Phaser from 'phaser';
import { BALANCE } from './data/balance';
import { GameWorld } from './game/core/GameWorld';
import { BattleScene } from './game/scenes/BattleScene';
import { SoundEngine } from './audio/SoundEngine';
import { createInterface } from './ui/GameInterface';
import './ui/styles.css';
import './ui/battle-info.css';
import './ui/hud.css';
import './ui/controls.css';
import './ui/responsive.css';
import './ui/field-layout.css';
import './ui/icon-buttons.css';
import './ui/fortress-theme.css';
import './ui/fortress-actions.css';
import './ui/fortress-layout.css';
import './ui/fortress-responsive.css';
import './ui/action-overlays.css';
import './ui/mage-fusion.css';

const app = document.querySelector<HTMLElement>('#app');
if (!app) throw new Error('Game root element was not found.');

const world = new GameWorld();
connectProgressSave(world);
const sound = new SoundEngine();
createInterface(app, world, sound);
// e2e 전용: 브라우저 테스트에서 전투 상태를 구성할 수 있게 노출한다.
if (import.meta.env.MODE === 'e2e') Object.assign(window, { __world: world });

const game = new Phaser.Game({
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
game.events.on(Phaser.Core.Events.HIDDEN, () => game.loop.resume());
