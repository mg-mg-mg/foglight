import { W, COLORS, FONT, LAYOUT, roundRect } from '../theme.js';
import { cardLabel } from '../cards.js';
import { drawCard, drawWickGlyph, drawCharmIcon } from './card.js';

const { sky, brass, cream, lamp } = COLORS;
const { hud, rivalHand, yourHand, intent: panel, footer } = LAYOUT;
const center = W / 2, margin = 60, hairline = 1, tracking = '1px';
const nameX = 32, nameY = 30, youY = 54, nameSize = 14, youSize = 22;
const gaugeX = 180, gaugeY = 32, gaugeW = 220, gaugeH = 20, radius = 8;
const oilMax = 20, oilY = 19, numberGap = 14, numberSize = 22, tickH = 6;
const sparksY = 70, pipStart = 84, pipGap = 24, pipRadius = 5, sparksMax = 6;
const lightY = 10, scoreY = 36, scoreGap = 22, scoreSize = 40, dashSize = 28;
const roundY = 76, hazeRadius = 160;
const small = 12, body = 13, roundSize = 14, labelSize = 20;
const panelX = W - margin - panel.w, inset = 16, headerY = 17, labelY = 46;
const symbolSize = 22, symbolGap = 32, targetY = 73, reasonY = 96, lineH = 17;
const reasonWidth = 360, readingY = 68, hoverScale = 1.04;
const rule = 'Higher power takes the post · +2 for its own Wick · 12 Light wins';
const contents = '36 CARDS · 4 WICKS · 5 CHARMS · 3 POSTS · 6 ROUNDS · 2 LAMPS';

function label(ctx, text, x, y, size, color = brass, align = 'left', font = FONT.body) {
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.font = `bold ${size}px ${font}`;
  ctx.fillText(text, x, y);
}

export function oilAnchor(side) {
  const center = gaugeX + gaugeW / 2;
  return { x: side === 'you' ? center : W - center, y: gaugeY + gaugeH / 2 };
}

function drawKeeper(ctx, state, side) {
  const rival = side === 'rival', align = rival ? 'right' : 'left';
  const x = rival ? W - gaugeX - gaugeW : gaugeX;
  const oil = state[side].oil, width = gaugeW * oil / oilMax;
  label(ctx, rival ? 'THE SNUFFER' : 'THE RINGER', rival ? W - nameX : nameX, nameY, nameSize, cream, align, FONT.display);
  if (!rival) label(ctx, 'YOU', nameX, youY, youSize, cream, align, FONT.display);
  label(ctx, 'OIL', rival ? x + gaugeW : x, oilY, small, brass, align);
  label(ctx, `${oil} / ${oilMax}`, rival ? x - numberGap : x + gaugeW + numberGap,
    gaugeY + gaugeH / 2, numberSize, cream, align);

  // Clip the fill to the trough so a single unit still has its full width.
  roundRect(ctx, x, gaugeY, gaugeW, gaugeH, radius);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = sky;
  ctx.fill();
  ctx.fillStyle = lamp;
  ctx.fillRect(rival ? x + gaugeW - width : x, gaugeY, width, gaugeH);
  ctx.fillStyle = brass;
  for (let i = 0; i < oilMax; i++) {
    ctx.fillRect(x + (i + .5) * gaugeW / oilMax, gaugeY + gaugeH - tickH, hairline, tickH);
  }
  ctx.restore();
  ctx.strokeStyle = brass;
  ctx.stroke();
  if (rival) {
    if (state.demo?.note) {
      roundRect(ctx, x - 10, sparksY - 12, gaugeW + 20, 24, 5);
      ctx.fillStyle = COLORS.cloth;
      ctx.fill();
      label(ctx, state.demo.note, x + gaugeW / 2, sparksY, small, brass, 'center');
    }
    return;
  }

  label(ctx, 'SPARKS', x, sparksY, small);
  ctx.fillStyle = lamp;
  for (let i = 0; i < sparksMax; i++) {
    ctx.beginPath();
    ctx.arc(x + pipStart + i * pipGap, sparksY, pipRadius, 0, Math.PI * 2);
    if (i < state.sparks.you) ctx.fill();
    ctx.stroke();
  }
}

export function drawHud(ctx, state, clock) {
  ctx.save();
  ctx.translate(0, hud.y);
  ctx.lineWidth = hairline;
  ctx.fillStyle = sky + 'ed';
  ctx.fillRect(0, 0, W, hud.h);
  const haze = ctx.createRadialGradient(center, scoreY, 0, center, scoreY, hazeRadius);
  haze.addColorStop(0, lamp + '21');
  haze.addColorStop(1, lamp + '00');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 0, W, hud.h);
  ctx.fillStyle = brass;
  ctx.fillRect(0, 0, W, hairline);
  ctx.fillRect(0, hud.h - hairline, W, hairline);
  drawKeeper(ctx, state, 'you');
  drawKeeper(ctx, state, 'rival');

  const a = state.you.light, b = state.rival.light;
  label(ctx, 'LIGHT', center, lightY, body, brass, 'center');
  label(ctx, a, center - scoreGap, scoreY, scoreSize, a > b ? lamp : cream, 'right', FONT.display);
  label(ctx, '–', center, scoreY, dashSize, cream, 'center', FONT.display);
  label(ctx, b, center + scoreGap, scoreY, scoreSize, b > a ? lamp : cream, 'left', FONT.display);
  ctx.fillStyle = COLORS.cloth;
  ctx.fillRect(center - 130, 55, 260, 8);
  ctx.fillStyle = lamp;
  ctx.fillRect(center, 55, -130 * Math.min(a, 12) / 12, 8);
  ctx.fillStyle = '#8cb4d4';
  ctx.fillRect(center, 55, 130 * Math.min(b, 12) / 12, 8);
  ctx.fillStyle = sky;
  ctx.fillRect(center - 1, 55, 2, 8);
  label(ctx, '12', center - 136, 59, 11, cream, 'right');
  label(ctx, '12', center + 136, 59, 11, cream);
  label(ctx, `ROUND ${state.round} / 6`, center - 8, roundY, roundSize, cream, 'right');
  if (state.phase === 'hand') {
    ctx.globalAlpha *= .83 + .17 * Math.sin(clock * 4);
    ctx.letterSpacing = tracking;
    label(ctx, state.turn === 'you' ? 'YOUR TURN' : 'THE SNUFFER MOVES', center + 8, roundY, small, lamp);
  }
  ctx.restore();
}

