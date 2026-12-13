// input.js — keyboard, mouse and touch folded into one small state the
// game loop reads: a held "action" (charge / strike / reel), a pointer
// position in view coordinates, and one-shot key presses.
import { VIEW } from './config.js';

export function createInput(canvas) {
  const input = {
    held: false,        // SPACE, mouse button or touch held down
    justPressed: false, // edge trigger, consumed by the loop each frame
    pointer: { x: 760, y: 470, down: false },
    keys: new Set(),
    pressedKeys: new Set(),
  };
  const toView = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * VIEW.w,
      y: ((e.clientY - r.top) / r.height) * VIEW.h,
    };
  };
  const press = () => { if (!input.held) input.justPressed = true; input.held = true; };
  const release = () => { input.held = false; input.pointer.down = false; };

  canvas.addEventListener('pointermove', (e) => { Object.assign(input.pointer, toView(e)); });
  canvas.addEventListener('pointerdown', (e) => {
    Object.assign(input.pointer, toView(e));
    input.pointer.down = true;
    press();
  });
  window.addEventListener('pointerup', release);
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    input.keys.add(e.code);
    input.pressedKeys.add(e.code);
    if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); press(); }
  });
  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.code);
    if (e.code === 'Space' || e.code === 'Enter') release();
  });
  window.addEventListener('blur', release);
  return input;
}

export function consumeFrame(input) {
  const frame = {
    justPressed: input.justPressed,
    pressedKeys: new Set(input.pressedKeys),
  };
  input.justPressed = false;
  input.pressedKeys.clear();
  return frame;
}
