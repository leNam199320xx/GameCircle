# Game Quả Bóng (Phaser.js)

Game kiểu Agar.io với cơ chế tăng trưởng thông minh, powerup và nhiều loại kẻ địch đa dạng.

## 🎮 Tính Năng Chính

### Core Gameplay
- **Điều khiển momentum**: Nhấn WASD/Mũi tên để đặt hướng, nhân vật di chuyển tự động theo quán tính
- **Hệ thống tốc độ 3 cấp**: Nhỏ (<30) = nhanh 🚀 (100%), trung bình (<50) = bình thường ⚡ (50%), lớn (≥50) = chậm 🐌 (25%)
- **Tên theo kích thước**: **Bimbim** (<35) → **Bánh** (35-59) → **Pizza** (≥60)
- **Tăng trưởng giảm dần**: Càng lớn càng khó tăng size, food quá nhỏ (5x) chỉ cộng điểm
- **Camera follow**: Thế giới 3000x2000, camera theo dõi player với lerp smoothing
- **Radar HUD**: Minimap 90px, hiển thị entities trong 700 đơn vị với color-coding

### Menu & UI
- **Màn hình Start**: Nhập tên nhân vật (hiển thị trong score)
- **Score Board**: Hiển thị tên, kích thước hiện tại (Bimbim/Bánh/Pizza), điểm và speed tier
- **Buff/Debuff Display**: Hiệu ứng đang active với đếm ngược

### Color Coding System (Trực quan)
- **Màu nhạt** (xanh lá, xám, xanh dương): Food an toàn có thể ăn
- **Màu đậm/tối** (đỏ, tím, cam, magenta): Monsters nguy hiểm
- **Màu vàng**: Powerup đặc biệt

### Enemies & Monsters
- **Enemy đỏ (Red Ball)**: Spawn mỗi 7s, size ngẫu nhiên (15-40r), tốc độ normal
- **Ác Quỷ Nhanh (Magenta)**: Spawn mỗi 12s, nhỏ (15-25r) nhưng cực nhanh
- **Ác Quỷ Dịch Bệnh (Green)**: Spawn mỗi 20s, to (35-50r), gây debuff 5s tách nhỏ liên tục
- **Hunter Monster (Dark Red)**: Spawn mỗi 15s, medium size (25-35r), AI chase player trong 500 units
- **Tank Monster (Purple)**: Spawn mỗi 25s, cực to (60-90r), di chuyển rất chậm
- **Explosive Monster (Orange)**: Spawn mỗi 18s, medium (30-45r), chết → tạo 5 mảnh nhỏ màu nhạt
- **👹 DUY NGÃ ĐỘC TÔN (Boss - Darkest Purple)**: Spawn mỗi 40s, nhỏ (18-25r) nhưng CỰC NHANH, chase 800 units, **BẤT KHẢ CHIẾN BẠI** (chạm = game over ngay)

### Mechanics
- **Split**: Va chạm enemy lớn hơn → tách làm 2 nửa + nảy ra xa (bounce-back)
- **Merge**: Sau 6s cooldown, 2 nửa chạm nhau → hợp nhất
- **Game Over**: Bán kính ≤ 10 + va chạm enemy/boss → chết, nhấn R restart
- **Boss Invincibility**: "Duy Ngã Độc Tôn" không bao giờ split player, luôn gây game over

### Powerups
- **Speed Boost (Vàng)**: Spawn mỗi 10s, tăng tốc 100% trong 5s

### Food System
- **Food nhỏ (6-12r)**: Spawn mỗi 4s, 6 màu pastel nhạt (xanh lá, xám, xanh dương variants)
- **Tốc độ**: Áp dụng speed multiplier theo size cho tất cả entities

## 🚀 Chạy Trò Chơi

### Khuyến nghị: Mini Node Server (Đã sẵn)
```powershell
npm start
```
Truy cập: **http://localhost:3000**

### Cách khác

**1. Node server trực tiếp**
```powershell
node server.js
```

