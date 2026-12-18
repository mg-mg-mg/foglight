export const W = 1280;
export const H = 800;

export const COLORS = {
  sky: '#0A1417', horizon: '#12242A', fog: '#7FA6A8', lamp: '#FFC46B',
  brass: '#B08A4A', cloth: '#142A2E', cream: '#F3E9D6',
};

export const WICKS = {
  ember: { name: 'EMBER', color: '#E9642B', dark: '#8D3319', shape: 'flame' },
  thorn: { name: 'THORN', color: '#4E9C5B', dark: '#25562E', shape: 'bramble' },
  tide: { name: 'TIDE', color: '#3C7FB4', dark: '#204967', shape: 'wave' },
  gale: { name: 'GALE', color: '#9A6BD0', dark: '#583880', shape: 'spiral' },
};

export const LAYOUT = {
  hud: { y: 0, h: 88 },
  rivalHand: { y: 104, h: 114, x: 52, cardW: 84, cardH: 110, gap: 8 },
  intent: { x: 664, y: 94, w: 560, h: 120 },
  table: { y: 216, h: 340, centers: [320, 640, 960], cardW: 104, cardH: 146, rivalY: 222, tagY: 372, tagH: 20, yourY: 396 },
  yourHand: { y: 577, h: 180, cardW: 118, cardH: 164, gap: 12, lift: 16 },
  footer: { y: 744, h: 56, ruleY: 764, stripY: 788 },
};

export const FONT = { display: 'Georgia, serif', body: 'Arial, sans-serif' };

// Timings and scene update deltas are in seconds.
export const T = {
  step: 1 / 60, deal: 0.32, hover: 0.12, play: 0.28, squash: 0.06,
  pop: 0.18, flare: 0.45, float: 0.9, shake: 0.24, snuff: 0.3,
  kindle: 0.4, settle: 0.65, win: 1.6, loss: 1.8,
};

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

// Leave the fitted font active for the next fillText.
export function fitText(ctx, text, maxWidth, size, font = FONT.body) {
  size = Math.max(12, size);
  ctx.font = `${size}px ${font}`;
  while (size > 12 && ctx.measureText(text).width > maxWidth) {
    size = Math.max(12, size - 1);
    ctx.font = `${size}px ${font}`;
  }
  return size;
}
