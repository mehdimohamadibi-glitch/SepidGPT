import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Maximize2, Minimize2, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import type { Translations } from '../i18n/translations';
import { desktopBridge } from '../services/bridge';
import { useDialog } from '../hooks/useDialog';

interface Props {
  image: { url: string; caption?: string } | null;
  t: Translations;
  onClose: () => void;
}
const clamp = (zoom: number) => Math.min(8, Math.max(0.25, zoom));

export function ImageLightboxModal({ image, t, onClose }: Props) {
  const dialog = useRef<HTMLDivElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLImageElement>(null);
  const percentage = useRef<HTMLSpanElement>(null);
  const view = useRef({ zoom: 1, x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const frame = useRef(0);
  const fullscreenHere = useRef(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [saveError, setSaveError] = useState('');
  const paint = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const { x, y, zoom } = view.current;
      if (picture.current)
        picture.current.style.transform = `translate3d(${x}px,${y}px,0) scale(${zoom})`;
      if (percentage.current) percentage.current.textContent = `${Math.round(zoom * 100)}%`;
    });
  }, []);
  const reset = useCallback(() => {
    view.current = { zoom: 1, x: 0, y: 0 };
    paint();
  }, [paint]);
  const zoomAt = useCallback(
    (next: number, clientX?: number, clientY?: number) => {
      const old = view.current;
      const zoom = clamp(next);
      const rect = viewport.current?.getBoundingClientRect();
      const dx = rect && clientX !== undefined ? clientX - rect.left - rect.width / 2 : 0;
      const dy = rect && clientY !== undefined ? clientY - rect.top - rect.height / 2 : 0;
      const ratio = zoom / old.zoom;
      view.current = { zoom, x: dx - (dx - old.x) * ratio, y: dy - (dy - old.y) * ratio };
      paint();
    },
    [paint]
  );
  const close = useCallback(() => {
    if (fullscreenHere.current) {
      fullscreenHere.current = false;
      void desktopBridge.setFullscreen(false, dialog.current);
    }
    onClose();
  }, [onClose]);
  useDialog(dialog, Boolean(image), close);
  useEffect(() => {
    reset();
    setFailed(false);
    setSaveError('');
    pointers.current.clear();
    if (image) void desktopBridge.isFullscreen().then(setFullscreen);
    return () => cancelAnimationFrame(frame.current);
  }, [image?.url, reset]);
  useEffect(() => {
    if (!image) return;
    const el = viewport.current;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      zoomAt(
        view.current.zoom * Math.exp(-Math.max(-100, Math.min(100, event.deltaY)) * 0.008),
        event.clientX,
        event.clientY
      );
    };
    const keys = (event: KeyboardEvent) => {
      if (event.key === '+' || event.key === '=') zoomAt(view.current.zoom * 1.25);
      else if (event.key === '-') zoomAt(view.current.zoom / 1.25);
      else if (event.key === '0') reset();
      else if (event.key.startsWith('Arrow')) {
        event.preventDefault();
        view.current.x += event.key === 'ArrowLeft' ? -40 : event.key === 'ArrowRight' ? 40 : 0;
        view.current.y += event.key === 'ArrowUp' ? -40 : event.key === 'ArrowDown' ? 40 : 0;
        paint();
      }
    };
    const fs = () => setFullscreen(Boolean(document.fullscreenElement));
    el?.addEventListener('wheel', wheel, { passive: false });
    dialog.current?.addEventListener('keydown', keys);
    document.addEventListener('fullscreenchange', fs);
    const currentDialog = dialog.current;
    return () => {
      el?.removeEventListener('wheel', wheel);
      currentDialog?.removeEventListener('keydown', keys);
      document.removeEventListener('fullscreenchange', fs);
    };
  }, [image?.url, zoomAt, reset, paint]);
  if (!image) return null;
  const pointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
  };
  const pointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const old = pointers.current.get(event.pointerId);
    if (!old) return;
    const previous = [...pointers.current.values()];
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const next = [...pointers.current.values()];
    if (next.length === 2) {
      const distance = (points: typeof next) =>
        Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
      const before = {
        x: (previous[0].x + previous[1].x) / 2,
        y: (previous[0].y + previous[1].y) / 2
      };
      const after = { x: (next[0].x + next[1].x) / 2, y: (next[0].y + next[1].y) / 2 };
      zoomAt(
        (view.current.zoom * distance(next)) / Math.max(1, distance(previous)),
        before.x,
        before.y
      );
      view.current.x += after.x - before.x;
      view.current.y += after.y - before.y;
    } else if (next.length === 1) {
      view.current.x += event.clientX - old.x;
      view.current.y += event.clientY - old.y;
    }
    paint();
  };
  const endPointer = (event: React.PointerEvent<HTMLDivElement>) =>
    pointers.current.delete(event.pointerId);
  return (
    <div
      ref={dialog}
      role="dialog"
      aria-modal="true"
      aria-label={t.zoomImage}
      tabIndex={-1}
      className="image-viewer fixed inset-0 z-50 flex flex-col bg-[#111215] text-zinc-100"
    >
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/10 px-2 py-2 sm:px-5">
        <span className="hidden max-w-[35%] truncate text-sm text-zinc-300 sm:block">
          {image.caption || t.zoomImage}
        </span>
        <div className="flex flex-wrap items-center justify-center gap-0.5">
          <button
            className="viewer-button"
            title={t.zoomOut}
            onClick={() => zoomAt(view.current.zoom / 1.25)}
          >
            <ZoomOut size={19} />
          </button>
          <span ref={percentage} className="w-14 text-center font-mono text-xs" aria-live="off">
            100%
          </span>
          <button
            className="viewer-button"
            title={t.zoomIn}
            onClick={() => zoomAt(view.current.zoom * 1.25)}
          >
            <ZoomIn size={19} />
          </button>
          <button className="viewer-button" title={t.resetZoom} onClick={reset}>
            <RotateCcw size={19} />
          </button>
          <button
            className="viewer-button"
            title={fullscreen ? t.exitFullscreen : t.fullscreen}
            onClick={async () => {
              const next = await desktopBridge.setFullscreen(!fullscreen, dialog.current);
              fullscreenHere.current = next;
              setFullscreen(next);
            }}
          >
            {fullscreen ? <Minimize2 size={19} /> : <Maximize2 size={19} />}
          </button>
          <button
            className="viewer-button"
            disabled={saving || failed}
            title={t.saveImage}
            onClick={async () => {
              setSaving(true);
              setSaveError('');
              try {
                const extension = image.url.startsWith('data:image/svg+xml') ? 'svg' : 'png';
                const result = await desktopBridge.saveImage(
                  image.url,
                  `sepidgpt-image-${Date.now()}.${extension}`
                );
                if (!result.ok && !result.canceled) setSaveError(result.error || 'Download failed');
              } catch (error) {
                setSaveError(String(error));
              } finally {
                setSaving(false);
              }
            }}
          >
            <Download size={19} />
          </button>
          <button
            className="viewer-button ms-2"
            aria-label="بستن / Close"
            title="بستن / Close"
            onClick={close}
          >
            <X size={21} />
          </button>
        </div>
      </div>
      <div
        ref={viewport}
        className="relative min-h-0 flex-1 touch-none overflow-hidden cursor-grab active:cursor-grabbing"
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onLostPointerCapture={endPointer}
        onDoubleClick={(event) =>
          view.current.zoom > 1 ? reset() : zoomAt(2, event.clientX, event.clientY)
        }
      >
        {failed ? (
          <p role="alert" className="absolute inset-0 grid place-items-center p-8 text-center">
            تصویر در دسترس نیست / Image unavailable
          </p>
        ) : (
          <div className="pointer-events-none absolute inset-4 flex items-center justify-center">
            <img
              ref={picture}
              src={image.url}
              alt={image.caption || t.zoomImage}
              draggable={false}
              onError={() => setFailed(true)}
              className="max-h-full max-w-full select-none object-contain"
            />
          </div>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap justify-between gap-2 border-t border-white/10 px-4 py-3 text-xs text-zinc-400">
        <span>
          {document.documentElement.lang === 'fa'
            ? 'اسکرول یا دو انگشت برای زوم · کشیدن برای جابه‌جایی'
            : 'Scroll or pinch to zoom · Drag to pan'}
        </span>
        <span dir="ltr">+ / − / 0 / Esc</span>
        {saveError && (
          <span role="alert" className="text-red-400">
            {saveError}
          </span>
        )}
      </div>
    </div>
  );
}
