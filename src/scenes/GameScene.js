import { createBall, makeCircleTexture, getSpeedMultiplier } from '../utils/entityHelpers.js';
import { WORLD_CONFIG, SPAWN_TIMERS, GAMEPLAY_CONFIG, RADAR_CONFIG, COLORS, DEBUG_CONFIG } from '../config/gameConfig.js';

export default class BallGame extends Phaser.Scene {
  constructor() {
    super('BallGame');
  }
  
  init(data) {
    this.playerName = data.playerName || 'Player';
    this.player = null;
    this.playerHalves = [];
    this.foodGroup = null;
    this.enemyGroup = null;
    this.powerupGroup = null;
    this.score = 0;
    this.splitCooldown = 0;
    this.mergeReady = false;
    
    // World config
    this.worldWidth = WORLD_CONFIG.width;
    this.worldHeight = WORLD_CONFIG.height;
    
    // Gameplay config
    this.baseRadius = GAMEPLAY_CONFIG.baseRadius;
    this.baseScore = GAMEPLAY_CONFIG.baseScore;
    this.sizeScore = this.baseScore;
    this.minRadius = GAMEPLAY_CONFIG.minRadius;
    this.playerRadius = GAMEPLAY_CONFIG.baseRadius;
    
    // UI elements
    this.scoreText = null;
    this.speedTierText = null;
    this.buffText = null;
    this.playerNameText = null;
    this.radar = null;
    this.radarPos = null;
    
    // Game state
    this.gameOver = false;
    this.gameOverText = null;
    
    // Buffs/debuffs
    this.speedBoostActive = false;
    this.speedBoostEnd = 0;
    this.plagueDebuffActive = false;
    this.plagueDebuffEnd = 0;
    this.plagueLastSplit = 0;
    
    // Movement
    this.currentDirection = {x: 0, y: 0};
    
    // Radar
    this.radarRadius = RADAR_CONFIG.radius;
    this.maxRadarRange = RADAR_CONFIG.maxRange;
    
    // Debug mode
    this.debugMode = DEBUG_CONFIG.enabled;
    this.debugText = null;
    this.debugGrid = null;
    
    // Name labels for enemies
    this.nameLabels = [];
    
    // Consumption tracking
    this.consumptionStats = {
      food: 0,
      enemy: 0,
      fastDemon: 0,
      plagueDemon: 0,
      hunter: 0,
      tank: 0,
      explosive: 0,
      powerup: 0
    };
  }
  
  preload() {}
  
  create() {
    this.setupWorld();
    this.setupPlayer();
    this.setupGroups();
    this.setupPhysics();
    this.setupInput();
    this.setupTimers();
    this.setupCamera();
    this.setupUI();
  }
  
  setupWorld() {
    this.physics.world.setBounds(0, 0, this.worldWidth, this.worldHeight);
  }
  
  setupPlayer() {
    this.player = createBall(this, this.worldWidth/2, this.worldHeight/2, this.playerRadius, COLORS.player);
    this.player.isPlayer = true;
    this.player.setDrag(GAMEPLAY_CONFIG.playerDrag, GAMEPLAY_CONFIG.playerDrag);
    
    this.playerNameText = this.add.text(
      this.player.x,
      this.player.y + this.playerRadius + 10,
      this.playerName,
      {fontSize: '14px', color: '#ffffff', fontStyle: 'bold', stroke: '#000000', strokeThickness: 3}
    ).setOrigin(0.5).setDepth(999);
  }
  
  setupGroups() {
    this.foodGroup = this.add.group();
    this.enemyGroup = this.add.group();
    this.powerupGroup = this.add.group();
    this.spawnInitialBalls();
  }
  
  setupPhysics() {
    this.physics.add.overlap(this.player, this.foodGroup, (player, food) => {
      if (!player.active || !food.active) return;
      this.eatFood(food);
    });
    
    this.physics.add.overlap(this.player, this.enemyGroup, (player, enemy) => {
      if (!player.active || !enemy.active) return;
      this.handleEnemyCollision(enemy);
    });
    
    this.physics.add.overlap(this.enemyGroup, this.playerHalves, (enemy, half) => {
      if (!half.active || !enemy.active) return;
      this.handleHalfEnemyCollision(half, enemy);
    });
    
    this.physics.add.overlap(this.foodGroup, this.playerHalves, (half, food) => {
      if (!half.active || !food.active) return;
      this.eatFood(food, half);
    });
    
    this.physics.add.overlap(this.player, this.powerupGroup, (player, powerup) => {
      if (!player.active || !powerup.active) return;
      this.collectPowerup(powerup);
    });
    
    this.physics.add.overlap(this.powerupGroup, this.playerHalves, (half, powerup) => {
      if (!half.active || !powerup.active) return;
      this.collectPowerup(powerup);
    });
  }
  
  setupInput() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.wasd = this.input.keyboard.addKeys({up:'W', down:'S', left:'A', right:'D'});
    
    this.input.keyboard.on('keydown-R', () => {
      if (this.gameOver) {
        this.scene.start('MenuScene');
      }
    });
    