**2. Live Server (VS Code Extension)**
- Cài extension "Live Server"
- Mở `index.html` → bấm "Go Live"

**3. http-server (npm)**
```powershell
npx http-server .
```
Truy cập: http://localhost:8080

## 🎯 Hướng Dẫn Chơi

### Điều Khiển
- **WASD** hoặc **Mũi tên**: Đặt hướng di chuyển (momentum-based)
- Nhấn phím để thay đổi hướng, không cần giữ liên tục
- **R** (khi Game Over): Restart về menu
- **D**: Bật/tắt Debug Mode (hiển thị lưới + stats)

### Chiến Thuật
1. **Đầu game**: Farm food nhỏ (màu nhạt) để tăng trưởng nhanh, tránh tất cả monster
2. **Giữa game**: Cân bằng food và enemy nhỏ, tận dụng tốc độ cao của Bimbim/Bánh
3. **Cuối game**: Săn enemy to (food nhỏ chỉ cộng điểm), nhưng di chuyển chậm như Pizza
4. **Tránh tuyệt đối**: 
   - 👹 **Duy Ngã Độc Tôn** (boss tím đậm nhất) - chạm = chết ngay
   - Ác quỷ nhanh (magenta) khi bạn to
   - Ác quỷ dịch bệnh (xanh lá) - debuff split liên tục
   - Tank monster (tím to) khi bạn còn nhỏ
5. **Tận dụng**: Speed boost (vàng) để trốn boss/demon hoặc săn enemy
6. **Chiến thuật split**: Bị split → dùng 2 nửa kéo demon/boss vào 2 hướng khác nhau
7. **Color recognition**: Nhìn màu là biết ngay - nhạt = ăn được, đậm = nguy hiểm
8. **Kích thước**: 
   - **Bimbim** (nhỏ): Nhanh, dễ trốn, khó ăn được gì
   - **Bánh** (vừa): Balanced, giai đoạn vàng
   - **Pizza** (to): Chậm, ăn được nhiều nhưng dễ bị boss/hunter bắt

### Hệ Thống Điểm
- **Base**: 3 điểm (kích thước nhỏ nhất)
- **Tăng**: +1 điểm mỗi đơn vị radius
- **Bonus**: Ăn food quá nhỏ (5x) chỉ cộng điểm, không tăng size

## 🐛 Debug Mode

Nhấn phím **D** trong game để bật/tắt chế độ debug:

### Hiển thị
- **Lưới (Grid)**: Đường kẻ 100x100 pixels trên toàn bộ world map
- **FPS**: Frame rate thời gian thực
- **Entity Count**: Số lượng từng loại đối tượng đang có trên màn hình:
  - Food, Powerup
  - Enemy (Red), Fast Demon, Plague Demon
  - Hunter, Tank, Explosive, Boss
  - Total entities
- **Consumption Stats**: Thống kê số lượng đã ăn theo từng loại:
  - Food eaten, Enemies eaten
  - Fast Demons, Plague Demons
  - Hunters, Tanks, Explosives
  - Powerups collected

### Cấu hình (gameConfig.js)
```javascript
export const DEBUG_CONFIG = {
  enabled: false,       // Bật mặc định khi khởi động
  showGrid: true,       // Hiển thị lưới
  showStats: true,      // Hiển thị thống kê
  gridSize: 100,        // Kích thước ô lưới
  gridColor: 0x333333,  // Màu đường lưới
  gridAlpha: 0.3        // Độ trong suốt
};
```

## 📁 Cấu Trúc Dự Án

```
gamebasic/
├── index.html              # Entry point với Phaser CDN
├── server.js               # Mini static server (no dependencies)
├── package.json            # NPM scripts
├── README.md               # Documentation
└── src/
    ├── main.js             # Entry point (ES modules)
    ├── config/
    │   └── gameConfig.js   # Game constants & configuration
    ├── scenes/
    │   ├── MenuScene.js    # Menu scene with name input
    │   └── GameScene.js    # Main game scene
    └── utils/
        └── entityHelpers.js # Entity creation & speed helpers
```

