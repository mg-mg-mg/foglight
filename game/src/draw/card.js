import { COLORS, FONT, LAYOUT, WICKS, roundRect } from '../theme.js';
import { CHARM_TEXT } from '../cards.js';
import { mulberry32 } from '../rng.js';

export const CARD_RATIO = 118 / 166;
const { sky, cloth, cream, brass, lamp } = COLORS;
const ink = '#121B1D';
const frame = 5, radius = 10, edge = 3, hoverScale = 1.04;
const chipH = 20, bandAngle = -.38;
const turn = 2 * Math.PI;

// Artwork uses a centred 20-unit square so the HUD and card share the same silhouettes.
const glyphs = {
  ember: 'M0 -10 C2 -4 8 0 8 4 A8 7 0 0 1 -8 4 Q-8 0 0 -10 M0 1 Q-6 8 0 9 Q6 8 0 1',
  thorn: 'M0 -10 L3 0 10 7 0 5 -10 7 -3 0Z M0 -3 L-1.6 2 1.6 2Z',
  tide: 'M-9 -4 C-3 -12 3 0 9 -8 M-9 2 C-3 -6 3 6 9 -2 M-9 8 C-3 0 3 12 9 4',
  gale: 'M0 0 C-7 -7 3 -13 5 -7 C6 -4 2 -3 1 -5',
};
const icons = {
  flare: 'M0 -9V-3 M0 3V9 M-9 0H-3 M3 0H9',
  choke: 'M-7 -6 Q-12 8 0 8 Q12 8 7 -6 L3 -3 Q6 3 0 3 Q-6 3 -3 -3Z',
  echo: 'M3 -2 A6 6 0 1 1 -9 -2 A6 6 0 1 1 3 -2 M9 2 A6 6 0 1 1 -3 2 A6 6 0 1 1 9 2',
  snuff: 'M-4 9V1H4V9Z M0 1V-2 C-8 -6 8 -6 2 -9',
  kindle: 'M-3 -7 Q-14 8 -3 9 Q7 9 -3 -7Z M6 -9V-2 M3 -6H9',
};
const lantern = 'M-3 -8 A3 3 0 1 1 3 -8 L8 -4 H-8 L-3 -8Z M-7 -4 L-5 8 H5 L7 -4 M-7 10H7';

function drawSymbol(ctx, path, x, y, size, colour, filled, copies = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 20, size / 20);
  ctx.fillStyle = ctx.strokeStyle = colour;
  ctx.lineWidth = 2.2;
  ctx.lineCap = ctx.lineJoin = 'round';
  const shape = new Path2D(path);
  for (let i = 0; i < copies; i++) {
    if (filled) ctx.fill(shape, 'evenodd');
    else ctx.stroke(shape);
    ctx.rotate(turn / copies);
  }
  ctx.restore();
}

export function drawWickGlyph(ctx, wick, x, y, size, colour = WICKS[wick].color) {
  drawSymbol(ctx, glyphs[wick], x, y, size, colour, wick === 'ember' || wick === 'thorn', wick === 'gale' ? 3 : 1);
}

export function drawCharmIcon(ctx, charm, x, y, size, colour) {
  if (charm) drawSymbol(ctx, icons[charm], x, y, size, colour, false);
}

export function drawLantern(ctx, x, y, size, colour) {
  drawSymbol(ctx, lantern, x, y, size, colour, false);
}

function drawPlate(ctx, card, w, h, top, bottom) {
  const { charm, value } = card;
  const middle = (top + bottom) / 2;
  ctx.fillStyle = cloth;
  ctx.fillRect(0, top, w, h - top);
  ctx.fillStyle = brass;
  if (!charm) {
    ctx.fillRect(w * .25, middle - 5, w / 2, 1);
    ctx.font = `12px ${FONT.body}`;
    ctx.fillText('—', w / 2, middle + 4);
    ctx.save();
    ctx.translate(w - 14, bottom - 9);
    ctx.rotate(Math.PI);
    ctx.font = `bold 15px ${FONT.display}`;
    ctx.fillText(value, 0, 0);
    ctx.restore();
    return;
  }
  drawCharmIcon(ctx, charm, 15, middle - 5, 14, lamp);
  ctx.fillStyle = cream;
  ctx.font = `bold 14px ${FONT.body}`;
  ctx.fillText(charm.toUpperCase(), w / 2 + 8, middle - 5, w - 30);
  ctx.fillStyle = brass;
  ctx.font = `bold 12px ${FONT.body}`;
  ctx.fillText(CHARM_TEXT[charm], w / 2, middle + 6, w - 14);
}

