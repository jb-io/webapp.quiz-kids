/**
 * Browsers allow sound and speech only after the first touch. Everything that
 * wants to be heard waits for this promise.
 */
const EVENTS = ['pointerup', 'touchend', 'keydown'] as const;

export const unlocked: Promise<void> = new Promise((resolve) => {
  // A page that navigated here after a touch is already allowed to speak.
  if (navigator.userActivation?.hasBeenActive) {
    resolve();
    return;
  }
  const open = () => {
    EVENTS.forEach((name) => window.removeEventListener(name, open, true));
    // iOS insists on one utterance from within the touch itself.
    if (typeof speechSynthesis !== 'undefined') speechSynthesis.speak(new SpeechSynthesisUtterance(''));
    resolve();
  };
  EVENTS.forEach((name) => window.addEventListener(name, open, true));
});
