/* Centralized custom game state variable managing all core mechanics */
function createGameState(totalLevels = 1) {
  return {
    // Player interactions
    player: {
      x: 0,
      y: 0,
      metal: "gold",
      ink: 100,
      isDrawing: false,
      speed: 290
    },

    // Thermal strips & circuit latch status
    thermalStrips: {
      closedCount: 0,
      totalCount: 0,
      latched: false,
      items: []
    },

    // Heat thresholds
    heat: {
      current: 50,
      ambient: 50,
      coolThreshold: 30,
      latchThreshold: 72,
      overheatThreshold: 92,
      isOverheated: false
    },

    // Countdown timer
    countdown: {
      duration: 60,
      remaining: 60,
      warningAt: 10,
      paused: true
    },

    // Combo & consecutive clean-pass performance system
    combo: {
      count: 1,
      maxCombo: 1,
      streak: 0,
      bestStreak: 0,
      cleanPasses: 0,
      totalPasses: 0,
      timer: 0,
      timeout: 3.5
    },

    // Obstacles
    obstacles: {
      list: [],
      hits: 0,
      cooldown: 0
    },

    // Level progression
    level: {
      index: 0,
      number: 1,
      name: "",
      totalLevels,
      status: "start", // start | playing | level_complete
      score: 0
    }
  };
}
