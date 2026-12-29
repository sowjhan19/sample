/* Reusable 2D Sprite with custom draw support, AABB & Circle collision detection */
class Sprite {
  constructor(options = {}) {
    this.id = options.id || "sprite";
    this.x = options.x ?? 0;
    this.y = options.y ?? 0;
    this.vx = options.vx ?? 0;
    this.vy = options.vy ?? 0;
    this.width = options.width ?? 48;
    this.height = options.height ?? 48;
    this.scale = options.scale ?? 1;
    this.rotation = options.rotation ?? 0;
    this.radius = options.radius ?? Math.min(this.width, this.height) * 0.5;
    this.metal = options.metal || "gold";
    this.image = options.image || null;
    this.drawFn = options.drawFn || null;
    this.colliding = false;
    this.visible = true;
    this.tags = options.tags || [];
  }

  getBounds() {
    const hw = (this.width * this.scale) * 0.5;
    const hh = (this.height * this.scale) * 0.5;
    return {
      left: this.x - hw,
      right: this.x + hw,
      top: this.y - hh,
      bottom: this.y + hh,
      width: hw * 2,
      height: hh * 2
    };
  }

  intersectsAABB(other) {
    const a = this.getBounds();
    const b = other.getBounds();
    return (
      a.left < b.right &&
      a.right > b.left &&
      a.top < b.bottom &&
      a.bottom > b.top
    );
  }

  intersectsCircle(other) {
    const dx = this.x - other.x;
    const dy = this.y - other.y;
    const rSum = this.radius * this.scale + other.radius * other.scale;
    return dx * dx + dy * dy <= rSum * rSum;
  }

  intersects(other, mode = "circle") {
    return mode === "aabb" ? this.intersectsAABB(other) : this.intersectsCircle(other);
  }

  resolveCircleBlock(cx, cy, radius) {
    const dx = this.x - cx;
    const dy = this.y - cy;
    const dist = Math.hypot(dx, dy);
    const minDist = this.radius * this.scale + radius;
    if (dist < minDist) {
      const nx = dist > 0.0001 ? dx / dist : 1;
      const ny = dist > 0.0001 ? dy / dist : 0;
      this.x = cx + nx * minDist;
      this.y = cy + ny * minDist;
      return true;
    }
    return false;
  }

  update(dt, bounds) {
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    if (bounds) {
      const padX = (this.width * this.scale) * 0.5;
      const padY = (this.height * this.scale) * 0.5;
      if (this.x < padX) {
        this.x = padX;
        this.vx = Math.abs(this.vx);
      } else if (this.x > bounds.width - padX) {
        this.x = bounds.width - padX;
        this.vx = -Math.abs(this.vx);
      }
      if (this.y < padY) {
        this.y = padY;
        this.vy = Math.abs(this.vy);
      } else if (this.y > bounds.height - padY) {
        this.y = bounds.height - padY;
        this.vy = -Math.abs(this.vy);
      }
    }
  }

  render(ctx, debug = false, mode = "circle") {
    if (!this.visible) return;

    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);
    ctx.scale(this.scale, this.scale);

    if (this.image && this.image.complete) {
      ctx.drawImage(this.image, -this.width / 2, -this.height / 2, this.width, this.height);
    } else if (this.drawFn) {
      this.drawFn(ctx, this);
    } else {
      const palette = CONFIG.METALS[this.metal] || CONFIG.METALS.gold;
      ctx.fillStyle = this.colliding ? "#ff6b6b" : palette.primary;
      ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
    }

    ctx.restore();

    if (debug) {
      ctx.save();
      ctx.strokeStyle = this.colliding ? "#ff6b6b" : "rgba(120, 230, 180, 0.75)";
      ctx.lineWidth = this.colliding ? 2.5 : 1.25;
      ctx.setLineDash([4, 4]);
      if (mode === "aabb") {
        const b = this.getBounds();
        ctx.strokeRect(b.left, b.top, b.width, b.height);
      } else {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius * this.scale, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }
}