function drawReason(ctx, reason) {
  ctx.font = `${body}px ${FONT.body}`;
  ctx.fillStyle = cream;
  const words = reason.split(/\s+/);
  for (let row = 0; row < 2 && words.length; row++) {
    let line = words.shift();
    while (words.length && ctx.measureText(line + ' ' + words[0]).width <= reasonWidth) {
      line += ' ' + words.shift();
    }
    if (row && words.length) line += '…';
    ctx.fillText(line, inset, reasonY + row * lineH, reasonWidth);
  }
}

export function drawIntent(ctx, state, intent, clock) {
  ctx.save();
  ctx.translate(panelX, panel.y);
  roundRect(ctx, 0, 0, panel.w, panel.h, radius);
  ctx.fillStyle = sky + 'ed';
  ctx.strokeStyle = brass;
  ctx.lineWidth = hairline;
  ctx.fill();
  ctx.stroke();
  ctx.letterSpacing = tracking;
  label(ctx, 'THE SNUFFER READIES', inset, headerY, body);
  ctx.letterSpacing = '0px';
  const card = intent && state.rival.hand.find(item => item.id === intent.cardId);
  if (card) {
    const title = cardLabel(card) + (card.charm ? ' ' + card.charm.toUpperCase() : '');
    drawWickGlyph(ctx, card.wick, inset + symbolSize / 2, labelY, symbolSize);
    label(ctx, title, inset + symbolGap, labelY, labelSize, cream);
    drawCharmIcon(ctx, card.charm, panel.w - inset - symbolSize / 2, labelY, symbolSize, lamp);
    const post = state.posts[intent.postIndex];
    label(ctx, `→ POST ${'I'.repeat(intent.postIndex + 1)} · +${post.glow} LIGHT`, inset, targetY, roundSize, lamp);
    drawReason(ctx, intent.reason);
  } else {
    ctx.globalAlpha *= .8 + .2 * Math.sin(clock * 3);
    label(ctx, 'READING THE FOG…', inset, readingY, labelSize, cream);
  }
  ctx.restore();
}

export function drawFooter(ctx, text = rule) {
  ctx.save();
  ctx.fillStyle = sky;
  ctx.fillRect(0, footer.y, W, footer.h);
  ctx.fillStyle = brass;
  ctx.fillRect(0, footer.y, W, hairline);
  const y = footer.y + footer.h / 2;
  label(ctx, text, nameX, y, 16, cream);
  ctx.letterSpacing = tracking;
  label(ctx, contents, W - nameX, y, small, brass, 'right');
  ctx.restore();
}

export const passButton = { x: 1090, y: 690, w: 130, h: 40 };

export function handRect(side, count, index) {
  const player = side === 'you';
  const { cardW, cardH: h, gap, y } = player ? yourHand : rivalHand;
  const w = player ? cardW : Math.min(cardW, (panelX - margin) / count - gap);
  const step = w + gap;
  const width = count * step - gap;
  const start = player ? Math.min((W - width) / 2, passButton.x - gap - width) : margin;
  return { x: start + index * step, y, w, h };
}

export function drawHands(ctx, state, clock, hover) {
  label(ctx, '1·2·3 play · ←/→ choose · Enter best post · P pass · M sound',
    handRect('you', state.you.hand.length, 0).x + 94, yourHand.y - 20, small, cream);
  for (const side of ['rival', 'you']) {
    const player = side === 'you', { hand, deck } = state[side];
    const deckX = player ? 1100 : 1050, deckY = player ? 582 : 103;
    for (let i = Math.min(3, deck.length) - 1; i >= 0; i--) {
      drawCard(ctx, deck[i], deckX + i * 6, deckY - i * 3, 60, 84, { faceUp: false });
    }
    label(ctx, `DECK ${deck.length}`, deckX + 32, deckY + 94, small, brass, 'center');
    label(ctx, player ? 'YOUR HAND' : 'THE SNUFFER · HAND OPEN — YOU SEE EVERY CARD',
      handRect(side, hand.length, 0).x, player ? yourHand.y - 20 : rivalHand.y - 8, 11);
    hand.forEach((card, i) => {
      const { x, y, w, h } = handRect(side, hand.length, i);
      const dim = card.cost > state.sparks[side], raised = player && i === hover;
      // drawCard's hover highlight replaces dimming, so only lift and zoom spent cards.
      const dimHover = raised && dim;
      drawCard(ctx, card, x, y - (dimHover ? yourHand.lift : 0), w, h, {
        hover: raised && !dim, scale: dimHover ? hoverScale : 1, dim,
        lit: player && card.id === state.selectedId,
      });
    });
  }
}
