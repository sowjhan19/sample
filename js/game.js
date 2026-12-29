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
    this.studio = new ParchmentStudio(this.width, this.height);

    this.state = "start"; // start | playing | level_complete
    this.levelIndex = 0;
    this.score = 0;
    this.combo = 1;
    this.timeLeft = 60;
    this.levelErrors = 0;
    this.cleanPass = false;
    this.cleanStreak = 0;
    this.bestCleanStreak = 0;
    this.cleanPasses = 0;
    this.totalPasses = 0;
    this.nextLevelTimeBonus = 0;

    // Centralized custom game state variable
    this.gameState = createGameState(LEVELS.length);
    window.GAME_STATE = this.gameState;

    this.seals = [];
    this.particles = [];
    this.popups = [];
    this.lastTime = 0;
    this.keys = new Set();
    this.selectedStripIndex = 0;
    this.draggingStrip = null;

    // Custom JS variables rendered live on the single-screen canvas
    this.sceneVars = {
      sceneTitle: "SINGLE-SCREEN CANVAS",
      playerSpeed: 290,
      collisionMode: "circle", // "circle" | "aabb"
      showHitboxes: true,
      showTelemetry: true,
      collisions: 0,
      lastHit: "none",
      fps: 60
    };

    // Player brush-nib sprite with custom procedural rendering
    this.playerSprite = new Sprite({
      id: "nib",
      x: this.width * 0.16,
      y: this.height * 0.5,
      width: 36,
      height: 36,
      radius: 18,
      metal: this.brush.metal,
      drawFn: (ctx, s) => {
        const palette = CONFIG.METALS[this.brush.metal];
        ctx.fillStyle = s.colliding ? "#ffffff" : palette.light;
        ctx.strokeStyle = palette.dark;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -18);
        ctx.lineTo(13, 6);
        ctx.lineTo(0, 18);
        ctx.lineTo(-13, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#18171c";
        ctx.beginPath();
        ctx.arc(0, 2, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    this.input = new InputHandler(canvas, {
      onStrokeStart: (x, y) => this._handleStrokeStart(x, y),
      onStrokeMove: (x, y) => this._handleStrokeMove(x, y),
      onStrokeEnd: () => {
        this.draggingStrip = null;
      },
      onToggleMetal: () => this.toggleMetal(),
      onResetLevel: () => this.loadLevel(this.levelIndex)
    });

    window.addEventListener("keydown", (e) => {
      const k = e.key.toLowerCase();
      this.keys.add(k);
      if (k === "h") {
        this.sceneVars.showHitboxes = !this.sceneVars.showHitboxes;
      } else if (k === "c") {
        this.sceneVars.collisionMode =
          this.sceneVars.collisionMode === "circle" ? "aabb" : "circle";
      } else if (k === "t") {
        this.sceneVars.showTelemetry = !this.sceneVars.showTelemetry;
      } else if (k === "1") {
        this.selectedStripIndex = 0;
      } else if (k === "2" && this.studio?.strips.length > 1) {
        this.selectedStripIndex = 1;
      } else if (k === "tab" && this.studio?.strips.length) {
        e.preventDefault();
        this.selectedStripIndex = (this.selectedStripIndex + 1) % this.studio.strips.length;
      }
    });
    window.addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));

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
    if (this.studio) this.studio.layout(this.width, this.height, LEVELS[this.levelIndex]);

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

  restartLevel() {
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
    this.timeLeft = (def.timeLimit || 60) + this.nextLevelTimeBonus;
    this.gameState.countdown.duration = this.timeLeft;
    this.nextLevelTimeBonus = 0;
    this.levelErrors = 0;
    this.cleanPass = false;
    this.sceneVars.collisions = 0;
    this.sceneVars.lastHit = "none";
    if (this.studio) this.studio.layout(this.width, this.height, def);
    this.playerSprite.x = this.width * 0.16;
    this.playerSprite.y = this.height * 0.5;
    this.playerSprite.colliding = false;
    this.seals = def.seals.map((s) => new Seal(s.x * this.width, s.y * this.height, s.metal));
    this.sealSprites = def.seals.map(
      (s, i) =>
        new Sprite({
          id: `seal-${i + 1}`,
          x: s.x * this.width,
          y: s.y * this.height,
          vx: (i % 2 === 0 ? 1 : -1) * (24 + i * 6),
          vy: (i % 2 === 0 ? -1 : 1) * (18 + i * 4),
          width: CONFIG.GAME.sealRadius * 2,
          height: CONFIG.GAME.sealRadius * 2,
          radius: CONFIG.GAME.sealRadius,
          metal: s.metal
        })
    );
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
    if (this.studio) {
      const hitIdx = this.studio.strips.findIndex((s) => s.hitTest(x, y));
      if (hitIdx !== -1) {
        this.selectedStripIndex = hitIdx;
        this.draggingStrip = this.studio.strips[hitIdx];
        this.draggingStrip.setTempFromY(y);
        return;
      }
    }
    this.playerSprite.x = x;
    this.playerSprite.y = y;
    this.brush.startStroke(x, y);
    this._checkCollisions(x, y);
  }

  _handleStrokeMove(x, y) {
    if (this.state !== "playing") return;
    if (this.draggingStrip) {
      this.draggingStrip.setTempFromY(y);
      return;
    }
    this.playerSprite.x = x;
    this.playerSprite.y = y;
    const dist = this.brush.addPoint(x, y);

    // Ink Strike bi-metallic mechanism: painting across a strip bends it by metal type
    if (dist > 0 && this.studio) {
      const metal = this.brush.metal;
      for (const strip of this.studio.strips) {
        if (strip.hitTest(x, y)) {
          strip.applyInkStrike(metal, 0.06);
          if (Math.random() < 0.35) {
            this.particles.push(new SparkParticle(x, y, metal));
          }
        }
      }
    }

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
          this.levelErrors += 1;
          this.sound.playMismatch();
          this.popups.push(new FloatingText(seal.x, seal.y - 18, "WRONG METAL", "#e06c75"));
          this.ui.update(this);
        }
      }
    }
  }

  update(dt) {
    this.sceneVars.fps = Math.round(1 / Math.max(0.001, dt));
    this.brush.update(dt, this.input.isDrawing);
    if (this.studio) {
      const selected = this.studio.strips[this.selectedStripIndex];
      if (selected && this.state === "playing") {
        if (this.keys.has("q")) {
          selected.targetTemp = Math.max(0, selected.targetTemp - dt * 1.4);
        }
        if (this.keys.has("e")) {
          selected.targetTemp = Math.min(1, selected.targetTemp + dt * 1.4);
        }
      }
      this.studio.update(dt, this.playerSprite.x, this.playerSprite.y);
      this.sceneVars.circuitsClosed = `${this.studio.getClosedCount()}/${this.studio.strips.length}`;

      // Blotting ink spill sprite collision detection & physical route blocking
      let blockedBySpill = false;
      for (const spill of this.studio.spills) {
        if (this.playerSprite.resolveCircleBlock(spill.x, spill.y, spill.radius)) {
          blockedBySpill = true;
          this.playerSprite.colliding = true;
          if (this.gameState.obstacles.cooldown <= 0 && this.state === "playing") {
            this.gameState.obstacles.cooldown = 0.8;
            this.gameState.obstacles.hits += 1;
            this.levelErrors += 1;
            this.combo = 1;
            this.brush.ink = Math.max(0, this.brush.ink - 18);
            this.sound.playMismatch();
            this.popups.push(
              new FloatingText(this.playerSprite.x, this.playerSprite.y - 20, "BLOCKED!", "#e06c75")
            );
            this.ui.update(this);
          }
        }
      }
      if (this.gameState.obstacles.cooldown > 0) {
        this.gameState.obstacles.cooldown -= dt;
      }
      this.gameState.obstacles.list = this.studio.spills.map((sp) => ({
        id: sp.id,
        x: Math.round(sp.x),
        y: Math.round(sp.y),
        blocking: blockedBySpill
      }));
    }

    // Keyboard movement for the player nib sprite
    if (this.state === "playing") {
      let mx = 0;
      let my = 0;
      if (this.keys.has("arrowleft") || this.keys.has("a")) mx -= 1;
      if (this.keys.has("arrowright") || this.keys.has("d")) mx += 1;
      if (this.keys.has("arrowup") || this.keys.has("w")) my -= 1;
      if (this.keys.has("arrowdown") || this.keys.has("s")) my += 1;
      if (mx !== 0 || my !== 0) {
        const len = Math.hypot(mx, my);
        this.playerSprite.vx = (mx / len) * this.sceneVars.playerSpeed;
        this.playerSprite.vy = (my / len) * this.sceneVars.playerSpeed;
        this.playerSprite.update(dt, { width: this.width, height: this.height });
        this.brush.addPoint(this.playerSprite.x, this.playerSprite.y);
      } else {
        this.playerSprite.vx = 0;
        this.playerSprite.vy = 0;
      }
    }

    // Update moving seal sprites & evaluate sprite-to-sprite collisions
    this.playerSprite.colliding = false;
    const mode = this.sceneVars.collisionMode;
    this.seals.forEach((seal, i) => {
      seal.update(dt);
      const sp = this.sealSprites?.[i];
      if (!sp || seal.completed) return;
      sp.update(dt, { width: this.width, height: this.height });
      seal.x = sp.x;
      seal.y = sp.y;
      sp.colliding = this.playerSprite.intersects(sp, mode);
      if (sp.colliding) {
        this.playerSprite.colliding = true;
        this.sceneVars.collisions += 1;
        this.sceneVars.lastHit = `${sp.id} (${sp.metal})`;
        this._checkCollisions(this.playerSprite.x, this.playerSprite.y);
      }
    });

    this.particles = this.particles.filter((p) => p.update(dt));
    this.popups = this.popups.filter((p) => p.update(dt));

    if (this.state === "playing") {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      if (this.timeLeft <= 0) {
        this.state = "lose";
        this.cleanStreak = 0;
        this.nextLevelTimeBonus = 0;
        this.sound.playMismatch();
        this.ui.showLose(this.score);
        return;
      }

      // Sync centralized gameState variable
      const gs = this.gameState;
      gs.player.x = this.playerSprite.x;
      gs.player.y = this.playerSprite.y;
      gs.player.metal = this.brush.metal;
      gs.player.ink = this.brush.ink;
      gs.player.isDrawing = this.input.isDrawing;
      gs.player.speed = this.sceneVars.playerSpeed;

      gs.countdown.remaining = this.timeLeft;
      gs.countdown.paused = false;

      const total = this.studio ? this.studio.strips.length : 0;
      const closed = this.studio ? this.studio.getClosedCount() : 0;
      const avgHeat =
        this.studio && total > 0
          ? (this.studio.strips.reduce((sum, s) => sum + s.temperature, 0) / total) * 100
          : 50;

      gs.thermalStrips.totalCount = total;
      gs.thermalStrips.closedCount = closed;
      gs.thermalStrips.latched = total > 0 && closed === total;
      gs.thermalStrips.items = this.studio
        ? this.studio.strips.map((s) => ({
            id: s.id,
            temp: Math.round(s.temperature * 100),
            closed: s.closed
          }))
        : [];

      gs.heat.current = Math.round(avgHeat);
      gs.heat.isOverheated = avgHeat >= gs.heat.overheatThreshold;

      gs.combo.count = this.combo;
      gs.combo.maxCombo = Math.max(gs.combo.maxCombo, this.combo);
      gs.combo.streak = this.cleanStreak;
      gs.combo.bestStreak = this.bestCleanStreak;
      gs.combo.cleanPasses = this.cleanPasses;
      gs.combo.totalPasses = this.totalPasses;
      gs.obstacles.hits = this.sceneVars.collisions;

      gs.level.index = this.levelIndex;
      gs.level.number = this.levelIndex + 1;
      gs.level.name = LEVELS[this.levelIndex]?.name || "";
      gs.level.status = this.state;
      gs.level.score = this.score;
      gs.level.errors = this.levelErrors;
      gs.level.cleanPass = this.cleanPass;

      // Track overheat as an error
      if (gs.heat.isOverheated) {
        this.levelErrors += 1;
      }

      // Level 1 Progression: introduce cycling blotting ink spills after first latch is activated
      if (
        this.levelIndex === 0 &&
        this.studio &&
        this.studio.spills.length === 0 &&
        closed >= 1 &&
        closed < total
      ) {
        this.studio.spawnSpills();
        this.popups.push(
          new FloatingText(
            this.width * 0.5,
            this.height * 0.2,
            "INK SPILLS ACTIVE! DODGE!",
            "#f59e0b"
          )
        );
      }

      // Clean Pass Detection & Consecutive Combo Streak System
      if (total > 0 && closed === total) {
        this.totalPasses += 1;
        this.cleanPass = this.levelErrors === 0;
        if (this.cleanPass) {
          this.cleanStreak += 1;
          this.cleanPasses += 1;
          this.bestCleanStreak = Math.max(this.bestCleanStreak, this.cleanStreak);
          this.combo = Math.max(this.combo, this.cleanStreak + 1);
          const levelCfg = LEVELS[this.levelIndex];
          const mult = levelCfg.comboMultiplier || 1;
          const streakBonus = 500 * this.cleanStreak * mult;
          const timeBonus = Math.min(30, (levelCfg.timeBonusPerStreak || 5) * this.cleanStreak);
          this.nextLevelTimeBonus = timeBonus;
          this.timeLeft += timeBonus;
          this.score += streakBonus;
          this.popups.push(
            new FloatingText(
              this.width * 0.5,
              this.height * 0.42,
              `CLEAN PASS x${this.cleanStreak}! +${streakBonus}  +${timeBonus}s`,
              "#ffd166"
            )
          );
        } else {
          this.cleanStreak = 0;
          this.nextLevelTimeBonus = 0;
          this.combo = 1;
        }
        this.state = "level_complete";
        this.sound.playHit("gold", Math.min(8, this.cleanStreak + 2));
        this.ui.showLevelComplete(
          this.cleanPass
            ? `CLEAN PASS x${this.cleanStreak} — ${LEVELS[this.levelIndex].name}`
            : LEVELS[this.levelIndex].name,
          this.score,
          {
            streak: this.cleanStreak,
            bestStreak: this.bestCleanStreak,
            cleanPasses: this.cleanPasses,
            totalPasses: this.totalPasses
          }
        );
      }

      this.ui.updateInk(this.brush.ink, this.brush.metal);
      this.ui.updateLiveHUD(this.timeLeft, avgHeat, closed, total);
    }
  }

  renderBackground() {
    if (this.studio) {
      this.studio.render(this.ctx, this.selectedStripIndex);
      return;
    }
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

  renderCustomVars() {
    if (!this.sceneVars.showTelemetry) return;
    const ctx = this.ctx;
    const lines = [
      `SCENE: ${this.sceneVars.sceneTitle}`,
      `MODE: ${this.sceneVars.collisionMode.toUpperCase()}  [C]`,
      `HITBOX: ${this.sceneVars.showHitboxes ? "ON" : "OFF"}  [H]`,
      `METAL: ${this.brush.metal.toUpperCase()}  [SPACE]`,
      `NIB: (${Math.round(this.playerSprite.x)}, ${Math.round(this.playerSprite.y)})`,
      `COLLISIONS: ${this.sceneVars.collisions}`,
      `LAST HIT: ${this.sceneVars.lastHit}`,
      `FPS: ${this.sceneVars.fps}`
    ];

    const x = 20;
    const y = this.height - lines.length * 18 - 22;
    ctx.save();
    ctx.fillStyle = "rgba(12, 12, 16, 0.72)";
    ctx.strokeStyle = "rgba(212, 175, 55, 0.35)";
    ctx.lineWidth = 1;
    ctx.fillRect(x - 10, y - 16, 250, lines.length * 18 + 18);
    ctx.strokeRect(x - 10, y - 16, 250, lines.length * 18 + 18);

    ctx.font = "12px Consolas, monospace";
    ctx.fillStyle = "#e8e4da";
    lines.forEach((line, i) => {
      ctx.fillText(line, x, y + i * 18);
    });
    ctx.restore();
  }

  render() {
    this.renderBackground();
    this.renderGuideLine();
    this.seals.forEach((s, i) => {
      s.render(this.ctx, this.brush.metal);
      const sp = this.sealSprites?.[i];
      if (sp && !s.completed && this.sceneVars.showHitboxes) {
        sp.visible = false;
        sp.render(this.ctx, true, this.sceneVars.collisionMode);
        sp.visible = true;
      }
    });
    this.brush.render(this.ctx);
    this.playerSprite.render(this.ctx, this.sceneVars.showHitboxes, this.sceneVars.collisionMode);
    this.particles.forEach((p) => p.render(this.ctx));
    this.popups.forEach((p) => p.render(this.ctx));
    this.renderCustomVars();
  }

  loop(timestamp) {
    const dt = Math.min(0.05, (timestamp - (this.lastTime || timestamp)) / 1000);
    this.lastTime = timestamp;
    this.update(dt);
    this.render();
    requestAnimationFrame((t) => this.loop(t));
  }
}
