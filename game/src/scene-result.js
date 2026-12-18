import { W, COLORS, FONT, T, roundRect } from './theme.js';
import { cardLabel } from './cards.js';
import { mulberry32 } from './rng.js';
import { statsOf } from './state.js';
import { drawBackdrop } from './draw/scenery.js';
import { createEffects } from './draw/effects.js';
import { drawLantern, drawPrompt } from './scene-title.js';

const { sky, brass, lamp, cream } = COLORS;
const center = W / 2, lamps = [420, center, 860];
const numerals = ['I', 'II', 'III'];
const countTime = 1.2, interval = countTime / lamps.length;

function describeFinish(state) {
  let strongest;
  state.lastSettle?.posts.forEach(({ winner, yourPower, rivalPower }, index) => {
    if (!winner) return;
    const power = winner === 'you' ? yourPower : rivalPower;
    if (!strongest || power > strongest.power) strongest = { winner, power, index };
  });
  if (!strongest) {
    const best = statsOf(state).bestPost;
    return best ? `Best post: Post ${numerals[best.index]} +${best.glow} Light.` : '';
  }
  const { winner, power, index } = strongest;
  const card = (state.lastSettle.board ?? state.posts)[index][winner];
  const owner = winner === 'you' ? 'Your' : "The Snuffer's";
  return `${owner} ${cardLabel(card)} took Post ${numerals[index]} with ${power} power.`;
}

function subtitle({ round, you, rival }, win, tieBreak) {
  const suffix = ['th', 'st', 'nd', 'rd'][round] ?? 'th';
  const bell = `${round}${suffix} bell.`;
  if (win) {
    if (!rival.oil) return `The Snuffer's lamp guttered at the ${bell}`;
    if (you.light >= 12) return `You took the twelfth Light at the ${bell}`;
    return `You kept the pier lit at the ${bell}`;
  }
  if (tieBreak) return 'The fog keeps the pier.';
  return 'Your oil is spent; the posts go dark one by one.';
}

function drawStats(ctx, state, win, clock) {
  const { you, rival, round } = state;
  const { bestPost, cardsPlayed } = statsOf(state);
  const progress = win ? Math.min(1, clock / countTime) : 1;
  const cells = [
    ['LIGHT', `${Math.floor(you.light * progress)} – ${rival.light}`],
    ['OIL', `${you.oil} – ${rival.oil}`],
    ['ROUNDS', round],
    ['CARDS', cardsPlayed],
    ['BEST POST', bestPost ? `${numerals[bestPost.index]} +${bestPost.glow}` : '—'],
  ];
  roundRect(ctx, center - 320, 415, 640, 150, 10);
  ctx.fillStyle = sky;
  ctx.fill();
  ctx.strokeStyle = brass;
  ctx.stroke();
  cells.forEach(([label, value], i) => {
    ctx.save();
    ctx.translate(center + (i - 2) * 128, 490);
    ctx.fillStyle = brass;
    if (i) ctx.fillRect(-64, -36, 1, 72);
    ctx.font = `bold 12px ${FONT.body}`;
    ctx.letterSpacing = '1px';
    ctx.fillText(label, 0, -21);
    ctx.letterSpacing = '0px';
    ctx.translate(0, 19);
    if (win && i === 0 && progress === 1) {
      const impact = Math.max(0, 1 - (clock - countTime) / T.pop);
      ctx.scale(1 + .26 * impact, 1 + .48 * impact);
    }
    ctx.fillStyle = cream;
    ctx.font = `bold 26px ${FONT.display}`;
    ctx.fillText(value, 0, 0);
    ctx.restore();
  });
}

export function createResultScene(ctx, app) {
  let state, win, clock, effects, flavour;
  const field = createEffects();
  const random = mulberry32(11);
  let nextBurst = 0;

  function enter(payload) {
    state = payload.state;
    win = state.outcome === 'win';
    clock = payload.scene === 'result' ? T.win : 0;
    effects = createEffects();
    flavour = describeFinish(state);
  }

  function update(dt) {
    const previous = clock;
    clock += dt;
    effects.update(dt);
    if (!win) return;
    field.update(dt * .22);
    if (clock >= nextBurst) {
      for (let i = 0; i < 18; i++) {
        field.embers(random() * W, 450 + random() * 360, 1, lamp);
      }
      nextBurst = clock + .85;
    }
    lamps.forEach((x, i) => {
      const start = i * interval;
      if (previous <= start && clock > start) {
        effects.flare(x, 104);
        effects.embers(x, 104, 32, lamp);
      }
    });
  }

  function draw() {
    drawBackdrop(ctx, clock, win ? 'win' : 'loss');
    ctx.save();
    const shade = ctx.createLinearGradient(0, 155, 0, 408);
    shade.addColorStop(0, sky + '00');
    shade.addColorStop(.35, sky + 'ed');
    shade.addColorStop(.8, sky + 'df');
    shade.addColorStop(1, sky + '00');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 155, W, 253);
    lamps.forEach((x, i) => {
      const t = Math.max(0, Math.min(1, (clock - i * interval) / interval));
      if (win) {
        const beam = ctx.createLinearGradient(x, 138, x, 430);
        beam.addColorStop(0, lamp + '55');
        beam.addColorStop(1, lamp + '00');
        ctx.save();
        ctx.globalAlpha = t;
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(x - 26, 138);
        ctx.lineTo(x + 26, 138);
        ctx.lineTo(x + 160, 430);
        ctx.lineTo(x - 160, 430);
        ctx.fill();
        ctx.restore();
      }
      drawLantern(ctx, x, 104, clock + i, win ? Math.min(1, t * 4) : 1 - t);
    });
    if (win) field.draw(ctx);
    effects.draw(ctx);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = brass;
    ctx.font = `bold 30px ${FONT.body}`;
    ctx.letterSpacing = '4px';
    ctx.fillText(win ? 'THE FOG LIFTS' : 'THE SNUFFER TAKES THE PIER', center, 234);
    ctx.letterSpacing = '0px';
    ctx.fillStyle = cream;
    ctx.font = `bold ${win ? 64 : 72}px ${FONT.display}`;
    const tieBreak = state.round === 6 && state.you.oil > 0 && state.rival.light < 12;
    ctx.fillText(win ? 'YOU KEPT THE PIER LIT' : tieBreak ? 'THE FOG KEEPS THE PIER' : 'LAMP OUT', center, 305);
    ctx.font = `italic 23px ${FONT.display}`;
    ctx.fillText(subtitle(state, win, tieBreak), center, 370);
    drawStats(ctx, state, win, clock);
    ctx.fillStyle = cream;
    ctx.font = `italic 22px ${FONT.display}`;
    ctx.fillText(flavour, center, 609);
    drawPrompt(ctx, clock, win ? 'PRESS ENTER — LIGHT THE LAMPS AGAIN' : 'PRESS ENTER — TRY THE PIER AGAIN');
    ctx.restore();
  }

  function onKey(key) {
    if (key === 'Enter' || key === ' ') app.go('title');
  }

  function onPointer(p) {
    if (p.type === 'down') onKey('Enter');
  }

  return { id: 'result', enter, update, draw, onKey, onPointer };
}
