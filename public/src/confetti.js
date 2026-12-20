const PALETTE = ['#FF2A5F', '#00D67D', '#FFD166', '#00B4FF', '#D926FF', '#FFFFFF', '#FF6B35'];

export class ConfettiStage {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.particles = [];
    this.running = false;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  spawnBurst(x, y, count, options = {}) {
    const {
      angle = -Math.PI / 2,
      spread = Math.PI * 0.65,
      speedMin = 6,
      speedMax = 17,
      colors = PALETTE,
      starChance = 0.25,
      gravity = 0.28,
      scale = 1,
    } = options;

    for (let i = 0; i < count; i++) {
      const a = angle + (Math.random() - 0.5) * spread;
      const spd = speedMin + Math.random() * (speedMax - speedMin);
      const r = Math.random();
      const shape = r < starChance ? 'star' : r < starChance + 0.14 ? 'circle' : 'ribbon';
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        gravity: gravity * (0.85 + Math.random() * 0.3),
        drag: 0.975,
        rot: Math.random() * Math.PI * 2,
        rotV: (Math.random() - 0.5) * 0.24,
        tilt: Math.random() * Math.PI * 2,
        tiltV: 0.08 + Math.random() * 0.12,
        size: (7 + Math.random() * 7) * scale,
        color: colors[(Math.random() * colors.length) | 0],
        shape,
        life: 0,
        maxLife: 110 + Math.random() * 70,
      });
    }
    this.ensureLoop();
  }

  fireDrawCannons(accentHexColor) {
    const colors = [accentHexColor, '#FFD166', '#FFFFFF', '#FF2A5F', '#00D67D'];
    const y = this.height * 0.86;
    this.spawnBurst(0, y, 52, { angle: -Math.PI * 0.32, spread: 0.62, speedMin: 11, speedMax: 22, colors, starChance: 0.3 });
    this.spawnBurst(this.width, y, 52, { angle: -Math.PI * 0.68, spread: 0.62, speedMin: 11, speedMax: 22, colors, starChance: 0.3 });
    this.spawnBurst(this.width * 0.5, this.height * 0.44, 34, {
      angle: 0,
      spread: Math.PI * 2,
      speedMin: 4,
      speedMax: 13,
      colors: ['#FFE066', '#FFFFFF', accentHexColor],
      starChance: 0.62,
      gravity: 0.12,
      scale: 1.15,
    });
  }

  fireBingoCelebration() {
    const waves = [
      () => {
        this.spawnBurst(this.width * 0.12, this.height * 0.92, 75, { angle: -Math.PI * 0.33, spread: 0.7, speedMin: 13, speedMax: 25 });
        this.spawnBurst(this.width * 0.88, this.height * 0.92, 75, { angle: -Math.PI * 0.67, spread: 0.7, speedMin: 13, speedMax: 25 });
      },
      () => {
        this.spawnBurst(this.width * 0.3, this.height * 0.32, 60, { angle: 0, spread: Math.PI * 2, speedMin: 4, speedMax: 15, starChance: 0.65, gravity: 0.12, scale: 1.2 });
        this.spawnBurst(this.width * 0.7, this.height * 0.28, 60, { angle: 0, spread: Math.PI * 2, speedMin: 4, speedMax: 15, starChance: 0.65, gravity: 0.12, scale: 1.2 });
      },
      () => {
        this.spawnBurst(this.width * 0.5, this.height * 0.22, 85, { angle: 0, spread: Math.PI * 2, speedMin: 5, speedMax: 16, starChance: 0.5, gravity: 0.14, scale: 1.25 });
      },
      () => {
        this.spawnBurst(0, this.height * 0.55, 60, { angle: -Math.PI * 0.2, spread: 0.7, speedMin: 11, speedMax: 21 });
        this.spawnBurst(this.width, this.height * 0.55, 60, { angle: -Math.PI * 0.8, spread: 0.7, speedMin: 11, speedMax: 21 });
      },
    ];
    waves.forEach((fn, idx) => setTimeout(fn, idx * 420));
  }

  ensureLoop() {
    if (this.running) return;
    this.running = true;
    const step = () => {
      const ctx = this.ctx;
      ctx.clearRect(0, 0, this.width, this.height);

      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.life += 1;
        if (p.life >= p.maxLife || p.y > this.height + 60) {
          this.particles.splice(i, 1);
          continue;
        }
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.rotV;
        p.tilt += p.tiltV;

        const alpha = p.life > p.maxLife - 28 ? Math.max(0, (p.maxLife - p.life) / 28) : 1;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;

        if (p.shape === 'ribbon') {
          ctx.scale(1, Math.cos(p.tilt));
          ctx.fillRect(-p.size * 0.55, -p.size * 0.26, p.size * 1.1, p.size * 0.52);
        } else if (p.shape === 'circle') {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.36, 0, Math.PI * 2);
          ctx.fill();
        } else {
          drawStar(ctx, 0, 0, 5, p.size * 0.58, p.size * 0.26);
          ctx.fill();
        }
        ctx.restore();
      }

      if (this.particles.length > 0) {
        requestAnimationFrame(step);
      } else {
        this.running = false;
      }
    };
    requestAnimationFrame(step);
  }
}

function drawStar(ctx, cx, cy, spikes, outerR, innerR) {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i++) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}
