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
  primaryColor: string;
  secondaryColor: string;
  colorAlpha: number;
  palette: string[];
  ramps: ShadingRamp[];
  activeRampIdx: number;
  builtInPalettes: PalettePreset[];
  recentColors: string[];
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
  primaryColor,
  secondaryColor,
  colorAlpha,
  palette,
  ramps,
  activeRampIdx,
  builtInPalettes,
  recentColors,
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

  // Persistent HSV state so Hue never jumps to 0 when Saturation=0 or Value=0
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
        // Preserve previous Hue if new color is grayscale (s === 0 or v === 0)
        h: next.s < 0.5 || next.v < 0.5 ? prev.h : next.h,
        s: next.v < 0.5 ? prev.s : next.s,
        v: next.v
      }));
    }
  }, [activeHex]);

  // Safe HEX draft input so typing never flickers to black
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

    // Base pure hue
    ctx.fillStyle = pureHex;
    ctx.fillRect(0, 0, w, h);

    // Horizontal white -> transparent gradient (Saturation)
    const gradWhite = ctx.createLinearGradient(0, 0, w, 0);
    gradWhite.addColorStop(0, 'rgba(255,255,255,1)');
    gradWhite.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gradWhite;
    ctx.fillRect(0, 0, w, h);

    // Vertical transparent -> black gradient (Value)
    const gradBlack = ctx.createLinearGradient(0, 0, 0, h);
    gradBlack.addColorStop(0, 'rgba(0,0,0,0)');
    gradBlack.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = gradBlack;
    ctx.fillRect(0, 0, w, h);

    // Reticle marker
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
  }, [hsv]);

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

  return (
    <aside className="dock-left">
      {/* 1. COLOR PICKER & 2D SV SPECTRUM */}
      <div className="dock-section">
        <div className="dock-title-row">
          <span>Selector de Color</span>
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

        {/* Primary & Secondary Target Selector + HEX */}
        <div className="color-targets-row">
          <button
            type="button"
            className={`color-target-card ${editTarget === 'primary' ? 'active-target' : ''}`}
            onClick={() => setEditTarget('primary')}
            title="Clic para editar el Color Primario (1° - Clic Izquierdo)"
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
            title="Intercambiar Color Primario y Secundario (Tecla X)"
          >
            <ActionSvg name="swap" size={14} />
          </button>

          <button
            type="button"
            className={`color-target-card ${editTarget === 'secondary' ? 'active-target' : ''}`}
            onClick={() => setEditTarget('secondary')}
            title="Clic para editar el Color Secundario (2° - Clic Derecho)"
          >
            <span className="target-swatch" style={{ backgroundColor: secondaryColor }} />
            <div className="target-meta">
              <strong>2° Secundario</strong>
              <small>{secondaryColor}</small>
            </div>
          </button>
        </div>

        {/* 2D Saturation / Value Square */}
        <div className="sv-picker-wrap">
          <canvas
            ref={svCanvasRef}
            width={216}
            height={118}
            className="sv-picker-canvas"
            onMouseDown={(e) => {
              isDraggingSvRef.current = true;
              handleSvPointer(e.clientX, e.clientY);
            }}
          />
        </div>

        {/* Rainbow Hue Bar & Alpha Slider */}
        <div className="spectrum-bars">
          <div className="spectrum-row" title={`Matiz (Hue): ${Math.round(hsv.h)}°`}>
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

          <div className="spectrum-row" title={`Opacidad Alfa: ${Math.round((colorAlpha / 255) * 100)}%`}>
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

        {/* HEX + Numeric RGB / HSV Inputs */}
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

        {/* Recent Colors History */}
        {recentColors.length > 0 && (
          <div className="recent-colors-strip">
            <span className="recent-label">Recientes:</span>
            <div className="recent-swatches">
              {recentColors.slice(0, 10).map((hex, i) => (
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
                  title={`${hex} (Clic Izq: 1° | Clic Der: 2°)`}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 2. SHADING RAMP GENERATOR */}
      <div className="dock-section">
        <div className="dock-title-row">
          <span>Rampa Hue-Shift (Sombreado)</span>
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
            title="Guardar esta rampa de 7 tonos para usarla con el Pincel de Sombreado (S)"
          >
            + Guardar
          </button>
        </div>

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
              title={`Tono #${i + 1}: ${hex} (Izq: 1° | Der: 2°)`}
            />
          ))}
        </div>

        {ramps.length > 0 && (
          <div className="saved-ramps-box">
            <div style={{ display: 'flex', gap: '4px', marginBottom: '4px' }}>
              <select
                value={activeRampIdx}
                onChange={(e) => onSelectRampIdx(Number(e.target.value))}
                className="subtool-select"
                style={{ flex: 1 }}
                title="Rampa activa para la herramienta de Sombreado (S)"
              >
                {ramps.map((r, idx) => (
                  <option key={r.id} value={idx}>
                    Pincel S: {r.name}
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
                  title="Eliminar rampa seleccionada"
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
      </div>

      {/* 3. PALETTE STUDIO */}
      <div className="dock-section dock-palette-grow">
        <div className="dock-title-row">
          <span>Paleta ({palette.length} colores)</span>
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
              title="Añadir color activo a la paleta"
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
              title="Reemplazar casilla seleccionada con el color actual"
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
              title="Eliminar color seleccionado de la paleta"
            >
              ✕
            </button>
          </div>
        </div>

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
            <optgroup label="Paletas Integrada de Estudio">
              {builtInPalettes.map((p) => (
                <option key={p.id} value={p.id}>
                  Cargar: {p.name} ({p.colors.length})
                </option>
              ))}
            </optgroup>
            <optgroup label="Operaciones de Paleta">
              <option value="extract">Extraer Colores del Sprite Actual</option>
              <option value="sort-hue">Ordenar Paleta por Matiz (Hue)</option>
              <option value="sort-lum">Ordenar Paleta por Luminosidad</option>
            </optgroup>
          </select>
        </div>

        <div className="palette-grid">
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
                title={`Casilla #${idx + 1}: ${hex}\nClic Izq: Color 1° (${editTarget === 'secondary' ? 'Editando 2°' : 'Primario'})\nClic Der: Color 2° Secundario`}
              >
                {isPrim && <span className="swatch-corner-tag prim">1</span>}
                {isSec && !isPrim && <span className="swatch-corner-tag sec">2</span>}
              </button>
            );
          })}
        </div>

        <div className="palette-io-bar">
          <button type="button" className="btn-mini" style={{ flex: 1 }} onClick={onImportPalette}>
            Importar .GPL / .HEX
          </button>
          <button type="button" className="btn-mini" style={{ flex: 1 }} onClick={onExportPalette}>
            Exportar .GPL
          </button>
        </div>
      </div>
    </aside>
  );
};
