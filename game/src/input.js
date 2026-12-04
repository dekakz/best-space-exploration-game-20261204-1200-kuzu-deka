// Keyboard and mouse input: one job, turning keys and clicks into intents.
// WASD / arrows thrust, Shift boosts, E scans, F surveys, Space brakes,
// Q docks, M autopilot (with the upgrade), J jumps (with the upgrade),
// P pauses, Enter confirms, 1-5 pick a mode on the title screen, 1-8 pick a ship.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SCAN = 4;
export const ACTION_SURVEY = 8;
export const ACTION_DOCK = 16;
export const ACTION_AUTOPILOT = 32;
export const ACTION_JUMP = 64;
export const ACTION_BRAKE = 128;

const THRUST_KEYS = {
  ArrowLeft: [-1, 0], KeyA: [-1, 0],
  ArrowRight: [1, 0], KeyD: [1, 0],
  ArrowUp: [0, -1], KeyW: [0, -1],
  ArrowDown: [0, 1], KeyS: [0, 1],
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let actions = 0;
  let click = null;

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    if (event.code === 'Enter' || event.code === 'Space') actions |= ACTION_CONFIRM;
    if (event.code === 'KeyP' || event.code === 'Escape') actions |= ACTION_PAUSE;
    if (event.code === 'KeyE') actions |= ACTION_SCAN;
    if (event.code === 'KeyF') actions |= ACTION_SURVEY;
    if (event.code === 'KeyQ') actions |= ACTION_DOCK;
    if (event.code === 'KeyM') actions |= ACTION_AUTOPILOT;
    if (event.code === 'KeyJ') actions |= ACTION_JUMP;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) event.preventDefault();
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onMouseDown(event) {
    const rect = canvas.getBoundingClientRect();
    click = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);

  /** Thrust direction this frame, from the keys held down. */
  function direction() {
    let x = 0;
    let y = 0;
    for (const code of held) {
      const t = THRUST_KEYS[code];
      if (t) { x += t[0]; y += t[1]; }
    }
    return { x, y, boost: held.has('ShiftLeft') || held.has('ShiftRight'), brake: held.has('Space') };
  }

  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  function takeClick() {
    const taken = click;
    click = null;
    return taken;
  }

  /** The number key (1-9) pressed this frame, or 0. */
  function takeDigit() {
    for (let n = 1; n <= 9; n += 1) {
      if (held.has(`Digit${n}`) || held.has(`Numpad${n}`)) {
        held.delete(`Digit${n}`);
        held.delete(`Numpad${n}`);
        return n;
      }
    }
    return 0;
  }

  /** Whether a key is held down right now (for actions that last, like surveying). */
  function isHeld(code) {
    return held.has(code);
  }

  /** Whether a key was pressed since the last check (one-shot, for shop keys). */
  function takeKey(code) {
    const was = pressed.has(code);
    pressed.delete(code);
    return was;
  }

  return { direction, takeActions, takeClick, takeDigit, isHeld, takeKey };
}
