import { buildDeck } from './cards.js';
import { mulberry32, shuffle } from './rng.js';
import { canPlay, outcomeOf, settleRound } from './rules.js';

const sides = ['you', 'rival'];

function createKeeper(rand) {
  return { oil: 20, light: 0, hand: [], play: [], deck: shuffle(buildDeck(), rand) };
}

export function createGame(seed = 1) {
  const rand = mulberry32(seed);
  const state = {
    seed, round: 0, outcome: 'playing',
    you: createKeeper(rand), rival: createKeeper(rand),
    stats: { cardsPlayed: 0, bestPost: null, roundsPlayed: 0 },
    postGlow: [0, 0, 0],
  };
  return startRound(state);
}

export function startRound(state) {
  if (state.round >= 6 || state.phase === 'hand' || state.outcome !== 'playing') return state;
  state.round++;
  state.phase = 'hand';
  state.turn = 'you';
  state.posts = ['tide', 'thorn', 'ember'].map((wick, index) => ({
    wick, glow: index + 1, you: null, rival: null,
  }));
  state.sparks = { you: 6, rival: 6 };
  state.passed = { you: false, rival: false };
  state.playLog = [];
  for (const side of sides) {
    const keeper = state[side];
    keeper.play = [];
    const count = Math.min(state.round === 1 ? 6 : 2, 8 - keeper.hand.length);
    keeper.hand.push(...keeper.deck.splice(0, count));
  }
  return state;
}

function advanceTurn(state, side) {
  const other = side === 'you' ? 'rival' : 'you';
  if (!state.passed[other]) state.turn = other;
  else if (state.passed[side]) state.phase = 'settle';
}

export function playCard(state, side, cardId, postIndex) {
  if (!sides.includes(side)) return { ok: false, why: 'Unknown keeper' };
  const keeper = state[side];
  const card = keeper.hand.find(item => item.id === cardId);
  const check = canPlay(state, side, card, postIndex);
  if (!check.ok) return check;

  keeper.hand.splice(keeper.hand.indexOf(card), 1);
  state.sparks[side] -= card.cost;
  state.posts[postIndex][side] = card;
  if (card.charm === 'kindle') keeper.oil = Math.min(20, keeper.oil + 2);
  keeper.play.push(card);
  state.playLog.push({ side, card, post: postIndex });
  if (side === 'you') state.stats.cardsPlayed++;
  if (keeper.play.length === 3) state.passed[side] = true;
  advanceTurn(state, side);
  return check;
}

export function passTurn(state, side) {
  if (state.phase !== 'hand' || state.turn !== side || state.passed[side]) return false;
  state.passed[side] = true;
  advanceTurn(state, side);
  return true;
}

export function finishRound(state) {
  if (state.phase !== 'settle') return null;
  const report = settleRound(state);
  for (const side of sides) {
    state[side].light += report.light[side];
    state[side].oil = Math.max(0, state[side].oil - report.oilLoss[side]);
  }
  report.posts.forEach(({ winner, glow: award }, index) => {
    if (winner !== 'you' || !award) return;
    state.postGlow[index] += award;
    const glow = state.postGlow[index];
    if (glow > (state.stats.bestPost?.glow ?? 0)) state.stats.bestPost = { index, glow };
  });
  state.stats.roundsPlayed++;
  state.outcome = outcomeOf(state);
  if (state.outcome === 'playing') startRound(state);
  else state.phase = 'over';
  return report;
}

export function handOf(state, side) {
  return state[side].hand;
}

export function sparksLeft(state, side) {
  return state.sparks[side];
}

export function statsOf(state) {
  return state.stats;
}
