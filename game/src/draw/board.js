import { COLORS, FONT, WICKS, LAYOUT, roundRect } from '../theme.js';
import { haze } from './scenery.js';
import { powerOf } from '../rules.js';
import { drawCard, drawLantern, drawWickGlyph } from './card.js';

const { sky, brass, lamp, cream } = COLORS;
const { centers, y, cardW, cardH, rivalY, tagY, tagH, yourY } = LAYOUT.table;
const numerals = ['I', 'II', 'III'];
const cold = '#879396';
const shown = new WeakSet();

export function postPoint(index) {
  return { x: centers[index], y, cardW, cardH, rivalY, yourY };
}

function drawLight(ctx, x, winner) {
  ctx.save();
  if (winner === 'you') {
    ctx.translate(0, 2 * tagY + tagH);
    ctx.scale(1, -1);
  }
  const beam = ctx.createLinearGradient(0, y, 0, tagY);
  beam.addColorStop(0, lamp + '00');
  beam.addColorStop(.36, lamp + '2e');
  beam.addColorStop(1, lamp + '52');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(x - cardW / 2, tagY);
  ctx.lineTo(x - cardW * 1.4, y);
  ctx.lineTo(x + cardW * 1.4, y);
  ctx.lineTo(x + cardW / 2, tagY);
  ctx.fill();
  ctx.restore();
}

export function floatLight(effects, index, text) {
  effects.float(text, centers[index] + cardW / 2 + 8, tagY + tagH / 2, lamp, { align: 'left' });
}

function drawStake(ctx, right, choke) {
  const top = tagY + tagH + 4;
  ctx.fillStyle = brass;
  ctx.fillRect(right - 1, tagY + tagH / 2, 10, 1);
  ctx.fillRect(right + 8, tagY + tagH / 2, 1, 15);
  ctx.fillRect(right + 6, top, 116, 22);
  ctx.font = `bold 12px ${FONT.body}`;
  ctx.fillStyle = sky;
  ctx.fillText('+3 LIGHT AT STAKE', right + 64, top + 12, 110);
  if (choke) {
    ctx.fillRect(right + 124, top, 134, 22);
    ctx.fillStyle = WICKS.ember.color;
    ctx.fillText('CHOKE ARMED −2 OIL', right + 191, top + 12, 128);
  }
}

function drawTag(ctx, post, index, x, winner, yours, theirs) {
  const left = x - cardW / 2, mid = tagY + tagH / 2;
  const paired = post.you && post.rival;
  const gutted = winner === null;
  const status = !paired ? 'OPEN' : gutted ? 'GUTTERED' : winner ? 'LIT' : 'OPEN';
  const end = status === 'LIT' ? 80 : status === 'OPEN' ? 73 : 65;
  const metal = gutted ? cold : winner ? lamp : brass;
  roundRect(ctx, left + .5, tagY + .5, cardW - 1, tagH - 1, 5);
  ctx.lineWidth = 1;
  ctx.fillStyle = sky;
  ctx.fill();
  ctx.strokeStyle = metal;
  ctx.stroke();
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = metal;
  ctx.font = `bold 12px ${FONT.display}`;
  if (paired) {
    drawWickGlyph(ctx, post.wick, left - 15, mid, 18, gutted ? cold : undefined);
    ctx.fillText(`${numerals[index]} · +${post.glow}`, left + 3, mid + 1, 28);
    ctx.fillStyle = metal + '80';
    ctx.fillRect(left + 33, mid - 6, 1, 12);
    ctx.fillRect(left + end, mid - 6, 1, 12);
    ctx.textAlign = 'center';
    ctx.fillStyle = yours > theirs ? cream : yours < theirs ? '#8cb4d4' : cold;
    ctx.font = `bold 16px ${FONT.body}`;
    ctx.fillText(`${yours} v ${theirs}`, left + (34 + end) / 2, mid + 1, end - 39);
  } else {
    drawLantern(ctx, left - 14, mid, 16, metal);
    ctx.fillText(numerals[index], left + 3, mid + 1);
    drawWickGlyph(ctx, post.wick, left + 23, mid, 14);
    ctx.fillText(`+${post.glow} LIGHT`, left + 32, mid + 1, 39);
  }
  ctx.font = `bold 11px ${FONT.body}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = metal;
  ctx.fillText(status, left + cardW - 3, mid + 1, cardW - end - 5);
  ctx.restore();
}

function drawSeat(ctx, post, side, x, top, playLog, lit, gutted, hover) {
  const left = x - cardW / 2;
  const card = post[side];
  if (card) {
    const opposite = side === 'you' ? post.rival : post.you;
    const power = powerOf(card, post, playLog);
    drawCard(ctx, card, left, top, cardW, cardH, {
      postWick: post.wick, power,
      snuffed: opposite?.charm === 'snuff', lit, dim: gutted ? .25 : 0,
    });
    return power;
  }
  ctx.save();
  ctx.globalAlpha *= hover ? .8 : .3;
  roundRect(ctx, left, top, cardW, cardH, 10);
  ctx.strokeStyle = ctx.fillStyle = brass;
  ctx.lineWidth = 2;
  ctx.setLineDash([6, 6]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = `bold 22px ${FONT.body}`;
  ctx.fillText('+', x, top + cardH / 2);
  if (hover) {
    ctx.globalAlpha *= .3;
    drawWickGlyph(ctx, post.wick, x, top + cardH / 2, cardW * .6);
  }
  ctx.restore();
}

export function drawPosts(ctx, state, clock, effects, hoverSeat) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  state.posts.forEach((post, index) => {
    const x = centers[index];
    const result = state.lastSettle?.posts[index];
    const override = state.demo?.lit?.[index];
    const winner = override === 'you' || override === 'rival' ? override : result?.winner;
    const gutted = winner === null;
    if (winner) drawLight(ctx, x, winner);
    haze(ctx, x, tagY + tagH / 2, 160, 180, winner ? lamp : '#000000', winner ? .15 : .08, .55);
    const theirs = drawSeat(ctx, post, 'rival', x, rivalY, state.playLog, winner === 'rival', gutted, false);
    const yours = drawSeat(ctx, post, 'you', x, yourY, state.playLog, winner === 'you', gutted, hoverSeat === index);
    drawTag(ctx, post, index, x, winner, yours, theirs);
    if (post.glow === 3 && winner === undefined) drawStake(ctx, x + cardW / 2, post.rival?.charm === 'choke');
    if (effects && result?.glow && !shown.has(result)) {
      shown.add(result);
      effects.flare(x, tagY + tagH / 2);
      floatLight(effects, index, `+${result.glow} LIGHT`);
    }
  });
  ctx.restore();
}
