// input.js — keyboard and mouse: WASD/arrows, E interact, M route map, click waypoint.
export function makeInput(canvas, hooks) {
  const keys = { up: false, down: false, left: false, right: false, sprint: false };
  const map = {
    KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
    ShiftLeft: 'sprint', ShiftRight: 'sprint',
  };
  addEventListener('keydown', e => {
    if (map[e.code]) { keys[map[e.code]] = true; e.preventDefault(); }
    if (e.repeat) return;
    if (e.code === 'KeyE') hooks.onInteract();
    if (e.code === 'KeyM' || e.code === 'Tab') { hooks.onToggleMap(); e.preventDefault(); }
    if (e.code === 'KeyF') hooks.onGlide();
    if (e.code === 'KeyQ') hooks.onQuestFocus();
    if (e.code === 'KeyR') hooks.onClearRoute();
    if (e.code === 'Space') { hooks.onJump(); e.preventDefault(); }
  });
  addEventListener('keyup', e => { if (map[e.code]) keys[map[e.code]] = false; });
  canvas.addEventListener('pointerdown', e => hooks.onClick(e.offsetX, e.offsetY));
  canvas.addEventListener('pointermove', e => hooks.onHover(e.offsetX, e.offsetY));
  return keys;
}
