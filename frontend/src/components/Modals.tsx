import React, { useEffect, useState } from 'react';
import { api } from '../api';
import {
  EditorVisibilityConfig,
  HubVisibleSections,
  PalettePreset,
  SavedUserTheme,
  SpriteProject,
  SpritesheetExportOptions,
  SpritesheetLayout,
  UiBackdropPattern,
  UiBorderDecoration,
  UpdateStatus,
  WorkspacePreferences
} from '../types';
import {
  ALL_CANVAS_SIZE_PRESETS,
  CanvasSizePreset,
  DEFAULT_EDITOR_VISIBILITY
} from './StudioHubView';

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
  const [name, setName] = useState('Nuevo Sprite o Pixel Art');
  const [width, setWidth] = useState(32);
  const [height, setHeight] = useState(32);
  const [sizeCategory, setSizeCategory] = useState<'all' | CanvasSizePreset['category']>('all');
  const [paletteId, setPaletteId] = useState(palettes[0]?.id || 'tesela-32');
  const [bgType, setBgType] = useState<'transparent' | 'solid'>('transparent');
  const [bgColor, setBgColor] = useState('#181C26');
  const [template, setTemplate] = useState<'blank' | 'guardian'>('blank');

  const filteredPresets =
    sizeCategory === 'all'
      ? ALL_CANVAS_SIZE_PRESETS
      : ALL_CANVAS_SIZE_PRESETS.filter((p) => p.category === sizeCategory);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Crear Nuevo Sprite o Ilustración Pixel Art</h3>
          <button className="btn-icon" onClick={onClose} title="Cerrar">✕</button>
        </div>
        <div className="modal-body">
          <div className="form-grid-2">
            <div className="form-row">
              <label>Nombre del Trabajo</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Caballero_Run o Paisaje_Cyberpunk"
              />
            </div>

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
          </div>

          {template === 'blank' && (
            <>
              <div className="form-row">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px', flexWrap: 'wrap', gap: '6px' }}>
                  <label style={{ marginBottom: 0 }}>Catálogo Completo de Tamaños de Sprites y Pixel Art ({ALL_CANVAS_SIZE_PRESETS.length} formatos)</label>
                  <div className="hub-cat-pills">
                    <button
                      type="button"
                      className={`hub-cat-pill ${sizeCategory === 'all' ? 'active' : ''}`}
                      onClick={() => setSizeCategory('all')}
                    >
                      Todos
                    </button>
                    <button
                      type="button"
                      className={`hub-cat-pill ${sizeCategory === 'micro' ? 'active' : ''}`}
                      onClick={() => setSizeCategory('micro')}
                    >
                      Micro / Iconos
                    </button>
                    <button
                      type="button"
                      className={`hub-cat-pill ${sizeCategory === 'sprite' ? 'active' : ''}`}
                      onClick={() => setSizeCategory('sprite')}
                    >
                      Sprites Personajes
                    </button>
                    <button
                      type="button"
                      className={`hub-cat-pill ${sizeCategory === 'tile' ? 'active' : ''}`}
                      onClick={() => setSizeCategory('tile')}
                    >
                      Tiles & Isométrico
                    </button>
                    <button
                      type="button"
                      className={`hub-cat-pill ${sizeCategory === 'pixelart' ? 'active' : ''}`}
                      onClick={() => setSizeCategory('pixelart')}
                    >
                      Escenas & Pixel Art HD
                    </button>
                  </div>
                </div>

                <div className="preset-grid preset-grid-scroll">
                  {filteredPresets.map((p) => (
                    <button
                      key={`${p.label}-${p.w}x${p.h}`}
                      type="button"
                      className={`preset-chip ${width === p.w && height === p.h ? 'active' : ''}`}
                      onClick={() => {
                        setWidth(p.w);
                        setHeight(p.h);
                      }}
                    >
                      <strong>{p.label}</strong> · {p.subtitle}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-grid-2" style={{ alignItems: 'flex-end' }}>
                <div className="form-row">
                  <label>Ancho Personalizado (1 – 1024 px)</label>
                  <input
                    type="number"
                    min={1}
                    max={1024}
                    value={width}
                    onChange={(e) => setWidth(Math.max(1, Math.min(1024, Number(e.target.value) || 1)))}
                  />
                </div>
                <div className="form-row">
                  <label>Alto Personalizado (1 – 1024 px)</label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="number"
                      min={1}
                      max={1024}
                      value={height}
                      style={{ flex: 1 }}
                      onChange={(e) => setHeight(Math.max(1, Math.min(1024, Number(e.target.value) || 1)))}
                    />
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        setWidth(height);
                        setHeight(width);
                      }}
                      title="Intercambiar orientación Horizontal ↔ Vertical"
                    >
                      ⇄ {width}×{height}
                    </button>
                  </div>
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
            Crear Lienzo ({width}×{height} px)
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
  secondaryColor?: string;
  onClose: () => void;
  onApplyOutline: (color: string, corners: boolean, allFrames: boolean) => void;
  onApplyDropShadow: (ox: number, oy: number, color: string, opacity: number, allFrames: boolean) => void;
  onApplyHsb: (h: number, s: number, b: number, allFrames: boolean) => void;
  onApplyInvert: (allFrames: boolean) => void;
  onApplyGrayscale: (allFrames: boolean) => void;
  onApplyPosterize?: (levels: number, allFrames: boolean) => void;
  onApplyBrightnessContrast?: (brightness: number, contrast: number, allFrames: boolean) => void;
  onApplyReplaceColor?: (fromHex: string, toHex: string, tolerance: number, allFrames: boolean) => void;
  onApplyQuantizePalette?: (allFrames: boolean) => void;
  onApplyPixelNoise?: (strength: number, monochrome: boolean, allFrames: boolean) => void;
}

export const FxStudioModal: React.FC<FxStudioModalProps> = ({
  primaryColor,
  secondaryColor = '#38BDF8',
  onClose,
  onApplyOutline,
  onApplyDropShadow,
  onApplyHsb,
  onApplyInvert,
  onApplyGrayscale,
  onApplyPosterize,
  onApplyBrightnessContrast,
  onApplyReplaceColor,
  onApplyQuantizePalette,
  onApplyPixelNoise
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
  const [posterLevels, setPosterLevels] = useState(4);
  const [brightDelta, setBrightDelta] = useState(0);
  const [contrastDelta, setContrastDelta] = useState(15);
  const [repFromHex, setRepFromHex] = useState(primaryColor || '#F05B4F');
  const [repToHex, setRepToHex] = useState(secondaryColor || '#38BDF8');
  const [repTolerance, setRepTolerance] = useState(12);
  const [noiseStrength, setNoiseStrength] = useState(16);
  const [noiseMono, setNoiseMono] = useState(true);
  const [allFrames, setAllFrames] = useState(false);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Laboratorio de Efectos y Filtros Pixel Art (FX v0.2.0)</h3>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <label className="checkbox-line" style={{ marginBottom: '8px' }}>
            <input
              type="checkbox"
              checked={allFrames}
              onChange={(e) => setAllFrames(e.target.checked)}
            />
            <strong>Aplicar a todos los fotogramas de la capa activa</strong> (en lugar de solo la celda actual)
          </label>

          <div className="form-grid-2">
            <div className="fx-section">
              <h4>1. Contorno Automático de 1 Píxel (Outline)</h4>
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
              <div className="form-row" style={{ marginTop: '8px' }}>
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
                  style={{ marginTop: '6px' }}
                  onClick={() => {
                    onApplyOutline(outlineColor, outlineCorners, allFrames);
                    onClose();
                  }}
                >
                  Generar Contorno 1px
                </button>
              </div>
            </div>

            <div className="fx-section">
              <h4>2. Sombra Paralela Pixelada (Drop Shadow)</h4>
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
              <div className="form-row" style={{ marginTop: '8px' }}>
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

          <div className="form-grid-2">
            <div className="fx-section">
              <h4>3. Ajuste de Matiz, Saturación y Brillo (HSB)</h4>
              <div className="form-row">
                <label>Matiz (Hue): {hueShift}°</label>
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
                  <label>Valor: {valDelta > 0 ? `+${valDelta}` : valDelta}%</label>
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    value={valDelta}
                    onChange={(e) => setValDelta(Number(e.target.value))}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '6px', marginTop: '8px', flexWrap: 'wrap' }}>
                <button
                  className="btn-primary"
                  onClick={() => {
                    onApplyHsb(hueShift, satDelta, valDelta, allFrames);
                    onClose();
                  }}
                >
                  Aplicar HSB
                </button>
                <button
                  className="btn-secondary"
                  onClick={() => {
                    onApplyInvert(allFrames);
                    onClose();
                  }}
                >
                  Invertir
                </button>
                <button
                  className="btn-secondary"
                  onClick={() => {
                    onApplyGrayscale(allFrames);
                    onClose();
                  }}
                >
                  Escala Grises
                </button>
              </div>
            </div>

            <div className="fx-section">
              <h4>4. Contraste, Posterización Retro y Grano Pixelado</h4>
              <div className="form-grid-2">
                <div className="form-row">
                  <label>Brillo ({brightDelta}%)</label>
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    value={brightDelta}
                    onChange={(e) => setBrightDelta(Number(e.target.value))}
                  />
                </div>
                <div className="form-row">
                  <label>Contraste ({contrastDelta}%)</label>
                  <input
                    type="range"
                    min={-100}
                    max={100}
                    value={contrastDelta}
                    onChange={(e) => setContrastDelta(Number(e.target.value))}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', gap: '6px', marginTop: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                {onApplyBrightnessContrast && (
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      onApplyBrightnessContrast(brightDelta, contrastDelta, allFrames);
                      onClose();
                    }}
                  >
                    Aplicar Brillo/Contraste
                  </button>
                )}
                {onApplyPosterize && (
                  <>
                    <select
                      value={posterLevels}
                      onChange={(e) => setPosterLevels(Number(e.target.value))}
                      style={{ width: '92px' }}
                    >
                      <option value={2}>2 Niveles</option>
                      <option value={3}>3 Niveles</option>
                      <option value={4}>4 Niveles</option>
                      <option value={6}>6 Niveles</option>
                      <option value={8}>8 Niveles</option>
                    </select>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        onApplyPosterize(posterLevels, allFrames);
                        onClose();
                      }}
                    >
                      Posterizar
                    </button>
                  </>
                )}
              </div>

              {onApplyPixelNoise && (
                <div style={{ display: 'flex', gap: '8px', marginTop: '8px', alignItems: 'center' }}>
                  <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                    Textura/Grano ({noiseStrength}):
                  </span>
                  <input
                    type="range"
                    min={4}
                    max={60}
                    value={noiseStrength}
                    onChange={(e) => setNoiseStrength(Number(e.target.value))}
                    style={{ flex: 1 }}
                  />
                  <label className="checkbox-line" style={{ fontSize: '11px' }}>
                    <input
                      type="checkbox"
                      checked={noiseMono}
                      onChange={(e) => setNoiseMono(e.target.checked)}
                    />
                    Mono
                  </label>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => {
                      onApplyPixelNoise(noiseStrength, noiseMono, allFrames);
                      onClose();
                    }}
                  >
                    Añadir Grano
                  </button>
                </div>
              )}
            </div>
          </div>

          {(onApplyReplaceColor || onApplyQuantizePalette) && (
            <div className="fx-section">
              <h4>5. Reemplazo Global de Color y Adaptación a Paleta</h4>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                {onApplyReplaceColor && (
                  <>
                    <span style={{ fontSize: '11.5px' }}>Cambiar color:</span>
                    <input
                      type="color"
                      value={repFromHex}
                      onChange={(e) => setRepFromHex(e.target.value)}
                    />
                    <span>➔</span>
                    <input
                      type="color"
                      value={repToHex}
                      onChange={(e) => setRepToHex(e.target.value)}
                    />
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>
                      Tolerancia ({repTolerance}):
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={90}
                      value={repTolerance}
                      onChange={(e) => setRepTolerance(Number(e.target.value))}
                      style={{ width: '90px' }}
                    />
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => {
                        onApplyReplaceColor(repFromHex, repToHex, repTolerance, allFrames);
                        onClose();
                      }}
                    >
                      Reemplazar Color
                    </button>
                  </>
                )}

                {onApplyQuantizePalette && (
                  <button
                    type="button"
                    className="btn-accent"
                    style={{ marginLeft: 'auto' }}
                    onClick={() => {
                      onApplyQuantizePalette(allFrames);
                      onClose();
                    }}
                  >
                    🎨 Ajustar Todos los Píxeles a la Paleta Actual
                  </button>
                )}
              </div>
            </div>
          )}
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
  const [newThemeName, setNewThemeName] = useState('Mi Tema Personal');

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
    { label: 'Rosa Neón', hex: '#EC4899' },
    { label: 'Oro Real', hex: '#EAB308' },
    { label: 'Lima Cibernético', hex: '#84CC16' },
    { label: 'Turquesa Abisal', hex: '#06B6D4' },
    { label: 'Naranja Magma', hex: '#F97316' }
  ];

  const checkerPresets = [
    { label: 'Oscuro Studio', a: '#1E222D', b: '#151821' },
    { label: 'Grafito Neutro', a: '#2A2A2A', b: '#1F1F1F' },
    { label: 'Clásico Claro', a: '#CCCCCC', b: '#999999' },
    { label: 'Cobalto Suave', a: '#19253D', b: '#101829' },
    { label: 'Jade Profundo', a: '#112520', b: '#0B1714' },
    { label: 'Vino Nocturno', a: '#2A141D', b: '#1C0D13' }
  ];

  const currentCustomColors = {
    enabled: Boolean(preferences.customThemeColors?.enabled),
    accent: preferences.customThemeColors?.accent || preferences.accentColor || '#F59E0B',
    accentSecondary: preferences.customThemeColors?.accentSecondary || '#38BDF8',
    bgDeep: preferences.customThemeColors?.bgDeep || '#0B0D13',
    bgPanel: preferences.customThemeColors?.bgPanel || '#131722',
    bgPanelAlt: preferences.customThemeColors?.bgPanelAlt || '#191E2B',
    bgCanvas: preferences.customThemeColors?.bgCanvas || '#0E1017',
    borderStrong: preferences.customThemeColors?.borderStrong || '#36405A',
    textMain: preferences.customThemeColors?.textMain || '#EDF2FF'
  };

  const handleSaveCustomTheme = () => {
    const entry: SavedUserTheme = {
      id: `user-theme-${Date.now()}`,
      name: newThemeName.trim() || `Tema ${(preferences.savedUserThemes?.length || 0) + 1}`,
      colors: {
        ...currentCustomColors,
        enabled: true
      }
    };
    onUpdatePreferences({
      ...preferences,
      customThemeColors: entry.colors,
      savedUserThemes: [...(preferences.savedUserThemes || []), entry]
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>Opciones del Estudio, Autoguardado, Temas de Color y Actualizador · Tesela v{version}</h3>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <div className="form-grid-2">
            <div className="fx-section">
              <h4>1. Temas del Estudio y Laboratorio de Color UI</h4>
              <div className="form-row">
                <label>Tema General del Estudio (10 Estilos Integrados)</label>
                <select
                  value={preferences.theme}
                  onChange={(e) =>
                    onUpdatePreferences({
                      ...preferences,
                      theme: e.target.value as WorkspacePreferences['theme']
                    })
                  }
                >
                  <option value="obsidian">1. Obsidiana Studio (Oscuro Cálido)</option>
                  <option value="graphite">2. Grafito Técnico (Gris Neutro)</option>
                  <option value="midnight">3. Medianoche Cobalto (Azul Profundo)</option>
                  <option value="jade-forest">4. Bosque Jade (Esmeralda Nocturno)</option>
                  <option value="nebula-violet">5. Nebulosa Violeta (Indie Synth)</option>
                  <option value="crimson-moon">6. Luna Carmesí (Rojo Gótico / Rubí)</option>
                  <option value="abyssal-ocean">7. Océano Abisal (Turquesa Marino)</option>
                  <option value="espresso-warm">8. Espresso Cálido (Sepia / Café)</option>
                  <option value="daylight-ivory">9. Marfil Claro (Modo Día Luminoso)</option>
                  <option value="amber-crt">10. Ámbar Retro CRT (Fósforo Clásico)</option>
                </select>
              </div>

              <div className="form-row" style={{ marginTop: '10px' }}>
                <label>Color de Acento Rápido (10 Presets + Selector Libre)</label>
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
                          accentColor: ac.hex,
                          customThemeColors: preferences.customThemeColors
                            ? { ...preferences.customThemeColors, accent: ac.hex }
                            : undefined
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
                        accentColor: e.target.value.toUpperCase(),
                        customThemeColors: preferences.customThemeColors
                          ? { ...preferences.customThemeColors, accent: e.target.value.toUpperCase() }
                          : undefined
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
                          ...currentCustomColors,
                          enabled: e.target.checked
                        }
                      })
                    }
                  />
                  <strong>Editor Avanzado de 8 Canales de Color de la Interfaz</strong>
                </label>

                {preferences.customThemeColors?.enabled && (
                  <>
                    <div className="custom-ui-colors-grid eight-channels">
                      <div>
                        <small>Fondo Base</small>
                        <input
                          type="color"
                          value={currentCustomColors.bgDeep}
                          onChange={(e) =>
                            onUpdatePreferences({
                              ...preferences,
                              customThemeColors: {
                                ...currentCustomColors,
                                bgDeep: e.target.value
                              }
                            })
                          }
                        />
                      </div>
                      <div>
                        <small>Paneles</small>
                        <input
                          type="color"
                          value={currentCustomColors.bgPanel}
                          onChange={(e) =>
                            onUpdatePreferences({
                              ...preferences,
                              customThemeColors: {
                                ...currentCustomColors,
                                bgPanel: e.target.value
                              }
                            })
                          }
                        />
                      </div>
                      <div>
                        <small>Cabeceras</small>
                        <input
                          type="color"
                          value={currentCustomColors.bgPanelAlt}
                          onChange={(e) =>
                            onUpdatePreferences({
                              ...preferences,
                              customThemeColors: {
                                ...currentCustomColors,
                                bgPanelAlt: e.target.value
                              }
                            })
                          }
                        />
                      </div>
                      <div>
                        <small>Lienzo</small>
                        <input
                          type="color"
                          value={currentCustomColors.bgCanvas}
                          onChange={(e) =>
                            onUpdatePreferences({
                              ...preferences,
                              customThemeColors: {
                                ...currentCustomColors,
                                bgCanvas: e.target.value
                              }
                            })
                          }
                        />
                      </div>
                      <div>
                        <small>Bordes</small>
                        <input
                          type="color"
                          value={currentCustomColors.borderStrong}
                          onChange={(e) =>
                            onUpdatePreferences({
                              ...preferences,
                              customThemeColors: {
                                ...currentCustomColors,
                                borderStrong: e.target.value
                              }
                            })
                          }
                        />
                      </div>
                      <div>
                        <small>Acento 1°</small>
                        <input
                          type="color"
                          value={currentCustomColors.accent}
                          onChange={(e) =>
                            onUpdatePreferences({
                              ...preferences,
                              accentColor: e.target.value.toUpperCase(),
                              customThemeColors: {
                                ...currentCustomColors,
                                accent: e.target.value.toUpperCase()
                              }
                            })
                          }
                        />
                      </div>
                      <div>
                        <small>Acento 2°</small>
                        <input
                          type="color"
                          value={currentCustomColors.accentSecondary}
                          onChange={(e) =>
                            onUpdatePreferences({
                              ...preferences,
                              customThemeColors: {
                                ...currentCustomColors,
                                accentSecondary: e.target.value
                              }
                            })
                          }
                        />
                      </div>
                      <div>
                        <small>Texto Principal</small>
                        <input
                          type="color"
                          value={currentCustomColors.textMain}
                          onChange={(e) =>
                            onUpdatePreferences({
                              ...preferences,
                              customThemeColors: {
                                ...currentCustomColors,
                                textMain: e.target.value
                              }
                            })
                          }
                        />
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '6px', marginTop: '8px', alignItems: 'center' }}>
                      <input
                        type="text"
                        value={newThemeName}
                        onChange={(e) => setNewThemeName(e.target.value)}
                        placeholder="Nombre para guardar tu tema..."
                        style={{ flex: 1 }}
                      />
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={handleSaveCustomTheme}
                      >
                        + Guardar en Mis Temas
                      </button>
                    </div>
                  </>
                )}

                {preferences.savedUserThemes && preferences.savedUserThemes.length > 0 && (
                  <div className="saved-user-themes-strip" style={{ marginTop: '8px' }}>
                    <small style={{ display: 'block', marginBottom: '4px', color: 'var(--text-muted)' }}>
                      Mis Temas Guardados ({preferences.savedUserThemes.length}):
                    </small>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                      {preferences.savedUserThemes.map((ut) => (
                        <div key={ut.id} className="saved-theme-pill">
                          <button
                            type="button"
                            className="saved-theme-apply-btn"
                            onClick={() =>
                              onUpdatePreferences({
                                ...preferences,
                                accentColor: ut.colors.accent,
                                customThemeColors: { ...ut.colors, enabled: true }
                              })
                            }
                          >
                            <span
                              className="saved-theme-dot"
                              style={{ backgroundColor: ut.colors.accent }}
                            />
                            {ut.name}
                          </button>
                          <button
                            type="button"
                            className="saved-theme-del-btn"
                            onClick={() =>
                              onUpdatePreferences({
                                ...preferences,
                                savedUserThemes: preferences.savedUserThemes?.filter((x) => x.id !== ut.id)
                              })
                            }
                            title="Eliminar tema personalizado"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <h4 style={{ marginTop: '14px' }}>2. Guardado Automático y Comportamiento al Abrir</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={preferences.openHubOnStartup !== false}
                    onChange={(e) =>
                      onUpdatePreferences({
                        ...preferences,
                        openHubOnStartup: e.target.checked
                      })
                    }
                  />
                  <strong>Abrir siempre en el Centro de Trabajos al iniciar Tesela</strong> (muestra tus proyectos antes de entrar al editor)
                </label>

                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={preferences.autosaveEnabled !== false}
                    onChange={(e) =>
                      onUpdatePreferences({
                        ...preferences,
                        autosaveEnabled: e.target.checked
                      })
                    }
                  />
                  <strong>Guardar automáticamente mis trabajos en segundo plano</strong> (evita perder avances si olvidas guardar)
                </label>

                {preferences.autosaveEnabled !== false && (
                  <div className="form-grid-2" style={{ paddingLeft: '18px' }}>
                    <div className="form-row">
                      <label>Intervalo de Autoguardado</label>
                      <select
                        value={preferences.autosaveIntervalSec || 15}
                        onChange={(e) =>
                          onUpdatePreferences({
                            ...preferences,
                            autosaveIntervalSec: Number(e.target.value)
                          })
                        }
                      >
                        <option value={5}>Cada 5 segundos (Ultra Seguro)</option>
                        <option value={10}>Cada 10 segundos</option>
                        <option value={15}>Cada 15 segundos (Recomendado)</option>
                        <option value={30}>Cada 30 segundos</option>
                        <option value={60}>Cada 60 segundos</option>
                      </select>
                    </div>
                    <div className="form-row" style={{ justifyContent: 'center' }}>
                      <label className="checkbox-line">
                        <input
                          type="checkbox"
                          checked={preferences.autosaveOnCloseOrSwitch !== false}
                          onChange={(e) =>
                            onUpdatePreferences({
                              ...preferences,
                              autosaveOnCloseOrSwitch: e.target.checked
                            })
                          }
                        />
                        Guardar al cambiar de pestaña o volver al Inicio
                      </label>
                    </div>
                  </div>
                )}

                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={preferences.autoFitOnOpen !== false}
                    onChange={(e) =>
                      onUpdatePreferences({
                        ...preferences,
                        autoFitOnOpen: e.target.checked
                      })
                    }
                  />
                  Encuadrar y ajustar zoom automáticamente al abrir un trabajo
                </label>

                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={preferences.confirmBeforeDelete !== false}
                    onChange={(e) =>
                      onUpdatePreferences({
                        ...preferences,
                        confirmBeforeDelete: e.target.checked
                      })
                    }
                  />
                  Pedir confirmación antes de eliminar un proyecto de la galería
                </label>
              </div>
            </div>

            <div className="fx-section">
              <h4>3. Personalización del Lienzo, Cuadrícula e Historial</h4>
              <div className="form-row">
                <label>Estilo del Tablero de Ajedrez (Fondo Transparente)</label>
                <div className="preset-grid" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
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
                  <label>Colores A / B del Tablero y Cuadrícula</label>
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
                      title="Color A del tablero transparente"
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
                      title="Color B del tablero transparente"
                    />
                    <input
                      type="color"
                      value={preferences.gridColorOverride || '#38BDF8'}
                      onChange={(e) =>
                        onUpdatePreferences({
                          ...preferences,
                          gridColorOverride: e.target.value
                        })
                      }
                      title="Color de línea de la cuadrícula de píxeles"
                    />
                  </div>
                </div>
              </div>

              <div className="form-grid-2" style={{ marginTop: '8px' }}>
                <div className="form-row">
                  <label>Capacidad de Historial (Ctrl+Z)</label>
                  <select
                    value={preferences.maxUndoSteps || 60}
                    onChange={(e) =>
                      onUpdatePreferences({
                        ...preferences,
                        maxUndoSteps: Number(e.target.value)
                      })
                    }
                  >
                    <option value={30}>30 pasos (Ligero)</option>
                    <option value={60}>60 pasos (Estándar)</option>
                    <option value={100}>100 pasos (Extendido)</option>
                    <option value={150}>150 pasos (Máximo)</option>
                  </select>
                </div>
                <div className="form-row" style={{ justifyContent: 'flex-end' }}>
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
                    Trazo Pixel-Perfect por defecto
                  </label>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '6px' }}>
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
              </div>

              <h4 style={{ marginTop: '14px' }}>4. Almacenamiento Local Privado y Actualizador GitHub</h4>
              <div className="form-row">
                <label>Carpeta Local de Proyectos y Autosave (Ignorada en Git)</label>
                <div className="code-badge">{dataDirectory}</div>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ marginTop: '6px' }}
                  onClick={() => api.openDataFolder()}
                >
                  Abrir Carpeta de Mis Trabajos Locales
                </button>
              </div>

              <div className="form-row" style={{ marginTop: '12px' }}>
                <label>Actualizador Conectado a GitHub Releases (Windows & Linux)</label>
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

interface InterfaceVisibilityModalProps {
  preferences: WorkspacePreferences;
  showLeftDock?: boolean;
  showRightDock?: boolean;
  bottomDockCollapsed?: boolean;
  onUpdatePreferences: (next: WorkspacePreferences) => void;
  onToggleLeftDock?: (show: boolean) => void;
  onToggleRightDock?: (show: boolean) => void;
  onToggleBottomDock?: (collapsed: boolean) => void;
  onClose: () => void;
}

export const InterfaceVisibilityModal: React.FC<InterfaceVisibilityModalProps> = ({
  preferences,
  showLeftDock = true,
  showRightDock = true,
  bottomDockCollapsed = false,
  onUpdatePreferences,
  onToggleLeftDock,
  onToggleRightDock,
  onToggleBottomDock,
  onClose
}) => {
  const editorVis: EditorVisibilityConfig = {
    ...DEFAULT_EDITOR_VISIBILITY,
    ...(preferences.editorVisibility || {})
  };

  const hubVis: HubVisibleSections = {
    showHeroBanner: true,
    showContinueCard: true,
    showStatsRow: true,
    showQuickFormatStrip: false,
    showFeaturedVitrina: true,
    showCollectionsBar: true,
    ...(preferences.hubVisibleSections || {})
  };

  const updateEditorVis = (patch: Partial<EditorVisibilityConfig>) => {
    onUpdatePreferences({
      ...preferences,
      editorVisibility: {
        ...editorVis,
        ...patch
      }
    });
  };

  const updateHubVis = (patch: Partial<HubVisibleSections>) => {
    onUpdatePreferences({
      ...preferences,
      hubVisibleSections: {
        ...hubVis,
        ...patch
      }
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>👁</span>
            <h3>Configuración de Visibilidad (Qué Ver y Qué Ocultar)</h3>
          </div>
          <button className="btn-icon" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body">
          <div className="fx-section">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <h4 style={{ marginBottom: '2px' }}>Perfiles Rápidos de Limpieza Visual</h4>
                <small style={{ color: 'var(--text-muted)' }}>
                  Todo lo que ocultes sigue accesible desde los menús desplegables superiores.
                </small>
              </div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    onToggleLeftDock?.(true);
                    onToggleRightDock?.(true);
                    onToggleBottomDock?.(false);
                    onUpdatePreferences({
                      ...preferences,
                      bottomDockCollapsed: false,
                      editorVisibility: {
                        ...editorVis,
                        showTopQuickActions: true,
                        showSubtoolbar: true,
                        showLayerQuickJump: true,
                        showBrushControls: true,
                        showInkAndDither: true,
                        showSymmetryControls: false,
                        showGridAndTiledControls: true,
                        showPixelRulers: true,
                        showCompositionGuides: false,
                        showFloatingNavigator: false,
                        showReferenceWindow: false,
                        showBottomActionDock: true,
                        showTelemetryPod: true,
                        showSelectionPod: true,
                        showNudgePod: false,
                        showZoomPod: true
                      }
                    });
                  }}
                >
                  ✨ Interfaz Limpia (Recomendado)
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    onToggleLeftDock?.(false);
                    onToggleRightDock?.(false);
                    onToggleBottomDock?.(true);
                    onUpdatePreferences({
                      ...preferences,
                      bottomDockCollapsed: true,
                      editorVisibility: {
                        ...editorVis,
                        showTopQuickActions: false,
                        showSubtoolbar: false,
                        showPixelRulers: false,
                        showCompositionGuides: false,
                        showFloatingNavigator: false,
                        showReferenceWindow: false,
                        showBottomActionDock: false
                      }
                    });
                  }}
                >
                  🧘 Modo Zen (Solo Lienzo)
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    onToggleLeftDock?.(true);
                    onToggleRightDock?.(true);
                    onToggleBottomDock?.(false);
                    onUpdatePreferences({
                      ...preferences,
                      bottomDockCollapsed: false,
                      editorVisibility: {
                        ...editorVis,
                        showTopQuickActions: true,
                        showSubtoolbar: true,
                        showLayerQuickJump: true,
                        showBrushControls: true,
                        showInkAndDither: true,
                        showSymmetryControls: true,
                        showGridAndTiledControls: true,
                        showPixelRulers: true,
                        showCompositionGuides: true,
                        showFloatingNavigator: true,
                        showReferenceWindow: true,
                        showBottomActionDock: true,
                        showTelemetryPod: true,
                        showSelectionPod: true,
                        showNudgePod: true,
                        showZoomPod: true
                      }
                    });
                  }}
                >
                  🎛 Mostrar Todos los Módulos
                </button>
              </div>
            </div>
          </div>

          <div className="form-grid-2">
            <div className="fx-section">
              <h4>1. Paneles y Sub-Barra del Editor de Lienzo</h4>
              <div className="visibility-checkbox-grid">
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={showLeftDock}
                    onChange={(e) => onToggleLeftDock?.(e.target.checked)}
                  />
                  Panel Izquierdo (Estudio de Color y Paleta)
                </label>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={showRightDock}
                    onChange={(e) => onToggleRightDock?.(e.target.checked)}
                  />
                  Panel Derecho (Vista Previa Animada y Clips)
                </label>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={!bottomDockCollapsed}
                    onChange={(e) => {
                      const nextCollapsed = !e.target.checked;
                      onToggleBottomDock?.(nextCollapsed);
                      onUpdatePreferences({
                        ...preferences,
                        bottomDockCollapsed: nextCollapsed
                      });
                    }}
                  />
                  Panel Inferior Desplegado (Línea de Tiempo)
                </label>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={editorVis.showTopQuickActions}
                    onChange={(e) => updateEditorVis({ showTopQuickActions: e.target.checked })}
                  />
                  Accesos rápidos en barra superior (Deshacer / Exportar)
                </label>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={editorVis.showSubtoolbar}
                    onChange={(e) => updateEditorVis({ showSubtoolbar: e.target.checked })}
                  />
                  Sub-barra contextual debajo del menú superior
                </label>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={editorVis.showLayerQuickJump}
                    onChange={(e) => updateEditorVis({ showLayerQuickJump: e.target.checked })}
                  />
                  Selector rápido de capa en la sub-barra
                </label>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={editorVis.showBrushControls}
                    onChange={(e) => updateEditorVis({ showBrushControls: e.target.checked })}
                  />
                  Controles de punta, tamaño y Pixel-Perfect
                </label>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={editorVis.showInkAndDither}
                    onChange={(e) => updateEditorVis({ showInkAndDither: e.target.checked })}
                  />
                  Selectores de Modo de Tinta y Matriz de Trama
                </label>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={editorVis.showSymmetryControls}
                    onChange={(e) => updateEditorVis({ showSymmetryControls: e.target.checked })}
                  />
                  Botones de Simetría (H / V / Radial) en sub-barra
                </label>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={editorVis.showGridAndTiledControls}
                    onChange={(e) =>
                      updateEditorVis({ showGridAndTiledControls: e.target.checked })
                    }
                  />
                  Controles de Cuadrícula, Mosaico y Papel Cebolla
                </label>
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
                  Nombres junto a los iconos de herramientas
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
                  Banner de consejos de la herramienta activa
                </label>
              </div>
            </div>

            <div className="fx-section">
              <h4>2. Ayudas en el Lienzo, Barra Inferior y Portada</h4>
              <div className="visibility-checkbox-grid">
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={editorVis.showPixelRulers}
                    onChange={(e) => updateEditorVis({ showPixelRulers: e.target.checked })}
                  />
                  <strong>Reglas Graduadas de Píxeles (X / Y)</strong>
                </label>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={editorVis.showCompositionGuides}
                    onChange={(e) =>
                      updateEditorVis({ showCompositionGuides: e.target.checked })
                    }
                  />
                  <strong>Guías de Composición (Tercios y Centro)</strong>
                </label>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={editorVis.showReferenceWindow}
                    onChange={(e) => updateEditorVis({ showReferenceWindow: e.target.checked })}
                  />
                  <strong>Ventana Flotante de Imagen de Referencia</strong>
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
                  Cruz guía de precisión en el cursor (Crosshair)
                </label>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={editorVis.showBottomActionDock}
                    onChange={(e) => updateEditorVis({ showBottomActionDock: e.target.checked })}
                  />
                  Barra Inferior del Lienzo
                </label>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={editorVis.showTelemetryPod}
                    onChange={(e) => updateEditorVis({ showTelemetryPod: e.target.checked })}
                  />
                  Coordenadas XY y color bajo el cursor
                </label>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={editorVis.showSelectionPod}
                    onChange={(e) => updateEditorVis({ showSelectionPod: e.target.checked })}
                  />
                  Pod de Selección y Portapapeles
                </label>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={editorVis.showNudgePod}
                    onChange={(e) => updateEditorVis({ showNudgePod: e.target.checked })}
                  />
                  Pod de Desplazamiento 1px
                </label>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={editorVis.showZoomPod}
                    onChange={(e) => updateEditorVis({ showZoomPod: e.target.checked })}
                  />
                  Pod de Control de Zoom
                </label>
              </div>

              <h4 style={{ marginTop: '12px' }}>3. Bloques Visibles en la Portada de Inicio</h4>
              <div className="visibility-checkbox-grid">
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={hubVis.showHeroBanner}
                    onChange={(e) => updateHubVis({ showHeroBanner: e.target.checked })}
                  />
                  Banner Hero y Perfil
                </label>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={hubVis.showContinueCard}
                    onChange={(e) => updateHubVis({ showContinueCard: e.target.checked })}
                  />
                  Barra Continuar Lienzo
                </label>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={hubVis.showCollectionsBar !== false}
                    onChange={(e) => updateHubVis({ showCollectionsBar: e.target.checked })}
                  />
                  Colecciones de Sprites
                </label>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={hubVis.showFeaturedVitrina !== false}
                    onChange={(e) => updateHubVis({ showFeaturedVitrina: e.target.checked })}
                  />
                  Vitrina Destacadas (⭐)
                </label>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={hubVis.showStatsRow}
                    onChange={(e) => updateHubVis({ showStatsRow: e.target.checked })}
                  />
                  Estadísticas Rápidas
                </label>
                <label className="checkbox-line">
                  <input
                    type="checkbox"
                    checked={hubVis.showQuickFormatStrip}
                    onChange={(e) => updateHubVis({ showQuickFormatStrip: e.target.checked })}
                  />
                  Tira Tamaños Rápidos
                </label>
              </div>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn-primary" onClick={onClose}>
            ✓ Listo
          </button>
        </div>
      </div>
    </div>
  );
};
