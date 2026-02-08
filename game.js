/* =====================
   GAME STATE (DECLARE FIRST)
===================== */


/* =====================
   AUDIO
===================== */
const bgMusic = new Audio("bg.mp3");
bgMusic.loop = true;
bgMusic.volume = 0.35;

const coinSound = new Audio("coin.mp3");
coinSound.volume = 0.6;

let gameRunning = false;
let coins = 0;
let frame = 0;

let speed = 2.5;
const maxSpeed = 6;    // slow smooth speed
const gravity = 0.7;

let isMuted = false;
const muteBtn = document.getElementById("muteBtn");


/* =====================
   DOM REFERENCES
===================== */
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");

const rotateScreen = document.getElementById("rotateScreen");
const startScreen = document.getElementById("startScreen");
const startBtn = document.getElementById("startBtn");

const gameOverUI = document.getElementById("gameOver");
const restartBtn = document.getElementById("restartBtn");

const coinScoreEl = document.getElementById("coinScore");
const finalCoinsEl = document.getElementById("finalCoins");

/* =====================
   CANVAS RESIZE
===================== */
function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
resize();

/* =====================
   ORIENTATION CHECK
===================== */
function checkOrientation() {
  if (window.innerHeight > window.innerWidth) {
    rotateScreen.style.display = "flex";
    startScreen.style.display = "none";
    gameRunning = false;
  } else {
    rotateScreen.style.display = "none";
    if (!gameRunning) startScreen.style.display = "flex";
  }
}

muteBtn.addEventListener("click", () => {
  isMuted = !isMuted;

  bgMusic.muted = isMuted;
  coinSound.muted = isMuted;

  muteBtn.textContent = isMuted ? "🔇" : "🔊";
});

window.addEventListener("resize", () => {
  resize();
  checkOrientation();
});

checkOrientation();

/* =====================
   BACKGROUND THEMES
===================== */
const themes = [
  "bg-dark",
  "bg-blue",
  "bg-purple",
  "bg-green",
  "bg-orange",
  "bg-pink"
];

function changeBackground() {
  document.body.className = "";
  const t = themes[Math.floor(Math.random() * themes.length)];
  document.body.classList.add(t);
}

/* =====================
   HUD
===================== */
function updateHUD() {
  coinScoreEl.textContent = `Coins: ${coins}`;
}

/* =====================
   GROUND (MOVING LAND)
===================== */
const ground = {
  h: 60,
  y: 0,
  offset: 0,

  // gap system
  gapX: -1,
  gapWidth: 0,

  update() {
    this.y = canvas.height - this.h;
    this.offset += speed;
    if (this.offset > 40) this.offset = 0;

    // move gap with world
    if (this.gapX !== -1) {
      this.gapX -= speed;

      // gap gone off screen
      if (this.gapX + this.gapWidth < 0) {
        this.gapX = -1;
      }
    }

    // randomly create gap
    if (this.gapX === -1 && Math.random() < 0.005) {
      this.gapWidth = 80 + Math.random() * 60; // 80–140px
      this.gapX = canvas.width;
    }
  },

  draw() {
    ctx.fillStyle = "#020617";

    // left part
    if (this.gapX === -1) {
      ctx.fillRect(0, this.y, canvas.width, this.h);
    } else {
      ctx.fillRect(0, this.y, this.gapX, this.h);

      // right part
      ctx.fillRect(
        this.gapX + this.gapWidth,
        this.y,
        canvas.width - (this.gapX + this.gapWidth),
        this.h
      );
    }

    // stripes
    ctx.fillStyle = "#334155";
    for (let i = 0; i < canvas.width + 40; i += 40) {
      const stripeX = i - this.offset;
      if (
        this.gapX === -1 ||
        stripeX + 20 < this.gapX ||
        stripeX > this.gapX + this.gapWidth
      ) {
        ctx.fillRect(stripeX, this.y, 20, this.h);
      }
    }
  }
};

/* =====================
   PLAYER
===================== */

