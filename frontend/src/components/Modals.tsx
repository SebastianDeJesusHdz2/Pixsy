import React, { useEffect, useState } from 'react';
import { api } from '../api';
import {
  PalettePreset,
  SpriteProject,
  SpritesheetExportOptions,
  SpritesheetLayout,
  UpdateStatus,
  WorkspacePreferences
} from '../types';

interface NewProjectModalProps {
  palettes: PalettePreset[];
  onClose: () => void;
  onCreate: (params: {
    name: string;
    width: number;
    height: number;
    paletteId: string;
    backgroundColor: string;
    template: 'blank' | 'guardian';
  }) => void;
}

export const NewProjectModal: React.FC<NewProjectModalProps> = ({
  palettes,
  onClose,
  onCreate
}) => {
  const [name, setName] = useState('Nuevo Sprite');
  const [width, setWidth] = useState(32);
  const [height, setHeight] = useState(32);
  const [paletteId, setPaletteId] = useState(palettes[0]?.id || 'tesela-32');
  const [bgType, setBgType] = useState<'transparent' | 'solid'>('transparent');
  const [bgColor, setBgColor] = useState('#181C26');
  const [template, setTemplate] = useState<'blank' | 'guardian'>('blank');

  const presets = [
    { label: '16×16 · Icono / Tile', w: 16, h: 16 },
    { label: '24×24 · Objeto RPG', w: 24, h: 24 },
    { label: '32×32 · Personaje Estándar', w: 32, h: 32 },
    { label: '48×48 · Tile Isométrico', w: 48, h: 48 },
    { label: '64×64 · Retrato / Jefe', w: 64, h: 64 },
    { label: '128×128 · Escena Completa', w: 128, h: 128 }
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Crear Nuevo Sprite</h3>
          <button className="btn-icon" onClick={onClose} title="Cerrar">✕</button>
        </div>
        <div className="modal-body">
          <div className="form-row">
            <label>Plantilla Inicial</label>
            <div className="segmented-group">
              <button
                type="button"
                className={template === 'blank' ? 'active' : ''}
                onClick={() => setTemplate('blank')}
              >
                Lienzo en Blanco
              </button>
              <button
                type="button"
                className={template === 'guardian' ? 'active' : ''}
                onClick={() => {
                  setTemplate('guardian');
                  setName('Guardián de Tesela');
                  setWidth(32);
                  setHeight(32);
                }}
              >
                Guardián Animado (Demo 6 Frames)
              </button>
            </div>
          </div>

          <div className="form-row">
            <label>Nombre del Sprite</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Caballero_Run"
            />
          </div>

          {template === 'blank' && (
            <>
              <div className="form-row">
                <label>Tamaños Rápidos</label>
                <div className="preset-grid">
                  {presets.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      className={`preset-chip ${width === p.w && height === p.h ? 'active' : ''}`}
                      onClick={() => {
                        setWidth(p.w);
                        setHeight(p.h);
                      }}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-row">
                  <label>Ancho (px)</label>
                  <input
                    type="number"
                    min={1}
                    max={512}
                    value={width}
                    onChange={(e) => setWidth(Math.max(1, Math.min(512, Number(e.target.value) || 1)))}
                  />
                </div>
                <div className="form-row">
                  <label>Alto (px)</label>
                  <input
                    type="number"
                    min={1}
                    max={512}
                    value={height}
                    onChange={(e) => setHeight(Math.max(1, Math.min(512, Number(e.target.value) || 1)))}
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-row">
                  <label>Paleta Inicial</label>
                  <select value={paletteId} onChange={(e) => setPaletteId(e.target.value)}>
                    {palettes.map((pal) => (
                      <option key={pal.id} value={pal.id}>
                        {pal.name} ({pal.colors.length} colores)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-row">
                  <label>Fondo del Lienzo</label>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <select
                      value={bgType}
                      onChange={(e) => setBgType(e.target.value as 'transparent' | 'solid')}
                    >
                      <option value="transparent">Transparente (Ajedrez)</option>
                      <option value="solid">Color Sólido</option>
                    </select>
                    {bgType === 'solid' && (
                      <input
                        type="color"
                        value={bgColor}
                        onChange={(e) => setBgColor(e.target.value)}
                      />
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>Cancelar</button>
          <button
            className="btn-primary"
            onClick={() =>
              onCreate({
                name: name.trim() || 'Nuevo Sprite',
                width,
                height,
                paletteId,
                backgroundColor: bgType === 'transparent' ? 'transparent' : bgColor,
                template
              })
            }
          >
            Crear Sprite
          </button>
        </div>
      </div>
    </div>
  );
};

interface ResizeSpriteModalProps {
  project: SpriteProject;
  onClose: () => void;
  onScaleSprite: (newW: number, newH: number) => void;
  onResizeCanvas: (newW: number, newH: number, ax: -1 | 0 | 1, ay: -1 | 0 | 1) => void;
}

export const ResizeSpriteModal: React.FC<ResizeSpriteModalProps> = ({
  project,
  onClose,
  onScaleSprite,
  onResizeCanvas
}) => {
  const [mode, setMode] = useState<'scale' | 'canvas'>('scale');
  const [width, setWidth] = useState(project.width);
  const [height, setHeight] = useState(project.height);
  const [anchorX, setAnchorX] = useState<-1 | 0 | 1>(0);
  const [anchorY, setAnchorY] = useState<-1 | 0 | 1>(0);

  const anchors: Array<{ ax: -1 | 0 | 1; ay: -1 | 0 | 1; label: string }> = [
    { ax: -1, ay: -1, label: '↖' },
    { ax: 0, ay: -1, label: '↑' },
    { ax: 1, ay: -1, label: '↗' },
    { ax: -1, ay: 0, label: '←' },
    { ax: 0, ay: 0, label: '•' },
    { ax: 1, ay: 0, label: '→' },
    { ax: -1, ay: 1, label: '↙' },
    { ax: 0, ay: 1, label: '↓' },
    { ax: 1, ay: 1, label: '↘' }
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Dimensiones del Sprite y Lienzo ({project.width}×{project.height} px)</h3>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="segmented-group" style={{ marginBottom: '12px' }}>
            <button
              type="button"
              className={mode === 'scale' ? 'active' : ''}
              onClick={() => setMode('scale')}
            >
              Escalar Píxeles (Nearest-Neighbor)
            </button>
            <button
              type="button"
              className={mode === 'canvas' ? 'active' : ''}
              onClick={() => setMode('canvas')}
            >
              Expandir / Recortar Lienzo
            </button>
          </div>

          <div className="form-row">
            <label>Multiplicadores Rápidos</label>
            <div style={{ display: 'flex', gap: '8px' }}>
              {[0.5, 2, 3, 4].map((factor) => (
                <button
                  key={factor}
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setWidth(Math.max(1, Math.round(project.width * factor)));
                    setHeight(Math.max(1, Math.round(project.height * factor)));
                  }}
                >
                  {factor * 100}% ({Math.max(1, Math.round(project.width * factor))}×
                  {Math.max(1, Math.round(project.height * factor))})
                </button>
              ))}
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-row">
              <label>Nuevo Ancho (px)</label>
              <input
                type="number"
                min={1}
                max={512}
                value={width}
                onChange={(e) => setWidth(Math.max(1, Math.min(512, Number(e.target.value) || 1)))}
              />
            </div>
            <div className="form-row">
              <label>Nuevo Alto (px)</label>
              <input
                type="number"
                min={1}
                max={512}
                value={height}
                onChange={(e) => setHeight(Math.max(1, Math.min(512, Number(e.target.value) || 1)))}
              />
            </div>
          </div>

          {mode === 'canvas' && (
            <div className="form-row">
              <label>Ancla de Posicionamiento del Lienzo</label>
              <div className="anchor-grid-3x3">
                {anchors.map((a, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`anchor-cell ${anchorX === a.ax && anchorY === a.ay ? 'active' : ''}`}
                    onClick={() => {
                      setAnchorX(a.ax);
                      setAnchorY(a.ay);
                    }}
                  >
                    {a.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>Cancelar</button>
          <button
            className="btn-primary"
            onClick={() => {
              if (mode === 'scale') {
                onScaleSprite(width, height);
              } else {
                onResizeCanvas(width, height, anchorX, anchorY);
              }
              onClose();
            }}
          >
            Aplicar Cambio
          </button>
        </div>
      </div>
    </div>
  );
};

interface ExportStudioModalProps {
  project: SpriteProject;
  currentFrameIndex: number;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const ExportStudioModal: React.FC<ExportStudioModalProps> = ({
  project,
  currentFrameIndex,
  onClose,
  onNotify
}) => {
  const [tab, setTab] = useState<'spritesheet' | 'gif' | 'png'>('spritesheet');
  const [layout, setLayout] = useState<SpritesheetLayout>('horizontal');
  const [columns, setColumns] = useState(Math.min(6, project.frames.length));
  const [scale, setScale] = useState(2);
  const [padding, setPadding] = useState(0);
  const [innerSpacing, setInnerSpacing] = useState(0);
  const [tagId, setTagId] = useState<string>('all');
  const [onlyVisibleLayers, setOnlyVisibleLayers] = useState(true);
  const [includeJsonAtlas, setIncludeJsonAtlas] = useState(true);
  const [gifLoop, setGifLoop] = useState(true);
  const [pngFrameIdx, setPngFrameIdx] = useState(currentFrameIndex);
  const [pngLayerId, setPngLayerId] = useState<string>('all');

  const [previewPngB64, setPreviewPngB64] = useState<string>('');
  const [sheetSize, setSheetSize] = useState<{ w: number; h: number }>({
    w: project.width,
    h: project.height
  });
  const [atlasPreview, setAtlasPreview] = useState<string>('');

  useEffect(() => {
    if (tab !== 'spritesheet') return;
    const opts: SpritesheetExportOptions = {
      layout,
      columns,
      scale,
      padding,
      innerSpacing,
      tagId,
      onlyVisibleLayers,
      includeJsonAtlas
    };
    api.previewSpritesheet(project, opts).then((res) => {
      setPreviewPngB64(res.pngBase64);
      setSheetSize({ w: res.sheetWidth, h: res.sheetHeight });
      setAtlasPreview(res.atlasJson);
    });
  }, [tab, project, layout, columns, scale, padding, innerSpacing, tagId, onlyVisibleLayers, includeJsonAtlas]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Centro de Exportación · PNG, GIF89a Animado y Spritesheet + Atlas JSON</h3>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="segmented-group" style={{ marginBottom: '14px' }}>
            <button
              type="button"
              className={tab === 'spritesheet' ? 'active' : ''}
              onClick={() => setTab('spritesheet')}
            >
              Spritesheet + Atlas JSON
            </button>
            <button
              type="button"
              className={tab === 'gif' ? 'active' : ''}
              onClick={() => setTab('gif')}
            >
              GIF89a Animado (LZW Propio)
            </button>
            <button
              type="button"
              className={tab === 'png' ? 'active' : ''}
              onClick={() => setTab('png')}
            >
              Fotograma PNG Individual
            </button>
          </div>

          {tab === 'spritesheet' && (
            <div className="export-split">
              <div className="export-controls">
                <div className="form-row">
                  <label>Disposición de Fotogramas</label>
                  <select
                    value={layout}
                    onChange={(e) => setLayout(e.target.value as SpritesheetLayout)}
                  >
                    <option value="horizontal">Tira Horizontal</option>
                    <option value="vertical">Tira Vertical</option>
                    <option value="grid">Cuadrícula por Columnas</option>
                    <option value="byTag">Una Fila por Etiqueta de Animación</option>
                  </select>
                </div>

                {layout === 'grid' && (
                  <div className="form-row">
                    <label>Columnas</label>
                    <input
                      type="number"
                      min={1}
                      max={32}
                      value={columns}
                      onChange={(e) => setColumns(Math.max(1, Number(e.target.value) || 1))}
                    />
                  </div>
                )}

                <div className="form-grid-2">
                  <div className="form-row">
                    <label>Escala Entera</label>
                    <select value={scale} onChange={(e) => setScale(Number(e.target.value))}>
                      {[1, 2, 4, 8, 16].map((s) => (
                        <option key={s} value={s}>
                          {s}x ({project.width * s}×{project.height * s} px c/u)
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-row">
                    <label>Tramo / Etiqueta</label>
                    <select value={tagId} onChange={(e) => setTagId(e.target.value)}>
                      <option value="all">Todos los fotogramas ({project.frames.length})</option>
                      {project.tags.map((t) => (
                        <option key={t.id} value={t.id}>
                          Etiqueta: {t.name} ({t.fromFrame + 1}..{t.toFrame + 1})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-row">
                    <label>Borde Exterior (px)</label>
                    <input
                      type="number"
                      min={0}
                      max={64}
                      value={padding}
                      onChange={(e) => setPadding(Math.max(0, Number(e.target.value) || 0))}
                    />
                  </div>
                  <div className="form-row">
                    <label>Separación Interna (px)</label>
                    <input
                      type="number"
                      min={0}
                      max={64}
                      value={innerSpacing}
                      onChange={(e) => setInnerSpacing(Math.max(0, Number(e.target.value) || 0))}
                    />
                  </div>
                </div>

                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={onlyVisibleLayers}
                    onChange={(e) => setOnlyVisibleLayers(e.target.checked)}
                  />
                  Exportar únicamente capas visibles
                </label>

                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={includeJsonAtlas}
                    onChange={(e) => setIncludeJsonAtlas(e.target.checked)}
                  />
                  Generar archivo `.json` de metadatos (Frames, Tags, Capas y Slices/Hitboxes)
                </label>
              </div>

              <div className="export-preview-pane">
                <div className="preview-meta">
                  <span>Spritesheet resultante: <strong>{sheetSize.w} × {sheetSize.h} px</strong></span>
                </div>
                <div className="sheet-preview-box">
                  {previewPngB64 ? (
                    <img
                      src={`data:image/png;base64,${previewPngB64}`}
                      alt="Vista previa Spritesheet"
                      className="pixelated-img"
                    />
                  ) : (
                    <span>Generando vista previa...</span>
                  )}
                </div>
                {includeJsonAtlas && (
                  <pre className="atlas-code-box">{atlasPreview.slice(0, 900)}</pre>
                )}
              </div>
            </div>
          )}

          {tab === 'gif' && (
            <div className="form-stack">
              <div className="form-grid-2">
                <div className="form-row">
                  <label>Escala del GIF Animado</label>
                  <select value={scale} onChange={(e) => setScale(Number(e.target.value))}>
                    {[1, 2, 4, 8, 16].map((s) => (
                      <option key={s} value={s}>
                        {s}x ({project.width * s}×{project.height * s} px)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-row">
                  <label>Etiqueta de Animación a Exportar</label>
                  <select value={tagId} onChange={(e) => setTagId(e.target.value)}>
                    <option value="all">Secuencia completa ({project.frames.length} fotogramas)</option>
                    {project.tags.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} (Fotogramas {t.fromFrame + 1} a {t.toFrame + 1} · {t.direction})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <label className="checkbox-line">
                <input
                  type="checkbox"
                  checked={gifLoop}
                  onChange={(e) => setGifLoop(e.target.checked)}
                />
                Bucle infinito (Extensión Netscape 2.0 GIF89a)
              </label>
              <label className="checkbox-line">
                <input
                  type="checkbox"
                  checked={onlyVisibleLayers}
                  onChange={(e) => setOnlyVisibleLayers(e.target.checked)}
                />
                Incluir solo capas visibles
              </label>
            </div>
          )}

          {tab === 'png' && (
            <div className="form-stack">
              <div className="form-grid-2">
                <div className="form-row">
                  <label>Escala del PNG</label>
                  <select value={scale} onChange={(e) => setScale(Number(e.target.value))}>
                    {[1, 2, 4, 8, 16].map((s) => (
                      <option key={s} value={s}>
                        {s}x ({project.width * s}×{project.height * s} px)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-row">
                  <label>Fotograma a Exportar</label>
                  <select
                    value={pngFrameIdx}
                    onChange={(e) => setPngFrameIdx(Number(e.target.value))}
                  >
                    {project.frames.map((f, idx) => (
                      <option key={f.id} value={idx}>
                        Fotograma #{idx + 1} ({f.durationMs} ms)
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="form-row">
                <label>Capas a Incluir</label>
                <select value={pngLayerId} onChange={(e) => setPngLayerId(e.target.value)}>
                  <option value="all">Todas las capas visibles combinadas</option>
                  {project.layers.map((l) => (
                    <option key={l.id} value={l.id}>
                      Solo capa: {l.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>Cerrar</button>
          {tab === 'spritesheet' && (
            <button
              className="btn-primary"
              onClick={async () => {
                const res = await api.exportSpritesheetDialog(project, {
                  layout,
                  columns,
                  scale,
                  padding,
                  innerSpacing,
                  tagId,
                  onlyVisibleLayers,
                  includeJsonAtlas
                });
                if (res.exported) {
                  onNotify(`Spritesheet exportado en: ${res.path}`);
                  onClose();
                }
              }}
            >
              Guardar Spritesheet {includeJsonAtlas ? '+ JSON' : 'PNG'}
            </button>
          )}
          {tab === 'gif' && (
            <button
              className="btn-primary"
              onClick={async () => {
                const res = await api.exportGifDialog(project, {
                  scale,
                  loop: gifLoop,
                  tagId,
                  onlyVisibleLayers
                });
                if (res.exported) {
                  onNotify(`GIF89a animado exportado en: ${res.path}`);
                  onClose();
                }
              }}
            >
              Exportar GIF89a Animado
            </button>
          )}
          {tab === 'png' && (
            <button
              className="btn-primary"
              onClick={async () => {
                const res = await api.exportPngDialog(project, {
                  scale,
                  frameIndex: pngFrameIdx,
                  onlyVisibleLayers,
                  layerId: pngLayerId
                });
                if (res.exported) {
                  onNotify(`Imagen PNG exportada en: ${res.path}`);
                  onClose();
                }
              }}
            >
              Exportar Fotograma PNG
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface FxStudioModalProps {
  primaryColor: string;
  onClose: () => void;
  onApplyOutline: (color: string, corners: boolean, allFrames: boolean) => void;
  onApplyDropShadow: (ox: number, oy: number, color: string, opacity: number, allFrames: boolean) => void;
  onApplyHsb: (h: number, s: number, b: number, allFrames: boolean) => void;
  onApplyInvert: (allFrames: boolean) => void;
  onApplyGrayscale: (allFrames: boolean) => void;
}

export const FxStudioModal: React.FC<FxStudioModalProps> = ({
  primaryColor,
  onClose,
  onApplyOutline,
  onApplyDropShadow,
  onApplyHsb,
  onApplyInvert,
  onApplyGrayscale
}) => {
  const [outlineColor, setOutlineColor] = useState(primaryColor || '#0B0D13');
  const [outlineCorners, setOutlineCorners] = useState(false);
  const [shadowX, setShadowX] = useState(1);
  const [shadowY, setShadowY] = useState(1);
  const [shadowColor, setShadowColor] = useState('#0B0D13');
  const [shadowOpacity, setShadowOpacity] = useState(180);
  const [hueShift, setHueShift] = useState(0);
  const [satDelta, setSatDelta] = useState(0);
  const [valDelta, setValDelta] = useState(0);
  const [allFrames, setAllFrames] = useState(false);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Laboratorio de Efectos Pixel Art (FX)</h3>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <label className="checkbox-line" style={{ marginBottom: '12px' }}>
            <input
              type="checkbox"
              checked={allFrames}
              onChange={(e) => setAllFrames(e.target.checked)}
            />
            Aplicar a todos los fotogramas de la capa activa (en lugar de solo la celda actual)
          </label>

          <div className="fx-section">
            <h4>1. Contorno Automático de 1 Píxel (Outline)</h4>
            <div className="form-grid-2">
              <div className="form-row">
                <label>Color de Contorno</label>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input
                    type="color"
                    value={outlineColor.slice(0, 7)}
                    onChange={(e) => setOutlineColor(e.target.value)}
                  />
                  <input
                    type="text"
                    value={outlineColor}
                    onChange={(e) => setOutlineColor(e.target.value)}
                  />
                </div>
              </div>
              <div className="form-row" style={{ justifyContent: 'flex-end' }}>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={outlineCorners}
                    onChange={(e) => setOutlineCorners(e.target.checked)}
                  />
                  Incluir esquinas diagonales (8 vecinos)
                </label>
                <button
                  className="btn-primary"
                  onClick={() => {
                    onApplyOutline(outlineColor, outlineCorners, allFrames);
                    onClose();
                  }}
                >
                  Generar Contorno 1px
                </button>
              </div>
            </div>
          </div>

          <div className="fx-section">
            <h4>2. Sombra Paralela Pixelada (Drop Shadow)</h4>
            <div className="form-grid-2">
              <div className="form-row">
                <label>Desplazamiento X / Y (px)</label>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <input
                    type="number"
                    min={-16}
                    max={16}
                    value={shadowX}
                    onChange={(e) => setShadowX(Number(e.target.value) || 0)}
                  />
                  <input
                    type="number"
                    min={-16}
                    max={16}
                    value={shadowY}
                    onChange={(e) => setShadowY(Number(e.target.value) || 0)}
                  />
                </div>
              </div>
              <div className="form-row">
                <label>Color y Opacidad ({Math.round((shadowOpacity / 255) * 100)}%)</label>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <input
                    type="color"
                    value={shadowColor}
                    onChange={(e) => setShadowColor(e.target.value)}
                  />
                  <input
                    type="range"
                    min={20}
                    max={255}
                    value={shadowOpacity}
                    onChange={(e) => setShadowOpacity(Number(e.target.value))}
                  />
                  <button
                    className="btn-primary"
                    onClick={() => {
                      onApplyDropShadow(shadowX, shadowY, shadowColor, shadowOpacity, allFrames);
                      onClose();
                    }}
                  >
                    Aplicar Sombra
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="fx-section">
            <h4>3. Ajuste de Matiz, Saturación y Brillo (HSB)</h4>
            <div className="form-row">
              <label>Desplazamiento de Matiz (Hue): {hueShift}°</label>
              <input
                type="range"
                min={-180}
                max={180}
                value={hueShift}
                onChange={(e) => setHueShift(Number(e.target.value))}
              />
            </div>
            <div className="form-grid-2">
              <div className="form-row">
                <label>Saturación: {satDelta > 0 ? `+${satDelta}` : satDelta}%</label>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  value={satDelta}
                  onChange={(e) => setSatDelta(Number(e.target.value))}
                />
              </div>
              <div className="form-row">
                <label>Brillo / Valor: {valDelta > 0 ? `+${valDelta}` : valDelta}%</label>
                <input
                  type="range"
                  min={-100}
                  max={100}
                  value={valDelta}
                  onChange={(e) => setValDelta(Number(e.target.value))}
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
              <button
                className="btn-primary"
                onClick={() => {
                  onApplyHsb(hueShift, satDelta, valDelta, allFrames);
                  onClose();
                }}
              >
                Aplicar Ajuste HSB
              </button>
              <button
                className="btn-secondary"
                onClick={() => {
                  onApplyInvert(allFrames);
                  onClose();
                }}
              >
                Invertir Colores
              </button>
              <button
                className="btn-secondary"
                onClick={() => {
                  onApplyGrayscale(allFrames);
                  onClose();
                }}
              >
                Escala de Grises
              </button>
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>Cerrar</button>
        </div>
      </div>
    </div>
  );
};

interface PreferencesModalProps {
  preferences: WorkspacePreferences;
  project: SpriteProject;
  dataDirectory: string;
  version: string;
  onUpdatePreferences: (prefs: WorkspacePreferences) => void;
  onUpdateGridChecker: (checkerSize: number, colorA: string, colorB: string) => void;
  onClose: () => void;
}

export const PreferencesModal: React.FC<PreferencesModalProps> = ({
  preferences,
  project,
  dataDirectory,
  version,
  onUpdatePreferences,
  onUpdateGridChecker,
  onClose
}) => {
  const [updateStatus, setUpdateStatus] = useState<UpdateStatus>({
    checking: false,
    available: false,
    currentVersion: version,
    latestVersion: version
  });

  const handleCheckUpdates = async () => {
    setUpdateStatus((prev) => ({ ...prev, checking: true }));
    const res = await api.checkUpdates();
    setUpdateStatus(res);
  };

  const accentPresets = [
    { label: 'Ámbar Solar', hex: '#F59E0B' },
    { label: 'Cian Eléctrico', hex: '#38BDF8' },
    { label: 'Verde Jade', hex: '#10B981' },
    { label: 'Coral Intenso', hex: '#F43F5E' },
    { label: 'Violeta Indie', hex: '#A855F7' },
    { label: 'Rosa Neón', hex: '#EC4899' }
  ];

  const checkerPresets = [
    { label: 'Oscuro Studio', a: '#1E222D', b: '#151821' },
    { label: 'Grafito Neutro', a: '#2A2A2A', b: '#1F1F1F' },
    { label: 'Clásico Claro', a: '#CCCCCC', b: '#999999' },
    { label: 'Cobalto Suave', a: '#19253D', b: '#101829' }
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Personalización del Estudio, Lienzo y Actualizador · Tesela v{version}</h3>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="form-grid-2">
            <div className="fx-section">
              <h4>1. Tema Visual y Color de Acento</h4>
              <div className="form-row">
                <label>Tema General del Estudio (7 Estilos)</label>
                <select
                  value={preferences.theme}
                  onChange={(e) =>
                    onUpdatePreferences({
                      ...preferences,
                      theme: e.target.value as WorkspacePreferences['theme']
                    })
                  }
                >
                  <option value="obsidian">Obsidiana Studio (Oscuro Cálido)</option>
                  <option value="graphite">Grafito Técnico (Gris Neutro)</option>
                  <option value="midnight">Medianoche Cobalto (Azul Profundo)</option>
                  <option value="jade-forest">Bosque Jade (Esmeralda Nocturno)</option>
                  <option value="nebula-violet">Nebulosa Violeta (Indie Synth)</option>
                  <option value="daylight-ivory">Marfil Claro (Modo Día Luminoso)</option>
                  <option value="amber-crt">Ámbar Retro CRT</option>
                </select>
              </div>

              <div className="form-row" style={{ marginTop: '10px' }}>
                <label>Color de Acento Personalizado</label>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                  {accentPresets.map((ac) => (
                    <button
                      key={ac.hex}
                      type="button"
                      className={`accent-swatch-btn ${
                        (preferences.accentColor || '#F59E0B').toUpperCase() === ac.hex ? 'active' : ''
                      }`}
                      style={{ backgroundColor: ac.hex }}
                      onClick={() =>
                        onUpdatePreferences({
                          ...preferences,
                          accentColor: ac.hex
                        })
                      }
                      title={ac.label}
                    />
                  ))}
                  <input
                    type="color"
                    value={preferences.accentColor || '#F59E0B'}
                    onChange={(e) =>
                      onUpdatePreferences({
                        ...preferences,
                        accentColor: e.target.value.toUpperCase()
                      })
                    }
                    title="Elegir cualquier color de acento personalizado"
                  />
                </div>
              </div>

              <div className="form-row" style={{ marginTop: '10px' }}>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={Boolean(preferences.customThemeColors?.enabled)}
                    onChange={(e) =>
                      onUpdatePreferences({
                        ...preferences,
                        customThemeColors: {
                          enabled: e.target.checked,
                          accent: preferences.customThemeColors?.accent || preferences.accentColor || '#F59E0B',
                          accentSecondary: preferences.customThemeColors?.accentSecondary || '#38BDF8',
                          bgPanel: preferences.customThemeColors?.bgPanel || '#131722',
                          bgCanvas: preferences.customThemeColors?.bgCanvas || '#0E1017',
                          textMain: preferences.customThemeColors?.textMain || '#EDF2FF'
                        }
                      })
                    }
                  />
                  <strong>Paleta de Colores de Interfaz 100% Personalizada</strong>
                </label>

                {preferences.customThemeColors?.enabled && (
                  <div className="custom-ui-colors-grid">
                    <div>
                      <small>Fondo Paneles</small>
                      <input
                        type="color"
                        value={preferences.customThemeColors.bgPanel}
                        onChange={(e) =>
                          onUpdatePreferences({
                            ...preferences,
                            customThemeColors: {
                              ...preferences.customThemeColors!,
                              bgPanel: e.target.value
                            }
                          })
                        }
                      />
                    </div>
                    <div>
                      <small>Fondo Lienzo</small>
                      <input
                        type="color"
                        value={preferences.customThemeColors.bgCanvas}
                        onChange={(e) =>
                          onUpdatePreferences({
                            ...preferences,
                            customThemeColors: {
                              ...preferences.customThemeColors!,
                              bgCanvas: e.target.value
                            }
                          })
                        }
                      />
                    </div>
                    <div>
                      <small>Acento 2°</small>
                      <input
                        type="color"
                        value={preferences.customThemeColors.accentSecondary}
                        onChange={(e) =>
                          onUpdatePreferences({
                            ...preferences,
                            customThemeColors: {
                              ...preferences.customThemeColors!,
                              accentSecondary: e.target.value
                            }
                          })
                        }
                      />
                    </div>
                    <div>
                      <small>Texto</small>
                      <input
                        type="color"
                        value={preferences.customThemeColors.textMain}
                        onChange={(e) =>
                          onUpdatePreferences({
                            ...preferences,
                            customThemeColors: {
                              ...preferences.customThemeColors!,
                              textMain: e.target.value
                            }
                          })
                        }
                      />
                    </div>
                  </div>
                )}
              </div>

              <h4 style={{ marginTop: '14px' }}>2. Comodidad e Interfaz Amigable</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={preferences.showToolLabels !== false}
                    onChange={(e) =>
                      onUpdatePreferences({
                        ...preferences,
                        showToolLabels: e.target.checked
                      })
                    }
                  />
                  Mostrar nombre de cada herramienta junto a su icono
                </label>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={preferences.showContextualTips !== false}
                    onChange={(e) =>
                      onUpdatePreferences({
                        ...preferences,
                        showContextualTips: e.target.checked
                      })
                    }
                  />
                  Mostrar barra de ayuda rápida para la herramienta seleccionada
                </label>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={Boolean(preferences.showCrosshair)}
                    onChange={(e) =>
                      onUpdatePreferences({
                        ...preferences,
                        showCrosshair: e.target.checked
                      })
                    }
                  />
                  Mostrar cruz guía de precisión (Crosshair) sobre el lienzo
                </label>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={preferences.pixelPerfectDefault}
                    onChange={(e) =>
                      onUpdatePreferences({
                        ...preferences,
                        pixelPerfectDefault: e.target.checked
                      })
                    }
                  />
                  Activar trazo Pixel-Perfect por defecto
                </label>
              </div>
            </div>

            <div className="fx-section">
              <h4>3. Personalización del Lienzo (Fondo Transparente)</h4>
              <div className="form-row">
                <label>Estilo del Tablero de Ajedrez</label>
                <div className="preset-grid" style={{ gridTemplateColumns: '1fr 1fr' }}>
                  {checkerPresets.map((cp) => (
                    <button
                      key={cp.label}
                      type="button"
                      className="preset-chip"
                      onClick={() =>
                        onUpdateGridChecker(project.grid.checkerSize || 4, cp.a, cp.b)
                      }
                    >
                      {cp.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-grid-2" style={{ marginTop: '8px' }}>
                <div className="form-row">
                  <label>Tamaño de Cuadro (px)</label>
                  <select
                    value={project.grid.checkerSize || 4}
                    onChange={(e) =>
                      onUpdateGridChecker(
                        Number(e.target.value),
                        project.grid.checkerColorA,
                        project.grid.checkerColorB
                      )
                    }
                  >
                    <option value={1}>1×1 px</option>
                    <option value={2}>2×2 px</option>
                    <option value={4}>4×4 px (Estándar)</option>
                    <option value={8}>8×8 px</option>
                    <option value={16}>16×16 px</option>
                  </select>
                </div>
                <div className="form-row">
                  <label>Colores A / B del Tablero</label>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <input
                      type="color"
                      value={project.grid.checkerColorA || '#1E222D'}
                      onChange={(e) =>
                        onUpdateGridChecker(
                          project.grid.checkerSize || 4,
                          e.target.value,
                          project.grid.checkerColorB
                        )
                      }
                    />
                    <input
                      type="color"
                      value={project.grid.checkerColorB || '#151821'}
                      onChange={(e) =>
                        onUpdateGridChecker(
                          project.grid.checkerSize || 4,
                          project.grid.checkerColorA,
                          e.target.value
                        )
                      }
                    />
                  </div>
                </div>
              </div>

              <h4 style={{ marginTop: '14px' }}>4. Almacenamiento Local y Actualizador GitHub</h4>
              <div className="form-row">
                <label>Carpeta de Datos Locales y Autosave</label>
                <div className="code-badge">{dataDirectory}</div>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ marginTop: '6px' }}
                  onClick={() => api.openDataFolder()}
                >
                  Abrir Carpeta de Datos Locales
                </button>
              </div>

              <div className="form-row" style={{ marginTop: '12px' }}>
                <label>Actualizador Conectado a GitHub Releases</label>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={updateStatus.checking}
                    onClick={handleCheckUpdates}
                  >
                    {updateStatus.checking ? 'Consultando GitHub...' : 'Buscar Actualizaciones'}
                  </button>
                  {updateStatus.available && updateStatus.downloadUrl && (
                    <button
                      type="button"
                      className="btn-accent"
                      onClick={() => api.installUpdate(updateStatus.downloadUrl!)}
                    >
                      Descargar e Instalar v{updateStatus.latestVersion}
                    </button>
                  )}
                </div>
                {updateStatus.notes && (
                  <small style={{ color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                    {updateStatus.notes}
                  </small>
                )}
              </div>
            </div>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn-primary" onClick={onClose}>Guardar y Cerrar</button>
        </div>
      </div>
    </div>
  );
};
