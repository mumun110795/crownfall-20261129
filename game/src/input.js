export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

export function createInput(canvas, view) {
  const held = new Set();
  const mouse = { x: view.width / 2, y: view.height / 2, dig: false, place: false };
  let actions = 0;
  let slot = -1;

  window.addEventListener('keydown', (event) => {
    if (['Space', 'Enter'].includes(event.code) && !event.repeat) actions |= ACTION_CONFIRM;
    if (['KeyP', 'Escape'].includes(event.code) && !event.repeat) actions |= ACTION_PAUSE;
    if (/^Digit[0-9]$/.test(event.code)) {
      const n = Number(event.code.slice(5));
      slot = n === 0 ? 9 : n - 1;
    }
    if (event.code === 'BracketRight') slot = (slot + 1 + 20) % 20;
    if (event.code === 'BracketLeft') slot = (slot - 1 + 20) % 20;
    held.add(event.code);
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('pointermove', (event) => {
    const box = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - box.left) / box.width) * view.width;
    mouse.y = ((event.clientY - box.top) / box.height) * view.height;
  });
  canvas.addEventListener('pointerdown', (event) => {
    if (event.button === 0) mouse.dig = true;
    if (event.button === 2) mouse.place = true;
    actions |= ACTION_CONFIRM;
  });

  return {
    mouse,
    move() {
      const left = held.has('KeyA') || held.has('ArrowLeft');
      const right = held.has('KeyD') || held.has('ArrowRight');
      const up = held.has('KeyW') || held.has('ArrowUp');
      const down = held.has('KeyS') || held.has('ArrowDown');
      return { x: (right ? 1 : 0) - (left ? 1 : 0), z: (down ? 1 : 0) - (up ? 1 : 0) };
    },
    jump() { return held.has('Space'); },
    takeSlot() { const t = slot; slot = -1; return t; },
    takeClicks() { const c = { dig: mouse.dig, place: mouse.place }; mouse.dig = false; mouse.place = false; return c; },
    takeActions() { const t = actions; actions = 0; return t; },
  };
}
