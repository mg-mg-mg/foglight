import { canPlay, settlePost } from './rules.js';

export function chooseIntent(state) {
  // The player sees the plan before the rival's turn begins.
  const turn = { ...state, turn: 'rival' };
  const { hand } = state.rival;
  const seats = state.posts.filter(post => !post.rival).length;
  let best = null;
  let bestScore = -Infinity;
  let canWin = false;

  for (const card of hand) {
    const reserve = hand.filter(other => other !== card).map(other => other.cost)
      .sort((a, b) => a - b).slice(0, seats - 1).reduce((sum, cost) => sum + cost, 0);
    const shortfall = Math.max(0, card.cost + reserve - state.sparks.rival);

    for (const [postIndex, post] of state.posts.entries()) {
      if (!canPlay(turn, 'rival', card, postIndex).ok) continue;
      const { winner, yourPower, rivalPower } = settlePost(post.you, card, post, state.playLog);
      const wins = winner === 'rival';
      if (canWin && !wins) continue;

      const margin = rivalPower - yourPower;
      let score = wins ? 10 * post.glow : margin === 0 ? 0 : -10 * post.glow;
      if (card.charm === 'snuff' && post.you) score += 6;
      if (card.charm === 'choke' && state.you.oil <= 6 && wins) score += 4;
      if (card.wick === post.wick && ['flare', 'echo'].includes(card.charm)) score += 2;
      if (post.you && Math.abs(margin) >= 5) score -= card.cost;
      score -= 3 * shortfall;

      // A win always beats a tie or loss. Keep hand order on equal scores.
      if (wins === canWin && score <= bestScore) continue;
      best = { cardId: card.id, postIndex };
      bestScore = score;
      canWin = wins;
    }
  }
  if (best) best.reason = intentReason(state, best);
  return best;
}

export function commitIntent(state) {
  const { intent } = state;
  if (intent && canPlay({ ...state, turn: 'rival' }, 'rival', { id: intent.cardId }, intent.postIndex).ok) {
    return intent;
  }
  return rePlan(state);
}

export function rePlan(state) {
  return chooseIntent(state);
}

export function intentReason(state, intent) {
  if (!intent) return 'It will pass';
  const post = state.posts[intent.postIndex];
  const name = ['Post I', 'Post II', 'Post III'][intent.postIndex];
  const card = state.rival.hand.find(item => item.id === intent.cardId);
  if (card?.charm === 'snuff' && post.you) {
    return `It fears your ${post.you.charm?.toUpperCase() ?? post.you.value} at ${name}`;
  }
  if (card?.charm === 'choke' && state.you.oil <= 6) return 'It wants to drain your last Oil';
  return `It wants ${name}'s ${post.glow} Glow`;
}
