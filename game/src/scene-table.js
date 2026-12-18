import { W, COLORS, FONT, LAYOUT, T, WICKS, roundRect } from './theme.js';
import { demoIsFrozen } from './shots.js';
import { cardLabel } from './cards.js';
import { canPlay, settlePost } from './rules.js';
import { playCard, passTurn, finishRound } from './state.js';
import { chooseIntent, commitIntent } from './ai.js';
import { drawBackdrop } from './draw/scenery.js';
import { drawCard } from './draw/card.js';
import { drawPosts, postPoint, floatLight } from './draw/board.js';
import { drawHud, drawIntent, drawHands, drawFooter, handRect, passButton, oilAnchor } from './draw/hud.js';
import { createEffects } from './draw/effects.js';

const { yourHand } = LAYOUT;
const revealTime = 2.4;

function contains(p, { x, y, w, h }) {
  return p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h;
}

function seatRect(index, side) {
  const { x, yourY, rivalY, cardW: w, cardH: h } = postPoint(index);
  return { x: x - w / 2, y: side === 'you' ? yourY : rivalY, w, h };
}

function recommendedPost(state, card) {
  // Posts are ordered by Glow. Fall back to the highest open seat if none wins.
  const open = state.posts.map((_, i) => i).reverse().filter(i => !state.posts[i].you);
  return open.find(i => {
    const post = state.posts[i];
    return settlePost(card, post.rival, post, state.playLog).winner === 'you';
  }) ?? open[0];
}

