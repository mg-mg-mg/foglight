import { chooseIntent } from './ai.js';
import { buildDeck } from './cards.js';
import { settleRound } from './rules.js';
import { createGame } from './state.js';

const deck = buildDeck();
function card(id) {
  return deck.find(item => item.id === id);
}

export function demoIsFrozen(state) {
  return Boolean(state?.demo);
}

export function shotFromQuery(search) {
  const shot = new URLSearchParams(search).get('shot');
  if (shot === 'title') return { scene: 'title' };
  if (!['table', 'win', 'loss'].includes(shot)) return null;

  const state = createGame(7);
  state.turn = 'you';
  state.playLog = [];
  if (shot !== 'table') {
    const win = shot === 'win';
    state.you = { oil: win ? 9 : 0, light: win ? 12 : 6, hand: [], deck: [], play: [] };
    state.rival = { oil: win ? 6 : 8, light: win ? 7 : 11, hand: [], deck: [], play: [] };
    state.round = win ? 6 : 5;
    state.phase = 'over';
    state.outcome = shot;
    state.passed = { you: true, rival: true };
    state.sparks = win ? { you: 2, rival: 6 } : { you: 6, rival: 3 };
    state.postGlow = win ? [1, 2, 9] : [2, 4, 0];
    state.stats = {
      roundsPlayed: state.round, cardsPlayed: win ? 15 : 13,
      bestPost: win ? { index: 2, glow: 9 } : { index: 1, glow: 4 },
    };
    const side = win ? 'you' : 'rival';
    const last = card(win ? 'ember-9' : 'tide-8');
    state.posts[2][side] = last;
    state[side].play.push(last);
    state.playLog.push({ side, card: last, post: 2 });
    state.lastSettle = settleRound(state);
    return { scene: 'result', state };
  }

  state.you = {
    oil: 14, light: 5, deck: [], play: [],
    hand: ['ember-1', 'thorn-4', 'gale-7', 'thorn-2', 'tide-1', 'ember-3'].map(card),
  };
  state.rival = {
    oil: 11, light: 4, deck: [], play: [],
    hand: ['thorn-8', 'tide-8', 'tide-3', 'gale-8'].map(card),
  };
  state.round = 3;
  state.phase = 'hand';
  state.outcome = 'playing';
  state.sparks = { you: 2, rival: 4 };
  state.postGlow = [0, 2, 3];
  state.stats = { roundsPlayed: 2, cardsPlayed: 8, bestPost: { index: 2, glow: 3 } };
  state.posts = [
    { wick: 'tide', glow: 1, you: card('tide-9'), rival: card('tide-5') },
    { wick: 'thorn', glow: 2, you: card('ember-8'), rival: card('thorn-6') },
    { wick: 'ember', glow: 3, you: null, rival: null },
  ];
  // Freeze the plan before the last two draws and the contested third post.
  state.intent = chooseIntent(state);
  state.rival.hand.push(card('ember-7'), card('ember-4'));
  state.posts[2].rival = card('ember-5');
  state.selectedId = 'ember-3';
  for (const post of [0, 1, 2]) {
    for (const side of ['you', 'rival']) {
      const played = state.posts[post][side];
      if (!played) continue;
      state[side].play.push(played);
      state.playLog.push({ side, card: played, post });
    }
  }
  const visible = [...state.you.hand, ...state.rival.hand, ...state.you.play, ...state.rival.play];
  for (const side of ['you', 'rival']) {
    state[side].deck = deck.filter(item => !visible.includes(item)).slice(0, 12);
  }
  state.demo = {
    lit: ['you', 'rival', null],
    floats: [{ text: '−2 OIL', side: 'rival' }],
    note: 'CHOKE: your lantern drinks 2 oil',
  };
  return { scene: 'table', state };
}
