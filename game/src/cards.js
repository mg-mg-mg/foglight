/** @typedef {{id:string, wick:string, value:number, charm:string|null, cost:number}} Card */
const charms = {
  ember: { 1: 'kindle', 3: 'flare', 5: 'choke', 7: 'echo', 9: 'flare' },
  thorn: { 2: 'choke', 4: 'echo', 6: 'flare', 8: 'kindle', 9: 'snuff' },
  tide: { 1: 'echo', 3: 'kindle', 6: 'snuff', 8: 'choke', 9: 'echo' },
  gale: { 1: 'snuff', 4: 'flare', 5: 'echo', 7: 'kindle', 8: 'snuff' },
};

export const CHARM_TEXT = {
  flare: '+3 POWER', choke: 'WIN: −2 OIL', echo: '+2 PER ECHO',
  snuff: 'BLANK RIVAL', kindle: '+2 OIL',
};

export function costOf({ value, charm }) {
  return Math.ceil(value / 3) + (charm === 'flare' || charm === 'snuff' ? 1 : 0);
}

/** @returns {Card[]} */
export function buildDeck() {
  const deck = [];
  for (const [wick, table] of Object.entries(charms)) {
    for (let value = 1; value <= 9; value++) {
      const card = { id: `${wick}-${value}`, wick, value, charm: table[value] ?? null };
      deck.push({ ...card, cost: costOf(card) });
    }
  }
  return deck;
}

export function cardLabel(card) {
  return `${card.wick.toUpperCase()} ${card.value}`;
}