export function createTableScene(ctx, app) {
  let state;
  const effects = createEffects();
  const slides = [];
  let clock = 0, phase, elapsed = 0, reveal, flashUntil = 0;
  let hoverIndex = -1, hoverSeat = -1;

  function announce(text) {
    if (app.status) return app.status(text);
    const status = document.getElementById('status');
    if (status) status.textContent = text;
  }

  function setPhase(next) {
    phase = next;
    elapsed = 0;
    hoverIndex = hoverSeat = -1;
    state.selectedId = null;
  }

  function beginYourTurn() {
    setPhase('you');
    state.intent = chooseIntent(state);
    announce(`Round ${state.round}. Your turn. ${state.sparks.you} sparks. ${state.intent?.reason ?? 'The Snuffer passes.'}`);
  }

  function dealHands(previous) {
    app.audio?.deal?.();
    for (const side of ['you', 'rival']) {
      const { hand } = state[side];
      const start = previous?.[side].hand.length ?? 0;
      for (let i = start; i < hand.length; i++) {
        const to = handRect(side, hand.length, i);
        const from = { ...to, x: side === 'you' ? W : -to.w };
        slides.push({ card: hand[i], from, to, age: -(i - start) * .025 });
      }
    }
    beginYourTurn();
  }

  function floatOil(text, side, color) {
    const { x, y } = oilAnchor(side);
    effects.float(text, x, y, color, { rise: 38 });
  }

  function enter(payload) {
    state = payload?.state ?? app.state;
    if (demoIsFrozen(state)) {
      clock = .6;
      phase = 'demo';
      hoverSeat = recommendedPost(state, selectedCard());
      for (const { text, side, post } of state.demo.floats) {
        if (side) floatOil(text, side, WICKS.ember.color);
        else floatLight(effects, post, text);
      }
      effects.update(clock);
      return;
    }
    window.addEventListener('keydown', tableKey);
    dealHands();
    update(0);
  }

  function nextTurn(delay) {
    if (state.phase === 'settle') return presentSettlement();
    if (state.turn === 'you') return beginYourTurn();
    setPhase('rival');
    elapsed = -delay;
    state.intent ??= chooseIntent(state);
    announce('The Snuffer moves.');
  }

  function slideCardToPost(side, card, index) {
    const { hand, oil } = state[side];
    const position = hand.indexOf(card);
    const from = handRect(side, hand.length, position);
    if (side === 'you' && position === hoverIndex) from.y -= yourHand.lift;
    const check = playCard(state, side, card.id, index);
    if (!check.ok) {
      if (card.cost > state.sparks[side]) {
        flashUntil = clock + T.flare;
        app.audio?.hover?.();
        announce(check.why);
      }
      return;
    }
    slides.push({ side, card, index, from, to: seatRect(index, side), oil, age: 0 });
    setPhase('slide');
  }

  function landCard({ side, card, oil }) {
    app.audio?.play?.();
    if (card.charm === 'snuff') app.audio?.snuff?.();
    if (card.charm === 'kindle') {
      app.audio?.kindle?.();
      const gain = state[side].oil - oil;
      if (gain) floatOil(`+${gain} OIL`, side, COLORS.lamp);
    }
    if (side === 'rival') state.intent = null;
    // Include the flight in the interval between consecutive Snuffer plays.
    nextTurn((side === 'you' ? .55 : .7) - T.play - T.squash);
  }

  function moveSnuffer() {
    const intent = commitIntent(state);
    state.intent = intent;
    if (intent) {
      const card = state.rival.hand.find(item => item.id === intent.cardId);
      slideCardToPost('rival', card, intent.postIndex);
    } else {
      passTurn(state, 'rival');
      nextTurn(0);
    }
  }

  function presentSettlement() {
    setPhase('reveal');
    state.intent = null;
    // finishRound replaces the posts and log but refills both hands in place.
    reveal = { ...state, lastSettle: { posts: [] } };
    for (const side of ['you', 'rival']) {
      reveal[side] = { ...state[side], hand: state[side].hand.slice(), deck: state[side].deck.slice() };
    }
    state.lastSettle = finishRound(state);
    state.lastSettle.board = reveal.posts;
    announce(`Round ${reveal.round} settled. Light ${state.you.light} to ${state.rival.light}.`);
    revealPost(0);
  }

  function revealPost(i) {
    const { posts, board } = state.lastSettle;
    const result = posts[i];
    // drawPosts fires the flare and floating label once per visible result.
    reveal.lastSettle.posts.push(result);
    const { winner, glow } = result;
    if (!glow) return;
    app.audio?.light?.();
    reveal[winner].light += glow;
    if (board[i][winner].charm === 'choke') {
      const loser = winner === 'you' ? 'rival' : 'you';
      reveal[loser].oil = Math.max(0, reveal[loser].oil - 2);
      floatOil('−2 OIL', loser, WICKS.ember.color);
      effects.shake(6);
      app.audio?.choke?.();
    }
  }

  function finishSettlement() {
    effects.clear();
    if (state.outcome === 'playing') {
      dealHands(reveal);
      reveal = null;
      return;
    }
    setPhase('over');
    window.removeEventListener('keydown', tableKey);
    const won = state.outcome === 'win';
    if (won) app.audio?.win?.();
    else app.audio?.lose?.();
    app.go('result', { outcome: state.outcome, state });
    announce(`Game over. You ${won ? 'won' : 'lost'}. Light ${state.you.light} to ${state.rival.light}.`);
  }

  function update(dt) {
    if (phase === 'demo') return;
    clock += dt;
    elapsed += dt;
    effects.update(dt);
    for (const slide of slides) slide.age += dt;
    if (phase === 'you') {
      if (slides.length && slides.at(-1).age >= T.deal) slides.length = 0;
    } else if (phase === 'slide') {
      const slide = slides[0];
      if (slide.age >= T.play + T.squash) landCard(slides.shift());
    } else if (phase === 'rival' && elapsed >= 0) {
      moveSnuffer();
    } else if (phase === 'reveal') {
      let i = reveal.lastSettle.posts.length;
      while (i < reveal.posts.length && elapsed >= T.settle * i) revealPost(i++);
      if (elapsed >= revealTime) finishSettlement();
    }
    window.__foglight.table = { selectedId: state.selectedId, hoverIndex, phase, intent: state.intent };
  }

  function select(card) {
    state.selectedId = card?.id ?? null;
    announce(card ? `${cardLabel(card)} ${card.charm ?? ''}, ${card.cost} sparks selected.` : 'Selection cleared.');
  }

  function selectedCard() {
    return state.you.hand.find(card => card.id === state.selectedId);
  }

  function pass() {
    if (passTurn(state, 'you')) nextTurn(.7 - T.play - T.squash);
  }

  // main.js forwards Enter and Escape but filters out the table shortcuts.
  function tableKey(event) {
    if (event.repeat || event.ctrlKey || event.altKey || event.metaKey || event.defaultPrevented) return;
    if (!['1', '2', '3', 'p', 'P', 'ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    onKey(event.key);
  }

  function onKey(key) {
    if (phase !== 'you') return;
    slides.length = 0;
    if (key === 'Escape') return select(null);
    if (key === 'p' || key === 'P') return pass();
    const { hand } = state.you;
    const selected = selectedCard();
    if (hand.length && (key === 'ArrowLeft' || key === 'ArrowRight')) {
      const right = key === 'ArrowRight';
      const i = selected ? hand.indexOf(selected) : right ? -1 : 0;
      return select(hand[(i + (right ? 1 : -1) + hand.length) % hand.length]);
    }
    if (key === 'Enter') {
      if (selected) slideCardToPost('you', selected, recommendedPost(state, selected));
      return;
    }
    if (!['1', '2', '3'].includes(key)) return;
    const card = selected ?? hand.find(item => item.cost <= state.sparks.you) ?? hand[0];
    if (card) slideCardToPost('you', card, Number(key) - 1);
  }

  function onPointer(p) {
    if (phase !== 'you') return;
    const { hand } = state.you;
    const index = hand.findIndex((_, i) => {
      const rect = handRect('you', hand.length, i);
      if (i === hoverIndex) {
        rect.y -= yourHand.lift;
        rect.h += yourHand.lift;
      }
      return contains(p, rect);
    });
    if (index >= 0 || p.type === 'down') slides.length = 0;
    if (index !== hoverIndex && index >= 0) app.audio?.hover?.();
    hoverIndex = index;
    hoverSeat = index < 0 ? state.posts.findIndex((post, i) => !post.you && contains(p, seatRect(i, 'you'))) : -1;
    if (p.type !== 'down') return;
    if (contains(p, passButton)) return pass();
    const card = selectedCard();
    if (index >= 0) select(hand[index] === card ? null : hand[index]);
    else if (card && hoverSeat >= 0) slideCardToPost('you', card, hoverSeat);
  }

  function drawControls() {
    const { x, y, w, h } = passButton;
    ctx.save();
    roundRect(ctx, x, y, w, h, h / 2);
    ctx.fillStyle = COLORS.brass;
    ctx.fill();
    ctx.strokeStyle = COLORS.brass;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = COLORS.sky;
    ctx.font = `bold 14px ${FONT.body}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PASS [P]', x + w / 2, y + h / 2);
    const card = selectedCard();
    if (card && hoverSeat >= 0 && canPlay(state, 'you', card, hoverSeat).ok) {
      const seat = seatRect(hoverSeat, 'you');
      roundRect(ctx, seat.x, seat.y, seat.w, seat.h, 10);
      ctx.shadowColor = COLORS.lamp;
      ctx.shadowBlur = 12;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.shadowBlur = 0;
      const post = state.posts[hoverSeat];
      const { yourPower, rivalPower, winner } = settlePost(card, post.rival, post, state.playLog);
      const result = winner === 'you' ? 'TAKES POST' : winner ? 'LOSES' : 'GUTTERS';
      const mid = seat.x + seat.w / 2;
      const preview = phase === 'demo'
        ? `${yourPower} v ${rivalPower} · ${result} ${'I'.repeat(hoverSeat + 1)} · +${post.glow} LIGHT`
        : `+${yourPower} vs ${rivalPower} · ${result}`;
      const width = phase === 'demo' ? ctx.measureText(preview).width + 24 : 200;
      const baseline = phase === 'demo' ? seat.y + seat.h - 18 : seat.y - 15;
      roundRect(ctx, mid - width / 2, baseline - 13, width, 26, 5);
      ctx.fillStyle = COLORS.brass;
      ctx.fill();
      ctx.fillStyle = COLORS.sky;
      ctx.fillText(preview, mid, baseline);
    }
    if (clock < flashUntil) {
      ctx.fillStyle = WICKS.ember.color;
      ctx.globalAlpha = Math.sin((flashUntil - clock) * Math.PI * 2 / T.flare) ** 2;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(264 + 24 * i, 70, 7, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawSlide({ card, age, from, to }) {
    if (age < 0) return;
    const deal = phase === 'you';
    const t = Math.min(1, age / (deal ? T.deal : T.play));
    const arc = 4 * t * (1 - t);
    const squash = deal ? 0 : .08 * Math.sin(Math.PI * Math.max(0, age - T.play) / T.squash);
    const w = from.w + (to.w - from.w) * t;
    const h = from.h + (to.h - from.h) * t;
    const travel = deal ? 1 - (1 - t) ** 2 * (1 - 1.4 * t) : t;
    const x = from.x + (to.x - from.x) * travel;
    const y = from.y + (to.y - from.y) * t - 55 * arc;
    drawCard(ctx, card, x, y + squash * h, w, h * (1 - squash), { glow: arc });
  }

  function drawChipPop() {
    const results = reveal.lastSettle.posts;
    const i = results.length - 1;
    const t = (elapsed - i * T.settle) / T.pop;
    if (!results[i].glow || t >= 1) return;
    // Magnify the chip already painted by drawPosts, including its ECHO power.
    const seat = seatRect(i, results[i].winner);
    const w = seat.w * .52, x = seat.x + seat.w - w, y = seat.y + seat.h - 20;
    const scale = 1 + .32 * Math.sin(Math.PI * t);
    ctx.drawImage(ctx.canvas, x, y, w, 20,
      x - w * (scale - 1) / 2, y - 10 * (scale - 1), w * scale, 20 * scale);
  }

  function draw() {
    const { x, y } = effects.offset();
    drawBackdrop(ctx, clock, 'table');
    ctx.save();
    ctx.translate(x, y);
    // Retain lastSettle for the harness without lighting the next round's seats.
    const view = phase === 'demo' ? state : reveal ?? { ...state, lastSettle: null };
    if (phase === 'slide') {
      const { index, side } = slides[0];
      view.posts = state.posts.slice();
      view.posts[index] = { ...view.posts[index], [side]: null };
      view.playLog = state.playLog.slice(0, -1);
      view.phase = 'hand';
      view.turn = side;
    }
    ctx.save();
    ctx.fillStyle = COLORS.brass;
    ctx.font = `bold 22px ${FONT.display}`;
    ctx.letterSpacing = '2px';
    ctx.fillText('FOGLIGHT', 24, 235);
    ctx.letterSpacing = '0px';
    ctx.globalAlpha = .7;
    ctx.font = `italic 12px ${FONT.display}`;
    ctx.fillText('a duel of lamplighters', 24, 252);
    ctx.restore();
    drawHud(ctx, view, clock);
    drawIntent(ctx, view, state.intent, clock);
    drawPosts(ctx, view, phase === 'demo' ? 0 : clock, effects, hoverSeat);
    if (reveal) drawChipPop();
    if (phase === 'you' || phase === 'demo') drawControls();
    if (phase === 'you' && slides.length) {
      // Keep the full row width while drawHands skips cards still in flight.
      for (const side of ['you', 'rival']) {
        const hand = state[side].hand.slice();
        hand.forEach((card, i) => {
          if (slides.some(slide => slide.card === card)) delete hand[i];
        });
        view[side] = { ...state[side], hand };
      }
    }
    drawHands(ctx, view, clock, hoverIndex);
    drawFooter(ctx);
    slides.forEach(drawSlide);
    effects.draw(ctx);
    ctx.restore();
  }

  return { id: 'table', enter, update, draw, onKey, onPointer };
}
