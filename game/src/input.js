// Gobble Dash — keyboard and mouse input. The game reads this one object:
// held keys for sliding, and edge-triggered presses for jump / dash /
// start / restart, so a held spacebar never double-jumps.
export function makeInput() {
  const keys = new Set();
  const pressed = new Set();
  let mousePressed = false;
  let mouseX = 0;
  let mouseY = 0;

  function onKeyDown(event) {
    if (event.repeat) return;
    keys.add(event.code);
    pressed.add(event.code);
    if (['Space', 'ArrowUp', 'ArrowDown'].includes(event.code)) event.preventDefault();
  }
  function onKeyUp(event) {
    keys.delete(event.code);
  }
  function onMouseDown(event) {
    mousePressed = true;
    mouseX = event.clientX;
    mouseY = event.clientY;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('mousedown', onMouseDown);

  return {
    /** True while the key is held down. */
    held(code) {
      return keys.has(code);
    },
    /** True only on the frame the key went down. Consumed by endFrame(). */
    wasPressed(...codes) {
      return codes.some((code) => pressed.has(code));
    },
    /** True only on the frame the mouse went down. */
    get mousePressed() {
      return mousePressed;
    },
    get mouseX() {
      return mouseX;
    },
    get mouseY() {
      return mouseY;
    },
    /** Call once per frame, after the game has read the presses. */
    endFrame() {
      pressed.clear();
      mousePressed = false;
    },
    /** The jump keys: Space, Up, W — or a mouse click. */
    jumpPressed() {
      return this.wasPressed('Space', 'ArrowUp', 'KeyW') || mousePressed;
    },
    /** The slide keys: Down or S, held. */
    slideHeld() {
      return keys.has('ArrowDown') || keys.has('KeyS');
    },
    /** The dash keys: Shift or X. */
    dashPressed() {
      return this.wasPressed('ShiftLeft', 'ShiftRight', 'KeyX');
    },
    /** The pause key. */
    pausePressed() {
      return this.wasPressed('KeyP');
    },
    /** The mute key. */
    mutePressed() {
      return this.wasPressed('KeyM');
    },
    /** The restart key. */
    restartPressed() {
      return this.wasPressed('KeyR', 'Enter');
    },
  };
}
