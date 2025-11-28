export const GAME_CONFIG = {
  type: Phaser.AUTO,
  width: 800,
  height: 600,
  backgroundColor: '#111111',
  parent: 'game-container',
  physics: {
    default: 'arcade',
    arcade: {
      debug: false
    }
  }
};

export const DEBUG_CONFIG = {
  enabled: false,  // Toggle with 'D' key in game
  showGrid: true,
  showStats: true,
  gridSize: 100,
  gridColor: 0x333333,
  gridAlpha: 0.3
};

export const WORLD_CONFIG = {
  width: 3000,
  height: 2000
};

export const SPAWN_TIMERS = {
  food: 4000,
  enemy: 7000,
  powerup: 10000,
  fastDemon: 12000,
  plagueDemon: 20000,
  hunterMonster: 15000,
  tankMonster: 25000,
  explosiveMonster: 18000,
  bossMonster: 40000  // rare spawn for boss
};

export const GAMEPLAY_CONFIG = {
  baseRadius: 20,
  baseScore: 3,
  minRadius: 10,
  speedBase: 240,
  playerDrag: 50,
  growthScaleFactor: 0.3,
  halfGrowthScaleFactor: 0.25,
  sizeRatioThreshold: 5, // food smaller than this ratio only gives points
  enemySizeRatioThreshold: 4,
  splitCooldown: 6000,
  speedBoostDuration: 5000,
  plagueDebuffDuration: 5000,
  plagueSplitInterval: 2000,
  hunterChaseSpeed: 100,
  hunterDetectionRange: 500,
  explosiveSplitCount: 5,
  bossSpeed: 150,
  bossChaseRange: 800,
  // Name thresholds based on size
  smallNameThreshold: 35,   // < 35 = Bimbim
  largeNameThreshold: 60    // >= 60 = Pizza, 35-59 = Bánh
};

export const RADAR_CONFIG = {
  radius: 90,
  maxRange: 700
};

export const COLORS = {
  player: 0x44ccff,
  enemy: 0xff5555,
  powerup: 0xffff00,
  fastDemon: 0xff00ff,
  plagueDemon: 0x00ff00,
  hunterMonster: 0x8b0000,  // dark red - chases player
  tankMonster: 0x663399,    // purple - slow but huge
  explosiveMonster: 0xff6600, // orange - explodes on death
  bossMonster: 0x1a0033     // darkest purple - invincible boss
};
