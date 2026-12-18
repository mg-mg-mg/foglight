import { W, H, COLORS, FONT, T } from './theme.js';
import { createGame } from './state.js';
import { shotFromQuery } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

// Allow the shell to run while scene files are absent. Surface errors inside them.
function missingModule(error) {
  if (error.code !== 'ERR_MODULE_NOT_FOUND' && !/Failed to fetch dynamically imported module/.test(error.message)) {
    throw error;
  }
  return {};
}

const [{ createTitleScene }, { createTableScene }, { createResultScene }, { createAudio }] =
  await Promise.all([
    import('./scene-title.js').catch(missingModule),
    import('./scene-table.js').catch(missingModule),
    import('./scene-result.js').catch(missingModule),
    import('./audio.js').catch(missingModule),
  ]);

const factories = { title: createTitleScene, table: createTableScene, result: createResultScene };
const seed = Number(new URLSearchParams(location.search).get('seed') ?? 1);
const shot = shotFromQuery(location.search);
const app = { go, state: shot?.state ?? createGame(seed), audio: null };
let scene;

function placeholder(id) {
  return {
    id,
    draw() {
      ctx.fillStyle = COLORS.sky;
      ctx.fillRect(0, 0, W, H);
      ctx.textAlign = 'center';
      ctx.fillStyle = COLORS.lamp;
      ctx.font = `64px ${FONT.display}`;
      ctx.fillText('FOGLIGHT', W / 2, H / 2);
      ctx.font = `22px ${FONT.body}`;
      ctx.fillText(status.textContent, W / 2, H / 2 + 52);
    },
  };
}

function go(sceneId, payload) {
  const factory = factories[sceneId];
  scene = factory ? factory(ctx, app) : placeholder(sceneId);
  status.textContent = factory ? `FOGLIGHT · ${sceneId}` : `Waiting for the ${sceneId} scene`;
  scene.enter?.(payload);
}

window.__foglight = {
  shot: shot?.scene ?? null,
  get scene() { return scene.id; },
  get state() { return app.state; },
  get outcome() { return app.state.outcome; },
  playtestPhase() { return scene.id === 'table' ? app.state.phase : scene.id; },
};

function enableAudio() {
  if (createAudio && !app.audio) app.audio = createAudio();
}

function forwardKey(event) {
  if (event.ctrlKey || event.altKey || event.metaKey) return;
  const key = event.key === 'M' ? 'm' : event.key;
  if (!['Enter', ' ', 'Escape', 'm'].includes(key)) return;
  event.preventDefault();
  if (event.repeat) return;
  enableAudio();
  if (key === 'm') app.audio?.toggle();
  scene.onKey?.(key);
}

function forwardPointer(event) {
  const type = event.type === 'pointerdown' ? 'down' : 'move';
  if (type === 'down') enableAudio();
  const rect = canvas.getBoundingClientRect();
  scene.onPointer?.({
    type,
    x: (event.clientX - rect.left) * W / rect.width,
    y: (event.clientY - rect.top) * H / rect.height,
  });
}

let lastTime = performance.now();
let elapsed = 0;
function frame(now) {
  elapsed += Math.min(0.25, (now - lastTime) / 1000);
  lastTime = now;
  while (elapsed >= T.step) {
    scene.update?.(T.step);
    elapsed -= T.step;
  }
  ctx.save();
  scene.draw();
  ctx.restore();
  requestAnimationFrame(frame);
}

window.addEventListener('keydown', forwardKey);
canvas.addEventListener('pointermove', forwardPointer);
canvas.addEventListener('pointerdown', forwardPointer);
if (shot) go(shot.scene, shot);
else go('title');
requestAnimationFrame(frame);
