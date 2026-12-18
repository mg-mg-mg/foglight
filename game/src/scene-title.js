import { W, COLORS, FONT, WICKS, roundRect } from './theme.js';
import { createGame } from './state.js';
import { buildDeck, CHARM_TEXT } from './cards.js';
import { drawBackdrop } from './draw/scenery.js';
import { drawCard, drawWickGlyph, drawCharmIcon } from './draw/card.js';
import { drawFooter } from './draw/hud.js';

const { sky, brass, lamp, cream, fog } = COLORS;
const center = W / 2;
const fronts = buildDeck().filter(card => card.id === 'ember-3' || card.id === 'tide-8');

function seedFromQueryOrRandom() {
  const seed = new URLSearchParams(location.search).get('seed')?.trim();
  return seed && Number.isSafeInteger(Number(seed)) ? Number(seed) : Date.now() % 100000;
}

// The flame sits at the local origin so result flares can use the same anchor.
export function drawLantern(ctx, x, y, clock, light = 1) {
  ctx.save();
  ctx.translate(x, y);
  const flicker = .9 + .06 * Math.sin(clock * 13) + .04 * Math.sin(clock * 23);
  ctx.globalAlpha = light * flicker;
  const halo = ctx.createRadialGradient(0, 0, 0, 0, 0, 145);
  halo.addColorStop(0, lamp);
  halo.addColorStop(1, lamp + '00');
  ctx.fillStyle = halo;
  ctx.fillRect(-145, -145, 290, 290);
  ctx.globalAlpha = 1;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3;
  ctx.strokeStyle = light ? brass : fog;
  ctx.stroke(new Path2D('M0 -110V-79 C0 -60 21 -75 10 -83 M-12 -57 A12 12 0 1 1 12 -57'));
  const glass = new Path2D('M-40 -35H40L30 34H-30Z');
  ctx.fillStyle = sky;
  ctx.fill(glass);
  ctx.globalAlpha = light * flicker;
  ctx.fillStyle = '#e58529';
  ctx.fill(glass);
  ctx.shadowColor = lamp;
  ctx.shadowBlur = 20;
  ctx.fillStyle = lamp;
  ctx.fill(new Path2D('M-24 -34H24L18 33H-18Z'));
  ctx.fillStyle = '#fffde0';
  ctx.save();
  ctx.translate(0, 24);
  ctx.scale(1, flicker);
  ctx.fill(new Path2D('M0 0C-26 -4 -4 -31 -5 -51C0 -46 16 -25 14 -13Q13 0 0 0'));
  ctx.restore();
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;
  ctx.stroke(glass);
  ctx.stroke(new Path2D('M-24 -35L-18 34 M24 -35L18 34'));
  const metal = new Path2D('M-49 -35L-13 -58H13L49 -35Z M-36 34H36L25 46H-25Z');
  ctx.fillStyle = light ? brass : COLORS.cloth;
  ctx.strokeStyle = light ? lamp : fog;
  ctx.lineWidth = 2;
  ctx.fill(metal);
  ctx.stroke(metal);
  ctx.fillStyle = sky;
  ctx.fillRect(-28, -42, 56, 3);
  ctx.fillRect(-24, 37, 48, 2);
  ctx.restore();
}

function drawLogo(ctx, clock) {
  const beam = ctx.createLinearGradient(0, 130, 0, 310);
  beam.addColorStop(0, lamp + '65');
  beam.addColorStop(1, lamp + '00');
  ctx.fillStyle = beam;
  ctx.fill(new Path2D('M610 130H670L1020 310H260Z'));
  drawLantern(ctx, center, 98, clock);

  ctx.save();
  const rise = (1 - Math.min(1, clock / .6)) ** 3;
  ctx.translate(center, 24 * rise);
  ctx.globalAlpha = 1 - rise;
  ctx.font = `bold 104px ${FONT.display}`;
  ctx.letterSpacing = '12px';
  ctx.shadowColor = sky;
  ctx.shadowBlur = 12;
  ctx.lineWidth = 3;
  ctx.strokeStyle = brass;
  ctx.strokeText('FOGLIGHT', 6, 226);
  ctx.fillStyle = cream;
  ctx.fillText('FOGLIGHT', 6, 223);
  ctx.letterSpacing = '0px';
  ctx.fillStyle = brass;
  ctx.fillRect(-300, 283, 600, 1);
  for (const x of [-300, 300]) {
    ctx.save();
    ctx.translate(x, 283);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-4, -4, 8, 8);
    ctx.restore();
  }
  ctx.font = `italic 26px ${FONT.display}`;
  ctx.fillText('a duel of lamplighters', 0, 322);
  ctx.restore();
}

