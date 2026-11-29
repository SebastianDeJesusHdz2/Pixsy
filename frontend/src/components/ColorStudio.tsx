import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  generateShadingRampClient,
  hexToRgba,
  hsvToRgb,
  isValidHexColor,
  normalizeHexColor,
  rgbToHsv,
  rgbaToHex,
  sortPaletteColors
} from '../pixelCore';
import { PalettePreset, ShadingRamp } from '../types';
import { ActionSvg } from './Icons';

interface ColorStudioProps {
  width: number;
  activeTab: 'color' | 'palette' | 'ramps' | 'all';
  primaryColor: string;
  secondaryColor: string;
  colorAlpha: number;
  palette: string[];
  ramps: ShadingRamp[];
  activeRampIdx: number;
  builtInPalettes: PalettePreset[];
  recentColors: string[];
  onChangeTab: (tab: 'color' | 'palette' | 'ramps' | 'all') => void;
  onStartResizeWidth: () => void;
  onCollapseDock: () => void;
  onChangePrimary: (hex: string) => void;
  onChangeSecondary: (hex: string) => void;
  onChangeAlpha: (alpha: number) => void;
  onSwapColors: () => void;
  onUpdatePalette: (newColors: string[]) => void;
  onUpdateRamps: (newRamps: ShadingRamp[], newActiveIdx?: number) => void;
  onSelectRampIdx: (idx: number) => void;
  onExtractPalette: () => void;
  onImportPalette: () => void;
  onExportPalette: () => void;
}

