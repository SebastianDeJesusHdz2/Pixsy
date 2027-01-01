import { maskFrom } from '../creative';
import type { SpriteProject, SelectionBounds } from '../types';
import { FrameTile } from './FrameTile';
import React, { useState } from 'react';
import { ActionSvg } from './Icons';
import type { SpriteLayer } from '../types';

export function Panel({ name, children, space }: { name: string; children: React.ReactNode; space: string }) {
  const key = 'panel5/' + space + '/' + name;
  const [float, place] = useState<{ x: number; y: number } | null>(() =>
    JSON.parse(localStorage.getItem(key) || 'null'),
  );
  const [side, swap] = useState(localStorage.getItem(key + 'side') || '');
  const drag = React.useRef<{ x: number; y: number } | null>(null);
  const save = (p: typeof float) => {
    place(p);
    localStorage.setItem(key, JSON.stringify(p));
  };
  const left = name === 'Color';
  return (
    <section
      className={'panel5 ' + (float ? 'floating5' : '')}
      style={{
        order: side ? Number(side) : left ? 1 : 3,
        ...(float
          ? { left: Math.min(float.x, innerWidth - 250), top: Math.min(float.y, innerHeight - 200) }
          : {}),
      }}
    >
      <header
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) return;
          const r = e.currentTarget.getBoundingClientRect();
          drag.current = { x: e.clientX - r.left, y: e.clientY - r.top };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!drag.current) return;
          place({
            x: Math.max(0, Math.min(innerWidth - 250, e.clientX - drag.current.x)),
            y: Math.max(0, Math.min(innerHeight - 200, e.clientY - drag.current.y)),
          });
        }}
        onLostPointerCapture={() => {
          drag.current = null;
          save(float);
        }}
      >
        <strong>{name}</strong>
        <button
          title="Cambiar de lado"
          onClick={() => {
            const next = side ? '' : left ? '3' : '1';
            swap(next);
            localStorage.setItem(key + 'side', next);
            save(null);
          }}
        >
          ⇄
        </button>
        <button
          title={float ? 'Acoplar' : 'Separar'}
          onClick={() => save(float ? null : { x: left ? 90 : innerWidth - 320, y: 125 })}
        >
          {float ? '↙' : '↗'}
        </button>
      </header>
      {children}
    </section>
  );
}