function drawRules(ctx) {
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.translate(center + side * 482, 529);
      ctx.rotate(side * (.56 - i * .20));
      drawCard(ctx, fronts[side < 0 ? 0 : 1], -55, -178, 110, 156, { faceUp: i === 4 });
      ctx.restore();
    }
  }
  roundRect(ctx, center - 360, 370, 720, 150, 10);
  ctx.fillStyle = sky;
  ctx.fill();
  ctx.strokeStyle = brass;
  ctx.stroke();
  ctx.fillStyle = cream;
  ctx.font = `bold 22px ${FONT.display}`;
  ctx.fillText('Three posts, four Wicks, two lamps.', center, 409);
  ctx.font = `18px ${FONT.body}`;
  ctx.fillText('Higher power takes the post; its own Wick adds 2.', center, 449);
  ctx.fillText('First to 12 Light wins the pier — lose all Oil and your lamp goes out.', center, 483);
}

function drawLegend(ctx) {
  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = `bold 20px ${FONT.body}`;
  Object.entries(WICKS).forEach(([wick, { name, color }], i) => {
    const x = 53 + i * 135;
    roundRect(ctx, x - 17, 561, 34, 34, 8);
    ctx.fillStyle = sky;
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.stroke();
    drawWickGlyph(ctx, wick, x, 578, 22);
    ctx.fillStyle = cream;
    ctx.fillText(name, x + 24, 578);
  });
  ctx.fillStyle = brass;
  ctx.fillRect(563, 562, 1, 32);
  Object.keys(CHARM_TEXT).forEach((charm, i) => {
    const x = 600 + i * 137;
    drawCharmIcon(ctx, charm, x, 578, 22, lamp);
    ctx.fillStyle = cream;
    ctx.fillText(charm.toUpperCase(), x + 20, 578);
  });
  ctx.restore();
  ctx.font = `bold 20px ${FONT.body}`;
  ctx.letterSpacing = '2px';
  ctx.fillStyle = lamp;
  ctx.fillText('OPEN HANDS: YOU SEE EVERY CARD THE SNUFFER HOLDS', center, 632);
}

export function drawPrompt(ctx, clock, text) {
  ctx.save();
  ctx.globalAlpha = .82 + .18 * Math.sin(clock * 3);
  ctx.fillStyle = cream;
  ctx.font = `bold 20px ${FONT.body}`;
  ctx.letterSpacing = '2px';
  ctx.fillText(text, center, 704);
  ctx.restore();
}

export function createTitleScene(ctx, app) {
  let clock;
  return {
    id: 'title',
    enter(payload) {
      if (!payload) app.state = createGame(seedFromQueryOrRandom());
      clock = payload ? .6 : 0;
    },
    update(dt) { clock += dt; },
    draw() {
      drawBackdrop(ctx, clock, 'title');
      ctx.save();
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      drawLogo(ctx, clock);
      drawRules(ctx);
      drawLegend(ctx);
      drawPrompt(ctx, clock, 'PRESS ENTER TO LIGHT THE LAMPS');
      ctx.restore();
      ctx.font = `13px ${FONT.body}`;
      ctx.fillStyle = cream;
      ctx.fillText('M — sound', 32, 38);
      drawFooter(ctx);
    },
    onKey(key) {
      if (key !== 'Enter' && key !== ' ') return;
      app.audio?.play();
      app.go('table');
    },
    onPointer(p) {
      if (p.type === 'down') this.onKey('Enter');
    },
  };
}
