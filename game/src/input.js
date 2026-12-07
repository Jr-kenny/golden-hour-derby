// Golden Hour Derby — keyboard and mouse. The game reads this module, never the
// DOM events directly, so the controls are one place to change.

export const input = {
  up: false,
  down: false,
  left: false,
  right: false,
  sprint: false,
  passPressed: false, // edge-triggered: true for one frame when Space/J is hit
  shootHeld: false, // true while K/L is held down (charges the shot)
  shootReleased: false, // edge-triggered: true for one frame when K/L is let go
  switchPressed: false, // edge-triggered: Tab cycles the controlled player
  confirmPressed: false, // edge-triggered: Enter or a click confirms a menu
  mouseX: 640,
  mouseY: 360,
  mouseClicked: false, // edge-triggered: true for one frame on a canvas click
};

const KEYMAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ShiftLeft: 'sprint', ShiftRight: 'sprint',
  KeyK: 'shootHeld', KeyL: 'shootHeld',
};

export function attachInput(canvas) {
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space' || event.code === 'KeyJ') {
      if (!event.repeat) input.passPressed = true;
      event.preventDefault();
    } else if (event.code === 'KeyK' || event.code === 'KeyL') {
      if (!event.repeat) input.shootHeld = true;
      event.preventDefault();
    } else if (event.code === 'Tab') {
      if (!event.repeat) input.switchPressed = true;
      event.preventDefault();
    } else if (event.code === 'Enter') {
      if (!event.repeat) input.confirmPressed = true;
    } else if (event.code === 'KeyR') {
      if (!event.repeat) input.confirmPressed = true;
    }
    const field = KEYMAP[event.code];
    if (field) {
      input[field] = true;
      if (event.code.startsWith('Arrow')) event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    const field = KEYMAP[event.code];
    if (field) input[field] = false;
    if (event.code === 'KeyK' || event.code === 'KeyL') input.shootReleased = true;
  });
  canvas.addEventListener('mousemove', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * 720;
  });
  canvas.addEventListener('mousedown', (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    input.mouseY = ((event.clientY - rect.top) / rect.height) * 720;
    input.mouseClicked = true;
    input.confirmPressed = true;
  });
  window.addEventListener('blur', () => {
    // Let go of everything when the window loses focus, so a held key never sticks.
    input.up = input.down = input.left = input.right = false;
    input.sprint = false;
    input.shootHeld = false;
  });
}

// Direction the player is trying to move, as a unit vector (or null when idle).
export function moveDirection() {
  const x = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const y = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (x === 0 && y === 0) return null;
  const length = Math.hypot(x, y);
  return { x: x / length, y: y / length };
}

// Edge-triggered flags live for exactly one frame; the loop clears them after use.
export function clearEdgeTriggers() {
  input.passPressed = false;
  input.shootReleased = false;
  input.switchPressed = false;
  input.confirmPressed = false;
  input.mouseClicked = false;
}
