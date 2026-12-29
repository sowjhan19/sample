/* Bootstrapper connecting DOM UI controls to the Game instance */
document.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("game-canvas");
  const hud = document.getElementById("hud");
  const startScreen = document.getElementById("start-screen");
  const levelScreen = document.getElementById("level-screen");
  const loseScreen = document.getElementById("lose-screen");
  const loseScore = document.getElementById("lose-score");

  const scoreEl = document.getElementById("score-value");
  const comboEl = document.getElementById("combo-value");
  const levelEl = document.getElementById("level-value");
  const timerEl = document.getElementById("timer-value");
  const heatEl = document.getElementById("heat-value");
  const heatBar = document.getElementById("heat-bar");
  const latchBadge = document.getElementById("latch-badge");
  const latchValue = document.getElementById("latch-value");
  const metalToggle = document.getElementById("metal-toggle");
  const metalLabel = document.getElementById("metal-label");
  const inkBar = document.getElementById("ink-bar");
  const levelTitle = document.getElementById("level-title");
  const levelScore = document.getElementById("level-score");
  const levelStats = document.getElementById("level-stats");

  const ui = {
    showHUD() {
      startScreen.classList.add("hidden");
      levelScreen.classList.add("hidden");
      loseScreen.classList.add("hidden");
      hud.classList.remove("hidden");
    },
    showLose(score) {
      loseScore.textContent = score;
      loseScreen.classList.remove("hidden");
    },
    showLevelComplete(name, score, stats = null) {
      levelTitle.textContent = name;
      levelScore.textContent = score;
      if (levelStats && stats) {
        levelStats.textContent = `Streak: ${stats.streak} (Best: ${stats.bestStreak})  •  Clean Passes: ${stats.cleanPasses}/${stats.totalPasses}`;
      }
      levelScreen.classList.remove("hidden");
    },
    update(game) {
      scoreEl.textContent = game.score;
      comboEl.textContent = `x${game.combo}`;
      levelEl.textContent = game.levelIndex + 1;

      const metal = game.brush.metal;
      metalLabel.textContent = CONFIG.METALS[metal].name;
      metalToggle.classList.toggle("gold", metal === "gold");
      metalToggle.classList.toggle("silver", metal === "silver");
      this.updateInk(game.brush.ink, metal);
    },
    updateInk(ink, metal) {
      inkBar.style.width = `${Math.max(0, Math.min(100, ink))}%`;
      inkBar.classList.toggle("gold", metal === "gold");
      inkBar.classList.toggle("silver", metal === "silver");
    },
    updateLiveHUD(timeLeft, heatPct, closed, total) {
      const secs = Math.ceil(timeLeft);
      timerEl.textContent = `${secs}s`;
      timerEl.classList.toggle("warning", secs <= 10);

      const clampedHeat = Math.max(0, Math.min(100, heatPct));
      heatEl.textContent = `${Math.round(clampedHeat)}°`;
      heatBar.style.width = `${clampedHeat}%`;

      const isLatched = total > 0 && closed === total;
      latchBadge.classList.toggle("latched", isLatched);
      latchBadge.classList.toggle("open", !isLatched);
      latchValue.textContent = isLatched ? `LATCHED ${closed}/${total}` : `OPEN ${closed}/${total}`;
    }
  };

  const game = new Game(canvas, ui);

  document.getElementById("start-btn").addEventListener("click", () => game.start());
  document.getElementById("next-level-btn").addEventListener("click", () => game.nextLevel());
  document.getElementById("win-restart-btn").addEventListener("click", () => game.restartLevel());
  document.getElementById("retry-btn").addEventListener("click", () => game.restartLevel());
  metalToggle.addEventListener("click", () => game.toggleMetal());
});
