import MenuScene from './scenes/MenuScene.js';
import GameScene from './scenes/GameScene.js';
import { GAME_CONFIG } from './config/gameConfig.js';

const config = {
  ...GAME_CONFIG,
  scene: [MenuScene, GameScene]
};

new Phaser.Game(config);
