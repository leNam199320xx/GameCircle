// Entity creation and management helpers

export function createBall(scene, x, y, radius, color) {
  // Guard to prevent zero/invalid radius triggering getImageData errors
  if (!Number.isFinite(radius) || radius < 1) radius = 1;
  radius = Math.round(radius);
  
  const gfx = scene.make.graphics({x:0, y:0, add:false});
  gfx.fillStyle(color, 1);
  gfx.fillCircle(radius, radius, radius);
  const key = 'circle_'+radius+'_'+color+'_'+Phaser.Math.RND.integer();
  gfx.generateTexture(key, Math.max(2, radius*2), Math.max(2, radius*2));
  gfx.destroy();
  
  const sprite = scene.physics.add.sprite(x, y, key);
  sprite.displayWidth = radius*2;
  sprite.displayHeight = radius*2;
  sprite.radius = radius;
  sprite.setCircle(radius);
  sprite.setBounce(0.4);
  sprite.setCollideWorldBounds(true);
  return sprite;
}

export function makeCircleTexture(scene, r, color) {
  if (!Number.isFinite(r) || r < 1) r = 1;
  r = Math.round(r);
  
  const gfx = scene.make.graphics({x:0, y:0, add:false});
  gfx.fillStyle(color, 1);
  gfx.fillCircle(r, r, r);
  const key = 'player_'+r+'_'+color;
  gfx.generateTexture(key, Math.max(2, r*2), Math.max(2, r*2));
  gfx.destroy();
  return key;
}

export function getSpeedMultiplier(baseRadius, radius) {
  // 3 tiers: fast (small), normal (medium), slow (large)
  const fastThreshold = baseRadius + 10;
  const slowThreshold = baseRadius + 30;
  if (radius < fastThreshold) return 1.0;
  if (radius < slowThreshold) return 0.5;
  return 0.25;
}
