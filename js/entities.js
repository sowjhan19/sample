/* Game entities: Bimetallic seals, spark particles, and floating score popups */
class Seal {
  constructor(x, y, metal, radius = CONFIG.GAME.sealRadius) {
    this.x = x;
    this.y = y;
    this.metal = metal;
    this.radius = radius;
    this.completed = false;
    this.pulse = Math.random() * Math.PI * 2;
    this.hitCooldown = 0;
  }

  update(dt) {
    this.pulse += dt * 3;
    if (this.hitCooldown > 0) this.hitCooldown -= dt;
  }

  render(ctx, activeMetal) {
    if (this.completed) return;

    const palette = CONFIG.METALS[this.metal];
    const isMatched = activeMetal === this.metal;
    const bob = Math.sin(this.pulse) * (isMatched ? 4 : 1.5);
    const r = this.radius + bob * 0.4;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Outer halo ring
    ctx.beginPath();
    ctx.arc(0, 0, r + 9, 0, Math.PI * 2);
    ctx.strokeStyle = isMatched ? palette.light : palette.dark;
    ctx.lineWidth = isMatched ? 2.5 : 1.5;
    ctx.globalAlpha = isMatched ? 0.8 : 0.35;
    ctx.stroke();

    // Main metallic disc
    const grad = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r);
    grad.addColorStop(0, palette.light);
    grad.addColorStop(0.6, palette.primary);
    grad.addColorStop(1, palette.dark);

    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Inner calligraphy diamond glyph
    ctx.strokeStyle = "#18171c";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.45);
    ctx.lineTo(r * 0.45, 0);
    ctx.lineTo(0, r * 0.45);
    ctx.lineTo(-r * 0.45, 0);
    ctx.closePath();
    ctx.stroke();

    ctx.restore();
  }
}

class SparkParticle {
  constructor(x, y, metal) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 60 + Math.random() * 190;
    this.x = x;
    this.y = y;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.life = 0.4 + Math.random() * 0.45;
    this.maxLife = this.life;
    this.size = 2 + Math.random() * 3.5;
    this.metal = metal;
  }

  update(dt) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= 0.96;
    this.vy *= 0.96;
    this.life -= dt;
    return this.life > 0;
  }

  render(ctx) {
    const palette = CONFIG.METALS[this.metal];
    const alpha = Math.max(0, this.life / this.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = palette.light;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size * alpha, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

class FloatingText {
  constructor(x, y, text, color) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.life = 0.9;
    this.maxLife = 0.9;
  }

  update(dt) {
    this.y -= 42 * dt;
    this.life -= dt;
    return this.life > 0;
  }

  render(ctx) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, this.life / this.maxLife);
    ctx.font = "bold 18px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillStyle = this.color;
    ctx.fillText(this.text, this.x, this.y);
    ctx.restore();
  }
}
