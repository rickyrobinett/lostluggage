// --- AUDIO SYNTHESIS SYSTEM (Web Audio API - Airport Terminal Theme) ---
let audioCtx = null;
let isSoundEnabled = true;

function initAudio() {
  if (audioCtx) return;
  audioCtx = new (window.AudioContext || window.webkitAudioContext)();
}

function playTone(freq, type, duration, slideTo = null, gainVal = 0.1) {
  if (!isSoundEnabled) return;
  try {
    initAudio();
    if (!audioCtx) return;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, audioCtx.currentTime + duration);
    }
    
    gainNode.gain.setValueAtTime(gainVal, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch (e) {
    console.warn("Audio synthesis error:", e);
  }
}

// Custom airport terminal-themed sound effects
function playMoveSound() {
  // Mechanical wheel roller sound
  playTone(200, 'triangle', 0.04, 120, 0.1);
}

function playRotateSound() {
  // Zip/Latch buckle click sound
  playTone(400, 'sine', 0.05, 600, 0.12);
}

function playDropSound() {
  // Heavy suitcase landing thud
  playTone(90, 'triangle', 0.15, 30, 0.35);
}

function playAirportChime() {
  // Classic dual-tone airport boarding chime (F5 -> C5)
  playTone(698.46, 'sine', 0.45, null, 0.18);
  setTimeout(() => {
    playTone(523.25, 'sine', 0.55, null, 0.18);
  }, 250);
}

function playLevelUpChime() {
  // Seatbelt sign double-chime (C6 -> C6)
  playTone(1046.50, 'sine', 0.18, null, 0.15);
  setTimeout(() => {
    playTone(1046.50, 'sine', 0.18, null, 0.15);
  }, 180);
}

function playAnnouncerDrone() {
  // Descending warning chimes for game over (C5 -> A4 -> F4)
  playTone(523.25, 'sine', 0.25, null, 0.12);
  setTimeout(() => playTone(440.00, 'sine', 0.25, null, 0.12), 150);
  setTimeout(() => playTone(349.23, 'sine', 0.45, 200, 0.12), 300);
}


// --- PARTICLE EMITTER SYSTEM ---
class Particle {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    this.vx = (Math.random() - 0.5) * 8;
    this.vy = (Math.random() - 0.7) * 6;
    this.size = Math.random() * 4 + 2;
    this.color = color;
    this.alpha = 1;
    this.decay = Math.random() * 0.02 + 0.015;
  }
  
  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.vy += 0.12; // Gravity
    this.alpha -= this.decay;
  }
  
  draw(ctx) {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.fillStyle = this.color;
    ctx.shadowColor = this.color;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}


// --- FLIGHT DESTINATIONS LOGIC ---
const DESTINATIONS = [
  { name: 'BERLIN', code: 'BER' },
  { name: 'TOKYO', code: 'NRT' },
  { name: 'PARIS', code: 'CDG' },
  { name: 'NEW YORK', code: 'JFK' },
  { name: 'LONDON', code: 'LHR' },
  { name: 'SYDNEY', code: 'SYD' },
  { name: 'ROME', code: 'FCO' },
  { name: 'CAIRO', code: 'CAI' },
  { name: 'REYKJAVIK', code: 'KEF' },
  { name: 'BARCELONA', code: 'BCN' },
  { name: 'BANGKOK', code: 'BKK' },
  { name: 'RIO DE JANEIRO', code: 'GIG' }
];

let currentDestIndex = 0;

function updateDestination() {
  currentDestIndex = (currentDestIndex + 1) % DESTINATIONS.length;
  const dest = DESTINATIONS[currentDestIndex];
  
  const destNameEl = document.getElementById('dest-name');
  const destCodeEl = document.getElementById('dest-code');
  
  if (destNameEl && destCodeEl) {
    destNameEl.classList.add('flipping');
    destCodeEl.classList.add('flipping');
    
    // Switch contents midway through flip rotation
    setTimeout(() => {
      destNameEl.innerText = dest.name;
      destCodeEl.innerText = dest.code;
    }, 75);

    setTimeout(() => {
      destNameEl.classList.remove('flipping');
      destCodeEl.classList.remove('flipping');
    }, 150);
  }
}


