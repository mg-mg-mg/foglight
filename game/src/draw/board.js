import { COLORS, FONT, LAYOUT, roundRect } from '../theme.js';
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
  beam.addColorStop(1, lamp + '2e');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(x - cardW / 2, tagY);
  ctx.lineTo(x - cardW * 1.4, y);
  ctx.lineTo(x + cardW * 1.4, y);
  ctx.lineTo(x + cardW / 2, tagY);
  ctx.fill();
  ctx.restore();
}

function drawTag(ctx, post, index, x, lit, gutted) {
  const left = x - cardW / 2, mid = tagY + tagH / 2;
  const metal = gutted ? cold : lit ? lamp : brass;
  roundRect(ctx, left + .5, tagY + .5, cardW - 1, tagH - 1, 5);
  ctx.lineWidth = 1;
  ctx.fillStyle = lit ? lamp : sky;
  ctx.fill();
  ctx.strokeStyle = metal;
  ctx.stroke();
  drawLantern(ctx, left + 10, mid, 12, lit ? sky : metal);
  ctx.fillStyle = lit ? sky : gutted ? cold : cream;
  ctx.font = `bold 12px ${FONT.display}`;
  ctx.fillText(numerals[index], left + 25, mid + 1);
  drawWickGlyph(ctx, post.wick, left + 42, mid, 14, gutted ? cold : undefined);
  ctx.fillStyle = lit ? sky : gutted ? cold : lamp;
  ctx.font = `bold 12px ${FONT.body}`;
  ctx.fillText(`+${post.glow} LIGHT`, left + 76, mid + 1, 48);
}

function drawSeat(ctx, post, side, x, top, playLog, lit, gutted, hover) {
  const left = x - cardW / 2;
  const card = post[side];
  if (card) {
    const opposite = side === 'you' ? post.rival : post.you;
    drawCard(ctx, card, left, top, cardW, cardH, {
      postWick: post.wick, power: powerOf(card, post, playLog),
      snuffed: opposite?.charm === 'snuff', lit, dim: gutted ? .25 : 0,
    });
    return;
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
    drawSeat(ctx, post, 'rival', x, rivalY, state.playLog, winner === 'rival', gutted, false);
    drawSeat(ctx, post, 'you', x, yourY, state.playLog, winner === 'you', gutted, hoverSeat === index);
    drawTag(ctx, post, index, x, winner, gutted);
    if (effects && result?.glow && !shown.has(result)) {
      shown.add(result);
      effects.flare(x, tagY + tagH / 2);
      effects.float(`+${result.glow} LIGHT`, x, tagY - 12, lamp);
    }
  });
  ctx.restore();
}
