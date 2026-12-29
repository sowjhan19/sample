/* Scroll Parchment Studio environment with bimetallic thermal strips & interactive game areas */
class ThermalStrip {
  constructor(options = {}) {
    this.id = options.id || "strip";
    this.x = options.x ?? 0;
    this.y = options.y ?? 0;
    this.length = options.length ?? 140;
    this.temperature = options.temperature ?? 0.5; // 0 (cold) .. 0.5 (neutral) .. 1 (hot)
    this.targetTemp = options.targetTemp ?? 0.5;
    this.requiredTemp = options.requiredTemp ?? 0.72; // exact target threshold
    this.tolerance = options.tolerance ?? 0.04; // ±4° precision window
    this.bendMax = options.bendMax ?? 42;
    this.closed = false;
  }

  update(dt) {
    // Smooth thermal response toward target temperature
    this.temperature += (this.targetTemp - this.temperature) * Math.min(1, dt * 3.5);
    // Natural drift slightly back toward ambient 0.5
    this.targetTemp += (0.5 - this.targetTemp) * Math.min(1, dt * 0.18);
    // Precise threshold detection: strip latches only within exact target window
    this.closed = Math.abs(this.temperature - this.requiredTemp) <= this.tolerance;
  }

  getTip() {
    const bend = (this.temperature - 0.5) * 2 * this.bendMax;
    return {
      x: this.x + this.length,
      y: this.y - bend
    };
  }

  setTempFromY(py) {
    const bend = this.y - py;
    const norm = bend / (this.bendMax * 2) + 0.5;
    this.targetTemp = Math.max(0, Math.min(1, norm));
    this.temperature = this.targetTemp;
  }

  applyInkStrike(metal, strength = 0.08) {
    const delta = metal === "gold" ? strength : -strength;
    this.targetTemp = Math.max(0, Math.min(1, this.targetTemp + delta));
    this.temperature += (this.targetTemp - this.temperature) * 0.45;
  }

  hitTest(px, py) {
    const tip = this.getTip();
    if (Math.hypot(px - tip.x, py - tip.y) <= 28) return true;
    return (
      px >= this.x - 12 &&
      px <= this.x + this.length + 18 &&
      py >= this.y - this.bendMax - 18 &&
      py <= this.y + this.bendMax + 18
    );
  }