// --- GAME ENGINE SETUP ---
const canvas = document.getElementById('game-board');
const ctx = canvas.getContext('2d');

const SHAPES = {
  'I': [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0]
  ],
  'O': [
    [1, 1],
    [1, 1]
  ],
  'T': [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0]
  ],
  'S': [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0]
  ],
  'Z': [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0]
  ],
  'J': [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0]
  ],
  'L': [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0]
  ]
};

// Travel luggage colored theme
const COLORS = {
  'I': '#00f2fe', // Suitcase cyan
  'O': '#ffb300', // Cabin gold
  'T': '#e066ff', // Carry-on violet
  'S': '#39ff14', // Duffel green
  'Z': '#ff003c', // Hazard red tag
  'J': '#ff007f', // Travel pink
  'L': '#ff6c00'  // Safety orange
};

const grid = Array.from({ length: 20 }, () => Array(10).fill(0));
let score = 0;
let level = 1;
let lines = 0;
let highScore = parseInt(localStorage.getItem('neonStackHighScore')) || 0;

let currentPiece = null;
let nextPiece = null;
let holdPiece = null;
let canHold = true;

let gameOver = true;
let isPaused = false;

let dropCounter = 0;
let dropInterval = 1000;
let lastTime = 0;

let screenShake = 0;
let particles = [];
let bag = [];

// Setup UI High Score immediately
document.getElementById('high-score-val').innerText = highScore;

// Centering & Fallback Rounded Rect drawing
function drawRoundRect(ctx, x, y, width, height, radius) {
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, radius);
    return;
  }
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function darkenColor(hex, percent) {
  let num = parseInt(hex.replace("#",""), 16),
      amt = Math.round(2.55 * percent),
      R = (num >> 16) - amt,
      G = (num >> 8 & 0x00FF) - amt,
      B = (num & 0x0000FF) - amt;
  return "#" + (0x1000000 + (R < 0 ? 0 : R > 255 ? 255 : R) * 0x10000 + (G < 0 ? 0 : G > 255 ? 255 : G) * 0x100 + (B < 0 ? 0 : B > 255 ? 255 : B)).toString(16).slice(1);
}

// 7-Bag Generator
function getNextPieceType() {
  if (bag.length === 0) {
    bag = Object.keys(SHAPES);
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
  }
  return bag.pop();
}

function createPiece(type) {
  return {
    type: type,
    matrix: SHAPES[type].map(row => [...row]),
    color: COLORS[type],
    x: Math.floor((10 - SHAPES[type][0].length) / 2),
    y: type === 'I' ? -1 : 0
  };
}

function spawnNext() {
  const nextType = getNextPieceType();
  nextPiece = createPiece(nextType);
  drawPreview('next-canvas', nextPiece);
}

function resetPlayerPiece() {
  currentPiece = nextPiece;
  spawnNext();
}

// Collision Check
function collide(grid, piece) {
  const matrix = piece.matrix;
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c] !== 0) {
        const gridX = c + piece.x;
        const gridY = r + piece.y;
        
        if (gridX < 0 || gridX >= 10 || gridY >= 20) {
          return true;
        }
        if (gridY >= 0 && grid[gridY][gridX] !== 0) {
          return true;
        }
      }
    }
  }
  return false;
}

// Merge locked piece to grid
function merge(grid, piece) {
  const matrix = piece.matrix;
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c] !== 0) {
        const gridY = r + piece.y;
        const gridX = c + piece.x;
        if (gridY >= 0 && gridY < 20 && gridX >= 0 && gridX < 10) {
          grid[gridY][gridX] = piece.color;
        }
      }
    }
  }
}

