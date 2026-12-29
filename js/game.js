/* Core game loop, rendering, collision detection, and state management */
class Game {
  constructor(canvas, ui) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.ui = ui;

    this.sound = new SoundEngine();
    this.brush = new CalligraphyBrush();

    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);

    this.state = "start"; // start | playing | level_complete
    this.levelIndex = 0;
    this.score = 0;
    this.combo = 1;

    this.seals = [];
    this.particles = [];
    this.popups = [];
    this.lastTime = 0;

    this.input = new InputHandler(canvas, {
      onStrokeStart: (x, y) => this._handleStrokeStart(x, y),
      onStrokeMove: (x, y) => this._handleStrokeMove(x, y),
      onStrokeEnd: () => {},
      onToggleMetal: () => this.toggleMetal(),
      onResetLevel: () => this.loadLevel(this.levelIndex)
    });

    this.resize();
    window.addEventListener("resize", () => this.resize());
    this.loadLevel(0);
    requestAnimationFrame((t) => this.loop(t));
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

    if (this.seals.length > 0 && LEVELS[this.levelIndex]) {
      const def = LEVELS[this.levelIndex];
      def.seals.forEach((s, i) => {
        if (this.seals[i]) {
          this.seals[i].x = s.x * this.width;
          this.seals[i].y = s.y * this.height;
        }
      });
    }
  }

  start() {
    this.sound.unlock();
    this.state = "playing";
    this.score = 0;
    this.combo = 1;
    this.levelIndex = 0;
    this.loadLevel(0);
    this.ui.showHUD();
    this.ui.update(this);
  }

  nextLevel() {
    this.levelIndex = (this.levelIndex + 1) % LEVELS.length;
    this.state = "playing";
    this.loadLevel(this.levelIndex);
    this.ui.showHUD();
    this.ui.update(this);
  }

  loadLevel(index) {
    const def = LEVELS[index];
    this.brush.clear();
    this.particles = [];
    this.popups = [];
    this.seals = def.seals.map((s) => new Seal(s.x * this.width, s.y * this.height, s.metal));
    this.ui.update(this);
  }

  toggleMetal() {
    if (this.state !== "playing") return;
    const metal = this.brush.toggleMetal();
    this.sound.playSwitch(metal);
    this.ui.update(this);
  }

  _handleStrokeStart(x, y) {
    if (this.state !== "playing") return;
    this.sound.unlock();
    this.brush.startStroke(x, y);
    this._checkCollisions(x, y);
  }

  _handleStrokeMove(x, y) {
    if (this.state !== "playing") return;
    this.brush.addPoint(x, y);
    this._checkCollisions(x, y);
  }

  _checkCollisions(x, y) {
    for (const seal of this.seals) {
      if (seal.completed || seal.hitCooldown > 0) continue;
      const dist = Math.hypot(x - seal.x, y - seal.y);
      if (dist <= seal.radius + CONFIG.GAME.hitPadding) {
        if (seal.metal === this.brush.metal) {
          seal.completed = true;
          const gained = CONFIG.GAME.baseScore * this.combo;
          this.score += gained;
          this.combo += 1;
          this.brush.ink = Math.min(100, this.brush.ink + 20);
          this.sound.playHit(seal.metal, this.combo);

          for (let i = 0; i < 18; i++) {
            this.particles.push(new SparkParticle(seal.x, seal.y, seal.metal));
          }
          this.popups.push(
            new FloatingText(seal.x, seal.y - 18, `+${gained}`, CONFIG.METALS[seal.metal].light)
          );
          this.ui.update(this);

          if (this.seals.every((s) => s.completed)) {
            this.state = "level_complete";
            this.ui.showLevelComplete(LEVELS[this.levelIndex].name, this.score);
          }
        } else {
          seal.hitCooldown = 0.45;
          this.combo = 1;
          this.sound.playMismatch();
          this.popups.push(new FloatingText(seal.x, seal.y - 18, "WRONG METAL", "#e06c75"));
          this.ui.update(this);
        }
      }
    }
  }

  update(dt) {
    this.brush.update(dt, this.input.isDrawing);
    this.seals.forEach((s) => s.update(dt));
    this.particles = this.particles.filter((p) => p.update(dt));
    this.popups = this.popups.filter((p) => p.update(dt));

    if (this.state === "playing") {
      this.ui.updateInk(this.brush.ink, this.brush.metal);
    }
  }

  renderBackground() {
    const ctx = this.ctx;
    const grad = ctx.createRadialGradient(
      this.width * 0.5,
      this.height * 0.45,
      40,
      this.width * 0.5,
      this.height * 0.5,
      Math.max(this.width, this.height) * 0.7
    );
    grad.addColorStop(0, "#1f1d24");
    grad.addColorStop(1, "#0f0f12");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    // Subtle calligraphy guide grid
    ctx.save();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.035)";
    ctx.lineWidth = 1;
    const step = 64;
    for (let x = step; x < this.width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, this.height);
      ctx.stroke();
    }
    for (let y = step; y < this.height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(this.width, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  renderGuideLine() {
    if (this.seals.length < 2) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.setLineDash([6, 10]);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(this.seals[0].x, this.seals[0].y);
    for (let i = 1; i < this.seals.length; i++) {
      ctx.lineTo(this.seals[i].x, this.seals[i].y);
    }
    ctx.stroke();
    ctx.restore();
  }

  render() {
    this.renderBackground();
    this.renderGuideLine();
    this.seals.forEach((s) => s.render(this.ctx, this.brush.metal));
    this.brush.render(this.ctx);
    this.particles.forEach((p) => p.render(this.ctx));
    this.popups.forEach((p) => p.render(this.ctx));
  }

  loop(timestamp) {
    const dt = Math.min(0.05, (timestamp - (this.lastTime || timestamp)) / 1000);
    this.lastTime = timestamp;
    this.update(dt);
    this.render();
    requestAnimationFrame((t) => this.loop(t));
  }
}
