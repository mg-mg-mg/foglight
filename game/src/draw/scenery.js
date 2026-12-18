import { W, H, COLORS } from '../theme.js';

const { sky, horizon, fog, lamp, cloth, cream } = COLORS;
const shore = 287, pier = 366, moonX = 790, moonY = 177;
const brassEdge = COLORS.brass + '28';
const bands = [
  // height above canvas origin, horizontal and vertical radii, speed, opacity
  [145, 480, 44, 7, .06], [213, 540, 56, 11, .09],
  [269, 620, 48, 5, .12], [299, 570, 38, 14, .14], [347, 520, 64, 9, .08],
];

export function haze(ctx, x, y, rx, ry, color, opacity, core = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  ctx.globalAlpha *= opacity;
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  gradient.addColorStop(core, color);
  gradient.addColorStop(1, color + '00');
  ctx.fillStyle = gradient;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function drawHarbour(ctx) {
  ctx.fillStyle = '#09161b';
  for (let i = 0; i < 24; i++) {
    const x = i * 55, y = shore - 17 - (i * 37 % 46);
    ctx.beginPath();
    ctx.moveTo(x, shore);
    ctx.lineTo(x, y);
    ctx.lineTo(x + 25, y - 14);
    ctx.lineTo(x + 56, y);
    ctx.lineTo(x + 56, shore);
    ctx.fill();
    ctx.fillRect(x + 38, y - 17, 6, 18);
    if (i % 3) {
      ctx.fillStyle = lamp + '75';
      ctx.fillRect(x + 17, y + 5, 3, 5);
      ctx.fillStyle = '#09161b';
    }
  }
  ctx.fillStyle = ctx.strokeStyle = '#060f13';
  for (const x of [41, 361, 707, 884, 922, 1247]) {
    const top = shore - 86 - x % 65;
    ctx.fillRect(x, top, 3, shore - top);
    ctx.fillRect(x - 22, top + 32, 48, 2);
    ctx.beginPath();
    ctx.moveTo(x - 39, shore);
    ctx.lineTo(x + 1, top + 8);
    ctx.lineTo(x + 48, shore);
    ctx.stroke();
  }
  ctx.fillRect(0, shore, W, 9);
  for (let x = 0; x < W; x += 37) ctx.fillRect(x, shore - 6, 5, 20);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = i % 4 ? fog + '30' : cream + '54';
    ctx.fillRect(moonX - 90 + i * 73 % 150, shore + 12 + i * 1.6, 8 + i % 27, 1);
  }
}

function drawPier(ctx) {
  ctx.fillStyle = '#101b1c';
  ctx.fillRect(0, pier, W, H - pier);
  // Plank seams spread away from the vanishing point, with wider boards up close.
  for (let i = -12; i <= 12; i++) {
    const x = W / 2 + i * 56;
    ctx.beginPath();
    ctx.moveTo(x, pier);
    ctx.lineTo(W / 2 + i * 146, H);
    ctx.strokeStyle = '#060f12';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.strokeStyle = brassEdge;
    ctx.lineWidth = 1;
    ctx.stroke();
    for (const y of [398, 608, 738]) {
      const nail = x + i * 90 * (y - pier) / (H - pier) + 9;
      ctx.fillStyle = '#060f12';
      ctx.fillRect(nail, y, 4, 4);
      ctx.fillStyle = cream + '55';
      ctx.fillRect(nail, y, 3, 1);
    }
  }
}

export function drawBackdrop(ctx, clock, mood = 'table') {
  const title = mood === 'title', loss = mood === 'loss', win = mood === 'win';
  ctx.save();
  const night = ctx.createLinearGradient(0, 0, 0, shore);
  night.addColorStop(0, title ? '#102127' : sky);
  night.addColorStop(1, win ? '#eea482' : loss ? '#142638' : title ? '#24444b' : horizon);
  ctx.fillStyle = night;
  ctx.fillRect(0, 0, W, H);
  if (!loss) {
    const r = title ? 46 : 27;
    haze(ctx, moonX, moonY, r * 7, r * 6, fog, .32);
    haze(ctx, moonX, moonY, r * 2, r * 2, cream, .32);
    haze(ctx, moonX, moonY, r, r, cream, .8, .96);
  }
  drawHarbour(ctx);
  for (const [i, [y, rx, ry, speed, alpha]] of bands.entries()) {
    const x = (clock * speed + i * 353) % W;
    const bob = 8 * Math.sin(clock * speed * .025 + i);
    // Repeat across both edges so even the gradient tails survive the wrap.
    for (const cx of [x - W, x, x + W]) {
      if (cx + rx > 0 && cx - rx < W) {
        haze(ctx, cx, y + bob, rx, loss ? ry * 2 : ry, loss ? '#a4c4da' : fog, win ? alpha / 2 : alpha);
      }
    }
  }
  drawPier(ctx);
  haze(ctx, W / 2, 497, 720, 265, cloth, 1, .7);
  haze(ctx, W / 2, 535, 590, 245, lamp, mood === 'table' ? .04 : .1);
  for (let i = 0; i < 12; i++) {
    const t = clock * (3 + i % 5);
    const x = (i * 347 + t) % W, y = 425 + 180 * Math.sin(t * .025 + i * 5);
    haze(ctx, x, y, 2, 2, lamp, .55 + .25 * Math.sin(clock + i));
  }
  const shade = ctx.createRadialGradient(W / 2, H / 2, 340, W / 2, H / 2, 760);
  shade.addColorStop(0, '#00000000');
  shade.addColorStop(1, '#000000b0');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, W, H);
  ctx.restore();
}
