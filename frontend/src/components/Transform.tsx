import { useState, useRef, useEffect } from 'react';
import type { SelectionBounds } from '../types';
import { warp, Pose } from '../selection';
export function Transform({
  w,
  h,
  box,
  src,
  close,
}: {
  w: number;
  h: number;
  box: SelectionBounds;
  src: Uint8ClampedArray;
  close: (result?: Uint8ClampedArray) => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null),
    dialog = useRef<HTMLDialogElement>(null);
  const initial = { x: box.x + box.w / 2, y: box.y + box.h / 2, width: box.w, height: box.h, angle: 0 };
  const [p, set] = useState<Pose>(initial);
  const scale = Math.min(640 / w, 390 / h);
  const drag = useRef<{ mode: string; x: number; y: number; p: Pose } | null>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!,
      data = ctx.createImageData(w, h);
    data.data.set(warp(src, w, h, box, p));
    ctx.putImageData(data, 0, 0);
  }, [p]);
  return (
    <dialog
      ref={dialog}
      onCancel={() => close()}
      className="transform5"
      onKeyDown={(e) => e.stopPropagation()}
    >
      <strong>Transformar selección</strong>
      <div
        className="preview5"
        style={{ width: w * scale, height: h * scale }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drag.current = {
            mode: (e.target as HTMLElement).dataset.mode || 'move',
            x: e.clientX,
            y: e.clientY,
            p,
          };
        }}
        onLostPointerCapture={() => (drag.current = null)}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const a = d.p,
            x = (e.clientX - d.x) / scale,
            y = (e.clientY - d.y) / scale;
          if (d.mode === 'move') set({ ...a, x: a.x + Math.round(x), y: a.y + Math.round(y) });
          else {
            const r = e.currentTarget.getBoundingClientRect(),
              dx = (e.clientX - r.left) / scale - a.x,
              dy = (e.clientY - r.top) / scale - a.y;
            if (d.mode === 'rotate') set({ ...a, angle: Math.atan2(dx, -dy) });
            else
              set({
                ...a,
                width: Math.max(1, Math.round(2 * Math.abs(dx * Math.cos(a.angle) + dy * Math.sin(a.angle)))),
                height: Math.max(
                  1,
                  Math.round(2 * Math.abs(dy * Math.cos(a.angle) - dx * Math.sin(a.angle))),
                ),
              });
          }
        }}
      >
        <canvas ref={ref} width={w} height={h} />
        <div
          style={{
            position: 'absolute',
            border: '1px solid #ab91ff',
            left: p.x * scale,
            top: p.y * scale,
            width: p.width * scale,
            height: p.height * scale,
            transform: 'translate(-50%,-50%) rotate(' + p.angle + 'rad)',
          }}
        >
          {['0', '100%'].map((x) =>
            ['0', '100%'].map((y) => <i key={x + y} data-mode="size" style={{ left: x, top: y }} />),
          )}
          <i data-mode="rotate" style={{ left: '50%', top: -18, borderRadius: '50%', cursor: 'grab' }} />
        </div>
      </div>
      <footer>
        {p.width} × {p.height} px · {Math.round((p.angle * 180) / Math.PI)}°
        <button onClick={() => set(initial)}>Restablecer</button>
        <button onClick={() => close()}>Cancelar</button>
        <button className="btn-primary" onClick={() => close(warp(src, w, h, box, p))}>
          Aplicar
        </button>
      </footer>
    </dialog>
  );
}