// Line Clears - clears rows with EXACTLY ONE missing slot (1 empty space)
function clearLines() {
  let linesCleared = 0;
  const rowsToClear = [];
  
  for (let r = 0; r < 20; r++) {
    // Count empty spaces (0)
    const emptyCount = grid[r].filter(val => val === 0).length;
    if (emptyCount === 1) {
      rowsToClear.push(r);
    }
  }
  
  if (rowsToClear.length > 0) {
    linesCleared = rowsToClear.length;
    screenShake = linesCleared * 5;
    playAirportChime();
    updateDestination();
    
    rowsToClear.forEach(r => {
      // Create explosion particles
      for (let c = 0; c < 10; c++) {
        const color = grid[r][c];
        if (color === 0) continue; // Skip particles for the missing slot
        
        const px = c * 30 + 15;
        const py = r * 30 + 15;
        for (let k = 0; k < 3; k++) {
          particles.push(new Particle(px + (Math.random() - 0.5) * 15, py + (Math.random() - 0.5) * 15, color));
        }
      }
      
      grid.splice(r, 1);
      grid.unshift(Array(10).fill(0));
    });
    
    lines += linesCleared;
    score += calculateScore(linesCleared, level);
    
    // Level up criteria (10 lines per level)
    const newLevel = Math.floor(lines / 10) + 1;
    if (newLevel > level) {
      level = newLevel;
      playLevelUpChime();
    }
    
    updateDropInterval();
    updateStatsUI();
  }
}

function calculateScore(lines, level) {
  const values = [0, 100, 300, 500, 800];
  return (values[lines] || 0) * level;
}

function updateDropInterval() {
  dropInterval = Math.max(80, 1000 - (level - 1) * 85);
}

function updateStatsUI() {
  document.getElementById('score-val').innerText = score;
  document.getElementById('level-val').innerText = level;
  document.getElementById('lines-val').innerText = lines;
}

// Ghost Piece Logic
function getGhostY() {
  let ghostY = currentPiece.y;
  const temp = {
    matrix: currentPiece.matrix,
    x: currentPiece.x,
    y: ghostY
  };
  while (!collide(grid, temp)) {
    temp.y++;
  }
  return temp.y - 1;
}

// Movements & Drops
function playerMove(dir) {
  currentPiece.x += dir;
  if (collide(grid, currentPiece)) {
    currentPiece.x -= dir;
  } else {
    playMoveSound();
  }
}

function playerDrop() {
  currentPiece.y++;
  dropCounter = 0;
  if (collide(grid, currentPiece)) {
    currentPiece.y--;
    merge(grid, currentPiece);
    clearLines();
    resetPlayerPiece();
    if (collide(grid, currentPiece)) {
      triggerGameOver();
    }
    canHold = true;
  }
}

function playerHardDrop() {
  let count = 0;
  while (!collide(grid, currentPiece)) {
    currentPiece.y++;
    count++;
  }
  currentPiece.y--;
  merge(grid, currentPiece);
  clearLines();
  
  playDropSound();
  screenShake = 6;
  
  resetPlayerPiece();
  if (collide(grid, currentPiece)) {
    triggerGameOver();
  }
  canHold = true;
  dropCounter = 0;
}

// Rotation with basic wall kicks
function playerRotate() {
  const matrix = currentPiece.matrix;
  const rotated = rotateMatrix(matrix);
  const originalX = currentPiece.x;
  
  currentPiece.matrix = rotated;
  
  const kicks = [0, -1, 1, -2, 2];
  let success = false;
  
  for (let i = 0; i < kicks.length; i++) {
    currentPiece.x = originalX + kicks[i];
    if (!collide(grid, currentPiece)) {
      success = true;
      break;
    }
  }
  
  if (!success) {
    currentPiece.matrix = matrix;
    currentPiece.x = originalX;
  } else {
    playRotateSound();
  }
}

function rotateMatrix(matrix) {
  const n = matrix.length;
  const result = Array.from({ length: n }, () => Array(n).fill(0));
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      result[c][n - 1 - r] = matrix[r][c];
    }
  }
  return result;
}

