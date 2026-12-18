import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handRect } from './game/src/draw/hud.js';
import { LAYOUT, W } from './game/src/theme.js';
import { shotFromQuery, demoIsFrozen } from './game/src/shots.js';
import { buildDeck } from './game/src/cards.js';
import { settlePost, settleRound } from './game/src/rules.js';
import { createGame, playCard, passTurn, finishRound } from './game/src/state.js';

const deck = buildDeck();
const card = id => deck.find(item => item.id === id);

test('seeded deals and a six-round stalemate', () => {
  assert.equal(new Set(deck.map(item => item.id)).size, 36);
  const state = createGame(7);
  assert.deepEqual(state, createGame(7));
  for (let round = 1; round <= 6; round++) {
    assert.equal(state.round, round);
    assert.equal(state.you.hand.length, round === 1 ? 6 : 8);
    passTurn(state, 'you');
    passTurn(state, 'rival');
    finishRound(state);
  }
  assert.equal(state.outcome, 'loss');
  assert.equal(state.stats.roundsPlayed, 6);
});

test('ECHO counts its own side only and SNUFF blanks both ways', () => {
  const echo = card('tide-1');
  const log = [
    { side: 'you', card: echo }, { side: 'you', card: card('tide-2') },
    { side: 'rival', card: { ...echo } },
  ];
  const post = { wick: 'tide' };
  assert.deepEqual(settlePost(echo, card('ember-3'), post, log),
    { winner: 'rival', yourPower: 5, rivalPower: 6 });
  assert.deepEqual(settlePost(card('tide-6'), card('gale-1'), post, []),
    { winner: null, yourPower: 0, rivalPower: 0 });
});

test('pass, legal seats, immediate KINDLE and lethal CHOKE', () => {
  const state = createGame(1);
  state.you.hand = [card('ember-1'), card('thorn-2'), card('ember-9')];
  state.you.oil = 19;
  state.rival.oil = 2;
  assert.ok(playCard(state, 'you', 'ember-1', 0).ok);
  assert.equal(state.you.oil, 20);
  passTurn(state, 'rival');
  assert.equal(playCard(state, 'you', 'thorn-2', 0).ok, false);
  assert.ok(playCard(state, 'you', 'thorn-2', 1).ok);
  assert.ok(playCard(state, 'you', 'ember-9', 2).ok);
  assert.equal(state.sparks.you, 0);
  const before = structuredClone(state);
  const report = settleRound(state);
  assert.deepEqual(state, before);
  assert.deepEqual(finishRound(state), report);
  assert.equal(state.rival.oil, 0);
  assert.equal(state.you.light, 6);
  assert.equal(state.outcome, 'win');
});

test('all posts score before checking the outcome', () => {
  const state = createGame(7);
  state.you.light = state.rival.light = 11;
  state.you.hand = [card('tide-2')];
  state.rival.hand = [card('thorn-3')];
  playCard(state, 'you', 'tide-2', 0);
  playCard(state, 'rival', 'thorn-3', 1);
  passTurn(state, 'you');
  passTurn(state, 'rival');
  finishRound(state);
  assert.equal(state.outcome, 'loss');
  assert.equal(state.you.light, 12);
  assert.equal(state.rival.light, 13);
});

test('table shot logs occupied seats and freezes the Snuffer’s plan', () => {
  const { state } = shotFromQuery('?shot=table&seed=7');
  assert.ok(demoIsFrozen(state));
  assert.deepEqual(settleRound(state).posts.map(p => [p.yourPower, p.rivalPower]), [[11, 7], [8, 11], [0, 7]]);
  const post = state.posts[2];
  const selected = state.you.hand.find(item => item.id === state.selectedId);
  assert.equal(selected.id, 'ember-3');
  assert.equal(post.rival.id, 'ember-5');
  assert.equal(post.you, null);
  assert.deepEqual(settlePost(selected, post.rival, post, state.playLog),
    { winner: 'you', yourPower: 8, rivalPower: 7 });
  for (const keeper of [state.you, state.rival]) {
    assert.equal(keeper.deck.length, 12);
    assert.equal(keeper.hand.length, 6);
  }
  const visible = [...state.you.hand, ...state.rival.hand, ...state.you.play, ...state.rival.play];
  assert.equal(new Set(visible.map(item => item.id)).size, 17);
  assert.deepEqual(state.playLog.map(entry => entry.post), [0, 0, 1, 1, 2]);
  for (const { side, post, card } of state.playLog) assert.equal(card, state.posts[post][side]);
  assert.deepEqual(state.intent, { cardId: 'thorn-8', postIndex: 2, reason: "It wants Post III's 3 Glow" });
});

test('open rival hands fit beside the intent panel even after a pass', () => {
  const start = handRect('rival', 6, 0).x;
  for (const count of [6, 7, 8]) {
    const last = handRect('rival', count, count - 1);
    assert.ok(last.x + last.w < W - start - LAYOUT.intent.w);
  }
});