export function Layers({
  project,
  frame,
  selection,
  layers,
  id,
  activate,
  change,
  add,
  duplicate,
}: {
  project: SpriteProject;
  frame: number;
  selection: SelectionBounds | null;
  layers: SpriteLayer[];
  id: string;
  activate: (id: string) => void;
  change: (list: SpriteLayer[]) => void;
  add: () => void;
  duplicate: () => void;
}) {
  const [name, setName] = useState('');
  const [fold, toggle] = useState<string[]>([]);
  const [menu, open] = useState(false);
  const groups = Array.from(
    new Set(
      layers.flatMap((l) =>
        l.group
          ? l.group.split('/').map((_, i) =>
              l
                .group!.split('/')
                .slice(0, i + 1)
                .join('/'),
            )
          : [],
      ),
    ),
  ).sort();
  const [selected, select] = useState<string[]>([]);
  const batch = selected.filter((k) => layers.some((l) => l.id === k));
  const apply = (patch: Partial<SpriteLayer>) =>
    change(layers.map((l) => ((batch.length ? batch.includes(l.id) : l.id === id) ? { ...l, ...patch } : l)));
  const inside = (g: string, name?: string) => name === g || !!name?.startsWith(g + '/');
  const pick = (key: string) =>
    select((prev) => (prev.includes(key) ? prev.filter((a) => a !== key) : [...prev, key]));

  const edit = (key: string, patch: Partial<SpriteLayer>) =>
    change(layers.map((l) => (l.id === key ? { ...l, ...patch } : l)));
  const active = layers.find((l) => l.id === id);
  return (
    <div
      className="layers5"
      onContextMenu={(e) => {
        e.preventDefault();
        open(true);
      }}
    >
      <div>
        <button onClick={add}>＋ Capa</button>
        <button onClick={() => open(!menu)}>Grupo</button>
        <button onClick={duplicate} title="Duplicar capa">
          ⧉
        </button>
      </div>
      <div>
        <button
          title="Aplicar la selección como máscara"
          disabled={!selection}
          onClick={() => {
            if (selection) apply({ mask: maskFrom(selection, project.width, project.height) });
          }}
        >
          ＋ Máscara
        </button>
        <button onClick={() => apply({ mask: undefined })}>Quitar</button>
      </div>
      {!!batch.length && (
        <div>
          <button onClick={() => apply({ visible: !layers.some((l) => batch.includes(l.id) && l.visible) })}>
            Visibilidad
          </button>
          <button onClick={() => select([])}>× {batch.length}</button>
        </div>
      )}
      {menu && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) {
              apply({
                group:
                  name
                    .split('/')
                    .map((s) => s.trim())
                    .filter(Boolean)
                    .join('/') || undefined,
              });
              setName('');
              open(false);
            }
          }}
        >
          <input
            placeholder="Grupo/Subgrupo"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={32}
          />
          <button>＋</button>
          <select
            aria-label="Asignar grupo"
            value={active?.group || ''}
            onChange={(e) => apply({ group: e.target.value || undefined })}
          >
            <option value="">Sin grupo</option>
            {groups.map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </form>
      )}
      {['', ...groups]
        .filter((g) => !fold.some((f) => g.startsWith(f + '/')))
        .map((g) => (
          <React.Fragment key={g}>
            {g && (
              <div
                className="group5"
                style={{ paddingLeft: (g.split('/').length - 1) * 9 }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => edit(e.dataTransfer.getData('layer'), { group: g })}
              >
                <button onClick={() => toggle(fold.includes(g) ? fold.filter((f) => f !== g) : [...fold, g])}>
                  {fold.includes(g) ? '▸' : '▾'} {g.split('/').at(-1)}
                </button>
                <button
                  title="Mostrar u ocultar grupo"
                  onClick={() => {
                    const visible = !layers.some((l) => inside(g, l.group) && l.visible);
                    change(layers.map((l) => (inside(g, l.group) ? { ...l, visible } : l)));
                  }}
                >
                  ◉
                </button>
                <button
                  title="Desagrupar"
                  onClick={() =>
                    change(
                      layers.map((l) =>
                        inside(g, l.group) ? { ...l, group: l.group?.slice(g.length + 1) || undefined } : l,
                      ),
                    )
                  }
                >
                  ×
                </button>
              </div>
            )}
            {!fold.includes(g) &&
              layers
                .filter((l) => (l.group || '') === g)
                .reverse()
                .map((l) => (
                  <div
                    key={l.id}
                    draggable
                    onDragStart={(e) => e.dataTransfer.setData('layer', l.id)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      const from = layers.findIndex((a) => a.id === e.dataTransfer.getData('layer')),
                        to = layers.indexOf(l);
                      if (from < 0 || from === to) return;
                      const list = layers.slice();
                      list.splice(from, 1);
                      list.splice(to, 0, { ...layers[from], group: l.group });
                      change(list);
                    }}
                    className={
                      'layer5 ' + (l.id === id ? 'chosen' : '') + (batch.includes(l.id) ? ' batch51' : '')
                    }
                    onClickCapture={(e) => {
                      if (e.ctrlKey || e.metaKey) {
                        e.stopPropagation();
                        pick(l.id);
                      }
                    }}
                    onClick={() => {
                      select([]);
                      activate(l.id);
                    }}
                    onContextMenu={() => activate(l.id)}
                  >
                    <button title="Visibilidad" onClick={() => edit(l.id, { visible: !l.visible })}>
                      <ActionSvg name={l.visible ? 'eyeOpen' : 'eyeClosed'} size={15} />
                    </button>
                    <button
                      title="Seleccionar varias capas"
                      aria-pressed={batch.includes(l.id)}
                      className="mini51"
                      onClick={(e) => {
                        e.stopPropagation();
                        pick(l.id);
                      }}
                    >
                      <FrameTile project={project} index={frame} layer={l.id} />
                      {l.mask ? '◩' : ''}
                    </button>
                    <input
                      key={l.name}
                      defaultValue={l.name}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') e.currentTarget.blur();
                      }}
                      onBlur={(e) => {
                        const n = e.target.value.trim();
                        if (n && n !== l.name) edit(l.id, { name: n });
                        else e.target.value = l.name;
                      }}
                    />
                    <button title="Bloquear" onClick={() => edit(l.id, { locked: !l.locked })}>
                      {l.locked ? '●' : '○'}
                    </button>
                  </div>
                ))}
          </React.Fragment>
        ))}
    </div>
  );
}
