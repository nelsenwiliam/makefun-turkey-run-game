// Keyboard and mouse input for Turkey Run. One place owns the bindings so the
// game loop only ever asks: did the player jump, slide, start, or restart?
import { jump, slide } from './world.js';
import { sfx, unlockAudio } from './audio.js';

export function bindInput(canvas, world, callbacks) {
  const { onStart, onRestart } = callbacks;

  function pressJump() {
    unlockAudio();
    if (world.screen === 'title') { onStart(); return; }
    if (world.screen === 'caught' || world.screen === 'escaped') { onRestart(); return; }
    jump(world);
  }

  function pressSlide() {
    unlockAudio();
    if (world.screen === 'play') slide(world);
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    switch (event.code) {
      case 'Space':
      case 'ArrowUp':
      case 'KeyW':
        event.preventDefault();
        pressJump();
        break;
      case 'ArrowDown':
      case 'KeyS':
        event.preventDefault();
        pressSlide();
        break;
      case 'Enter':
        event.preventDefault();
        pressJump();
        break;
      case 'KeyR':
        if (world.screen === 'caught' || world.screen === 'escaped') onRestart();
        break;
      case 'KeyM':
        callbacks.onMute();
        break;
      case 'KeyP':
      case 'Escape':
        callbacks.onPause();
        break;
      default:
        break;
    }
  }

  function onPointerDown(event) {
    event.preventDefault();
    unlockAudio();
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const px = x * scaleX;
    const py = y * scaleY;
    // Clicking the big button on the title / end screens starts or restarts;
    // anywhere else in play, a click jumps (lower half) or slides (upper half).
    if (world.screen === 'title') { onStart(); return; }
    if (world.screen === 'caught' || world.screen === 'escaped') {
      if (callbacks.hitButton(px, py)) { onRestart(); return; }
      return;
    }
    if (world.screen === 'play') {
      if (py > canvas.height * 0.55) pressJump();
      else pressSlide();
    }
  }

  window.addEventListener('keydown', onKeyDown);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return function unbind() {
    window.removeEventListener('keydown', onKeyDown);
    canvas.removeEventListener('pointerdown', onPointerDown);
  };
}

export function gobbleOnStart() {
  sfx.gobble();
}