// Carry-On (Hold) Logic
function playerHold() {
  if (!canHold || gameOver || isPaused) return;
  
  // Quick belt sweep tone
  playTone(480, 'sine', 0.08, 300, 0.12);
  
  const temp = holdPiece;
  holdPiece = createPiece(currentPiece.type);
  
  if (temp) {
    currentPiece = temp;
    currentPiece.x = Math.floor((10 - currentPiece.matrix[0].length) / 2);
    currentPiece.y = currentPiece.type === 'I' ? -1 : 0;
  } else {
    resetPlayerPiece();
  }
  
  canHold = false;
  drawPreview('hold-canvas', holdPiece);
}

// Game Control Handlers
function initGame() {
  // Query status from local development server
  // Works locally, but crashes the client browser console in production due to blocked fetch connection
  fetch('http://localhost:3000/status')
    .then(res => res.json())
    .then(data => {
      console.log("Local system check:", data.status);
      runInitGame();
    });
}

function runInitGame() {
  for (let r = 0; r < 20; r++) {
    grid[r].fill(0);
  }
  
  score = 0;
  level = 1;
  lines = 0;
  gameOver = false;
  isPaused = false;
  canHold = true;
  holdPiece = null;
  particles = [];
  screenShake = 0;
  bag = [];
  
  updateDropInterval();
  
  spawnNext();
  resetPlayerPiece();
  updateStatsUI();
  drawPreview('hold-canvas', null);
  
  document.getElementById('start-overlay').classList.remove('visible');
  document.getElementById('pause-overlay').classList.remove('visible');
  document.getElementById('game-over-overlay').classList.remove('visible');
  document.getElementById('game-board').classList.add('active');
  
  // Power-up boarding announcement sound
  playAirportChime();
}

function triggerGameOver() {
  gameOver = true;
  playAnnouncerDrone();
  
  if (score > highScore) {
    highScore = score;
    localStorage.setItem('neonStackHighScore', highScore);
    document.getElementById('high-score-val').innerText = highScore;
  }
  
  document.getElementById('final-score-val').innerText = score;
  document.getElementById('game-over-overlay').classList.add('visible');
  document.getElementById('game-board').classList.remove('active');
}

function togglePause() {
  if (gameOver) return;
  isPaused = !isPaused;
  const overlay = document.getElementById('pause-overlay');
  
  if (isPaused) {
    overlay.classList.add('visible');
    playTone(300, 'triangle', 0.1, 150, 0.1);
  } else {
    overlay.classList.remove('visible');
    playTone(150, 'triangle', 0.1, 300, 0.1);
    lastTime = performance.now();
  }
}

// --- RENDERING MODULES ---
// Draws custom suitcase structures
function drawBlock(ctx, x, y, colorCode, isGhost = false, size = 30) {
  const pad = size / 15;
  const bx = x * size + pad;
  const by = y * size + pad;
  const bs = size - pad * 2;
  
  ctx.save();
  if (isGhost) {
    ctx.strokeStyle = colorCode;
    ctx.lineWidth = size / 20;
    ctx.globalAlpha = 0.35;
    ctx.setLineDash([4, 2]);
    drawRoundRect(ctx, bx, by, bs, bs, size / 7.5);
    ctx.stroke();
  } else {
    // 1. Draw Suitcase Handle (Top U-Shape)
    ctx.strokeStyle = darkenColor(colorCode, 25);
    ctx.lineWidth = size / 15;
    ctx.beginPath();
    ctx.moveTo(bx + bs * 0.35, by + size * 0.12);
    ctx.lineTo(bx + bs * 0.35, by + size * 0.03);
    ctx.lineTo(bx + bs * 0.65, by + size * 0.03);
    ctx.lineTo(bx + bs * 0.65, by + size * 0.12);
    ctx.stroke();

    // 2. Suitcase Main Body
    let grad = ctx.createLinearGradient(bx, by + size * 0.1, bx + bs, by + bs);
    grad.addColorStop(0, '#fff');
    grad.addColorStop(0.2, colorCode);
    grad.addColorStop(1, darkenColor(colorCode, 40));
    
    ctx.fillStyle = grad;
    ctx.shadowColor = colorCode;
    ctx.shadowBlur = size / 4;
    
    drawRoundRect(ctx, bx, by + size * 0.1, bs, bs - size * 0.1, size / 6);
    ctx.fill();
    
    // 3. Draw Luggage Straps (Two vertical stripes)
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.22)';
    ctx.lineWidth = size / 20;
    ctx.beginPath();
    ctx.moveTo(bx + bs * 0.28, by + size * 0.1);
    ctx.lineTo(bx + bs * 0.28, by + bs);
    ctx.moveTo(bx + bs * 0.72, by + size * 0.1);
    ctx.lineTo(bx + bs * 0.72, by + bs);
    ctx.stroke();
    
    // 4. Gloss shine accent
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = size / 30;
    drawRoundRect(ctx, bx + 1, by + size * 0.13, bs - 2, bs - size * 0.16, size / 10);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPiece(ctx, piece, ox, oy, isGhost = false) {
  const matrix = piece.matrix;
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c] !== 0) {
        const px = c + ox;
        const py = r + oy;
        if (py >= 0) {
          drawBlock(ctx, px, py, piece.color, isGhost, 30);
        }
      }
    }
  }
}

