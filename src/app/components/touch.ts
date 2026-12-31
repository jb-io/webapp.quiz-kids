/**
 * Several children, one tablet. Browsers send no `click` once two fingers are
 * on the screen, so a resting hand would switch off every button for everybody
 * else. Taps that overlap with another finger get their click from here.
 */
const SLOP = 14;

interface Press { button: HTMLElement; x: number; y: number; shared: boolean; }

export function supportManyFingers(): void {
  const fingers = new Set<number>();
  const presses = new Map<number, Press>();
  const sent = new WeakMap<Element, number>();
  /** Places to drop something can be tapped, too, without being buttons. */
  const buttonAt = (target: EventTarget | null) => (target as Element | null)?.closest?.<HTMLElement>('button, a, [data-drop]') ?? null;

  window.addEventListener('pointerdown', (event) => {
    if (event.pointerType !== 'touch') return;
    // The first finger of a new gesture: forget fingers whose end got lost.
    if (event.isPrimary) { fingers.clear(); presses.clear(); }
    fingers.add(event.pointerId);
    if (fingers.size > 1) presses.forEach((press) => { press.shared = true; });
    const button = buttonAt(event.target);
    if (button) presses.set(event.pointerId, { button, x: event.clientX, y: event.clientY, shared: fingers.size > 1 });
  }, true);

  window.addEventListener('pointerup', (event) => {
    fingers.delete(event.pointerId);
    const press = presses.get(event.pointerId);
    presses.delete(event.pointerId);
    if (!press?.shared || Math.hypot(event.clientX - press.x, event.clientY - press.y) > SLOP) return;
    sent.set(press.button, performance.now());
    // Not `click()`: buttons that recognise taps themselves react to `detail` 0 only.
    press.button.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
  });
  window.addEventListener('pointercancel', (event) => {
    fingers.delete(event.pointerId);
    presses.delete(event.pointerId);
  });

  // Should a browser send its own click after all, it must not count twice.
  window.addEventListener('click', (event) => {
    const button = buttonAt(event.target);
    if (!event.isTrusted || !button || performance.now() - (sent.get(button) ?? -Infinity) > 500) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);

  // A long press must neither open a menu nor drag a picture out of the page.
  window.addEventListener('contextmenu', (event) => event.preventDefault());
  window.addEventListener('dragstart', (event) => event.preventDefault());
}
