import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Plus,
  Minus,
  RotateCcw,
  Sparkles,
  Move
} from 'lucide-react';

export interface ZoomViewerImage {
  tag: string;
  src: string;
  title: string;
  caption?: string;
}

interface ManualImageZoomViewerProps {
  image: ZoomViewerImage | null;
  onClose: () => void;
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3.0;
const ZOOM_STEP = 0.25;

export const ManualImageZoomViewer: React.FC<ManualImageZoomViewerProps> = ({
  image,
  onClose
}) => {
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number }>({
    x: 0,
    y: 0,
    panX: 0,
    panY: 0
  });

  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [image?.src]);

  useEffect(() => {
    if (!image) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === '+' || e.key === '=') {
        setZoom((z) => Math.min(MAX_ZOOM, Math.round((z + ZOOM_STEP) * 100) / 100));
      } else if (e.key === '-') {
        setZoom((z) => Math.max(MIN_ZOOM, Math.round((z - ZOOM_STEP) * 100) / 100));
      } else if (e.key === '0') {
        setZoom(1);
        setPan({ x: 0, y: 0 });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [image, onClose]);

  if (!image) return null;

  const handleZoomIn = () => {
    setZoom((z) => Math.min(MAX_ZOOM, Math.round((z + ZOOM_STEP) * 100) / 100));
  };

  const handleZoomOut = () => {
    setZoom((z) => Math.max(MIN_ZOOM, Math.round((z - ZOOM_STEP) * 100) / 100));
  };

  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.15 : -0.15;
    setZoom((z) => {
      const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round((z + delta) * 100) / 100));
      return next;
    });
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({
      x: dragStartRef.current.panX + dx,
      y: dragStartRef.current.panY + dy
    });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!isDragging) return;
    setIsDragging(false);
    try {
      (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (zoom > 1.1) {
      handleReset();
    } else {
      setZoom(1.75);
    }
  };

  const zoomPct = Math.round(zoom * 100);

  return (
    <div
      className="fixed inset-0 z-[80] bg-[#0b1020]/96 backdrop-blur-xl flex flex-col select-none animate-in fade-in duration-200"
      onClick={onClose}
    >
      {/* ============================================================== */}
      {/* BARRA SUPERIOR DE CONTROL (ESTILO VISOR 4K ULTRA HD)           */}
      {/* ============================================================== */}
      <div
        className="relative z-20 px-4 sm:px-6 py-3 border-b border-white/10 bg-[#0d1326]/90 flex flex-wrap items-center justify-between gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Izquierda: Badge + Título de Figura */}
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-gradient-to-r from-indigo-600 to-blue-500 text-white text-[10px] font-extrabold tracking-wider uppercase shadow-sm shrink-0">
            <Sparkles className="w-3 h-3" />
            <span>4K ULTRA HD</span>
          </span>
          <span className="text-xs sm:text-sm font-bold text-white truncate">
            {image.tag} · {image.title}
          </span>
        </div>

        {/* Derecha: Cápsula de Zoom (- | % | + | 1:1 | X) */}
        <div className="flex items-center gap-1 p-1 rounded-full bg-white/[0.06] border border-white/10 shadow-inner">
          <button
            type="button"
            onClick={handleZoomOut}
            disabled={zoom <= MIN_ZOOM}
            className="w-8 h-8 rounded-full hover:bg-white/10 text-zinc-200 hover:text-white flex items-center justify-center transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            title="Alejar (-)"
          >
            <Minus className="w-4 h-4" />
          </button>

          <span className="min-w-[46px] text-center text-xs font-mono font-bold text-sky-400 tabular-nums">
            {zoomPct}%
          </span>

          <button
            type="button"
            onClick={handleZoomIn}
            disabled={zoom >= MAX_ZOOM}
            className="w-8 h-8 rounded-full bg-white/12 hover:bg-indigo-500 text-white flex items-center justify-center transition cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
            title="Acercar (+)"
          >
            <Plus className="w-4 h-4" />
          </button>

          <div className="w-px h-5 bg-white/10 mx-0.5" />

          <button
            type="button"
            onClick={handleReset}
            className="px-2.5 h-8 rounded-full hover:bg-white/10 text-zinc-200 hover:text-white text-[11px] font-mono font-bold flex items-center gap-1 transition cursor-pointer"
            title="Restablecer tamaño original 1:1 (tecla 0)"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>1:1</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-rose-500/20 hover:bg-rose-500 text-rose-300 hover:text-white flex items-center justify-center transition cursor-pointer ml-0.5"
            title="Cerrar visor (Esc)"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ============================================================== */}
      {/* LIENZO INTERACTIVO DE ARRASTRE LIBRE Y ZOOM                    */}
      {/* ============================================================== */}
      <div
        className={`relative flex-1 min-h-0 w-full overflow-hidden flex items-center justify-center p-4 sm:p-8 ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={handleDoubleClick}
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={image.src}
          alt={image.title}
          draggable={false}
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transition: isDragging ? 'none' : 'transform 140ms cubic-bezier(0.2, 0.8, 0.2, 1)'
          }}
          className="max-h-[82vh] max-w-[92vw] w-auto h-auto object-contain rounded-2xl shadow-[0_25px_80px_rgba(0,0,0,0.75)] border border-white/10 select-none pointer-events-none"
        />
      </div>

      {/* ============================================================== */}
      {/* PÍLDORA FLOTANTE INFERIOR DE INSTRUCCIONES                     */}
      {/* ============================================================== */}
      <div
        className="relative z-20 pb-4 pt-1 flex justify-center px-4 pointer-events-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/[0.08] border border-white/12 text-[11px] text-zinc-300 backdrop-blur-md shadow-lg">
          <Move className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
          <span>Arrastra libremente para desplazarte · Usa la rueda o botones para Zoom</span>
        </div>
      </div>
    </div>
  );
};