function drawFace(ctx, card, w, h, postWick, powered) {
  const { wick, value, cost } = card;
  const { name, dark, color } = WICKS[wick];
  const band = Math.round(h * .34);
  const gradient = ctx.createLinearGradient(0, edge, 0, band);
  gradient.addColorStop(0, dark);
  gradient.addColorStop(1, color);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, band);
  ctx.fillStyle = dark;
  ctx.fillRect(0, band, w, 1);
  ctx.fillStyle = cream;
  ctx.font = `bold ${band * .92}px ${FONT.display}`;
  ctx.textAlign = 'left';
  ctx.fillText(value, edge + w * .08, band / 2 + 4);
  ctx.textAlign = 'center';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 1;
  const mid = (band + frame) / 2;
  for (let i = 0; i < cost; i++) {
    const row = cost < 3 ? 0 : i < 2 ? -1 : 1;
    const x = w * (.82 - .2 * (i % 2));
    ctx.beginPath();
    ctx.arc(x, mid + row * w * .09, w * .085, 0, turn);
    ctx.fill();
    ctx.stroke();
  }

  // Leave room for the chip inside the seat, clear of the post tag.
  const bottom = h - (powered ? chipH : frame);
  const top = powered ? bottom - 28 : Math.round(h * .74);
  const glyphY = (band + top - 13) / 2;
  const random = mulberry32(value * name.charCodeAt(0));
  ctx.fillStyle = brass + '55';
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(frame + random() * (w - 2 * frame), band + random() * (top - band), 1.5, 1.5);
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, band + 1, w, top - band);
  ctx.clip();
  drawWickGlyph(ctx, wick, w / 2, glyphY, w * .6, color + '0f');
  ctx.restore();
  drawWickGlyph(ctx, wick, w / 2, glyphY, w * (powered ? .30 : .35));
  ctx.fillStyle = dark;
  if (wick === postWick) {
    ctx.font = `bold 14px ${FONT.body}`;
    ctx.fillText('+2', w - 17, band + 12);
  }
  ctx.letterSpacing = '1.5px';
  ctx.font = `bold 12px ${FONT.body}`;
  ctx.fillText(name, w / 2, top - 7);
  ctx.letterSpacing = '0px';
  drawPlate(ctx, card, w, h, top, bottom);
}

function drawBack(ctx, w, h) {
  drawLantern(ctx, w / 2, h * .46, w * .5, brass);
  drawWickGlyph(ctx, 'ember', w / 2, h / 2, w * .19, lamp);
  ctx.fillStyle = brass;
  ctx.font = `bold 12px ${FONT.display}`;
  ctx.letterSpacing = '2px';
  ctx.fillText('FOGLIGHT', w / 2, h * .85, w - 4 * frame);
}

function drawPower(ctx, power, x, y, w) {
  const chipW = w * .52;
  ctx.fillStyle = brass;
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  roundRect(ctx, x - chipW / 2, y - chipH / 2, chipW, chipH, frame);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = ink;
  ctx.font = `bold 18px ${FONT.body}`;
  ctx.fillText(power, x, y, chipW - frame);
}

export function drawCard(ctx, card, x, y, w, h, opts = {}) {
  const { faceUp = true, power = null, lit = false, snuffed = false, hover = false,
    dim = 0, alpha = 1, scale = 1, glow = 0, postWick, chipX = w * .74, chipY = h - chipH / 2 } = opts;
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x + w / 2, y + h / 2 - (hover ? LAYOUT.yourHand.lift : 0));
  const zoom = scale * (hover ? hoverScale : 1);
  ctx.scale(zoom, zoom);
  ctx.translate(-w / 2, -h / 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.letterSpacing = '0px';
  roundRect(ctx, 0, 0, w, h, radius);
  ctx.save();
  ctx.shadowColor = lit || glow ? lamp : '#000a';
  ctx.shadowBlur = 9 + 12 * glow;
  ctx.shadowOffsetY = lit || glow ? 0 : 4;
  ctx.fillStyle = ink;
  ctx.fill();
  ctx.restore();
  if (lit) {
    ctx.strokeStyle = lamp;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.save();
  roundRect(ctx, edge, edge, w - edge * 2, h - edge * 2, radius - edge);
  ctx.clip();
  ctx.fillStyle = faceUp ? cream : cloth;
  ctx.fill();
  if (faceUp) drawFace(ctx, card, w, h, postWick, power !== null);
  else drawBack(ctx, w, h);
  roundRect(ctx, frame, frame, w - 2 * frame, h - 2 * frame, radius / 2);
  ctx.strokeStyle = brass;
  ctx.lineWidth = faceUp ? 1 : 4;
  ctx.stroke();
  if (lit) {
    ctx.fillStyle = lamp + '1a';
    ctx.fillRect(0, 0, w, h);
  }
  if (snuffed) {
    ctx.fillStyle = 'rgba(105,115,118,.55)';
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(bandAngle);
    ctx.fillStyle = sky;
    ctx.fillRect(-w, -chipH / 2, w * 2, chipH);
    ctx.fillStyle = cream;
    ctx.font = `bold 16px ${FONT.body}`;
    ctx.fillText('SNUFF', 0, 0, w - frame);
    ctx.restore();
  }
  if (hover || dim) {
    ctx.fillStyle = hover ? '#fff' : sky;
    ctx.globalAlpha *= hover ? .14 : dim === true ? .45 : dim;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
  if (power !== null) drawPower(ctx, power, chipX, chipY, w);
  ctx.restore();
}
