import { useEffect, useRef } from 'react';
import { compositeFrameClient } from '../pixelCore';
import type { SpriteProject } from '../types';

// Only composite visible frames. Keep a 40px thumbnail, not a second full sheet.
export function FrameTile({ project, index }: { project: SpriteProject; index: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      observer.disconnect();
      const { width: w, height: h } = project;
      const bytes = compositeFrameClient(project, index);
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
  }, [project, index]);
  return <canvas ref={ref} width="40" height="40" />;
}
