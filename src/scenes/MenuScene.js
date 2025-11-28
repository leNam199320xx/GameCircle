export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }
  
  create() {
    const w = this.scale.width;
    const h = this.scale.height;
    
    // Background
    this.add.rectangle(w/2, h/2, w, h, 0x111111);
    
    // Title
    this.add.text(w/2, h/3, 'GAME QUẢ BÓNG', {
      fontSize: '48px',
      color: '#44ccff',
      fontStyle: 'bold',
      stroke: '#000',
      strokeThickness: 4
    }).setOrigin(0.5);
    
    // Instructions
    this.add.text(w/2, h/2 - 60, 'Nhập tên nhân vật:', {
      fontSize: '18px',
      color: '#ffffff'
    }).setOrigin(0.5);
    
    // Create HTML input for player name
    const inputContainer = document.createElement('div');
    inputContainer.style.position = 'absolute';
    inputContainer.style.left = '50%';
    inputContainer.style.top = '50%';
    inputContainer.style.transform = 'translate(-50%, -50%)';
    inputContainer.style.zIndex = '1000';
    
    const nameInput = document.createElement('input');
    nameInput.type = 'text';
    nameInput.id = 'playerNameInput';
    nameInput.placeholder = 'Tên của bạn';
    nameInput.maxLength = 15;
    nameInput.style.padding = '10px 20px';
    nameInput.style.fontSize = '16px';
    nameInput.style.border = '2px solid #44ccff';
    nameInput.style.borderRadius = '8px';
    nameInput.style.outline = 'none';
    nameInput.style.textAlign = 'center';
    nameInput.style.backgroundColor = '#222';
    nameInput.style.color = '#fff';
    nameInput.style.width = '250px';
    
    const startBtn = document.createElement('button');
    startBtn.textContent = 'BẮT ĐẦU';
    startBtn.style.marginTop = '20px';
    startBtn.style.padding = '12px 40px';
    startBtn.style.fontSize = '18px';
    startBtn.style.fontWeight = 'bold';
    startBtn.style.border = 'none';
    startBtn.style.borderRadius = '8px';
    startBtn.style.backgroundColor = '#44ccff';
    startBtn.style.color = '#111';
    startBtn.style.cursor = 'pointer';
    startBtn.style.display = 'block';
    startBtn.style.margin = '20px auto 0';
    
    startBtn.onmouseover = () => startBtn.style.backgroundColor = '#66ddff';
    startBtn.onmouseout = () => startBtn.style.backgroundColor = '#44ccff';
    
    const startGame = () => {
      const playerName = nameInput.value.trim() || 'Player';
      inputContainer.remove();
      this.scene.start('BallGame', {playerName});
    };
    
    startBtn.onclick = startGame;
    nameInput.onkeydown = (e) => {
      if (e.key === 'Enter') startGame();
    };
    
    inputContainer.appendChild(nameInput);
    inputContainer.appendChild(startBtn);
    document.body.appendChild(inputContainer);
    
    // Focus input
    setTimeout(() => nameInput.focus(), 100);
    
    // Instructions
    this.add.text(w/2, h - 60, 'Ăn bóng nhỏ để lớn. Tránh bóng to hơn!\nĐiều khiển: WASD / Mũi tên', {
      fontSize: '14px',
      color: '#aaaaaa',
      align: 'center'
    }).setOrigin(0.5);
  }
}
