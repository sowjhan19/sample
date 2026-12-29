/* Normalized (0..1) calligraphy seal patterns for responsive screen sizes */
const LEVELS = [
  {
    name: "Tutorial: Bimetallic Alignment",
    isTutorial: true,
    spillsEnabled: false,
    timeLimit: 90,
    stripTargets: [
      { requiredTemp: 0.7, tolerance: 0.06 },
      { requiredTemp: 0.35, tolerance: 0.06 }
    ],
    seals: [
      { x: 0.25, y: 0.55, metal: "gold" },
      { x: 0.42, y: 0.42, metal: "gold" },
      { x: 0.58, y: 0.58, metal: "silver" },
      { x: 0.75, y: 0.45, metal: "silver" }
    ]
  },
  {
    name: "Split Lanes & Dual Latches",
    isTutorial: false,
    splitLanes: true,
    spillsEnabled: true,
    timeLimit: 55,
    comboMultiplier: 2,
    timeBonusPerStreak: 6,
    stripTargets: [
      { requiredTemp: 0.8, tolerance: 0.03 },
      { requiredTemp: 0.26, tolerance: 0.03 }
    ],
    seals: [
      { x: 0.2, y: 0.35, metal: "gold" },
      { x: 0.35, y: 0.65, metal: "silver" },
      { x: 0.5, y: 0.32, metal: "gold" },
      { x: 0.65, y: 0.68, metal: "silver" },
      { x: 0.8, y: 0.38, metal: "gold" }
    ]
  },
  {
    name: "Bimetallic Crest",
    seals: [
      { x: 0.5, y: 0.24, metal: "gold" },
      { x: 0.32, y: 0.42, metal: "silver" },
      { x: 0.68, y: 0.42, metal: "silver" },
      { x: 0.38, y: 0.68, metal: "gold" },
      { x: 0.62, y: 0.68, metal: "gold" },
      { x: 0.5, y: 0.5, metal: "silver" }
    ]
  }
];
