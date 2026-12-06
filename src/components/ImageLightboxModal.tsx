import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Download,
  Maximize2,
  Minimize2,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { Translations } from '../i18n/translations';
import { desktopBridge, isElectron } from '../services/bridge';

interface ImageLightboxModalProps {
  image: { url: string; caption?: string } | null;
  t: Translations;
  onClose: () => void;
}

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 6;

export const ImageLightboxModal: React.FC<ImageLightboxModalProps> = ({
  image,
  t,
  onClose
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [saving, setSaving] = useState(false);

  const dragStartRef = useRef({ x: 0, y: 0 });
  const didDragRef = useRef(false);
  const enteredFullscreenHereRef = useRef(false);

  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    resetView();
    if (image) {
      desktopBridge.isFullscreen().then((fs) => setIsFullscreen(fs));
    }
  }, [image?.url, image, resetView]);

  const applyZoomAtPoint = useCallback(
    (nextZoomRaw: number, clientX?: number, clientY?: number) => {
      const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number(nextZoomRaw.toFixed(3))));
      setZoom((prevZoom) => {
        if (nextZoom === prevZoom) return prevZoom;

        if (nextZoom <= 1) {
          setPan({ x: 0, y: 0 });
          return nextZoom;
        }

        const vp = viewportRef.current;
        if (vp && typeof clientX === 'number' && typeof clientY === 'number') {
          const rect = vp.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const dx = clientX - cx;
          const dy = clientY - cy;
          const ratio = nextZoom / prevZoom;
          setPan((prevPan) => ({
            x: dx - (dx - prevPan.x) * ratio,
            y: dy - (dy - prevPan.y) * ratio
          }));
        } else {
          const ratio = nextZoom / prevZoom;
          setPan((prevPan) => ({
            x: prevPan.x * ratio,
            y: prevPan.y * ratio
          }));
        }

        return nextZoom;
      });
    },
    []
  );

  const handleClose = useCallback(async () => {
    if (enteredFullscreenHereRef.current) {
      enteredFullscreenHereRef.current = false;
      await desktopBridge.setFullscreen(false, containerRef.current);
      setIsFullscreen(false);
    }
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!image) return;
    const onKeyDown = async (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const fs = await desktopBridge.isFullscreen();
        if (fs && enteredFullscreenHereRef.current) {
          enteredFullscreenHereRef.current = false;
          const after = await desktopBridge.setFullscreen(false, containerRef.current);
          setIsFullscreen(after);
        } else {
          handleClose();
        }
      } else if (e.key === '+' || e.key === '=') {
        applyZoomAtPoint(zoom * 1.25);
      } else if (e.key === '-') {
        applyZoomAtPoint(zoom / 1.25);
      } else if (e.key === '0') {
        resetView();
      }
    };
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, [image, zoom, applyZoomAtPoint, resetView, handleClose]);

  if (!image) return null;

  const toggleFullscreen = async () => {
    const next = await desktopBridge.setFullscreen(!isFullscreen, containerRef.current);
    enteredFullscreenHereRef.current = next;
    setIsFullscreen(next);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await desktopBridge.saveImage(image.url, `meligpt-image-${Date.now()}.png`);
    } finally {
      setSaving(false);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
    applyZoomAtPoint(zoom * factor, e.clientX, e.clientY);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    (e.currentTarget as HTMLDivElement).setPointerCapture?.(e.pointerId);
    setIsDragging(true);
    didDragRef.current = false;
    dragStartRef.current = {
      x: e.clientX - pan.x,
      y: e.clientY - pan.y
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const nextX = e.clientX - dragStartRef.current.x;
    const nextY = e.clientY - dragStartRef.current.y;
    if (Math.abs(nextX - pan.x) > 3 || Math.abs(nextY - pan.y) > 3) {
      didDragRef.current = true;
    }
    setPan({ x: nextX, y: nextY });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  return (
    <div
      ref={containerRef}
      className={`titlebar-no-drag fixed inset-0 z-50 flex flex-col bg-black/92 backdrop-blur-md animate-fade-in select-none ${
        isElectron() && !isFullscreen ? 'pt-[46px]' : ''
      }`}
    >
      {/* Top Toolbar */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="titlebar-no-drag flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-black/50 px-2.5 py-2 text-white sm:px-4 sm:py-2.5"
      >
        <div className="hidden min-w-0 flex-1 truncate text-xs text-zinc-300 sm:block">
          {image.caption || t.zoomImage}
        </div>

        <div className="flex flex-1 flex-wrap items-center justify-end gap-1 sm:flex-initial sm:gap-1.5">
          <button
            type="button"
            onClick={() => applyZoomAtPoint(zoom / 1.25)}
            title={t.zoomOut}
            className="rounded-lg p-2 text-zinc-300 transition hover:bg-white/10 hover:text-white"
          >
            <ZoomOut className="h-4 w-4" />
          </button>

          <span className="min-w-[46px] text-center font-mono text-xs text-zinc-200">
            {Math.round(zoom * 100)}%
          </span>

          <button
            type="button"
            onClick={() => applyZoomAtPoint(zoom * 1.25)}
            title={t.zoomIn}
            className="rounded-lg p-2 text-zinc-300 transition hover:bg-white/10 hover:text-white"
          >
            <ZoomIn className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={resetView}
            title={t.resetZoom}
            className="rounded-lg p-2 text-zinc-300 transition hover:bg-white/10 hover:text-white"
          >
            <RotateCcw className="h-4 w-4" />
          </button>

          <div className="mx-1 h-4 w-px bg-white/15" />

          <button
            type="button"
            onClick={toggleFullscreen}
            title={isFullscreen ? t.exitFullscreen : t.fullscreen}
            className="flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-white/20 sm:px-3"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            <span className="hidden sm:inline">{isFullscreen ? t.exitFullscreen : t.fullscreen}</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            title={t.saveImage}
            className="flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-50 sm:px-3"
          >
            <Download className="h-4 w-4" />
            <span className="hidden sm:inline">{saving ? t.savingImage : t.saveImage}</span>
          </button>

          <button
            type="button"
            onClick={handleClose}
            className="ms-1 rounded-lg p-2 text-zinc-300 transition hover:bg-red-500/30 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Image Viewport: wheel zooms on cursor, left-click drag pans */}
      <div
        ref={viewportRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClick={(e) => {
          if (e.target === viewportRef.current && !didDragRef.current) {
            handleClose();
          }
        }}
        className={`flex flex-1 touch-none items-center justify-center overflow-hidden p-4 ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <img
          src={image.url}
          alt={image.caption || 'preview'}
          draggable={false}
          onDoubleClick={(e) => {
            e.stopPropagation();
            if (zoom > 1) {
              resetView();
            } else {
              applyZoomAtPoint(2, e.clientX, e.clientY);
            }
          }}
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: 'center center'
          }}
          className={`max-h-full max-w-full rounded-lg object-contain shadow-2xl ${
            isDragging ? '' : 'transition-transform duration-100 ease-out'
          }`}
        />
      </div>
    </div>
  );
};
