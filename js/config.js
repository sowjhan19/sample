/* Central configuration & bimetallic color palette */
const CONFIG = {
  METALS: {
    gold: {
      name: "GOLD",
      primary: "#d4af37",
      light: "#f6dc8d",
      dark: "#8c6a15",
      glow: "rgba(212, 175, 55, 0.45)",
      inkEdge: "rgba(246, 220, 141, 0.9)"
    },
    silver: {
      name: "SILVER",
      primary: "#aeb9c7",
      light: "#f2f5f9",
      dark: "#5c6673",
      glow: "rgba(174, 185, 199, 0.45)",
      inkEdge: "rgba(242, 245, 249, 0.9)"
    }
  },

  BRUSH: {
    minWidth: 3,
    maxWidth: 16,
    maxTrailPoints: 180,
    fadeDuration: 1.4, // seconds
    inkDrainPerPx: 0.035,
    inkRegenPerSec: 32
  },

  GAME: {
    sealRadius: 24,
    hitPadding: 14,
    baseScore: 100,
    mismatchPenalty: 0
  }
};
