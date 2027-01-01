import React, { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { TOOL_LIST } from '../tools';
import { Brush, brushFrom, Library, shifted, variant, recording } from '../creative';
import {
  hexToRgba,
  applyHsbClient,
  base64ToBytes,
  resolveCelClient,
  compositeFrameClient,
} from '../pixelCore';
import type { RecentProjectItem, SelectionBounds, SpriteProject as Project } from '../types';
import { FrameTile } from './FrameTile';

type Props = {
  page: string;
  open: (s: string) => void;
  editor: boolean;
  project: Project;
  frame: number;
  layer: string;
  primary: string;
  color: (s: string) => void;
  selection: SelectionBounds | null;
  lib: Library;
  store: (lib: Library) => void;
  brush: Brush | null;
  choose: (b: Brush | null) => void;
  change: (p: Project) => void;
  recent: (items: RecentProjectItem[]) => void;
  history: Project[];
  restore: (p: Project) => void;
  film: string[];
  running: boolean;
  record: (v: boolean) => void;
  clear: () => void;
  smooth: number;
  stabilize: (n: number) => void;
  pressure: boolean;
  pen: (v: boolean) => void;
  textPoint: { x: number; y: number };
  commit: (pixels: Uint8ClampedArray) => void;
  createVariant: (p: Project) => void;
};
export function Creative(props: Props) {
  const {
    page,
    open,
    editor,
    project: p,
    frame,
    layer,
    lib,
    store,
    primary,
    selection,
    change,
    film,
    running,
  } = props;
  const ref = useRef<HTMLDialogElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const [name, setName] = useState(''),
    [angle, rotate] = useState(120),
    [mode, harmony] = useState('Análogos');
  const [ms, speed] = useState(100),
    [text, write] = useState('Texto'),
    [size, fontSize] = useState(10),
    [font, family] = useState('monospace');
  const [bold, weight] = useState(false),
    [pos, move] = useState(props.textPoint);
  const [entries, trash] = useState<{ name: string; key: string }[]>([]);
  const [grid, draw] = useState(() => Array<boolean>(81).fill(false));
  const [error, warn] = useState(''),
    [busy, wait] = useState(false);
  const close = () => open('');
  const { width: w, height: h } = p;
  const paint = useRef<Uint8ClampedArray | null>(null);
  const colors = (
    {
      Análogos: [-60, -30, 0, 30, 60],
      Complementarios: [0, 180],
      Tríada: [0, 120, 240],
      Tétrada: [0, 90, 180, 270],
    }[mode] || []
  ).map((n) => shifted(primary, n));
  async function manage(action: 'list' | 'restore' | 'forget', key?: string) {
    if (action === 'forget' && !confirm('¿Eliminar esta copia de la papelera?')) return;
    wait(true);
    try {
      const r = await api.trash(action, key);
      trash(r.entries);
      if (action !== 'list') props.recent(r.recentProjects);
    } catch {
      warn('No se pudo acceder a la copia.');
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  useEffect(() => {
    warn('');
    if (page === 'Papelera') void manage('list');
  }, [page]);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    const image = ctx.createImageData(w, h);
    if (page === 'Color') {
      const editable = { ...p, layers: p.layers.map((l) => ({ ...l, visible: l.visible && !l.locked })) };
      const source = compositeFrameClient(editable, frame);
      image.data.set(applyHsbClient(source, angle, 0, 0));
      ctx.putImageData(image, 0, 0);
    } else if (page === 'Texto') {
      ctx.clearRect(0, 0, w, h);
      ctx.font = (bold ? 'bold ' : '') + size + 'px ' + font;
      ctx.textBaseline = 'top';
      ctx.fillStyle = primary;
      text.split('\n').forEach((line, i) => ctx.fillText(line, pos.x, pos.y + i * (size + 1)));
      const mask = ctx.getImageData(0, 0, w, h).data;
      const raw = resolveCelClient(p, layer, p.frames[frame].id)?.pixelsBase64 || '';
      const bytes = base64ToBytes(raw, w, h),
        c = hexToRgba(primary);
      for (let i = 0; i < mask.length; i += 4)
        if (mask[i + 3] >= 100) {
          bytes[i] = c.r;
          bytes[i + 1] = c.g;
          bytes[i + 2] = c.b;
          bytes[i + 3] = 255;
        }
      paint.current = bytes;
      image.data.set(bytes);
      ctx.putImageData(image, 0, 0);
    }
  }, [page, text, font, size, pos, bold, angle, primary, p, frame, layer]);
  function saveBrush(points: Brush['points']) {
    if (!points.length) return warn('El pincel requiere al menos un píxel visible.');
    const brush = { name: name.trim() || 'Pincel ' + (lib.brushes.length + 1), points };
    store({ ...lib, brushes: [brush, ...lib.brushes] });
    props.choose(brush);
    close();
  }
  const preview = (
    <canvas
      className="sample51"
      ref={canvas}
      width={w}
      height={h}
      style={{ width: Math.min(300, (300 * w) / h), height: Math.min(300, (300 * h) / w) }}
      onClick={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        move({
          x: Math.floor(((e.clientX - r.left) * w) / r.width),
          y: Math.floor(((e.clientY - r.top) * h) / r.height),
        });
      }}
    />
  );
  const tabs = editor
    ? ['Pinceles', 'Color', 'Recursos', 'Historial', 'Timelapse', 'Atajos']
    : ['Recursos', 'Papelera', 'Atajos'];
  const brushName = (
    <input
      maxLength={36}
      value={name}
      placeholder="Nombre del recurso"
      onChange={(e) => setName(e.target.value)}
    />
  );
  return (
    <dialog className="creative51" ref={ref} onCancel={close} onKeyDown={(e) => e.stopPropagation()}>
      <header>
        <strong>{page}</strong>
        <button title="Cerrar" onClick={close}>
          ×
        </button>
      </header>
      {page !== 'Texto' && (
        <nav>
          {tabs.map((t) => (
            <button key={t} aria-pressed={t === page} onClick={() => open(t)}>
              {t}
            </button>
          ))}
        </nav>
      )}
      <article>
        {page === 'Texto' && (
          <div className="split51">
            {preview}
            <section>
              <textarea
                value={text}
                onChange={(e) => write(e.target.value)}
                autoFocus
                onFocus={(e) => e.target.select()}
                maxLength={2048}
              />
              <label>
                Fuente
                <select value={font} onChange={(e) => family(e.target.value)}>
                  {['monospace', 'sans-serif', 'serif'].map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </label>
              <label>
                Tamaño
                <input
                  type="number"
                  value={size}
                  min={4}
                  max={512}
                  onChange={(e) => fontSize(Math.max(4, Math.min(512, +e.target.value)))}
                />
              </label>
              <label>
                <input type="checkbox" checked={bold} onChange={(e) => weight(e.target.checked)} /> Negrita
              </label>
              <p>Haz clic en la vista de la capa para mover el texto. Se convertirá en píxeles al aplicar.</p>
              <button
                className="btn-primary"
                disabled={!text.trim()}
                onClick={() => {
                  if (paint.current) props.commit(paint.current);
                  close();
                }}
              >
                Aplicar texto
              </button>
            </section>
          </div>
        )}
        {page === 'Pinceles' && (
          <div className="split51">
            <section>
              <h3>Diseña la punta</h3>
              <div className="grid51">
                {grid.map((v, i) => (
                  <button
                    aria-label={'Píxel ' + i}
                    key={i}
                    aria-pressed={v}
                    onClick={() => draw(grid.map((b, j) => (j === i ? !b : b)))}
                  />
                ))}
              </div>
              {brushName}
              <button
                onClick={() =>
                  saveBrush(
                    grid.flatMap((v, i) => (v ? [{ dx: (i % 9) - 4, dy: Math.floor(i / 9) - 4 }] : [])),
                  )
                }
              >
                Guardar y usar
              </button>
            </section>
            <section>
              <h3>Trazo</h3>
              <label>
                Estabilizador · {props.smooth}%
                <input
                  type="range"
                  max="90"
                  step="5"
                  value={props.smooth}
                  onChange={(e) => props.stabilize(+e.target.value)}
                />
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={props.pressure}
                  onChange={(e) => props.pen(e.target.checked)}
                />{' '}
                Presión del lápiz óptico
              </label>
              <p>
                La presión controla el tamaño de la punta estándar. Las puntas personalizadas tienen tamaño
                fijo.
              </p>
              <button onClick={() => props.choose(null)}>Usar punta estándar</button>
              <button
                disabled={!selection || selection.w > 64 || selection.h > 64}
                onClick={() => {
                  if (selection) saveBrush(brushFrom(selection, w, compositeFrameClient(p, frame)));
                }}
              >
                Crear desde selección
              </button>
              <p>
                Selecciona una región de hasta 64 × 64 px. Se usa la silueta visible con el color de dibujo.
              </p>
              <button onClick={() => open('Recursos')}>Mis pinceles →</button>
            </section>
          </div>
        )}
        {page === 'Color' && (
          <div className="split51">
            <section>
              <h3>Armonía</h3>
              <input type="color" value={primary.slice(0, 7)} onChange={(e) => props.color(e.target.value)} />
              <select value={mode} onChange={(e) => harmony(e.target.value)}>
                {['Análogos', 'Complementarios', 'Tríada', 'Tétrada'].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
              <div className="swatches51">
                {colors.map((c, i) => (
                  <button key={i} style={{ background: c }} title={c} onClick={() => props.color(c)} />
                ))}
              </div>
              <button
                onClick={() => {
                  change({ ...p, palette: [...new Set([...p.palette, ...colors])] });
                  close();
                }}
              >
                Añadir a la paleta
              </button>
              <button
                onClick={() =>
                  store({ ...lib, palettes: [{ name: mode + ' ' + primary, colors }, ...lib.palettes] })
                }
              >
                Guardar armonía ({lib.palettes.length})
              </button>
            </section>
            <section>
              {preview}
              <label>
                Tono · {angle}°
                <input
                  type="range"
                  min="-180"
                  max="180"
                  value={angle}
                  onChange={(e) => rotate(+e.target.value)}
                />
              </label>
              <p>Vista aproximada de capas desbloqueadas. La copia incluye todos los fotogramas.</p>
              <button
                className="btn-primary"
                onClick={() => {
                  props.createVariant(variant(p, angle));
                  close();
                }}
              >
                Crear variante
              </button>
            </section>
          </div>
        )}
        {page === 'Recursos' && (
          <>
            {editor && (
              <div>
                {brushName}
                <button
                  onClick={() =>
                    store({
                      ...lib,
                      palettes: [{ name: name.trim() || p.name, colors: p.palette }, ...lib.palettes],
                    })
                  }
                >
                  Guardar paleta actual
                </button>
              </div>
            )}
            {!editor && <p>Abre una obra para aplicar estos recursos locales.</p>}
            <h3>Pinceles · {lib.brushes.length}</h3>
            {lib.brushes.map((b, i) => (
              <div className="row51" key={i}>
                <svg viewBox="-33 -33 66 66" width="42" height="42">
                  {b.points.map(({ dx, dy }, j) => (
                    <rect key={j} x={dx} y={dy} width="1" height="1" fill="currentColor" />
                  ))}
                </svg>
                {b.name}
                {editor && (
                  <button
                    onClick={() => {
                      props.choose(b);
                      close();
                    }}
                  >
                    Usar
                  </button>
                )}
                <button
                  onClick={() => {
                    if (confirm('¿Eliminar pincel?')) {
                      if (props.brush === b) props.choose(null);
                      store({ ...lib, brushes: lib.brushes.filter((a) => a !== b) });
                    }
                  }}
                >
                  Eliminar
                </button>
              </div>
            ))}
            <h3>Paletas · {lib.palettes.length}</h3>
            {lib.palettes.map((b, i) => (
              <div className="row51" key={i}>
                {b.name}
                <div className="swatches51">
                  {b.colors.slice(0, 12).map((c, j) => (
                    <i key={j} style={{ background: c }} />
                  ))}
                </div>
                {editor && (
                  <button
                    onClick={() => {
                      change({ ...p, palette: b.colors });
                      close();
                    }}
                  >
                    Usar
                  </button>
                )}
                <button
                  onClick={() => {
                    if (confirm('¿Eliminar paleta?'))
                      store({ ...lib, palettes: lib.palettes.filter((a) => a !== b) });
                  }}
                >
                  Eliminar
                </button>
              </div>
            ))}
          </>
        )}
        {page === 'Historial' && (
          <>
            <p>Elige un estado para recuperarlo. El cambio se puede deshacer.</p>
            <div className="history51">
              {[...props.history, p].reverse().map((item, i) => (
                <button
                  key={i}
                  disabled={!i}
                  onClick={() => {
                    props.restore(item);
                    close();
                  }}
                >
                  <FrameTile project={item} index={Math.min(frame, item.frames.length - 1)} />
                  {i ? '−' + i : 'Actual'}
                </button>
              ))}
            </div>
          </>
        )}
        {page === 'Timelapse' && (
          <>
            <h3>
              {running ? 'Grabando cambios' : 'Grabación detenida'} · {film.length} capturas
            </h3>
            <p>
              Se registra el cuadro visible tras cada edición, sin tiempos de espera. Al alcanzar el límite de
              memoria se espacian las capturas. Exporta antes de cerrar la obra o cambiar el tamaño.
            </p>
            <button
              onClick={() => {
                props.record(!running);
                if (!running) close();
              }}
            >
              {running ? 'Pausar' : 'Grabar'}
            </button>
            <button
              disabled={!film.length}
              onClick={() => {
                if (confirm('¿Descartar grabación?')) props.clear();
              }}
            >
              Descartar
            </button>
            <label>
              Duración por captura · {ms} ms
              <input
                type="range"
                min={40}
                max={500}
                step={10}
                value={ms}
                onChange={(e) => speed(+e.target.value)}
              />
            </label>
            <button
              className="btn-primary"
              disabled={busy || film.length < 2}
              onClick={async () => {
                wait(true);
                try {
                  const r = await api.exportGifDialog(recording(p, film, ms), {
                    scale: 1,
                    loop: true,
                    onlyVisibleLayers: true,
                  });
                  if (r.exported) close();
                } catch {
                  warn('No se pudo exportar el GIF.');
                } finally {
                  wait(false);
                }
              }}
            >
              Exportar GIF
            </button>
          </>
        )}
        {page === 'Atajos' && (
          <>
            <p>Asigna letras o números. Al elegir una tecla ocupada se intercambian ambas acciones.</p>
            <button onClick={() => store({ ...lib, keys: {} })}>Restablecer</button>
            {TOOL_LIST.map((t) => (
              <label key={t.id}>
                {t.label}
                <input
                  readOnly
                  value={lib.keys[t.id] || t.key}
                  onKeyDown={(e) => {
                    if (!/^[a-z0-9]$/i.test(e.key) || e.ctrlKey || e.altKey || e.metaKey) return;
                    e.preventDefault();
                    const key = (e.shiftKey ? '⇧' : '') + e.key.toUpperCase();
                    if (['F', 'X'].includes(key))
                      return warn('F y X están reservadas para rellenar e intercambiar colores.');
                    const keys = { ...lib.keys },
                      old = TOOL_LIST.find((a) => (keys[a.id] || a.key) === key);
                    if (old) keys[old.id] = keys[t.id] || t.key;
                    keys[t.id] = key;
                    store({ ...lib, keys });
                    warn('');
                  }}
                />
              </label>
            ))}
          </>
        )}
        {page === 'Papelera' && (
          <>
            <p>
              {entries.length
                ? 'Restaurar crea una copia independiente en la biblioteca.'
                : 'No hay obras en la papelera.'}
            </p>
            {entries.map((a) => (
              <div className="row51" key={a.key}>
                {a.name}
                <small>{new Date(+a.key.split('-')[0]).toLocaleString()}</small>
                <button disabled={busy} onClick={() => manage('restore', a.key)}>
                  Restaurar
                </button>
                <button disabled={busy} onClick={() => manage('forget', a.key)}>
                  Eliminar copia
                </button>
              </div>
            ))}
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </article>
    </dialog>
  );
}