export const ColorStudio: React.FC<ColorStudioProps> = ({
  width,
  activeTab,
  primaryColor,
  secondaryColor,
  colorAlpha,
  palette,
  ramps,
  activeRampIdx,
  builtInPalettes,
  recentColors,
  onChangeTab,
  onStartResizeWidth,
  onCollapseDock,
  onChangePrimary,
  onChangeSecondary,
  onChangeAlpha,
  onSwapColors,
  onUpdatePalette,
  onUpdateRamps,
  onSelectRampIdx,
  onExtractPalette,
  onImportPalette,
  onExportPalette
}) => {
  const [editTarget, setEditTarget] = useState<'primary' | 'secondary'>('primary');
  const activeHex = editTarget === 'primary' ? primaryColor : secondaryColor;

  // Collapsible states when in 'all' tab
  const [collapsedColor, setCollapsedColor] = useState(false);
  const [collapsedRamps, setCollapsedRamps] = useState(false);
  const [collapsedPalette, setCollapsedPalette] = useState(false);

  const setActiveHex = useCallback(
    (hex: string) => {
      const normalized = normalizeHexColor(hex, activeHex);
      if (editTarget === 'primary') {
        onChangePrimary(normalized);
      } else {
        onChangeSecondary(normalized);
      }
    },
    [editTarget, activeHex, onChangePrimary, onChangeSecondary]
  );

  const [hsv, setHsv] = useState<{ h: number; s: number; v: number }>(() => {
    const c = hexToRgba(activeHex);
    return rgbToHsv(c.r, c.g, c.b);
  });

  const lastSyncedHexRef = useRef<string>(activeHex);

  useEffect(() => {
    if (activeHex.toUpperCase() !== lastSyncedHexRef.current.toUpperCase()) {
      lastSyncedHexRef.current = activeHex.toUpperCase();
      const c = hexToRgba(activeHex);
      const next = rgbToHsv(c.r, c.g, c.b);
      setHsv((prev) => ({
        h: next.s < 0.5 || next.v < 0.5 ? prev.h : next.h,
        s: next.v < 0.5 ? prev.s : next.s,
        v: next.v
      }));
    }
  }, [activeHex]);

  const [hexDraft, setHexDraft] = useState<string>(activeHex);
  useEffect(() => {
    setHexDraft(activeHex);
  }, [activeHex]);

  const [numericMode, setNumericMode] = useState<'rgb' | 'hsv'>('rgb');
  const [selectedPaletteIdx, setSelectedPaletteIdx] = useState<number>(0);

  const svCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDraggingSvRef = useRef<boolean>(false);

  const applyHsvUpdate = useCallback(
    (nextH: number, nextS: number, nextV: number) => {
      const clampedH = ((nextH % 360) + 360) % 360;
      const clampedS = Math.max(0, Math.min(100, nextS));
      const clampedV = Math.max(0, Math.min(100, nextV));
      setHsv({ h: clampedH, s: clampedS, v: clampedV });
      const rgb = hsvToRgb(clampedH, clampedS, clampedV);
      const hex = rgbaToHex({ ...rgb, a: 255 });
      lastSyncedHexRef.current = hex;
      setActiveHex(hex);
    },
    [setActiveHex]
  );

  // Render 2D Saturation-Value Square Canvas
  useEffect(() => {
    const canvas = svCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;

    const pureHueRgb = hsvToRgb(hsv.h, 100, 100);
    const pureHex = rgbaToHex({ ...pureHueRgb, a: 255 });

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = pureHex;
    ctx.fillRect(0, 0, w, h);

    const gradWhite = ctx.createLinearGradient(0, 0, w, 0);
    gradWhite.addColorStop(0, 'rgba(255,255,255,1)');
    gradWhite.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradWhite;
    ctx.fillRect(0, 0, w, h);

    const gradBlack = ctx.createLinearGradient(0, 0, 0, h);
    gradBlack.addColorStop(0, 'rgba(0,0,0,0)');
    gradBlack.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = gradBlack;
    ctx.fillRect(0, 0, w, h);

    const cx = (hsv.s / 100) * w;
    const cy = (1 - hsv.v / 100) * h;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 5.5, 0, Math.PI * 2);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }, [hsv, activeTab, collapsedColor]);

  const handleSvPointer = (clientX: number, clientY: number) => {
    const canvas = svCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const normX = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const normY = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    applyHsvUpdate(hsv.h, normX * 100, (1 - normY) * 100);
  };

  useEffect(() => {
    const onWinMove = (e: MouseEvent) => {
      if (!isDraggingSvRef.current) return;
      handleSvPointer(e.clientX, e.clientY);
    };
    const onWinUp = () => {
      isDraggingSvRef.current = false;
    };
    window.addEventListener('mousemove', onWinMove);
    window.addEventListener('mouseup', onWinUp);
    return () => {
      window.removeEventListener('mousemove', onWinMove);
      window.removeEventListener('mouseup', onWinUp);
    };
  });

  const activeRgba = useMemo(() => hexToRgba(activeHex), [activeHex]);
  const autoRamp = useMemo(() => generateShadingRampClient(activeHex, 7, 18), [activeHex]);
  const currentSavedRamp = ramps[activeRampIdx]?.colors || autoRamp;

  const showColorSection = activeTab === 'color' || activeTab === 'all';
  const showRampsSection = activeTab === 'ramps' || activeTab === 'all';
  const showPaletteSection = activeTab === 'palette' || activeTab === 'all';

  return (
    <aside className="dock-left" style={{ width: `${width}px` }}>
      {/* TOP DOCK SECTION TABS BAR (Save sections into tabs so they never clutter!) */}
      <div className="dock-tabs-header">
        <div className="dock-tabs-scroll-strip">
          <button
            type="button"
            className={`dock-tab-btn ${activeTab === 'color' ? 'active' : ''}`}
            onClick={() => onChangeTab('color')}
            title="Ver Selector de Color 2D"
          >
            🎨 <span className="dock-tab-label">Color</span>
          </button>
          <button
            type="button"
            className={`dock-tab-btn ${activeTab === 'palette' ? 'active' : ''}`}
            onClick={() => onChangeTab('palette')}
            title="Ver Paleta Completa"
          >
            ▦ <span className="dock-tab-label">Paleta</span>
          </button>
          <button
            type="button"
            className={`dock-tab-btn ${activeTab === 'ramps' ? 'active' : ''}`}
            onClick={() => onChangeTab('ramps')}
            title="Ver Rampas de Sombreado"
          >
            ◐ <span className="dock-tab-label">Rampas</span>
          </button>
          <button
            type="button"
            className={`dock-tab-btn ${activeTab === 'all' ? 'active' : ''}`}
            onClick={() => onChangeTab('all')}
            title="Ver todas las secciones apiladas (con opción de plegar cada una)"
          >
            ⊞ <span className="dock-tab-label">Todo</span>
          </button>
        </div>
        <button
          type="button"
          className="dock-collapse-icon-btn pinned-collapse-btn"
          onClick={onCollapseDock}
          title="Colapsar / Ocultar Panel Izquierdo (Siempre accesible aunque encogas la sección)"
        >
          ◀
        </button>
      </div>

      {/* ALWAYS-VISIBLE COMPACT DUAL SWATCH STRIP */}
      <div className="compact-color-header">
        <div className="color-targets-row" style={{ marginBottom: 0 }}>
          <button
            type="button"
            className={`color-target-card ${editTarget === 'primary' ? 'active-target' : ''}`}
            onClick={() => setEditTarget('primary')}
            title="Clic para editar Color 1° Primario (Clic Izquierdo)"
          >
            <span className="target-swatch" style={{ backgroundColor: primaryColor }} />
            <div className="target-meta">
              <strong>1° Primario</strong>
              <small>{primaryColor}</small>
            </div>
          </button>

          <button
            type="button"
            className="btn-swap-colors"
            onClick={onSwapColors}
            title="Intercambiar Color 1° y 2° (X)"
          >
            <ActionSvg name="swap" size={14} />
          </button>

          <button
            type="button"
            className={`color-target-card ${editTarget === 'secondary' ? 'active-target' : ''}`}
            onClick={() => setEditTarget('secondary')}
            title="Clic para editar Color 2° Secundario (Clic Derecho)"
          >
            <span className="target-swatch" style={{ backgroundColor: secondaryColor }} />
            <div className="target-meta">
              <strong>2° Secundario</strong>
              <small>{secondaryColor}</small>
            </div>
          </button>
        </div>
      </div>

      <div className="dock-content-body">
        {/* 1. COLOR PICKER & 2D SV SPECTRUM */}
        {showColorSection && (
          <div className="dock-section">
            <div className="dock-title-row">
              <button
                type="button"
                className="section-fold-btn"
                onClick={() => activeTab === 'all' && setCollapsedColor((c) => !c)}
              >
                {activeTab === 'all' ? (collapsedColor ? '▸ ' : '▾ ') : ''}Espectro 2D
              </button>
              <div className="mode-pill-toggle">
                <button
                  type="button"
                  className={numericMode === 'rgb' ? 'active' : ''}
                  onClick={() => setNumericMode('rgb')}
                >
                  RGB
                </button>
                <button
                  type="button"
                  className={numericMode === 'hsv' ? 'active' : ''}
                  onClick={() => setNumericMode('hsv')}
                >
                  HSV
                </button>
              </div>
            </div>

            {!(activeTab === 'all' && collapsedColor) && (
              <>
                <div className="sv-picker-wrap">
                  <canvas
                    ref={svCanvasRef}
                    width={216}
                    height={110}
                    className="sv-picker-canvas"
                    onMouseDown={(e) => {
                      isDraggingSvRef.current = true;
                      handleSvPointer(e.clientX, e.clientY);
                    }}
                  />
                </div>

                <div className="spectrum-bars">
                  <div className="spectrum-row">
                    <span className="spec-label">H</span>
                    <input
                      type="range"
                      min={0}
                      max={359}
                      value={Math.round(hsv.h)}
                      className="rainbow-hue-range"
                      onChange={(e) => applyHsvUpdate(Number(e.target.value), hsv.s, hsv.v)}
                    />
                    <span className="spec-val">{Math.round(hsv.h)}°</span>
                  </div>

                  <div className="spectrum-row">
                    <span className="spec-label">α</span>
                    <input
                      type="range"
                      min={1}
                      max={255}
                      value={colorAlpha}
                      className="alpha-range"
                      onChange={(e) => onChangeAlpha(Number(e.target.value))}
                    />
                    <span className="spec-val">{Math.round((colorAlpha / 255) * 100)}%</span>
                  </div>
                </div>

                <div className="numeric-color-grid">
                  <div className="hex-field-wrap">
                    <label>HEX</label>
                    <input
                      type="text"
                      className={`hex-input-v2 ${isValidHexColor(hexDraft) ? '' : 'invalid'}`}
                      value={hexDraft}
                      maxLength={7}
                      onChange={(e) => {
                        const val = e.target.value.toUpperCase();
                        setHexDraft(val);
                        if (/^#?[0-9A-F]{6}$/.test(val)) {
                          setActiveHex(val.startsWith('#') ? val : `#${val}`);
                        }
                      }}
                      onBlur={() => {
                        if (isValidHexColor(hexDraft)) {
                          setActiveHex(hexDraft);
                        } else {
                          setHexDraft(activeHex);
                        }
                      }}
                    />
                  </div>

                  {numericMode === 'rgb' ? (
                    <>
                      <div className="num-channel">
                        <label>R</label>
                        <input
                          type="number"
                          min={0}
                          max={255}
                          value={activeRgba.r}
                          onChange={(e) => {
                            const r = Math.max(0, Math.min(255, Number(e.target.value) || 0));
                            setActiveHex(rgbaToHex({ r, g: activeRgba.g, b: activeRgba.b, a: 255 }));
                          }}
                        />
                      </div>
                      <div className="num-channel">
                        <label>G</label>
                        <input
                          type="number"
                          min={0}
                          max={255}
                          value={activeRgba.g}
                          onChange={(e) => {
                            const g = Math.max(0, Math.min(255, Number(e.target.value) || 0));
                            setActiveHex(rgbaToHex({ r: activeRgba.r, g, b: activeRgba.b, a: 255 }));
                          }}
                        />
                      </div>
                      <div className="num-channel">
                        <label>B</label>
                        <input
                          type="number"
                          min={0}
                          max={255}
                          value={activeRgba.b}
                          onChange={(e) => {
                            const b = Math.max(0, Math.min(255, Number(e.target.value) || 0));
                            setActiveHex(rgbaToHex({ r: activeRgba.r, g: activeRgba.g, b, a: 255 }));
                          }}
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="num-channel">
                        <label>H°</label>
                        <input
                          type="number"
                          min={0}
                          max={359}
                          value={Math.round(hsv.h)}
                          onChange={(e) => applyHsvUpdate(Number(e.target.value) || 0, hsv.s, hsv.v)}
                        />
                      </div>
                      <div className="num-channel">
                        <label>S%</label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={Math.round(hsv.s)}
                          onChange={(e) => applyHsvUpdate(hsv.h, Number(e.target.value) || 0, hsv.v)}
                        />
                      </div>
                      <div className="num-channel">
                        <label>V%</label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={Math.round(hsv.v)}
                          onChange={(e) => applyHsvUpdate(hsv.h, hsv.s, Number(e.target.value) || 0)}
                        />
                      </div>
                    </>
                  )}
                </div>

                {recentColors.length > 0 && (
                  <div className="recent-colors-strip">
                    <span className="recent-label">Recientes:</span>
                    <div className="recent-swatches">
                      {recentColors.slice(0, 9).map((hex, i) => (
                        <button
                          key={`${hex}-${i}`}
                          type="button"
                          className="recent-dot"
                          style={{ backgroundColor: hex }}
                          onClick={() => onChangePrimary(hex)}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            onChangeSecondary(hex);
                          }}
                          title={`${hex} (Izq: 1° | Der: 2°)`}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Quick Mini Palette Preview inside Color tab so you don't even have to switch tabs for quick picks */}
                {activeTab === 'color' && (
                  <div className="mini-palette-drawer">
                    <div className="dock-title-row" style={{ marginTop: '8px', marginBottom: '4px' }}>
                      <span>Acceso Rápido Paleta</span>
                      <button
                        type="button"
                        className="btn-mini"
                        onClick={() => onChangeTab('palette')}
                      >
                        Editar Paleta »
                      </button>
                    </div>
                    <div className="palette-grid compact-palette-grid">
                      {palette.map((hex, idx) => (
                        <button
                          key={`${hex}-${idx}`}
                          type="button"
                          className={`palette-swatch ${
                            primaryColor.toUpperCase() === hex.toUpperCase() ? 'selected-primary' : ''
                          }`}
                          style={{ backgroundColor: hex }}
                          onClick={() =>
                            editTarget === 'secondary' ? onChangeSecondary(hex) : onChangePrimary(hex)
                          }
                          onContextMenu={(e) => {
                            e.preventDefault();
                            onChangeSecondary(hex);
                          }}
                          title={hex}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* 2. SHADING RAMP GENERATOR */}
        {showRampsSection && (
          <div className="dock-section">
            <div className="dock-title-row">
              <button
                type="button"
                className="section-fold-btn"
                onClick={() => activeTab === 'all' && setCollapsedRamps((c) => !c)}
              >
                {activeTab === 'all' ? (collapsedRamps ? '▸ ' : '▾ ') : ''}Rampas Hue-Shift
              </button>
              <button
                type="button"
                className="btn-mini"
                onClick={() => {
                  const newRamp: ShadingRamp = {
                    id: `ramp-${Date.now()}`,
                    name: `Rampa ${activeHex}`,
                    colors: autoRamp
                  };
                  onUpdateRamps([...ramps, newRamp], ramps.length);
                }}
              >
                + Guardar
              </button>
            </div>

            {!(activeTab === 'all' && collapsedRamps) && (
              <>
                <small className="empty-hint" style={{ display: 'block', marginBottom: '6px' }}>
                  Rampa generada desde tu color activo (sombras frías → luces cálidas):
                </small>
                <div className="ramp-strip">
                  {autoRamp.map((hex, i) => (
                    <button
                      key={i}
                      type="button"
                      className={`ramp-cell ${
                        hex.toUpperCase() === primaryColor.toUpperCase() ? 'active-ramp-step' : ''
                      }`}
                      style={{ backgroundColor: hex }}
                      onClick={() => onChangePrimary(hex)}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        onChangeSecondary(hex);
                      }}
                      title={`Tono #${i + 1}: ${hex}`}
                    />
                  ))}
                </div>

                {ramps.length > 0 && (
                  <div className="saved-ramps-box" style={{ marginTop: '8px' }}>
                    <div style={{ display: 'flex', gap: '4px', marginBottom: '5px' }}>
                      <select
                        value={activeRampIdx}
                        onChange={(e) => onSelectRampIdx(Number(e.target.value))}
                        className="subtool-select"
                        style={{ flex: 1 }}
                      >
                        {ramps.map((r, idx) => (
                          <option key={r.id} value={idx}>
                            Activa en Pincel S: {r.name}
                          </option>
                        ))}
                      </select>
                      {ramps.length > 1 && (
                        <button
                          type="button"
                          className="btn-mini"
                          onClick={() => {
                            const filtered = ramps.filter((_, i) => i !== activeRampIdx);
                            onUpdateRamps(filtered, 0);
                          }}
                        >
                          ✕
                        </button>
                      )}
                    </div>
                    <div className="ramp-strip">
                      {currentSavedRamp.map((hex, i) => (
                        <button
                          key={i}
                          type="button"
                          className={`ramp-cell ${
                            hex.toUpperCase() === primaryColor.toUpperCase() ? 'active-ramp-step' : ''
                          }`}
                          style={{ backgroundColor: hex }}
                          onClick={() => onChangePrimary(hex)}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            onChangeSecondary(hex);
                          }}
                          title={`Paso #${i + 1}: ${hex}`}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* 3. PALETTE STUDIO */}
        {showPaletteSection && (
          <div className="dock-section dock-palette-grow">
            <div className="dock-title-row">
              <button
                type="button"
                className="section-fold-btn"
                onClick={() => activeTab === 'all' && setCollapsedPalette((c) => !c)}
              >
                {activeTab === 'all' ? (collapsedPalette ? '▸ ' : '▾ ') : ''}Paleta ({palette.length})
              </button>
              <div className="palette-quick-tools">
                <button
                  type="button"
                  className="btn-mini"
                  onClick={() => {
                    if (!palette.some((c) => c.toUpperCase() === activeHex.toUpperCase())) {
                      const next = [...palette, activeHex];
                      onUpdatePalette(next);
                      setSelectedPaletteIdx(next.length - 1);
                    }
                  }}
                >
                  + Añadir
                </button>
                <button
                  type="button"
                  className="btn-mini"
                  onClick={() => {
                    if (selectedPaletteIdx >= 0 && selectedPaletteIdx < palette.length) {
                      const copy = [...palette];
                      copy[selectedPaletteIdx] = activeHex;
                      onUpdatePalette(copy);
                    }
                  }}
                  title="Reemplazar casilla seleccionada"
                >
                  ↻
                </button>
                <button
                  type="button"
                  className="btn-mini"
                  onClick={() => {
                    if (palette.length <= 2) return;
                    const copy = palette.filter((_, i) => i !== selectedPaletteIdx);
                    onUpdatePalette(copy);
                    setSelectedPaletteIdx((idx) => Math.max(0, Math.min(copy.length - 1, idx)));
                  }}
                  title="Eliminar color seleccionado"
                >
                  ✕
                </button>
              </div>
            </div>

            {!(activeTab === 'all' && collapsedPalette) && (
              <>
                <div style={{ display: 'flex', gap: '4px', marginBottom: '6px' }}>
                  <select
                    className="subtool-select"
                    style={{ flex: 1 }}
                    value=""
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === 'sort-hue') {
                        onUpdatePalette(sortPaletteColors(palette, 'hue'));
                      } else if (val === 'sort-lum') {
                        onUpdatePalette(sortPaletteColors(palette, 'luminance'));
                      } else if (val === 'extract') {
                        onExtractPalette();
                      } else {
                        const found = builtInPalettes.find((p) => p.id === val);
                        if (found) {
                          onUpdatePalette([...found.colors]);
                          onUpdateRamps([...found.ramps], 0);
                        }
                      }
                    }}
                  >
                    <option value="">Paletas y Ordenamiento...</option>
                    <optgroup label="Paletas de Estudio">
                      {builtInPalettes.map((p) => (
                        <option key={p.id} value={p.id}>
                          Cargar: {p.name} ({p.colors.length})
                        </option>
                      ))}
                    </optgroup>
                    <optgroup label="Operaciones">
                      <option value="extract">Extraer Colores del Sprite</option>
                      <option value="sort-hue">Ordenar por Matiz (Hue)</option>
                      <option value="sort-lum">Ordenar por Luminosidad</option>
                    </optgroup>
                  </select>
                </div>

                <div className="palette-grid full-tab-palette-grid">
                  {palette.map((hex, idx) => {
                    const isPrim = primaryColor.toUpperCase() === hex.toUpperCase();
                    const isSec = secondaryColor.toUpperCase() === hex.toUpperCase();
                    return (
                      <button
                        key={`${hex}-${idx}`}
                        type="button"
                        className={`palette-swatch ${isPrim ? 'selected-primary' : ''} ${
                          isSec ? 'selected-secondary' : ''
                        } ${selectedPaletteIdx === idx ? 'focused-slot' : ''}`}
                        style={{ backgroundColor: hex }}
                        onClick={() => {
                          setSelectedPaletteIdx(idx);
                          if (editTarget === 'secondary') {
                            onChangeSecondary(hex);
                          } else {
                            onChangePrimary(hex);
                          }
                        }}
                        onContextMenu={(e) => {
                          e.preventDefault();
                          setSelectedPaletteIdx(idx);
                          onChangeSecondary(hex);
                        }}
                        title={`Casilla #${idx + 1}: ${hex}`}
                      >
                        {isPrim && <span className="swatch-corner-tag prim">1</span>}
                        {isSec && !isPrim && <span className="swatch-corner-tag sec">2</span>}
                      </button>
                    );
                  })}
                </div>

                <div className="palette-io-bar">
                  <button type="button" className="btn-mini" style={{ flex: 1 }} onClick={onImportPalette}>
                    Importar .GPL/.HEX
                  </button>
                  <button type="button" className="btn-mini" style={{ flex: 1 }} onClick={onExportPalette}>
                    Exportar .GPL
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* RIGHT VERTICAL RESIZE HANDLE FOR LEFT DOCK + PERMANENT FLOATING COLLAPSE PILL */}
      <div
        className="dock-vertical-resizer right-edge"
        onMouseDown={onStartResizeWidth}
        title="Arrastra para agrandar o encoger el panel izquierdo"
      >
        <button
          type="button"
          className="splitter-floating-collapse-btn left-rail-pill"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onCollapseDock();
          }}
          title="Colapsar Panel Izquierdo (◀)"
        >
          ◀
        </button>
      </div>
    </aside>
  );
};