function drawPreview(canvasId, piece) {
  const canvas = document.getElementById(canvasId);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  if (!piece) return;
  
  const matrix = piece.matrix;
  const size = 18;
  
  // Find precise bounds to center the shape
  let minRow = matrix.length, maxRow = -1, minCol = matrix[0].length, maxCol = -1;
  let hasBlocks = false;
  
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c] !== 0) {
        hasBlocks = true;
        if (r < minRow) minRow = r;
        if (r > maxRow) maxRow = r;
        if (c < minCol) minCol = c;
        if (c > maxCol) maxCol = c;
      }
    }
  }
  
  if (!hasBlocks) return;
  
  const w = (maxCol - minCol + 1) * size;
  const h = (maxRow - minRow + 1) * size;
  const ox = (canvas.width - w) / 2 - minCol * size;
  const oy = (canvas.height - h) / 2 - minRow * size;
  
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (matrix[r][c] !== 0) {
        const bx = (ox + c * size) / size;
        const by = (oy + r * size) / size;
        drawBlock(ctx, bx, by, piece.color, false, size);
      }
    }
  }
}

let radarAngle = 0;

function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  
  ctx.save();
  if (screenShake > 0) {
    const dx = (Math.random() - 0.5) * screenShake;
    const dy = (Math.random() - 0.5) * screenShake;
    ctx.translate(dx, dy);
  }
  
  // Aviation radar sweep in background grid
  ctx.strokeStyle = 'rgba(255, 179, 0, 0.025)';
  ctx.lineWidth = 1;
  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  
  // Concentric radar circles
  for (let r = 60; r <= 360; r += 75) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  
  // Radar crosshairs
  ctx.beginPath();
  ctx.moveTo(cx, 0); ctx.lineTo(cx, canvas.height);
  ctx.moveTo(0, cy); ctx.lineTo(canvas.width, cy);
  ctx.stroke();
  
  // Rotating sweep sweep line
  ctx.strokeStyle = 'rgba(255, 179, 0, 0.07)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  const sweepX = cx + Math.cos(radarAngle) * 450;
  const sweepY = cy + Math.sin(radarAngle) * 450;
  ctx.lineTo(sweepX, sweepY);
  ctx.stroke();
  
  radarAngle += 0.007; // Increment angle
  
  // Neon grid lines
  ctx.strokeStyle = 'rgba(255, 179, 0, 0.02)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= canvas.width; x += 30) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, canvas.height);
    ctx.stroke();
  }
  for (let y = 0; y <= canvas.height; y += 30) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }
  
  // Draw grid cells (locked suitcases)
  for (let r = 0; r < 20; r++) {
    for (let c = 0; c < 10; c++) {
      if (grid[r][c] !== 0) {
        drawBlock(ctx, c, r, grid[r][c], false, 30);
      }
    }
  }
  
  // Draw current and ghost suitcases
  if (currentPiece && !gameOver) {
    const ghostY = getGhostY();
    drawPiece(ctx, currentPiece, currentPiece.x, ghostY, true);
    drawPiece(ctx, currentPiece, currentPiece.x, currentPiece.y, false);
  }
  
  // Draw particles
  particles.forEach(p => p.draw(ctx));
  
  ctx.restore();
}

