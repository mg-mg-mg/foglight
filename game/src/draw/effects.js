import { COLORS, FONT, T } from '../theme.js';
import { mulberry32 } from '../rng.js';

const particleLimit = 220;

export function createEffects() {
  const random = mulberry32(7);
  const particles = [], flashes = [], labels = [];
  let remaining = 0, duration = 0, amplitude = 0;
  let dx = 0, dy = 0;

  function float(text, x, y, color, { size = 22, life = 1.1, rise = 46, bold = true, align = 'center' } = {}) {
    labels.push({ text, x, y, color, size: Math.max(12, size), life, rise, bold, align, age: 0 });
  }

  function embers(x, y, count, color) {
    const available = Math.min(count, particleLimit - particles.length);
    for (let i = 0; i < available; i++) {
      particles.push({
        x, y, color, age: 0, life: .5 + random() * .85, phase: random() * Math.PI * 2,
        vx: (random() - .5) * 150, vy: 55 + random() * 125, radius: 1 + random() * 2,
      });
    }
  }

  function flare(x, y) {
    flashes.push({ x, y, age: 0, life: T.flare });
  }

  function shake(strength, seconds = T.shake) {
    amplitude = strength;
    remaining = duration = seconds;
    dx = dy = 0;
  }

  function update(dt) {
    for (const group of [particles, flashes, labels]) {
      for (let i = group.length - 1; i >= 0; i--) {
        const item = group[i];
        item.age += dt;
        if (item.age >= item.life) group.splice(i, 1);
      }
    }
    remaining = Math.max(0, remaining - dt);
    if (remaining) {
      const range = amplitude * remaining / duration;
      dx = (random() * 2 - 1) * range;
      dy = (random() * 2 - 1) * range;
    } else dx = dy = 0;
  }

  function draw(ctx) {
    ctx.save();
    const alpha = ctx.globalAlpha;
    for (const { x, y, age, life } of flashes) {
      const t = age / life, r = 38 + 105 * t;
      const flash = ctx.createRadialGradient(x, y, 0, x, y, r);
      flash.addColorStop(0, COLORS.cream);
      flash.addColorStop(.28, COLORS.lamp + 'ad');
      flash.addColorStop(1, COLORS.lamp + '00');
      ctx.globalAlpha = alpha * (1 - t) ** 2;
      ctx.fillStyle = flash;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (const p of particles) {
      // Integrate exponential drag from launch so frame spacing does not change the path.
      const travel = (1 - Math.exp(-2 * p.age)) / 2;
      ctx.globalAlpha = alpha * (1 - p.age / p.life) * (.72 + .28 * Math.sin(p.phase + p.age * 27));
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x + p.vx * travel, p.y - p.vy * travel, p.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.textBaseline = 'middle';
    ctx.shadowColor = COLORS.sky;
    ctx.shadowBlur = 4;
    for (const item of labels) {
      const t = item.age / item.life;
      ctx.globalAlpha = alpha * (1 - t ** 4);
      ctx.font = `${item.bold ? 'bold ' : ''}${item.size}px ${FONT.body}`;
      ctx.textAlign = item.align;
      ctx.fillStyle = item.color;
      ctx.fillText(item.text, item.x, item.y - item.rise * t);
    }
    ctx.restore();
  }

  function clear() {
    particles.length = flashes.length = labels.length = 0;
    remaining = dx = dy = 0;
  }

  return {
    float, embers, flare, shake, update, draw, clear,
    offset: () => ({ x: dx, y: dy }),
    busy: () => Boolean(remaining || particles.length || flashes.length || labels.length),
  };
}
