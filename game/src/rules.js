// Both decks contain the same IDs. Object identity distinguishes the two copies.
export function powerOf(card, post, playLog = []) {
  if (!card) return 0;
  const opponent = post.you === card ? post.rival : post.rival === card ? post.you : null;
  if (opponent?.charm === 'snuff') return 0;

  let power = card.value + (card.wick === post.wick ? 2 : 0);
  if (card.charm === 'flare') power += 3;
  if (card.charm === 'echo') {
    const side = playLog.find(entry => entry.card === card)?.side
      ?? (post.you === card ? 'you' : post.rival === card ? 'rival' : null);
    for (const entry of playLog) {
      if (entry.side === side && entry.card !== card && entry.card.wick === card.wick) power += 2;
    }
  }
  return power;
}

export function settlePost(yourCard, rivalCard, post, playLog) {
  const seats = { wick: post.wick, you: yourCard, rival: rivalCard };
  const yourPower = powerOf(yourCard, seats, playLog);
  const rivalPower = powerOf(rivalCard, seats, playLog);
  const winner = yourPower === rivalPower ? null : yourPower > rivalPower ? 'you' : 'rival';
  return { winner, yourPower, rivalPower };
}

export function settleRound(state) {
  const light = { you: 0, rival: 0 };
  const oilLoss = { you: 0, rival: 0 };
  const posts = state.posts.map(post => {
    const result = settlePost(post.you, post.rival, post, state.playLog);
    const { winner } = result;
    result.glow = winner ? post.glow : 0;
    if (result.glow) {
      light[winner] += post.glow;
      const loser = winner === 'you' ? 'rival' : 'you';
      if (post[winner].charm === 'choke') oilLoss[loser] += 2;
    }
    return result;
  });
  return { posts, light, oilLoss };
}

export function outcomeOf({ you, rival, round, phase }) {
  if (you.oil <= 0 || rival.light >= 12) return 'loss';
  if (rival.oil <= 0 || you.light >= 12) return 'win';
  if (round < 6 || phase === 'hand') return 'playing';
  const lead = you.light - rival.light || you.oil - rival.oil;
  return lead > 0 ? 'win' : 'loss';
}

export function canPlay(state, side, card, postIndex) {
  if (state.phase !== 'hand' || state.turn !== side || state.passed[side]) {
    return { ok: false, why: 'Not your turn' };
  }
  const post = Number.isInteger(postIndex) && state.posts[postIndex];
  if (!post || post[side]) return { ok: false, why: 'Choose an empty seat' };
  const held = state[side].hand.find(item => item.id === card?.id);
  if (!held) return { ok: false, why: 'Card missing from hand' };
  if (held.cost > state.sparks[side]) return { ok: false, why: 'Not enough sparks' };
  return { ok: true, why: '' };
}