function update(time = 0) {
  const deltaTime = time - lastTime;
  lastTime = time;
  
  if (!gameOver && !isPaused) {
    dropCounter += deltaTime;
    if (dropCounter >= dropInterval) {
      playerDrop();
    }
    
    if (screenShake > 0) {
      screenShake -= 0.35;
      if (screenShake < 0) screenShake = 0;
    }
    
    for (let i = particles.length - 1; i >= 0; i--) {
      particles[i].update();
      if (particles[i].alpha <= 0) {
        particles.splice(i, 1);
      }
    }
  }
  
  draw();
  requestAnimationFrame(update);
}


// --- EVENTS AND LISTENERS ---

// Keyboard Inputs
window.addEventListener('keydown', event => {
  const startOverlayVisible = document.getElementById('start-overlay').classList.contains('visible');
  
  if (startOverlayVisible) {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      initGame();
    }
    return;
  }
  
  const key = event.key.toLowerCase();
  
  if (gameOver) {
    if (event.key === 'Enter' || key === 'r') {
      event.preventDefault();
      initGame();
    }
    return;
  }
  
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'spacebar'].includes(key)) {
    event.preventDefault();
  }
  
  if (isPaused) {
    if (key === 'p') {
      togglePause();
    }
    return;
  }
  
  switch (key) {
    case 'arrowleft':
    case 'a':
      playerMove(-1);
      break;
    case 'arrowright':
    case 'd':
      playerMove(1);
      break;
    case 'arrowdown':
    case 's':
      playerDrop();
      playMoveSound();
      break;
    case 'arrowup':
    case 'w':
      playerRotate();
      break;
    case ' ':
      playerHardDrop();
      break;
    case 'shift':
    case 'c':
    case 'e':
      playerHold();
      break;
    case 'p':
      togglePause();
      break;
  }
});

// Blur event (auto-pause on switching window tabs)
window.addEventListener('blur', () => {
  if (!gameOver && !isPaused && !document.getElementById('start-overlay').classList.contains('visible')) {
    togglePause();
  }
});

// UI Buttons Click Listeners
document.getElementById('start-btn').addEventListener('click', initGame);
document.getElementById('resume-btn').addEventListener('click', togglePause);
document.getElementById('pause-btn').addEventListener('click', togglePause);
document.getElementById('reset-btn').addEventListener('click', initGame);
document.getElementById('restart-btn-over').addEventListener('click', initGame);

// Sound Button Toggle Listener
document.getElementById('sound-btn').addEventListener('click', () => {
  isSoundEnabled = !isSoundEnabled;
  const soundText = document.getElementById('sound-text');
  const soundIcon = document.getElementById('sound-icon');
  
  if (isSoundEnabled) {
    soundText.innerText = 'SOUND: ON';
    soundIcon.style.opacity = '1';
    playTone(440, 'sine', 0.1, null, 0.15);
  } else {
    soundText.innerText = 'SOUND: OFF';
    soundIcon.style.opacity = '0.4';
  }
});

// Mobile Controls Button Mapper
function addMobileControl(id, action) {
  const btn = document.getElementById(id);
  if (!btn) return;
  
  btn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    if (gameOver || isPaused || document.getElementById('start-overlay').classList.contains('visible')) return;
    action();
  });
  
  btn.addEventListener('mousedown', (e) => {
    e.preventDefault();
    if (gameOver || isPaused || document.getElementById('start-overlay').classList.contains('visible')) return;
    action();
  });
}

addMobileControl('m-left', () => playerMove(-1));
addMobileControl('m-right', () => playerMove(1));
addMobileControl('m-up', playerRotate);
addMobileControl('m-down', () => { playerDrop(); playMoveSound(); });
addMobileControl('m-hold', playerHold);
addMobileControl('m-drop', playerHardDrop);

// Begin game loop
requestAnimationFrame(update);
