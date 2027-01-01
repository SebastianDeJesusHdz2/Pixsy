import { memo, useEffect, useRef } from 'react';
import { compositeFrameClient, resolveCelClient } from '../pixelCore';
import type { SpriteProject } from '../types';

// Only composite visible frames. Keep a 40px thumbnail, not a second full sheet.
function FramePreview({ project, index, layer }: { project: SpriteProject; index: number; layer?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      observer.disconnect();
      const { width: w, height: h } = project;
      const bytes = compositeFrameClient(
        layer
          ? {
              ...project,
              backgroundColor: 'transparent',
              layers: project.layers
                .filter((l) => l.id === layer)
                .map((l) => ({ ...l, visible: true, blendMode: 'normal' })),
            }
          : project,
        index,
      );
      const ctx = canvas.getContext('2d')!,
        tile = ctx.createImageData(40, 40);
      const size = Math.max(w, h);
      for (let y = 0; y < 40; y++)
        for (let x = 0; x < 40; x++) {
          const u = Math.floor(((x - 19.5) * size) / 40 + w / 2),
            v = Math.floor(((y - 19.5) * size) / 40 + h / 2);
          if (u < 0 || v < 0 || u >= w || v >= h) continue;
          const i = (v * w + u) * 4;
          tile.data.set(bytes.subarray(i, i + 4), (y * 40 + x) * 4);
        }
      ctx.putImageData(tile, 0, 0);
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [project, index, layer]);
  return <canvas ref={ref} width="40" height="40" />;
}

// Ignore other frames' edits, including when the timeline is long.
export const FrameTile = memo(FramePreview, (a, b) => {
  const x = a.project,
    y = b.project;
  if (
    a.index !== b.index ||
    a.layer !== b.layer ||
    x.width !== y.width ||
    x.height !== y.height ||
    x.backgroundColor !== y.backgroundColor ||
    x.layers !== y.layers
  )
    return false;
  if (x === y) return true;
  const frame = x.frames[a.index];
  if (!frame || frame.id !== y.frames[b.index]?.id) return false;
  return x.layers.every(
    (l) =>
      (a.layer && a.layer !== l.id) ||
      resolveCelClient(x, l.id, frame.id) === resolveCelClient(y, l.id, frame.id),
  );
});