const player = {
  x: 120,
  y: 0,
  w: 40,
  h: 40,
  vy: 0,
  grounded: false,
  jumpsLeft: 2,

  update() {
    // gravity
    this.vy += gravity;
    this.y += this.vy;

    /* =====================
       GROUND COLLISION (WITH GAP)
    ===================== */
    const onGroundY = this.y + this.h >= ground.y;
    const inGap =
      ground.gapX !== -1 &&
      this.x + this.w > ground.gapX &&
      this.x < ground.gapX + ground.gapWidth;

    if (onGroundY && !inGap) {
      this.y = ground.y - this.h;
      this.vy = 0;
      this.grounded = true;
      this.jumpsLeft = 2;
    } else {
      this.grounded = false;
    }

    /* =====================
       PLATFORM COLLISION (FALLING ONLY)
    ===================== */
    platforms.forEach(p => {
      if (
        this.vy >= 0 && // 🔥 only when falling
        this.x < p.x + p.w &&
        this.x + this.w > p.x &&
        this.y + this.h <= p.y + 12 &&
        this.y + this.h + this.vy >= p.y
      ) {
        this.y = p.y - this.h;
        this.vy = 0;
        this.grounded = true;
        this.jumpsLeft = 2;
      }
    });

    /* =====================
       GAME OVER (FALL DOWN)
    ===================== */
    if (this.y > canvas.height + 100) {
      endGame();
    }
  },

  draw() {
    const g = ctx.createLinearGradient(
      this.x,
      this.y,
      this.x,
      this.y + this.h
    );
    g.addColorStop(0, "#22c55e");
    g.addColorStop(1, "#16a34a");

    ctx.fillStyle = g;
    ctx.shadowColor = "#22c55e";
    ctx.shadowBlur = 14;
    ctx.fillRect(this.x, this.y, this.w, this.h);
    ctx.shadowBlur = 0;
  },

  jump() {
    if (this.jumpsLeft > 0) {
      this.vy = this.jumpsLeft === 2 ? -14 : -11; // second jump weaker
      this.jumpsLeft--;
      this.grounded = false;
    }
  }
};

/* =====================
   PLATFORMS
===================== */
let platforms = [];

function spawnPlatform() {
  const p = {
    x: canvas.width,
    y: ground.y - (90 + Math.random() * 100),
    w: 160 + Math.random() * 120,
    h: 18
  };
  platforms.push(p);
  spawnCoinsOnPlatform(p);
}

function updatePlatforms() {
  platforms.forEach(p => p.x -= speed);
  platforms = platforms.filter(p => p.x + p.w > 0);

  if (frame % 120 === 0) spawnPlatform();
}

function drawPlatforms() {
  platforms.forEach(p => {
    const g = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
    g.addColorStop(0, "#38bdf8");
    g.addColorStop(1, "#6366f1");

    ctx.fillStyle = g;
    ctx.shadowColor = "#38bdf8";
    ctx.shadowBlur = 8;
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.shadowBlur = 0;
  });
}

/* =====================
   COINS
===================== */
let coinList = [];

function spawnCoinsOnPlatform(p) {
  // platform width ke hisaab se coins
  const maxCoins = Math.floor(p.w / 40); // dynamic
  const count = Math.min(
    maxCoins,
    3 + Math.floor(Math.random() * 3) // 3 to 5 coins
  );

  for (let i = 0; i < count; i++) {
    coinList.push({
      x: p.x + 25 + i * 26,
      y: p.y - 22,
      r: 8,
      collected: false
    });
  }
}

function updateCoins() {
  coinList.forEach(c => c.x -= speed);
  coinList = coinList.filter(c => c.x + c.r > 0 && !c.collected);
}

function drawCoins() {
  coinList.forEach(c => {
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fillStyle = "#facc15";
    ctx.shadowColor = "#facc15";
    ctx.shadowBlur = 10;
    ctx.fill();
    ctx.shadowBlur = 0;
  });
}

function checkCoinCollision() {
  coinList.forEach(c => {
    if (
      !c.collected &&
      player.x < c.x + c.r &&
      player.x + player.w > c.x - c.r &&
      player.y < c.y + c.r &&
      player.y + player.h > c.y - c.r
    ) {
      c.collected = true;
      coins++;
updateHUD();

coinSound.currentTime = 0;
coinSound.play();
      // 🎨 change background every 10 coins
      if (coins % 10 === 0) {
        changeBackground();
      }
      if (coins % 25 === 0 && speed < maxSpeed) {
  speed += 0.2;
}
    }
  });
}

/* =====================
   GAME LOOP
===================== */
function loop() {
  if (!gameRunning) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  frame++;

  ground.update();
  updatePlatforms();
  updateCoins();
  player.update();
  checkCoinCollision();

  ground.draw();
  drawPlatforms();
  drawCoins();
  player.draw();

  requestAnimationFrame(loop);
}

/* =====================
   START / RESTART
===================== */
function startGame() {
bgMusic.currentTime = 0;
bgMusic.play().catch(() => {});
  coins = 0;
  frame = 0;
  platforms = [];
  coinList = [];

  player.y = 0;
  player.vy = 0;

  updateHUD();
  changeBackground();

  startScreen.style.display = "none";
  gameOverUI.style.display = "none";

  gameRunning = true;
  loop();
}

function endGame() {
  if (!gameRunning) return; // 🔒 double call protection

  gameRunning = false;

  // 🔊 stop background music
  bgMusic.pause();

  // 🎮 show final score
  finalCoinsEl.textContent = `Coins Collected: ${coins}`;

  // 🧹 clear game objects (optional but clean)
  platforms = [];
  coinList = [];

  // 🛑 show game over UI
  gameOverUI.style.display = "flex";
}

startBtn.addEventListener("click", startGame);
restartBtn.addEventListener("click", startGame);



/* =====================
   INPUT
===================== */
window.addEventListener("pointerdown", () => {
  if (gameRunning) player.jump();
});
