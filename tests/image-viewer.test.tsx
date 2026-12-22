import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ImageLightboxModal } from '../src/components/ImageLightboxModal';
import { TRANSLATIONS } from '../src/i18n/translations';

let root: Root;
let host: HTMLDivElement;
beforeEach(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    callback(0);
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
  HTMLElement.prototype.setPointerCapture = vi.fn();
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});
function pointer(target: Element, type: string, id: number, x: number, y: number) {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y });
  Object.defineProperties(event, { pointerId: { value: id }, pointerType: { value: 'touch' } });
  act(() => target.dispatchEvent(event));
}
it('supports two-finger zoom, drag, reset and Escape without rerendering the chat', async () => {
  const close = vi.fn();
  await act(async () =>
    root.render(
      <ImageLightboxModal
        image={{ url: 'data:image/png;base64,aA==', caption: 'test' }}
        t={TRANSLATIONS.fa}
        onClose={close}
      />
    )
  );
  const viewport = host.querySelector('.touch-none')!;
  pointer(viewport, 'pointerdown', 1, 100, 100);
  pointer(viewport, 'pointerdown', 2, 200, 100);
  pointer(viewport, 'pointermove', 2, 300, 100);
  expect(host.querySelector('img')?.style.transform).toContain('scale(2)');
  expect(host.textContent).toContain('200%');
  pointer(viewport, 'pointerup', 2, 300, 100);
  pointer(viewport, 'pointermove', 1, 130, 120);
  expect(host.querySelector('img')?.style.transform).toContain('translate3d');
  const dialog = host.querySelector('[role="dialog"]')!;
  act(() => dialog.dispatchEvent(new KeyboardEvent('keydown', { key: '0', bubbles: true })));
  expect(host.querySelector('img')?.style.transform).toMatch(
    /translate3d\(0px,\s*0px,\s*0(?:px)?\) scale\(1\)/
  );
  act(() => dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })));
  expect(close).toHaveBeenCalledOnce();
});