## 🔧 Kỹ Thuật

### Core Systems
- **Phaser 3.70.0**: Game framework (CDN)
- **Physics**: Arcade physics với collision detection
- **Scene Management**: Menu → Game → Restart loop
- **Camera**: Follow + deadzone + lerp smoothing
- **Graphics API**: Dynamic texture generation cho circles

### Key Algorithms
- **Diminishing Growth**: `growth = amount × (baseRadius / currentRadius) × scaleFactor`
- **Speed Tiers**: Threshold-based multiplier (<30: 1.0x, <50: 0.5x, ≥50: 0.25x)
- **Size Naming**: <35 = Bimbim, 35-59 = Bánh, ≥60 = Pizza
- **Size Threshold**: 5x ratio → points only, no growth
- **Bounce Mechanics**: Mutual velocity pushback on collision
- **AI Chase**: Hunter/Boss calculate angle to player, set velocity within detection range
- **Boss Invincibility**: Special flag `isBoss` bypasses split logic, triggers instant game over

### Monster AI System
- **Hunter**: Chases within 500 units at speed 100
- **Boss**: Chases within 800 units at speed 150, never causes split
- **Tank**: Random movement, relies on size advantage
- **Explosive**: Random movement until death → spawns 5 fragments

### Performance
- **World Size**: 3000×2000 (viewport 800×600)
- **Radar Range**: 700 units with color-coded dots
- **Spawn Timers**: Food(4s), Enemy(7s), Powerup(10s), FastDemon(12s), Hunter(15s), Explosive(18s), Plague(20s), Tank(25s), Boss(40s)
- **Entity Pool**: Phaser Groups for efficient collision/management
- **Dynamic Textures**: Generated circles to avoid sprite atlas
- **Camera Lerp**: 0.12 smoothing for fluid following

## 🎨 Nâng Cấp Có Thể

- [ ] Âm thanh (eat, split, merge, death, explosion, powerup, boss warning)
- [ ] Thêm powerup: Shield (invincibility), Magnet (auto-collect), Invisibility
- [ ] Boss patterns: Multiple phases, special attacks, summon minions
- [ ] Leaderboard persistent (localStorage + session tracking)
- [ ] Particle effects (trail, explosion, merge animation, speed boost aura)
- [ ] Skin system (custom colors, patterns, emoji faces)
- [ ] Mobile touch controls (joystick + split button)
- [ ] Multiplayer (Socket.io real-time)
- [ ] Achievement system (first kill, size milestones, survival time)
- [ ] Difficulty scaling (spawn rate increases over time)

## 📝 Changelog

### Version 1.0 (Current)
- ✅ Menu scene với name input
- ✅ Momentum-based movement (persistent direction)
- ✅ 3-tier speed system với visual indicators (🚀⚡🐌)
- ✅ Size-based naming: Bimbim → Bánh → Pizza
- ✅ Diminishing growth returns + size threshold
- ✅ Radar HUD với color-coding system
- ✅ Powerup system (speed boost)
- ✅ 6 loại monster với AI độc đáo:
  - Hunter (chase AI)
  - Tank (huge size advantage)
  - Explosive (death explosion)
  - Fast Demon (extreme speed)
  - Plague Demon (split debuff)
  - **Boss "Duy Ngã Độc Tôn"** (invincible, fast, small)
- ✅ Color coding: màu nhạt = food, màu đậm = monster, vàng = powerup
- ✅ Bounce-back collision với mutual pushback
- ✅ Game over + restart flow
- ✅ Score/speed/size name UI với real-time update

### Gameplay Balance
- Monster speed điều chỉnh theo size: nhỏ/vừa = normal, to = slow, boss = fast
- Boss "Duy Ngã Độc Tôn" là thử thách lớn nhất: không thể đánh bại, chỉ có thể trốn
- Food explosion từ Explosive Monster tạo nguồn thức ăn tạm thời
- Speed boost là công cụ sinh tồn quan trọng khi gặp boss/demon

## 📄 License

ISC - Free to use and modify
