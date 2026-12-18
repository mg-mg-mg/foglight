import { W, H } from './theme.js';

export function attachInput(canvas, view, handlers) {
  if (!handlers) {
    handlers = view;
    view = null;
  }

  function pointer(event) {
    const rect = canvas.getBoundingClientRect();
    const current = typeof view === 'function' ? view() : view;
    const { scale, offsetX = 0, offsetY = 0 } = current ?? {};
    const x = (event.clientX - rect.left - offsetX) / (scale ?? rect.width / W);
    const y = (event.clientY - rect.top - offsetY) / (scale ?? rect.height / H);
    if (event.type === 'pointerdown') handlers.onDown?.({ type: 'down', x, y });
    if (event.type === 'pointermove') handlers.onMove?.({ type: 'move', x, y });
    if (event.type === 'pointerup') handlers.onUp?.({ type: 'up', x, y });
  }

  function keydown(event) {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (!['Enter', ' ', 'Escape', 'm', '1', '2', '3', 'n'].includes(key)) return;
    if (key === ' ' || key === 'Enter') event.preventDefault();
    if (!event.repeat) handlers.onKey?.(key);
  }

  const events = ['pointerdown', 'pointermove', 'pointerup'];
  for (const type of events) canvas.addEventListener(type, pointer);
  window.addEventListener('keydown', keydown);
  return function detach() {
    for (const type of events) canvas.removeEventListener(type, pointer);
    window.removeEventListener('keydown', keydown);
  };
}
