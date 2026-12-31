/**
 * Physics-driven midnight sky with crescent moon, twinkling stars, floating
 * paper sky lanterns, layered mountain skyline, shimmering lake reflection,
 * shooting stars, and festive fireworks including "HAPPY NEW YEAR 2027" text.
 */
(function () {
  "use strict";

  const FESTIVE_PALETTES = [
    ["#FFF9E6", "#FFE08A", "#F2B84B"],
    ["#FFF3DE", "#FFB347", "#F07B3F"],
    ["#FFF0EB", "#FF8E72", "#EA5455"],
    ["#F5F9FF", "#B8D8FF", "#7AA8FF"],
    ["#FFF6E8", "#F9C6D0", "#E87A90"],
    ["#F4FFF8", "#A8F0C6", "#58D68D"]
  ];

  class FireworksSky {
    constructor(canvas, audioEngine) {
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d");
      this.audio = audioEngine;

      this.width = 0;
      this.height = 0;
      this.dpr = 1;
      this.waterLineY = 0;

      this.stars = [];
      this.lanterns = [];
      this.shootingStars = [];
      this.rockets = [];
      this.particles = [];
      this.textParticles = [];
      this.flashes = [];
      this.farRidge = [];
      this.nearRidge = [];

      this.running = true;
      this.rafId = null;
      this.lastTime = 0;
      this.elapsed = 0;
      this.nextAutoLaunch = 300;
      this.nextShootingStar = 3800;
      this.salvoTimers = [];

      this.handleResize = this.resize.bind(this);
      this.loop = this.tick.bind(this);

      this.resize();
      window.addEventListener("resize", this.handleResize);
    }

    resize() {
      this.dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.waterLineY = Math.max(this.height - 44, this.height * 0.92);

      this.canvas.width = Math.floor(this.width * this.dpr);
      this.canvas.height = Math.floor(this.height * this.dpr);
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);

      this.generateStars();
      this.generateLanterns();
      this.generateSkyline();
      this.renderStaticSky();
    }

    generateStars() {
      const count = Math.min(165, Math.floor((this.width * this.height) / 8800));
      this.stars = [];
      for (let i = 0; i < count; i++) {
        this.stars.push({
          x: Math.random() * this.width,
          y: Math.random() * (this.waterLineY - 50),
          r: 0.55 + Math.random() * 1.3,
          baseAlpha: 0.22 + Math.random() * 0.62,
          phase: Math.random() * Math.PI * 2,
          speed: 0.001 + Math.random() * 0.0022
        });
      }
    }

    generateLanterns() {
      const count = this.width < 600 ? 4 : 7;
      this.lanterns = [];
      for (let i = 0; i < count; i++) {
        this.lanterns.push({
          x: Math.random() * this.width,
          y: this.height * (0.3 + Math.random() * 0.55),
          vy: 0.14 + Math.random() * 0.18,
          swayPhase: Math.random() * Math.PI * 2,
          swayAmp: 0.15 + Math.random() * 0.25,
          scale: 0.65 + Math.random() * 0.55
        });
      }
    }

    generateSkyline() {
      const segments = 32;
      this.farRidge = [];
      this.nearRidge = [];
      for (let i = 0; i <= segments; i++) {
        const x = (this.width / segments) * i;
        const farH =
          Math.sin(i * 0.36 + 0.8) * 26 +
          Math.cos(i * 0.85) * 14 +
          46;
        const nearH =
          Math.sin(i * 0.52 + 2.1) * 16 +
          Math.cos(i * 1.2) * 8 +
          22;
        this.farRidge.push({ x: x, y: this.waterLineY - Math.max(16, farH) });
        this.nearRidge.push({ x: x, y: this.waterLineY - Math.max(6, nearH) });
      }
    }

    drawMoon(ctx) {
      const mx = this.width * 0.86;
      const my = Math.max(92, this.height * 0.16);
      const radius = this.width < 600 ? 18 : 24;

      // Soft lunar aura
      const halo = ctx.createRadialGradient(mx, my, radius * 0.5, mx, my, radius * 4.4);
      halo.addColorStop(0, "rgba(255, 242, 210, 0.22)");
      halo.addColorStop(0.5, "rgba(228, 184, 90, 0.06)");
      halo.addColorStop(1, "rgba(228, 184, 90, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(mx, my, radius * 4.4, 0, Math.PI * 2);
      ctx.fill();

      // Crescent moon shape
      ctx.save();
      ctx.fillStyle = "#FFF4D9";
      ctx.beginPath();
      ctx.arc(mx, my, radius, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#0B0F1D";
      ctx.beginPath();
      ctx.arc(mx - radius * 0.36, my - radius * 0.14, radius * 0.88, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    drawLanterns(ctx, step) {
      for (let i = 0; i < this.lanterns.length; i++) {
        const l = this.lanterns[i];
        l.y -= l.vy * step;
        l.swayPhase += 0.015 * step;
        l.x += Math.sin(l.swayPhase) * l.swayAmp * step;

        if (l.y < -30) {
          l.y = this.waterLineY - 12;
          l.x = Math.random() * this.width;
        }

        const w = 7 * l.scale;
        const h = 10 * l.scale;
        const glowR = 20 * l.scale;

        const g = ctx.createRadialGradient(l.x, l.y, 1, l.x, l.y, glowR);
        g.addColorStop(0, "rgba(255, 206, 118, 0.42)");
        g.addColorStop(1, "rgba(255, 170, 75, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(l.x, l.y, glowR, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(255, 224, 156, 0.85)";
        ctx.beginPath();
        if (typeof ctx.roundRect === "function") {
          ctx.roundRect(l.x - w / 2, l.y - h / 2, w, h, 2.5);
          ctx.fill();
        } else {
          ctx.fillRect(l.x - w / 2, l.y - h / 2, w, h);
        }
      }
    }

    drawHorizonAndLake(ctx) {
      if (this.farRidge.length < 2) return;

      // Distant midnight ridge
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, this.waterLineY);
      for (let i = 0; i < this.farRidge.length; i++) {
        ctx.lineTo(this.farRidge[i].x, this.farRidge[i].y);
      }
      ctx.lineTo(this.width, this.waterLineY);
      ctx.closePath();
      ctx.fillStyle = "#0B101E";
      ctx.fill();

      // Near ridge silhouette
      ctx.beginPath();
      ctx.moveTo(0, this.waterLineY);
      for (let i = 0; i < this.nearRidge.length; i++) {
        ctx.lineTo(this.nearRidge[i].x, this.nearRidge[i].y);
      }
      ctx.lineTo(this.width, this.waterLineY);
      ctx.closePath();
      ctx.fillStyle = "#060811";
      ctx.fill();

      // Subtle golden rim-light along near ridge when big fireworks burst
      let flashEnergy = 0;
      for (let i = 0; i < this.flashes.length; i++) {
        flashEnergy += this.flashes[i].alpha;
      }
      if (flashEnergy > 0.05) {
        ctx.strokeStyle = "rgba(242, 184, 75, " + Math.min(0.45, flashEnergy * 0.45).toFixed(3) + ")";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        for (let i = 0; i < this.nearRidge.length; i++) {
          if (i === 0) ctx.moveTo(this.nearRidge[i].x, this.nearRidge[i].y);
          else ctx.lineTo(this.nearRidge[i].x, this.nearRidge[i].y);
        }
        ctx.stroke();
      }

      // Calm midnight lake strip at bottom with shimmering reflections
      const lakeH = this.height - this.waterLineY;
      const lakeGrad = ctx.createLinearGradient(0, this.waterLineY, 0, this.height);
      lakeGrad.addColorStop(0, "#070B16");
      lakeGrad.addColorStop(1, "#0B1224");
      ctx.fillStyle = lakeGrad;
      ctx.fillRect(0, this.waterLineY, this.width, lakeH);

      // Moon reflection shimmer on water
      const moonX = this.width * 0.86;
      for (let r = 0; r < 5; r++) {
        const ry = this.waterLineY + 6 + r * (lakeH / 6);
        const rw = 18 - r * 2.5 + Math.sin(this.elapsed * 0.002 + r) * 4;
        ctx.fillStyle = "rgba(255, 240, 200, " + (0.22 - r * 0.035).toFixed(3) + ")";
        ctx.fillRect(moonX - rw / 2, ry, rw, 1.5);
      }

      // Firework flash reflections on the water
      for (let i = 0; i < this.flashes.length; i++) {
        const f = this.flashes[i];
        const reflGrad = ctx.createRadialGradient(
          f.x,
          this.waterLineY + lakeH * 0.35,
          2,
          f.x,
          this.waterLineY + lakeH * 0.35,
          f.radius * 0.9
        );
        reflGrad.addColorStop(0, "rgba(255, 224, 145, " + (f.alpha * 0.55).toFixed(3) + ")");
        reflGrad.addColorStop(1, "rgba(255, 224, 145, 0)");
        ctx.fillStyle = reflGrad;
        ctx.fillRect(f.x - f.radius, this.waterLineY, f.radius * 2, lakeH);
      }

      ctx.restore();
    }

    renderStaticSky() {
      const ctx = this.ctx;
      const grad = ctx.createLinearGradient(0, 0, 0, this.height);
      grad.addColorStop(0, "#070A14");
      grad.addColorStop(0.65, "#0D1324");
      grad.addColorStop(1, "#161C32");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, this.width, this.height);

      for (let i = 0; i < this.stars.length; i++) {
        const s = this.stars[i];
        ctx.fillStyle = "rgba(245, 239, 228, " + s.baseAlpha.toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      this.drawMoon(ctx);
      this.drawHorizonAndLake(ctx);
    }

    start() {
      if (this.rafId !== null) return;
      this.running = true;
      this.lastTime = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }

    pause() {
      this.running = false;
      if (this.rafId !== null) {
        cancelAnimationFrame(this.rafId);
        this.rafId = null;
      }
      this.clearSalvoTimers();
    }

    isRunning() {
      return this.running;
    }

    clearSalvoTimers() {
      while (this.salvoTimers.length > 0) {
        clearTimeout(this.salvoTimers.pop());
      }
    }

    spawnShootingStar() {
      const startX = this.width * (0.2 + Math.random() * 0.7);
      const startY = this.height * (0.06 + Math.random() * 0.24);
      const angle = Math.PI * (0.68 + Math.random() * 0.16);
      const speed = 11 + Math.random() * 6;
      this.shootingStars.push({
        x: startX,
        y: startY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1
      });
    }

    launchTo(targetX, targetY, preferredType) {
      const startX = this.width * (0.15 + Math.random() * 0.7);
      const startY = this.waterLineY;
      const dx = targetX - startX;
      const dy = targetY - startY;
      const flightFrames = 26 + Math.random() * 14;
      const palette = FESTIVE_PALETTES[Math.floor(Math.random() * FESTIVE_PALETTES.length)];
      const secondaryPalette = FESTIVE_PALETTES[Math.floor(Math.random() * FESTIVE_PALETTES.length)];
      const types = ["chrysanthemum", "willow", "peony", "double-ring", "crackle"];
      const burstType = preferredType || types[Math.floor(Math.random() * types.length)];

      this.rockets.push({
        x: startX,
        y: startY,
        vx: dx / flightFrames,
        vy: dy / flightFrames,
        targetX: targetX,
        targetY: targetY,
        framesLeft: flightFrames,
        color: palette[0],
        palette: palette,
        secondaryPalette: secondaryPalette,
        burstType: burstType,
        trail: []
      });

      const pan = (targetX / Math.max(1, this.width)) * 2 - 1;
      if (this.audio) {
        this.audio.playLaunch(pan);
      }
    }

    launchRandom() {
      const marginX = this.width * 0.08;
      const targetX = marginX + Math.random() * (this.width - marginX * 2);
      const targetY = this.height * (0.1 + Math.random() * 0.36);
      this.launchTo(targetX, targetY);
    }

    launchVolley(count) {
      const total = count || 2;
      for (let i = 0; i < total; i++) {
        const timerId = setTimeout(() => {
          if (!this.running) return;
          this.launchRandom();
        }, i * 150);
        this.salvoTimers.push(timerId);
      }
    }

    spawnTextFirework(lines, centerX, centerY, palette) {
      const off = document.createElement("canvas");
      const maxWidth = Math.min(this.width * 0.9, 980);
      const isNarrow = this.width < 600;
      const fontSize = isNarrow
        ? Math.max(34, Math.floor(maxWidth / 7.5))
        : Math.max(48, Math.floor(maxWidth / 11.2));
      const lineHeight = Math.floor(fontSize * 1.18);

      off.width = Math.ceil(maxWidth);
      off.height = Math.ceil(lineHeight * lines.length + fontSize * 0.6);

      const octx = off.getContext("2d");
      octx.clearRect(0, 0, off.width, off.height);
      octx.fillStyle = "#FFFFFF";
      octx.textAlign = "center";
      octx.textBaseline = "middle";
      octx.font = "700 " + fontSize + "px 'Cormorant Garamond', Georgia, serif";

      const startY = off.height / 2 - ((lines.length - 1) * lineHeight) / 2;
      lines.forEach(function (line, idx) {
        octx.fillText(line, off.width / 2, startY + idx * lineHeight);
      });

      const imgData = octx.getImageData(0, 0, off.width, off.height).data;
      const stride = isNarrow ? 3 : 4;
      const originX = centerX - off.width / 2;
      const originY = centerY - off.height / 2;
      const colors = palette || ["#FFF9E6", "#FFE08A", "#F2B84B", "#FFB347"];

      this.flashes.push({
        x: centerX,
        y: centerY,
        radius: Math.min(260, this.width * 0.34),
        alpha: 0.48,
        color: colors[1]
      });

      for (let y = 0; y < off.height; y += stride) {
        for (let x = 0; x < off.width; x += stride) {
          const alpha = imgData[(y * off.width + x) * 4 + 3];
          if (alpha > 135) {
            const tx = originX + x + (Math.random() - 0.5) * 1.2;
            const ty = originY + y + (Math.random() - 0.5) * 1.2;
            this.textParticles.push({
              x: centerX + (Math.random() - 0.5) * 24,
              y: centerY + (Math.random() - 0.5) * 24,
              targetX: tx,
              targetY: ty,
              vx: 0,
              vy: 0,
              age: 0,
              holdFrames: 150 + Math.random() * 45,
              alpha: 1,
              color: colors[Math.floor(Math.random() * colors.length)],
              size: isNarrow ? 1.85 : 2.25
            });
          }
        }
      }

      if (this.audio) {
        this.audio.playBurst(0, 1.2, true);
      }
    }

    launchHappyNewYearShow() {
      this.clearSalvoTimers();
      if (!this.running) {
        this.start();
      }

      const isNarrow = this.width < 600;
      const lines = isNarrow ? ["HAPPY", "NEW YEAR", "2027"] : ["HAPPY NEW YEAR", "2027"];

      const flanking = [
        { x: 0.14, y: 0.24, type: "peony", delay: 0 },
        { x: 0.86, y: 0.24, type: "peony", delay: 100 },
        { x: 0.28, y: 0.18, type: "chrysanthemum", delay: 240 },
        { x: 0.72, y: 0.18, type: "chrysanthemum", delay: 320 }
      ];

      flanking.forEach((shot) => {
        const id = setTimeout(() => {
          this.launchTo(this.width * shot.x, this.height * shot.y, shot.type);
        }, shot.delay);
        this.salvoTimers.push(id);
      });

      const textTimer = setTimeout(() => {
        const cx = this.width * 0.5;
        const cy = this.height * (isNarrow ? 0.36 : 0.34);
        if (this.audio) {
          this.audio.playLaunch(0);
        }
        setTimeout(() => {
          this.spawnTextFirework(lines, cx, cy, ["#FFF9E6", "#FFE08A", "#F2B84B", "#FFB347", "#FFF0EB"]);
        }, 340);
      }, 460);
      this.salvoTimers.push(textTimer);

      const finale = [
        { x: 0.15, y: 0.58, type: "crackle", delay: 1100 },
        { x: 0.85, y: 0.58, type: "crackle", delay: 1200 },
        { x: 0.24, y: 0.16, type: "double-ring", delay: 1450 },
        { x: 0.76, y: 0.16, type: "double-ring", delay: 1550 },
        { x: 0.12, y: 0.34, type: "willow", delay: 1850 },
        { x: 0.88, y: 0.34, type: "willow", delay: 1950 },
        { x: 0.38, y: 0.62, type: "peony", delay: 2200 },
        { x: 0.62, y: 0.62, type: "peony", delay: 2300 },
        { x: 0.50, y: 0.15, type: "willow", delay: 2550 }
      ];

      finale.forEach((shot) => {
        const id = setTimeout(() => {
          this.launchTo(this.width * shot.x, this.height * shot.y, shot.type);
        }, shot.delay);
        this.salvoTimers.push(id);
      });
    }

    spawnSpark(x, y, vx, vy, opts) {
      this.particles.push({
        x: x,
        y: y,
        prevX: x,
        prevY: y,
        vx: vx,
        vy: vy,
        alpha: 1,
        decay: opts.decay,
        gravity: opts.gravity,
        drag: opts.drag,
        color: opts.color,
        size: opts.size,
        twinkle: opts.twinkle,
        canSplit: Boolean(opts.canSplit),
        splitPalette: opts.splitPalette || null
      });
    }

    explode(rocket) {
      const palette = rocket.palette;
      const innerPalette = rocket.secondaryPalette;
      const type = rocket.burstType;
      const scale = Math.max(0.85, Math.min(1.25, this.width / 1100));

      this.flashes.push({
        x: rocket.x,
        y: rocket.y,
        radius: 95 * scale,
        alpha: 0.42,
        color: palette[1]
      });

      if (type === "double-ring") {
        const outerCount = 68;
        const innerCount = 34;
        for (let i = 0; i < outerCount; i++) {
          const angle = (Math.PI * 2 * i) / outerCount;
          const speed = (4.4 + Math.random() * 0.55) * scale;
          this.spawnSpark(rocket.x, rocket.y, Math.cos(angle) * speed, Math.sin(angle) * speed, {
            decay: 0.011 + Math.random() * 0.004,
            gravity: 0.032,
            drag: 0.974,
            color: palette[i % palette.length],
            size: 2.3,
            twinkle: true
          });
        }
        for (let i = 0; i < innerCount; i++) {
          const angle = (Math.PI * 2 * i) / innerCount;
          const speed = (2.2 + Math.random() * 0.4) * scale;
          this.spawnSpark(rocket.x, rocket.y, Math.cos(angle) * speed, Math.sin(angle) * speed, {
            decay: 0.014 + Math.random() * 0.005,
            gravity: 0.03,
            drag: 0.972,
            color: innerPalette[i % innerPalette.length],
            size: 2.0,
            twinkle: false
          });
        }
      } else if (type === "willow") {
        const count = 115;
        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = (1.6 + Math.random() * 5.2) * scale;
          this.spawnSpark(rocket.x, rocket.y, Math.cos(angle) * speed, Math.sin(angle) * speed, {
            decay: 0.0068 + Math.random() * 0.0035,
            gravity: 0.056,
            drag: 0.968,
            color: i % 4 === 0 ? "#FFF9E6" : "#F4C25B",
            size: 1.9 + Math.random() * 0.6,
            twinkle: Math.random() < 0.45
          });
        }
      } else if (type === "crackle") {
        const count = 90;
        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = (2.0 + Math.random() * 5.4) * scale;
          this.spawnSpark(rocket.x, rocket.y, Math.cos(angle) * speed, Math.sin(angle) * speed, {
            decay: 0.012 + Math.random() * 0.007,
            gravity: 0.04,
            drag: 0.97,
            color: palette[Math.floor(Math.random() * palette.length)],
            size: 2.2 + Math.random() * 0.9,
            twinkle: true,
            canSplit: i % 7 === 0,
            splitPalette: innerPalette
          });
        }
      } else {
        const count = type === "chrysanthemum" ? 110 : 95;
        for (let i = 0; i < count; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = (1.8 + Math.random() * 5.6) * scale;
          const isInner = i < 24;
          this.spawnSpark(rocket.x, rocket.y, Math.cos(angle) * (isInner ? speed * 0.45 : speed), Math.sin(angle) * (isInner ? speed * 0.45 : speed), {
            decay: 0.01 + Math.random() * 0.007,
            gravity: 0.038,
            drag: 0.972,
            color: isInner ? innerPalette[0] : palette[Math.floor(Math.random() * palette.length)],
            size: isInner ? 2.4 : 2.1 + Math.random() * 0.85,
            twinkle: type === "peony" || Math.random() < 0.4
          });
        }
      }

      const pan = (rocket.x / Math.max(1, this.width)) * 2 - 1;
      if (this.audio) {
        const intensity = type === "willow" || type === "double-ring" ? 1.15 : 0.95;
        this.audio.playBurst(pan, intensity, type !== "peony" || Math.random() < 0.7);
      }
    }

    tick(now) {
      if (!this.running) return;

      const dt = Math.min(40, now - this.lastTime);
      this.lastTime = now;
      this.elapsed += dt;
      const step = dt / 16.67;

      const ctx = this.ctx;

      // Translucent night-sky veil for luminous trailing arcs
      ctx.fillStyle = "rgba(9, 12, 23, 0.21)";
      ctx.fillRect(0, 0, this.width, this.height);

      // Gentle breathing starfield
      for (let i = 0; i < this.stars.length; i++) {
        const s = this.stars[i];
        const tw = 0.72 + Math.sin(this.elapsed * s.speed + s.phase) * 0.28;
        ctx.fillStyle = "rgba(245, 239, 228, " + (s.baseAlpha * 0.52 * tw).toFixed(3) + ")";
        ctx.fillRect(s.x, s.y, s.r, s.r);
      }

      // Crescent moon & warm drifting sky lanterns
      this.drawMoon(ctx);
      this.drawLanterns(ctx, step);

      // Shooting stars
      for (let i = this.shootingStars.length - 1; i >= 0; i--) {
        const st = this.shootingStars[i];
        st.x += st.vx * step;
        st.y += st.vy * step;
        st.life -= 0.025 * step;

        if (st.life <= 0) {
          this.shootingStars.splice(i, 1);
          continue;
        }

        const tailX = st.x - st.vx * 3.4;
        const tailY = st.y - st.vy * 3.4;
        const grad = ctx.createLinearGradient(st.x, st.y, tailX, tailY);
        grad.addColorStop(0, "rgba(255, 249, 230, " + st.life.toFixed(2) + ")");
        grad.addColorStop(1, "rgba(255, 249, 230, 0)");
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(st.x, st.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();
      }

      // Atmospheric burst flashes
      for (let i = this.flashes.length - 1; i >= 0; i--) {
        const f = this.flashes[i];
        const radGrad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius);
        radGrad.addColorStop(0, "rgba(255, 226, 160, " + f.alpha.toFixed(3) + ")");
        radGrad.addColorStop(1, "rgba(255, 226, 160, 0)");
        ctx.fillStyle = radGrad;
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fill();

        f.alpha -= 0.022 * step;
        f.radius += 2.8 * step;
        if (f.alpha <= 0) {
          this.flashes.splice(i, 1);
        }
      }

      // Rising rockets
      for (let i = this.rockets.length - 1; i >= 0; i--) {
        const r = this.rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 9) r.trail.shift();

        r.x += r.vx * step;
        r.y += r.vy * step;
        r.framesLeft -= step;

        ctx.strokeStyle = "rgba(255, 224, 150, 0.85)";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let t = 0; t < r.trail.length; t++) {
          const pt = r.trail[t];
          if (t === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        }
        ctx.lineTo(r.x, r.y);
        ctx.stroke();

        if (r.framesLeft <= 0) {
          this.explode(r);
          this.rockets.splice(i, 1);
        }
      }

      // Burst particles & "HAPPY NEW YEAR 2027" text particles
      ctx.globalCompositeOperation = "lighter";

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.prevX = p.x;
        p.prevY = p.y;
        p.vx *= Math.pow(p.drag, step);
        p.vy = p.vy * Math.pow(p.drag, step) + p.gravity * step;
        p.x += p.vx * step;
        p.y += p.vy * step;
        p.alpha -= p.decay * step;

        if (p.canSplit && p.alpha < 0.38 && this.particles.length < 1500) {
          p.canSplit = false;
          for (let s = 0; s < 5; s++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 0.8 + Math.random() * 1.9;
            this.spawnSpark(p.x, p.y, Math.cos(ang) * spd, Math.sin(ang) * spd, {
              decay: 0.032 + Math.random() * 0.015,
              gravity: 0.04,
              drag: 0.95,
              color: "#FFF9E6",
              size: 1.5,
              twinkle: true
            });
          }
        }

        if (p.alpha <= 0.02) {
          this.particles.splice(i, 1);
          continue;
        }

        const flicker = p.twinkle ? 0.6 + Math.random() * 0.4 : 1;
        ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha * flicker));
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.size;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(p.prevX, p.prevY);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }

      for (let i = this.textParticles.length - 1; i >= 0; i--) {
        const tp = this.textParticles[i];
        tp.age += step;

        if (tp.age < tp.holdFrames) {
          const ease = 0.14 * step;
          tp.x += (tp.targetX - tp.x) * Math.min(1, ease);
          tp.y += (tp.targetY - tp.y) * Math.min(1, ease);
          tp.y += 0.035 * step;
        } else {
          tp.vy += 0.032 * step;
          tp.vx += (Math.random() - 0.5) * 0.06 * step;
          tp.x += tp.vx * step;
          tp.y += tp.vy * step;
          tp.alpha -= 0.016 * step;
        }

        if (tp.alpha <= 0.02) {
          this.textParticles.splice(i, 1);
          continue;
        }

        const sparkle = 0.68 + Math.random() * 0.32;
        ctx.globalAlpha = Math.max(0, Math.min(1, tp.alpha * sparkle));
        ctx.fillStyle = tp.color;
        ctx.beginPath();
        ctx.arc(tp.x, tp.y, tp.size, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";

      // Layered horizon ridges + shimmering lake reflection
      this.drawHorizonAndLake(ctx);

      // Always-on festive fireworks cadence
      this.nextAutoLaunch -= dt;
      if (this.nextAutoLaunch <= 0 && !document.hidden) {
        const volleyCount = Math.random() < 0.6 ? 2 : 1;
        if (volleyCount === 2) {
          this.launchVolley(2);
        } else {
          this.launchRandom();
        }
        this.nextAutoLaunch = 580 + Math.random() * 620;
      }

      // Occasional shooting star
      this.nextShootingStar -= dt;
      if (this.nextShootingStar <= 0 && !document.hidden) {
        this.spawnShootingStar();
        this.nextShootingStar = 4200 + Math.random() * 5200;
      }

      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  window.FireworksSky = FireworksSky;
})();
