/* Bimetallic calligraphy brush with velocity-based width & fading ribbon trail */
class CalligraphyBrush {
  constructor() {
    this.metal = "gold";
    this.ink = 100;
    this.points = [];
    this.strokeId = 0;
  }

  toggleMetal() {
    this.metal = this.metal === "gold" ? "silver" : "gold";
    return this.metal;
  }

  startStroke(x, y) {
    this.strokeId += 1;
    this.points.push({
      x,
      y,
      width: CONFIG.BRUSH.maxWidth * 0.75,
      metal: this.metal,
      age: 0,
      strokeId: this.strokeId
    });
  }

  addPoint(x, y) {
    if (this.ink <= 0.5) return 0;

    const prev = this.points[this.points.length - 1];
    if (!prev || prev.strokeId !== this.strokeId) {
      this.startStroke(x, y);
      return 0;
    }

    const dx = x - prev.x;
    const dy = y - prev.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 2) return 0;

    // Faster movement produces a thinner calligraphy stroke
    const speedFactor = Math.min(1, dist / 28);
    const width =
      CONFIG.BRUSH.maxWidth - speedFactor * (CONFIG.BRUSH.maxWidth - CONFIG.BRUSH.minWidth);

    this.ink = Math.max(0, this.ink - dist * CONFIG.BRUSH.inkDrainPerPx);
    this.points.push({
      x,
      y,
      width,
      metal: this.metal,
      age: 0,
      strokeId: this.strokeId
    });

    if (this.points.length > CONFIG.BRUSH.maxTrailPoints) {
      this.points.shift();
    }
    return dist;
  }

  update(dt, isDrawing) {
    if (!isDrawing) {
      this.ink = Math.min(100, this.ink + CONFIG.BRUSH.inkRegenPerSec * dt);
    }

    for (let i = this.points.length - 1; i >= 0; i--) {
      this.points[i].age += dt;
      if (this.points[i].age > CONFIG.BRUSH.fadeDuration) {
        this.points.splice(i, 1);
      }
    }
  }

  clear() {
    this.points = [];
    this.ink = 100;
  }

  render(ctx) {
    if (this.points.length < 2) return;

    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    for (let i = 1; i < this.points.length; i++) {
      const a = this.points[i - 1];
      const b = this.points[i];
      if (a.strokeId !== b.strokeId) continue;

      const alpha = Math.max(0, 1 - b.age / CONFIG.BRUSH.fadeDuration);
      const palette = CONFIG.METALS[b.metal];

      // Outer metallic glow
      ctx.strokeStyle = palette.glow;
      ctx.globalAlpha = alpha * 0.5;
      ctx.lineWidth = b.width * 1.9;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // Core ink stroke
      ctx.strokeStyle = palette.primary;
      ctx.globalAlpha = alpha * 0.95;
      ctx.lineWidth = b.width;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();

      // Specular metallic highlight ridge
      ctx.strokeStyle = palette.inkEdge;
      ctx.globalAlpha = alpha * 0.65;
      ctx.lineWidth = Math.max(1, b.width * 0.25);
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    }

    ctx.restore();
  }
}