    // Toggle debug mode with D key
    this.input.keyboard.on('keydown-D', () => {
      this.debugMode = !this.debugMode;
      if (this.debugText) this.debugText.setVisible(this.debugMode);
      if (this.debugMode) {
        this.drawDebugGrid();
      } else {
        if (this.debugGrid) this.debugGrid.clear();
      }
    });
  }
  
  setupTimers() {
    this.time.addEvent({delay: SPAWN_TIMERS.food, loop: true, callback: () => this.spawnFood(5)});
    this.time.addEvent({delay: SPAWN_TIMERS.enemy, loop: true, callback: () => this.spawnEnemy(1)});
    this.time.addEvent({delay: SPAWN_TIMERS.powerup, loop: true, callback: () => this.spawnPowerup(1)});
    this.time.addEvent({delay: SPAWN_TIMERS.fastDemon, loop: true, callback: () => this.spawnDemon('fast', 1)});
    this.time.addEvent({delay: SPAWN_TIMERS.plagueDemon, loop: true, callback: () => this.spawnDemon('plague', 1)});
    this.time.addEvent({delay: SPAWN_TIMERS.hunterMonster, loop: true, callback: () => this.spawnMonster('hunter', 1)});
    this.time.addEvent({delay: SPAWN_TIMERS.tankMonster, loop: true, callback: () => this.spawnMonster('tank', 1)});
    this.time.addEvent({delay: SPAWN_TIMERS.explosiveMonster, loop: true, callback: () => this.spawnMonster('explosive', 1)});
    this.time.addEvent({delay: SPAWN_TIMERS.bossMonster, loop: true, callback: () => this.spawnMonster('boss', 1)});
  }
  
  setupCamera() {
    const cam = this.cameras.main;
    const viewW = this.scale.width;
    const viewH = this.scale.height;
    
    cam.setBounds(0, 0, this.worldWidth, this.worldHeight);
    cam.startFollow(this.player, true, 0.12, 0.12);
    cam.setBackgroundColor('#111');
    cam.setDeadzone(Math.min(400, viewW * 0.6), Math.min(300, viewH * 0.6));
  }
  
  setupUI() {
    const viewW = this.scale.width;
    const viewH = this.scale.height;
    
    // Score
    this.scoreText = this.add.text(12, 12, 'Điểm: ' + this.sizeScore, {
      fontSize: '14px', color: '#ffffff'
    }).setScrollFactor(0).setDepth(1000);
    
    this.speedTierText = this.add.text(12, 30, '', {
      fontSize: '12px', color: '#aaaaaa'
    }).setScrollFactor(0).setDepth(1000);
    
    this.buffText = this.add.text(12, 48, '', {
      fontSize: '12px', color: '#88ff88'
    }).setScrollFactor(0).setDepth(1000);
    
    // Radar
    this.radar = this.add.graphics().setScrollFactor(0).setDepth(1000);
    this.radarPos = {x: viewW - this.radarRadius - 20, y: 20 + this.radarRadius};
    this.add.text(viewW - this.radarRadius * 2 - 10, 10, 'Radar', {
      fontSize: '12px', color: '#ccc'
    }).setScrollFactor(0).setDepth(1000);
    
    // Debug stats text (bottom-left)
    this.debugText = this.add.text(16, viewH - 16, '', {
      fontSize: '14px',
      fill: '#00ff00',
      backgroundColor: '#000000dd',
      padding: { x: 8, y: 6 },
      fontFamily: 'monospace'
    }).setScrollFactor(0).setDepth(1001).setOrigin(0, 1);
    this.debugText.setVisible(this.debugMode);
    
    // Debug grid graphics
    this.debugGrid = this.add.graphics();
    this.debugGrid.setDepth(-1);
    if (this.debugMode) {
      this.drawDebugGrid();
    }
  }
  
  drawDebugGrid() {
    if (!DEBUG_CONFIG.showGrid || !this.debugGrid) return;
    
    this.debugGrid.clear();
    this.debugGrid.lineStyle(1, DEBUG_CONFIG.gridColor, DEBUG_CONFIG.gridAlpha);
    
    // Vertical lines
    for (let x = 0; x <= this.worldWidth; x += DEBUG_CONFIG.gridSize) {
      this.debugGrid.lineBetween(x, 0, x, this.worldHeight);
    }
    
    // Horizontal lines
    for (let y = 0; y <= this.worldHeight; y += DEBUG_CONFIG.gridSize) {
      this.debugGrid.lineBetween(0, y, this.worldWidth, y);
    }
  }
  
  // Spawning methods
  spawnInitialBalls() {
    this.spawnFood(20);
    this.spawnEnemy(3);
  }
  
  spawnFood(count = 5) {
    for (let i = 0; i < count; i++) {
      const r = Phaser.Math.Between(6, 12);
      const x = Phaser.Math.Between(r, this.worldWidth - r);
      const y = Phaser.Math.Between(r, this.worldHeight - r);
      
      // Light pastel colors for food (edible): light green, gray, light blue
      const colorTypes = [
        Phaser.Display.Color.GetColor(150, 220, 150), // light green
        Phaser.Display.Color.GetColor(180, 180, 180), // light gray
        Phaser.Display.Color.GetColor(150, 200, 230), // light blue
        Phaser.Display.Color.GetColor(200, 230, 200), // pale green
        Phaser.Display.Color.GetColor(200, 200, 220), // pale blue-gray
        Phaser.Display.Color.GetColor(160, 210, 210)  // light cyan
      ];
      const color = Phaser.Math.RND.pick(colorTypes);
      
      const food = createBall(this, x, y, r, color);
      food.isFood = true;
      food.value = r;
      this.foodGroup.add(food);
      
      const baseVel = 50;
      const velMult = getSpeedMultiplier(this.baseRadius, r);
      food.setVelocity(
        Phaser.Math.Between(-baseVel, baseVel) * velMult,
        Phaser.Math.Between(-baseVel, baseVel) * velMult
      );
    }
  }
  
  spawnEnemy(count = 1) {
    for (let i = 0; i < count; i++) {
      const base = this.playerRadius + Phaser.Math.Between(10, 40);
      const r = Phaser.Math.Clamp(base, 30, 100);
      const x = Phaser.Math.Between(r, this.worldWidth - r);
      const y = Phaser.Math.Between(r, this.worldHeight - r);
      
      const enemy = createBall(this, x, y, r, COLORS.enemy);
      enemy.isEnemy = true;
      this.enemyGroup.add(enemy);
      
      // Add name label for large enemies (>= 50 radius)
      if (r >= 50) {
        const label = this.add.text(x, y - r - 10, 'Đại Boss', {
          fontSize: '12px',
          fill: '#ff5555',
          backgroundColor: '#00000088',
          padding: { x: 4, y: 2 }
        }).setOrigin(0.5).setDepth(999);
        enemy.nameLabel = label;
        this.nameLabels.push(label);
      }
      
      const baseVel = 80;
      const velMult = getSpeedMultiplier(this.baseRadius, r);
      enemy.setVelocity(
        Phaser.Math.Between(-baseVel, baseVel) * velMult,
        Phaser.Math.Between(-baseVel, baseVel) * velMult
      );
      enemy.setDrag(30, 30);
    }
  }
  
  spawnPowerup(count = 1) {
    for (let i = 0; i < count; i++) {
      const r = 10;
      const x = Phaser.Math.Between(r, this.worldWidth - r);
      const y = Phaser.Math.Between(r, this.worldHeight - r);
      
      const powerup = createBall(this, x, y, r, COLORS.powerup);
      powerup.isPowerup = true;
      powerup.powerType = 'speedBoost';
      this.powerupGroup.add(powerup);
      
      const baseVel = 40;
      const velMult = getSpeedMultiplier(this.baseRadius, r);
      powerup.setVelocity(
        Phaser.Math.Between(-baseVel, baseVel) * velMult,
        Phaser.Math.Between(-baseVel, baseVel) * velMult
      );
    }
  }
  
  spawnDemon(type = 'fast', count = 1) {
    for (let i = 0; i < count; i++) {
      let r, color, vel, name;
      
      if (type === 'fast') {
        r = Phaser.Math.Between(15, 25);
        color = COLORS.fastDemon;
        vel = Phaser.Math.Between(120, 180);
        name = 'Ác Quỷ Nhanh';
      } else if (type === 'plague') {
        r = Phaser.Math.Between(35, 50);
        color = COLORS.plagueDemon;
        vel = Phaser.Math.Between(40, 70);
        name = 'Ác Quỷ Dịch Bệnh';
      } else {
        return;
      }
      
      const x = Phaser.Math.Between(r, this.worldWidth - r);
      const y = Phaser.Math.Between(r, this.worldHeight - r);
      const demon = createBall(this, x, y, r, color);
      demon.isDemon = true;
      demon.demonType = type;
      this.enemyGroup.add(demon);
      
      // Add name label
      const label = this.add.text(x, y - r - 10, name, {
        fontSize: '11px',
        fill: type === 'fast' ? '#ff00ff' : '#00ff00',
        backgroundColor: '#00000088',
        padding: { x: 4, y: 2 }
      }).setOrigin(0.5).setDepth(999);
      demon.nameLabel = label;
      this.nameLabels.push(label);
      
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      demon.setVelocity(Math.cos(angle) * vel, Math.sin(angle) * vel);
      demon.setDrag(20, 20);
    }
  }
  
  spawnMonster(type = 'hunter', count = 1) {
    for (let i = 0; i < count; i++) {
      let r, color, vel, name;
      
      if (type === 'hunter') {
        // Dark red - chases player actively (medium size, normal speed)
        r = Phaser.Math.Between(25, 35);
        color = COLORS.hunterMonster;
        vel = 70; // normal speed for medium size
        name = 'Thợ Săn';
      } else if (type === 'tank') {
        // Purple - very large and slow
        r = Phaser.Math.Between(60, 90);
        color = COLORS.tankMonster;
        vel = 25; // very slow for huge size
        name = 'Xe Tăng';
      } else if (type === 'explosive') {
        // Orange - explodes into smaller balls (medium size, normal speed)
        r = Phaser.Math.Between(30, 45);
        color = COLORS.explosiveMonster;
        vel = 65; // normal speed for medium size
        name = 'Bom Nổ';
      } else if (type === 'boss') {
        // Duy Ngã Độc Tôn - darkest purple, small but very fast and invincible
        r = Phaser.Math.Between(18, 25); // small size
        color = COLORS.bossMonster;
        vel = 90; // fast base speed, will be boosted during chase
        name = '👹 DUY NGÃ ĐỘC TÔN';
      } else {
        return;
      }
      
      const x = Phaser.Math.Between(r, this.worldWidth - r);
      const y = Phaser.Math.Between(r, this.worldHeight - r);
      const monster = createBall(this, x, y, r, color);
      monster.isMonster = true;
      monster.monsterType = type;
      if (type === 'boss') {
        monster.isBoss = true;
        monster.bossName = 'Duy Ngã Độc Tôn';
      }
      this.enemyGroup.add(monster);
      
      // Add name label
      const labelColor = type === 'boss' ? '#ff00ff' : (type === 'hunter' ? '#ff0000' : (type === 'tank' ? '#9966ff' : '#ff9900'));
      const label = this.add.text(x, y - r - 10, name, {
        fontSize: type === 'boss' ? '13px' : '11px',
        fill: labelColor,
        backgroundColor: '#00000099',
        padding: { x: 5, y: 2 },
        fontStyle: type === 'boss' ? 'bold' : 'normal'
      }).setOrigin(0.5).setDepth(999);
      monster.nameLabel = label;
      this.nameLabels.push(label);
      
      const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      monster.setVelocity(Math.cos(angle) * vel, Math.sin(angle) * vel);
      monster.setDrag(type === 'tank' ? 60 : 20, type === 'tank' ? 60 : 20);
    }
  }
  
  // Gameplay methods
  collectPowerup(powerup) {
    if (powerup.powerType === 'speedBoost') {
      this.speedBoostActive = true;
      this.speedBoostEndTime = this.time.now + GAMEPLAY_CONFIG.speedBoostDuration;
    }
    
    this.consumptionStats.powerup++;
    
    powerup.destroy();
    this.powerupGroup.remove(powerup);
  }
  
  growPlayer(amount) {
    const scaleFactor = GAMEPLAY_CONFIG.growthScaleFactor;
    const sizeRatio = this.baseRadius / this.playerRadius;
    const actualGrowth = amount * sizeRatio * scaleFactor;
    this.playerRadius += actualGrowth;
    this.updatePlayerSize();
    this.updateScoreFromRadius();
  }
  
  updatePlayerSize() {
    let r = Math.round(this.playerRadius);
    if (!Number.isFinite(r) || r < 1) r = 1;
    this.playerRadius = r;
    this.player.setTexture(makeCircleTexture(this, r, COLORS.player));
    this.player.displayWidth = r * 2;
    this.player.displayHeight = r * 2;
    this.player.setCircle(r);
    this.player.radius = r;
    this.updateScoreFromRadius();
  }
  
  eatFood(food, targetSprite = this.player) {
    food.destroy();
    this.foodGroup.remove(food);
    this.score += food.value;
    
    this.consumptionStats.food++;
    
    if (targetSprite === this.player) {
      const sizeRatio = this.playerRadius / food.value;
      if (sizeRatio > GAMEPLAY_CONFIG.sizeRatioThreshold) {
        this.updateScoreFromRadius();
      } else {
        this.growPlayer(food.value);
      }
    } else {
      const halfRadius = targetSprite.radius || this.playerRadius;
      const sizeRatio = halfRadius / food.value;
      
      if (sizeRatio <= GAMEPLAY_CONFIG.sizeRatioThreshold) {
        const scaleFactor = GAMEPLAY_CONFIG.halfGrowthScaleFactor;
        const ratio = this.baseRadius / halfRadius;
        const growth = food.value * ratio * scaleFactor;
        targetSprite.radius += growth;
        targetSprite.setTexture(makeCircleTexture(this, targetSprite.radius, COLORS.player));
        targetSprite.displayWidth = targetSprite.radius * 2;
        targetSprite.displayHeight = targetSprite.radius * 2;
        targetSprite.setCircle(targetSprite.radius);
      }
      
      if (this.playerHalves.length && targetSprite === this.playerHalves[0]) {
        this.playerRadius = targetSprite.radius;
        this.updateScoreFromRadius();
      }
    }
  }
  
  handleEnemyCollision(enemy) {
    if (this.gameOver) return;
    
    // Boss is invincible - always causes instant game over regardless of player size
    if (enemy.isBoss && enemy.monsterType === 'boss') {
      return this.triggerGameOver();
    }
    
    // Handle explosive monster death
    if (enemy.isMonster && enemy.monsterType === 'explosive' && this.playerRadius > enemy.radius) {
      // Player eats explosive - trigger explosion
      this.createExplosion(enemy.x, enemy.y, enemy.radius);
      if (enemy.nameLabel) {
        enemy.nameLabel.destroy();
      }
      enemy.destroy();
      this.enemyGroup.remove(enemy);
      this.growPlayer(enemy.radius * 0.3);
      return;
    }
    
    if (enemy.isDemon && enemy.demonType === 'plague') {
      this.plagueDebuffActive = true;
      this.plagueDebuffEnd = this.time.now + GAMEPLAY_CONFIG.plagueDebuffDuration;
      if (this.playerHalves.length === 0) {
        this.splitPlayer(enemy);
      }
      return;
    }
    
    if (this.playerRadius > enemy.radius) {
      const sizeRatio = this.playerRadius / enemy.radius;
      if (sizeRatio > GAMEPLAY_CONFIG.enemySizeRatioThreshold) {
        this.score += enemy.radius * 2;
        this.growPlayer(enemy.radius * 0.1);
      } else {
        this.growPlayer(enemy.radius * 0.5);
      }
      
      // Track consumption by type
      if (enemy.isFastDemon || (enemy.isDemon && enemy.demonType === 'fast')) {
        this.consumptionStats.fastDemon++;
      } else if (enemy.isPlagueDebuff || (enemy.isDemon && enemy.demonType === 'plague')) {
        this.consumptionStats.plagueDemon++;
      } else if (enemy.isMonster) {
        if (enemy.monsterType === 'hunter') this.consumptionStats.hunter++;
        else if (enemy.monsterType === 'tank') this.consumptionStats.tank++;
        else if (enemy.monsterType === 'explosive') this.consumptionStats.explosive++;
      } else {
        this.consumptionStats.enemy++;
      }
      
      // Destroy name label if exists
      if (enemy.nameLabel) {
        enemy.nameLabel.destroy();
      }
      
      enemy.destroy();
      this.enemyGroup.remove(enemy);
      return;
    }
    
    if (this.playerRadius <= this.minRadius && enemy.radius > this.playerRadius) {
      return this.triggerGameOver();
    }
    
    if (this.playerHalves.length === 0) {
      this.splitPlayer(enemy);
      const angle = Phaser.Math.Angle.Between(enemy.x, enemy.y, this.player.x, this.player.y);
      const bounceForce = 200;
      this.player.setVelocity(Math.cos(angle) * bounceForce, Math.sin(angle) * bounceForce);
      // Enemy bounces back too
      enemy.setVelocity(Math.cos(angle + Math.PI) * bounceForce * 0.5, Math.sin(angle + Math.PI) * bounceForce * 0.5);
    } else {
      this.playerHalves.forEach(h => {
        h.radius = Math.max(8, h.radius * 0.8);
        h.setTexture(makeCircleTexture(this, h.radius, COLORS.player));
        h.displayWidth = h.radius * 2;
        h.displayHeight = h.radius * 2;
        h.setCircle(h.radius);
        const angle = Phaser.Math.Angle.Between(enemy.x, enemy.y, h.x, h.y);
        h.setVelocity(Math.cos(angle) * 150, Math.sin(angle) * 150);
      });
      // Enemy bounces away from collision
      const mainHalf = this.playerHalves[0];
      if (mainHalf) {
        const angle = Phaser.Math.Angle.Between(mainHalf.x, mainHalf.y, enemy.x, enemy.y);
        enemy.setVelocity(Math.cos(angle) * 100, Math.sin(angle) * 100);
      }
      
      if (this.playerHalves[0]) {
        this.playerRadius = this.playerHalves[0].radius;
        this.updateScoreFromRadius();
      }
    }
  }
  
  handleHalfEnemyCollision(half, enemy) {
    if (this.gameOver) return;
    
    if (half.radius > enemy.radius) {
      const sizeRatio = half.radius / enemy.radius;
      let growth;
      if (sizeRatio > GAMEPLAY_CONFIG.enemySizeRatioThreshold) {
        growth = enemy.radius * 0.08;
        this.score += enemy.radius;
      } else {
        const ratio = this.baseRadius / half.radius;
        growth = enemy.radius * 0.4 * ratio;
      }
      half.radius += growth;
      half.setTexture(makeCircleTexture(this, half.radius, COLORS.player));
      half.displayWidth = half.radius * 2;
      half.displayHeight = half.radius * 2;
      half.setCircle(half.radius);
      enemy.destroy();
      this.enemyGroup.remove(enemy);
    } else {
      half.radius = Math.max(6, half.radius * 0.7);
      half.setTexture(makeCircleTexture(this, half.radius, COLORS.player));
      half.displayWidth = half.radius * 2;
      half.displayHeight = half.radius * 2;
      half.setCircle(half.radius);
      const angle = Phaser.Math.Angle.Between(enemy.x, enemy.y, half.x, half.y);
      half.setVelocity(Math.cos(angle) * 180, Math.sin(angle) * 180);
    }
    
    if (this.playerHalves.length && half === this.playerHalves[0]) {
      if (half.radius <= this.minRadius && enemy.radius > half.radius) {
        return this.triggerGameOver();
      }
      this.playerRadius = half.radius;
      this.updateScoreFromRadius();
    }
  }
  
  splitPlayer(enemy) {
    // Store original size before split
    const originalRadius = this.playerRadius;
    
    // Each half has half the area, so radius = original / sqrt(2)
    const halfRadius = Math.max(10, this.playerRadius / Math.sqrt(2));
    this.playerRadius = halfRadius;
    this.updatePlayerSize();
    
    const angle = enemy
      ? Phaser.Math.Angle.Between(this.player.x, this.player.y, enemy.x, enemy.y) + Math.PI
      : Phaser.Math.FloatBetween(0, Math.PI * 2);
    const dx = Math.cos(angle) * (halfRadius + 10);
    const dy = Math.sin(angle) * (halfRadius + 10);
    
    const second = createBall(this, this.player.x + dx, this.player.y + dy, halfRadius, COLORS.player);
    second.isHalf = true;
    second.radius = halfRadius;
    second.setVelocity(dx * 4, dy * 4);
    
    // Store original size for proper merge
    this.player.radius = halfRadius;
    this.player.originalRadiusBeforeSplit = originalRadius;
    second.originalRadiusBeforeSplit = originalRadius;
    
    // Push main player first (index 0) to keep control, then second half
    this.player.isMainHalf = true;
    this.playerHalves.push(this.player);
    this.playerHalves.push(second);
    this.splitCooldown = this.time.now + GAMEPLAY_CONFIG.splitCooldown;
    this.mergeReady = false;
    this.updateScoreFromRadius();
  }
  
  attemptMerge() {
    if (this.playerHalves.length === 0) return;
    if (this.time.now < this.splitCooldown) return;
    
    this.playerHalves = this.playerHalves.filter(h => h && h.active);
    if (this.playerHalves.length !== 2) return;
    
    const [a, b] = this.playerHalves;
    const dist = Phaser.Math.Distance.Between(a.x, a.y, b.x, b.y);
    
    if (dist < (a.radius + b.radius)) {
      this.player = a;
      
      // Restore to combined area: sqrt(areaA + areaB) = sqrt(2 * halfArea) = original
      // Since each half has area = originalArea/2, combined = sqrt(pi*r1^2 + pi*r2^2)/sqrt(pi)
      const combinedArea = Math.PI * (a.radius * a.radius + b.radius * b.radius);
      this.playerRadius = Math.sqrt(combinedArea / Math.PI);
      
      this.updatePlayerSize();
      b.destroy();
      this.playerHalves = [];
      this.mergeReady = false;
      this.updateScoreFromRadius();
    } else {
      this.mergeReady = true;
    }
  }
  
  triggerGameOver() {
    if (this.gameOver) return;
    this.gameOver = true;
    
    this.physics.pause();
    this.time.removeAllEvents();
    
    if (this.player && this.player.body) this.player.setVelocity(0, 0);
    this.playerHalves.forEach(h => { if (h && h.body) h.setVelocity(0, 0); });
    if (this.enemyGroup) {
      this.enemyGroup.getChildren().forEach(e => { if (e.body) e.setVelocity(0, 0); });
    }
    if (this.foodGroup) {
      this.foodGroup.getChildren().forEach(f => { if (f.body) f.setVelocity(0, 0); });
    }
    if (this.powerupGroup) {
      this.powerupGroup.getChildren().forEach(p => { if (p.body) p.setVelocity(0, 0); });
    }
    
    const cam = this.cameras.main;
    const overlay = this.add.graphics().setScrollFactor(0).setDepth(1999);
    overlay.fillStyle(0x000000, 0.7);
    overlay.fillRect(0, 0, cam.width, cam.height);
    
    this.gameOverText = this.add.text(
      cam.width / 2,
      cam.height / 2,
      'GAME OVER\n\nĐiểm: ' + this.sizeScore + '\n\nNhấn R để chơi lại',
      {
        fontSize: '36px',
        color: '#ff5555',
        align: 'center',
        fontStyle: 'bold',
        stroke: '#000000',
        strokeThickness: 4
      }
    ).setOrigin(0.5).setDepth(2000).setScrollFactor(0);
  }
  
  // Update methods
  update(time, delta) {
    if (this.gameOver) return;
    
    if (this.debugMode) {
      this.updateDebugStats();
    }
    
    if (this.playerHalves.length) {
      this.playerHalves = this.playerHalves.filter(h => h && h.active);
    }
    
    this.handleMovement();
    this.updateMonsters();
    this.updateNameLabels();
    this.attemptMerge();
    this.drawRadar();
    this.updateScoreFromRadius(false);
    this.handlePlagueDebuff();
    this.updateBuffText();
    this.updateSpeedTier();
    this.updatePlayerNamePosition();
  }
  
  updateDebugStats() {
    if (!this.debugText || !DEBUG_CONFIG.showStats) return;
    
    const fps = Math.round(this.game.loop.actualFps);
    
    // Count entities by type
    const foodCount = this.foodGroup ? this.foodGroup.getChildren().length : 0;
    const powerupCount = this.powerupGroup ? this.powerupGroup.getChildren().length : 0;
    
    let enemyCount = 0, fastDemonCount = 0, plagueDemonCount = 0;
    let hunterCount = 0, tankCount = 0, explosiveCount = 0, bossCount = 0;
    
    if (this.enemyGroup) {
      this.enemyGroup.getChildren().forEach(e => {
        if (e.isBoss) bossCount++;
        else if (e.isFastDemon || (e.isDemon && e.demonType === 'fast')) fastDemonCount++;
        else if (e.isPlagueDebuff || (e.isDemon && e.demonType === 'plague')) plagueDemonCount++;
        else if (e.isMonster) {
          if (e.monsterType === 'hunter') hunterCount++;
          else if (e.monsterType === 'tank') tankCount++;
          else if (e.monsterType === 'explosive') explosiveCount++;
        } else {
          enemyCount++;
        }
      });
    }
    
    const totalEntities = foodCount + powerupCount + enemyCount + fastDemonCount + 
                         plagueDemonCount + hunterCount + tankCount + explosiveCount + bossCount;
    
    const stats = [
      `[DEBUG MODE - Press D to toggle]`,
      `FPS: ${fps}`,
      ``,
      `=== ENTITIES ON SCREEN ===`,
      `Food: ${foodCount}`,
      `Powerup: ${powerupCount}`,
      `Enemy (Red): ${enemyCount}`,
      `Fast Demon: ${fastDemonCount}`,
      `Plague Demon: ${plagueDemonCount}`,
      `Hunter: ${hunterCount}`,
      `Tank: ${tankCount}`,
      `Explosive: ${explosiveCount}`,
      `Boss: ${bossCount}`,
      `Total: ${totalEntities}`,
      ``,
      `=== CONSUMPTION STATS ===`,
      `Food eaten: ${this.consumptionStats.food}`,
      `Enemies eaten: ${this.consumptionStats.enemy}`,
      `Fast Demons: ${this.consumptionStats.fastDemon}`,
      `Plague Demons: ${this.consumptionStats.plagueDemon}`,
      `Hunters: ${this.consumptionStats.hunter}`,
      `Tanks: ${this.consumptionStats.tank}`,
      `Explosives: ${this.consumptionStats.explosive}`,
      `Powerups: ${this.consumptionStats.powerup}`
    ];
    
    this.debugText.setText(stats.join('\n'));
  }
  
  updateNameLabels() {
    // Update positions of all name labels to follow their entities
    if (this.enemyGroup) {
      this.enemyGroup.getChildren().forEach(enemy => {
        if (enemy.nameLabel && enemy.active) {
          enemy.nameLabel.setPosition(enemy.x, enemy.y - enemy.radius - 10);
        }
      });
    }
    
    // Clean up labels for destroyed entities
    this.nameLabels = this.nameLabels.filter(label => {
      if (!label || !label.active) {
        if (label) label.destroy();
        return false;
      }
      return true;
    });
  }
  
  handleMovement() {
    let controlTarget = this.playerHalves.length ? this.playerHalves[0] : this.player;
    if (!controlTarget || !controlTarget.active) controlTarget = this.player;
    if (!controlTarget || typeof controlTarget.setVelocity !== 'function') return;
    
    let speed = GAMEPLAY_CONFIG.speedBase * getSpeedMultiplier(this.baseRadius, controlTarget.radius);
    
    if (this.speedBoostActive && this.time.now < this.speedBoostEnd) {
      speed *= 2;
    } else if (this.time.now >= this.speedBoostEnd) {
      this.speedBoostActive = false;
    }
    
    let newDirX = 0, newDirY = 0;
    if (this.cursors.left.isDown || this.wasd.left.isDown) newDirX = -1;
    else if (this.cursors.right.isDown || this.wasd.right.isDown) newDirX = 1;
    if (this.cursors.up.isDown || this.wasd.up.isDown) newDirY = -1;
    else if (this.cursors.down.isDown || this.wasd.down.isDown) newDirY = 1;
    
    if (newDirX !== 0 || newDirY !== 0) {
      const len = Math.sqrt(newDirX * newDirX + newDirY * newDirY);
      this.currentDirection.x = newDirX / len;
      this.currentDirection.y = newDirY / len;
    }
    
    if (this.currentDirection.x !== 0 || this.currentDirection.y !== 0) {
      controlTarget.setVelocity(
        this.currentDirection.x * speed,
        this.currentDirection.y * speed
      );
    }
  }
  
  handlePlagueDebuff() {
    if (this.plagueDebuffActive && this.time.now < this.plagueDebuffEnd) {
      if (!this.plagueLastSplit) this.plagueLastSplit = this.time.now;
      if (this.time.now - this.plagueLastSplit > GAMEPLAY_CONFIG.plagueSplitInterval && this.playerHalves.length === 0) {
        this.splitPlayer(null);
        this.plagueLastSplit = this.time.now;
      }
    } else if (this.time.now >= this.plagueDebuffEnd) {
      this.plagueDebuffActive = false;
      this.plagueLastSplit = 0;
    }
  }
  
  updateMonsters() {
    if (!this.enemyGroup || !this.player) return;
    
    this.enemyGroup.getChildren().forEach(enemy => {
      if (!enemy.isMonster) return;
      
      // Hunter AI: chase player when in range
      if (enemy.monsterType === 'hunter') {
        const dist = Phaser.Math.Distance.Between(enemy.x, enemy.y, this.player.x, this.player.y);
        if (dist < GAMEPLAY_CONFIG.hunterDetectionRange) {
          const angle = Phaser.Math.Angle.Between(enemy.x, enemy.y, this.player.x, this.player.y);
          const speed = GAMEPLAY_CONFIG.hunterChaseSpeed;
          enemy.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
        }
      }
      
      // Boss AI: aggressive chase with higher speed and longer range
      if (enemy.monsterType === 'boss' && enemy.isBoss) {
        const dist = Phaser.Math.Distance.Between(enemy.x, enemy.y, this.player.x, this.player.y);
        if (dist < GAMEPLAY_CONFIG.bossChaseRange) {
          const angle = Phaser.Math.Angle.Between(enemy.x, enemy.y, this.player.x, this.player.y);
          const speed = GAMEPLAY_CONFIG.bossSpeed;
          enemy.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
        }
      }
    });
  }
  
  createExplosion(x, y, radius) {
    const count = GAMEPLAY_CONFIG.explosiveSplitCount;
    const fragmentRadius = Math.max(5, radius / 3);
    
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const distance = radius + 20;
      const fx = x + Math.cos(angle) * distance;
      const fy = y + Math.sin(angle) * distance;
      
      // Light orange/peach color for explosion fragments (edible)
      const fragmentColor = Phaser.Display.Color.GetColor(255, 200, 150);
      const fragment = createBall(this, fx, fy, fragmentRadius, fragmentColor);
      fragment.isFood = true;
      fragment.value = fragmentRadius;
      this.foodGroup.add(fragment);
      
      const vel = 150;
      fragment.setVelocity(Math.cos(angle) * vel, Math.sin(angle) * vel);
    }
  }
  
  updateScoreFromRadius(forceText = true) {
    const effectiveRadius = this.playerRadius;
    const diff = Math.max(0, Math.round(effectiveRadius - this.baseRadius));
    this.sizeScore = this.baseScore + diff;
    if (this.sizeScore < this.baseScore) this.sizeScore = this.baseScore;
    
    if (this.scoreText && forceText) {
      this.scoreText.setText(this.getScoreText());
    } else if (this.scoreText && !forceText) {
      const newText = this.getScoreText();
      if (this.scoreText.text !== newText) {
        this.scoreText.setText(newText);
      }
    }
  }

  getPlayerSizeName() {
    if (this.playerRadius < 35) {
      return 'Bimbim';
    } else if (this.playerRadius < 60) {
      return 'Bánh';
    } else {
      return 'Pizza';
    }
  }

  getSpeedTier() {
    if (this.playerRadius < 30) return '🚀'; // fast
    if (this.playerRadius < 50) return '⚡';   // normal
    return '🐌';                         // slow
  }

  getScoreText() {
    const sizeName = this.getPlayerSizeName();
    const speedTier = this.getSpeedTier();
    return `${this.playerName} (${sizeName}) - Điểm: ${this.sizeScore} ${speedTier}`;
  }
  
  updateBuffText() {
    if (!this.buffText) return;
    
    let text = '';
    if (this.speedBoostActive && this.time.now < this.speedBoostEnd) {
      const left = Math.ceil((this.speedBoostEnd - this.time.now) / 1000);
      text += '⚡ Tăng tốc (' + left + 's)\n';
    }
    if (this.plagueDebuffActive && this.time.now < this.plagueDebuffEnd) {
      const left = Math.ceil((this.plagueDebuffEnd - this.time.now) / 1000);
      text += '☠ Dịch bệnh (' + left + 's)';
      this.buffText.setColor('#ff5555');
    } else {
      this.buffText.setColor('#88ff88');
    }
    this.buffText.setText(text);
  }
  
  updateSpeedTier() {
    if (!this.speedTierText) return;
    
    const controlTarget = this.playerHalves.length ? this.playerHalves[0] : this.player;
    if (!controlTarget) return;
    
    const mult = getSpeedMultiplier(this.baseRadius, controlTarget.radius);
    let tierLabel = '';
    if (mult >= 1.0) tierLabel = '🚀 Tốc độ: Nhanh';
    else if (mult >= 0.5) tierLabel = '⚡ Tốc độ: Bình thường';
    else tierLabel = '🐌 Tốc độ: Chậm';
    this.speedTierText.setText(tierLabel);
  }
  
  updatePlayerNamePosition() {
    if (this.playerNameText && this.player && this.player.active) {
      this.playerNameText.setPosition(this.player.x, this.player.y + this.player.radius + 10);
    }
  }
  
  drawRadar() {
    if (!this.radar || !this.player) return;
    
    const r = this.radarRadius;
    const cx = this.radarPos.x;
    const cy = this.radarPos.y;
    
    this.radar.clear();
    
    // Background
    this.radar.lineStyle(2, 0x333333, 1);
    this.radar.fillStyle(0x000000, 0.35);
    this.radar.strokeCircle(cx, cy, r);
    this.radar.fillCircle(cx, cy, r);
    
    // Cross lines
    this.radar.lineStyle(1, 0x222222, 1);
    this.radar.strokeLineShape(new Phaser.Geom.Line(cx - r, cy, cx + r, cy));
    this.radar.strokeLineShape(new Phaser.Geom.Line(cx, cy - r, cx, cy + r));
    
    const range = this.maxRadarRange;
    const drawEntity = (obj, color, sizeFactor = 1) => {
      if (!obj || !obj.active) return;
      const dx = obj.x - this.player.x;
      const dy = obj.y - this.player.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist > range) return;
      const scale = r / range;
      const rx = cx + dx * scale;
      const ry = cy + dy * scale;
      const dotR = Math.max(2, Math.min(6, (obj.radius || 10) * 0.05 * sizeFactor));
      this.radar.fillStyle(color, 1);
      this.radar.fillCircle(rx, ry, dotR);
    };
    
    // Player center
    this.radar.fillStyle(COLORS.player, 1);
    this.radar.fillCircle(cx, cy, 6);
    
    // Entities
    if (this.enemyGroup) {
      this.enemyGroup.getChildren().forEach(e => drawEntity(e, 0xff4444, 1.2));
    }
    if (this.foodGroup) {
      // Light green for food on radar
      this.foodGroup.getChildren().forEach(f => drawEntity(f, 0xaaffaa, 0.8));
    }
    if (this.powerupGroup) {
      // Bright yellow/gold for powerups
      this.powerupGroup.getChildren().forEach(p => drawEntity(p, 0xffff00, 1));
    }
    if (this.playerHalves.length) {
      this.playerHalves.forEach(h => {
        if (h !== this.player) drawEntity(h, 0x66ddff, 1);
      });
    }
    
    // Merge readiness indicator
    if (this.mergeReady) {
      this.radar.lineStyle(2, COLORS.player, 0.8);
      this.radar.strokeCircle(cx, cy, r - 4);
    }
  }
}