  render(ctx, selected = false) {
    const bend = (this.temperature - 0.5) * 2 * this.bendMax;
    const tipX = this.x + this.length;
    const tipY = this.y - bend;
    const ctrlX = this.x + this.length * 0.5;
    const ctrlY = this.y - bend * 0.35;

    ctx.save();

    if (selected) {
      ctx.strokeStyle = "rgba(212, 175, 55, 0.7)";
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(
        this.x - 16,
        this.y - this.bendMax - 14,
        this.length + 42,
        this.bendMax * 2 + 28
      );
      ctx.setLineDash([]);
    }

    // Copper circuit trace leading from anchor
    ctx.strokeStyle = this.closed ? "#e6a23c" : "#8c5c38";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(this.x - 36, this.y);
    ctx.lineTo(this.x, this.y);
    ctx.stroke();

    // Exact target contact terminal based on requiredTemp
    const reqBend = (this.requiredTemp - 0.5) * 2 * this.bendMax;
    const contactX = tipX + 6;
    const contactY = this.y - reqBend;
    ctx.fillStyle = this.closed ? "#ffd166" : "#5c4a38";
    ctx.strokeStyle = this.closed ? "#2e7d32" : "#3a2a1d";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(contactX, contactY, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Tolerance band around the exact target
    ctx.strokeStyle = this.closed ? "rgba(46, 125, 50, 0.7)" : "rgba(180, 90, 40, 0.45)";
    ctx.lineWidth = 2;
    const tolPx = this.tolerance * 2 * this.bendMax;
    ctx.beginPath();
    ctx.moveTo(contactX - 10, contactY - tolPx);
    ctx.lineTo(contactX + 10, contactY - tolPx);
    ctx.moveTo(contactX - 10, contactY + tolPx);
    ctx.lineTo(contactX + 10, contactY + tolPx);
    ctx.stroke();

    // Glowing link when circuit is closed
    if (this.closed) {
      ctx.strokeStyle = "rgba(255, 209, 102, 0.85)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(contactX, contactY);
      ctx.lineTo(contactX + 34, contactY);
      ctx.stroke();
    }

    // Bottom layer: Silver / Steel
    ctx.strokeStyle = "#8f9aa8";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(this.x, this.y + 3);
    ctx.quadraticCurveTo(ctrlX, ctrlY + 3, tipX, tipY + 3);
    ctx.stroke();

    // Top layer: Gold / Brass (heats up with warm tint)
    ctx.strokeStyle = this.temperature > 0.65 ? "#f5c242" : "#c79a2b";
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(this.x, this.y - 3);
    ctx.quadraticCurveTo(ctrlX, ctrlY - 3, tipX, tipY - 3);
    ctx.stroke();

    // Anchor brass rivet
    ctx.fillStyle = "#d4af37";
    ctx.strokeStyle = "#3a2a1d";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(this.x, this.y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Interactive tip handle
    ctx.fillStyle = selected ? "#ffd166" : "#d9cbb5";
    ctx.strokeStyle = "#3a2a1d";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(tipX, tipY, selected ? 7 : 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Label showing current vs exact required heat threshold
    ctx.font = "bold 10px Consolas, monospace";
    ctx.fillStyle = this.closed ? "#1b5e20" : "#4d3826";
    ctx.textAlign = "center";
    ctx.fillText(
      `${Math.round(this.temperature * 100)}° / ${Math.round(this.requiredTemp * 100)}°`,
      this.x + this.length * 0.5,
      this.y + 28
    );

    ctx.restore();
  }
}

class CircuitLatch {
  constructor(strip) {
    this.id = `latch-${strip.id.replace("strip-", "")}`;
    this.strip = strip;
    this.active = false;
    this.armAngle = 0.55; // radians (open = angled, latched = flat/closed)
  }

  update(dt) {
    // Latch activates strictly when its corresponding thermal strip hits the exact threshold
    this.active = this.strip.closed === true;
    const targetAngle = this.active ? 0 : 0.55;
    this.armAngle += (targetAngle - this.armAngle) * Math.min(1, dt * 10);
  }

  render(ctx) {
    const reqBend = (this.strip.requiredTemp - 0.5) * 2 * this.strip.bendMax;
    const x = this.strip.x + this.strip.length + 46;
    const y = this.strip.y - reqBend;

    ctx.save();
    // Housing box
    ctx.fillStyle = this.active ? "#2d3b2d" : "#3a2d24";
    ctx.strokeStyle = this.active ? "#ffd166" : "#6e5642";
    ctx.lineWidth = 2;
    ctx.fillRect(x, y - 16, 68, 32);
    ctx.strokeRect(x, y - 16, 68, 32);

    // Status LED
    ctx.beginPath();
    ctx.arc(x + 14, y, 5, 0, Math.PI * 2);
    ctx.fillStyle = this.active ? "#4ade80" : "#ef4444";
    ctx.fill();

    // Mechanical latch arm
    ctx.save();
    ctx.translate(x + 26, y);
    ctx.rotate(-this.armAngle);
    ctx.strokeStyle = this.active ? "#ffd166" : "#b8a898";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(28, 0);
    ctx.stroke();
    ctx.restore();

    // Contact label
    ctx.font = "bold 9px Consolas, monospace";
    ctx.fillStyle = this.active ? "#bbf7d0" : "#d6c7b7";
    ctx.textAlign = "center";
    ctx.fillText(this.active ? "LATCHED" : "OPEN", x + 34, y + 26);
    ctx.restore();
  }
}

class GameZone {
  constructor(options = {}) {
    this.id = options.id || "zone";
    this.label = options.label || "ZONE";
    this.type = options.type || "heat"; // "heat" | "cool" | "circuit"
    this.x = options.x ?? 0;
    this.y = options.y ?? 0;
    this.radius = options.radius ?? 56;
    this.active = false;
  }

  contains(px, py) {
    return Math.hypot(px - this.x, py - this.y) <= this.radius;
  }

  render(ctx, selectedIndex = 0) {
    const colors = {
      heat: {
        fill: this.active ? "rgba(224, 96, 48, 0.34)" : "rgba(204, 88, 42, 0.16)",
        stroke: this.active ? "#d94e1f" : "#a34a28",
        text: "#6e240c"
      },
      cool: {
        fill: this.active ? "rgba(64, 156, 204, 0.34)" : "rgba(64, 144, 186, 0.16)",
        stroke: this.active ? "#2580b3" : "#4a7c99",
        text: "#184661"
      },
      circuit: {
        fill: this.active ? "rgba(212, 175, 55, 0.32)" : "rgba(180, 145, 55, 0.15)",
        stroke: this.active ? "#9e7710" : "#876e2a",
        text: "#4d3a08"
      }
    };
    const c = colors[this.type] || colors.circuit;

    ctx.save();
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = c.fill;
    ctx.fill();
    ctx.setLineDash([7, 5]);
    ctx.lineWidth = this.active ? 2.5 : 1.75;
    ctx.strokeStyle = c.stroke;
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.font = "bold 11px Consolas, monospace";
    ctx.textAlign = "center";
    ctx.fillStyle = c.text;
    ctx.fillText(this.label, this.x, this.y + this.radius + 16);
    ctx.restore();
  }
}

class InkSpill {
  constructor(options = {}) {
    this.id = options.id || "spill";
    this.x = options.x ?? 200;
    this.y = options.y ?? 200;
    this.vx = options.vx ?? 45;
    this.vy = options.vy ?? 28;
    this.radius = options.radius ?? 26;
    this.phase = Math.random() * Math.PI * 2;
  }

  update(dt, width, height) {
    const marginX = 64;
    const marginY = 56;
    this.phase += dt * 2.4;
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Cycle smoothly across the parchment scroll
    if (this.x < marginX - this.radius) this.x = width - marginX + this.radius;
    else if (this.x > width - marginX + this.radius) this.x = marginX - this.radius;
    if (this.y < marginY - this.radius) this.y = height - marginY + this.radius;
    else if (this.y > height - marginY + this.radius) this.y = marginY - this.radius;
  }

  hits(px, py, pad = 12) {
    return Math.hypot(px - this.x, py - this.y) <= this.radius + pad;
  }

  render(ctx) {
    const wobble = Math.sin(this.phase) * 2.5;
    const r = this.radius + wobble * 0.4;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Outer bleeding ink halo
    ctx.fillStyle = "rgba(38, 28, 42, 0.28)";
    ctx.beginPath();
    ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
    ctx.fill();

    // Main blotting ink pool
    ctx.fillStyle = "rgba(28, 22, 34, 0.88)";
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();

    // Small orbiting ink droplets
    for (let i = 0; i < 3; i++) {
      const ang = this.phase * 0.5 + (i * Math.PI * 2) / 3;
      const dx = Math.cos(ang) * (r + 5);
      const dy = Math.sin(ang) * (r + 5);
      ctx.beginPath();
      ctx.arc(dx, dy, 4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle danger highlight
    ctx.strokeStyle = "rgba(220, 95, 95, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }
}

class ParchmentStudio {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.strips = [];
    this.latches = [];
    this.zones = [];
    this.spills = [];
    this.layout(width, height);
  }

  layout(width, height, levelDef = null) {
    this.width = width;
    this.height = height;
    this.isTutorial = Boolean(levelDef?.isTutorial);
    this.splitLanes = Boolean(levelDef?.splitLanes);

    this.zones = [
      new GameZone({
        id: "forge",
        label: "HEAT FORGE",
        type: "heat",
        x: width * 0.18,
        y: height * 0.32,
        radius: 54
      }),
      new GameZone({
        id: "basin",
        label: "COOL BASIN",
        type: "cool",
        x: width * 0.18,
        y: height * 0.68,
        radius: 54
      }),
      new GameZone({
        id: "altar",
        label: "CIRCUIT SEAL",
        type: "circuit",
        x: width * 0.82,
        y: height * 0.5,
        radius: 62
      })
    ];

    const tA = levelDef?.stripTargets?.[0] || { requiredTemp: 0.74, tolerance: 0.04 };
    const tB = levelDef?.stripTargets?.[1] || { requiredTemp: 0.34, tolerance: 0.04 };

    this.strips = [
      new ThermalStrip({
        id: "strip-A",
        x: width * 0.36,
        y: height * 0.28,
        length: 130,
        temperature: 0.5,
        requiredTemp: tA.requiredTemp,
        tolerance: tA.tolerance
      }),
      new ThermalStrip({
        id: "strip-B",
        x: width * 0.36,
        y: height * 0.72,
        length: 130,
        temperature: 0.5,
        requiredTemp: tB.requiredTemp,
        tolerance: tB.tolerance
      })
    ];
    this.latches = this.strips.map((s) => new CircuitLatch(s));

    // Disable blotting ink spills initially in the Level 1 controlled tutorial room
    if (levelDef && levelDef.spillsEnabled === false) {
      this.spills = [];
    } else {
      this.spawnSpills();
    }
  }

  spawnSpills() {
    const w = this.width;
    const h = this.height;
    this.spills = [
      new InkSpill({ id: "spill-1", x: w * 0.52, y: h * 0.25, vx: 52, vy: 22, radius: 24 }),
      new InkSpill({ id: "spill-2", x: w * 0.62, y: h * 0.75, vx: -46, vy: -30, radius: 26 }),
      new InkSpill({ id: "spill-3", x: w * 0.28, y: h * 0.5, vx: 36, vy: -42, radius: 22 })
    ];
  }

  update(dt, px, py) {
    let heating = false;
    let cooling = false;

    for (const z of this.zones) {
      z.active = z.contains(px, py);
      if (z.active && z.type === "heat") heating = true;
      if (z.active && z.type === "cool") cooling = true;
    }

    for (const strip of this.strips) {
      if (heating) strip.targetTemp = Math.min(1, strip.targetTemp + dt * 1.1);
      if (cooling) strip.targetTemp = Math.max(0, strip.targetTemp - dt * 1.1);
      strip.update(dt);
    }
    for (const latch of this.latches) {
      latch.update(dt);
    }
    for (const spill of this.spills) {
      spill.update(dt, this.width, this.height);
    }
  }

  getClosedCount() {
    return this.latches.filter((l) => l.active).length;
  }

  render(ctx, selectedIndex = 0) {
    const w = this.width;
    const h = this.height;
    const marginX = 34;
    const marginY = 26;

    // Dark walnut studio desk background
    ctx.fillStyle = "#2b1d14";
    ctx.fillRect(0, 0, w, h);

    // Parchment scroll sheet
    const px = marginX;
    const py = marginY;
    const pw = w - marginX * 2;
    const ph = h - marginY * 2;

    const paperGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, 40, w * 0.5, h * 0.5, Math.max(w, h) * 0.65);
    paperGrad.addColorStop(0, "#f5ead2");
    paperGrad.addColorStop(0.75, "#e6d2ad");
    paperGrad.addColorStop(1, "#cbb084");

    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
    ctx.shadowBlur = 24;
    ctx.fillStyle = paperGrad;
    ctx.fillRect(px, py, pw, ph);
    ctx.restore();

    // Inner ornamental scroll border
    ctx.save();
    ctx.strokeStyle = "rgba(115, 78, 42, 0.45)";
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 14, py + 14, pw - 28, ph - 28);

    // Subtle drafting lines on parchment
    ctx.strokeStyle = "rgba(120, 86, 48, 0.1)";
    ctx.lineWidth = 1;
    const step = 48;
    for (let x = px + step; x < px + pw; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, py);
      ctx.lineTo(x, py + ph);
      ctx.stroke();
    }
    for (let y = py + step; y < py + ph; y += step) {
      ctx.beginPath();
      ctx.moveTo(px, y);
      ctx.lineTo(px + pw, y);
      ctx.stroke();
    }
    ctx.restore();

    // Left & right wooden scroll rollers with brass end caps
    this._drawRoller(ctx, px - 10, py - 8, 20, ph + 16);
    this._drawRoller(ctx, px + pw - 10, py - 8, 20, ph + 16);

    // Render interactive game areas, thermal strip circuits, circuit latches & ink spills
    if (this.splitLanes) {
      const midY = h * 0.5;
      ctx.save();
      ctx.strokeStyle = "rgba(138, 92, 42, 0.7)";
      ctx.lineWidth = 4;
      ctx.setLineDash([16, 10]);
      ctx.beginPath();
      ctx.moveTo(px + 20, midY);
      ctx.lineTo(px + pw - 20, midY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.font = "bold 11px Consolas, monospace";
      ctx.fillStyle = "rgba(92, 58, 24, 0.75)";
      ctx.textAlign = "right";
      ctx.fillText("LANE A  •  HIGH HEAT TARGET", px + pw - 30, midY - 12);
      ctx.fillText("LANE B  •  LOW HEAT TARGET", px + pw - 30, midY + 20);
      ctx.restore();
    }

    this.zones.forEach((z) => z.render(ctx));
    this.strips.forEach((s, i) => s.render(ctx, i === selectedIndex));
    this.latches.forEach((l) => l.render(ctx));
    this.spills.forEach((sp) => sp.render(ctx));

    if (this.isTutorial) {
      ctx.save();
      ctx.fillStyle = "rgba(58, 42, 29, 0.82)";
      ctx.fillRect(w * 0.5 - 230, py + 24, 460, 34);
      ctx.font = "bold 12px Consolas, monospace";
      ctx.fillStyle = "#f6dc8d";
      ctx.textAlign = "center";
      ctx.fillText(
        "TUTORIAL: Drag strips (or 1/2 + Q/E) to match target ° and latch both circuits",
        w * 0.5,
        py + 45
      );
      ctx.restore();
    }
  }

  _drawRoller(ctx, x, y, w, h) {
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, "#3b2516");
    grad.addColorStop(0.5, "#6e472b");
    grad.addColorStop(1, "#2a190e");
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    // Brass caps
    ctx.fillStyle = "#c9a23a";
    ctx.fillRect(x - 2, y - 4, w + 4, 14);
    ctx.fillRect(x - 2, y + h - 10, w + 4, 14);
  }
}
