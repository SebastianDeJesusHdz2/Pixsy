import React, { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { ImageCropSettings, RecentProjectItem } from '../types';

interface ImageCropperModalProps {
  mode: 'avatar' | 'banner';
  initialSourceDataUrl: string;
  initialCrop?: ImageCropSettings;
  initialAvatarShape?: 'circle' | 'rounded' | 'diamond';
  initialBannerOverlayDim?: number;
  recentProjects?: RecentProjectItem[];
  onApply: (result: {
    croppedDataUrl: string;
    sourceDataUrl: string;
    crop: ImageCropSettings;
    avatarShape?: 'circle' | 'rounded' | 'diamond';
    bannerOverlayDim?: number;
  }) => void;
  onClose: () => void;
}

export const ImageCropperModal: React.FC<ImageCropperModalProps> = ({
  mode,
  initialSourceDataUrl,
  initialCrop,
  initialAvatarShape = 'circle',
  initialBannerOverlayDim = 42,
  recentProjects = [],
  onApply,
  onClose
}) => {
  const [sourceDataUrl, setSourceDataUrl] = useState<string>(initialSourceDataUrl);
  const [zoom, setZoom] = useState<number>(initialCrop?.zoom ?? 1.25);
  const [offsetX, setOffsetX] = useState<number>(initialCrop?.offsetX ?? 0);
  const [offsetY, setOffsetY] = useState<number>(initialCrop?.offsetY ?? 0);
  const [pixelated, setPixelated] = useState<boolean>(initialCrop?.pixelated ?? true);
  const [bgColor, setBgColor] = useState<string>(initialCrop?.bgColor || '#131722');
  const [rotation, setRotation] = useState<number>(initialCrop?.rotation ?? 0);
  const [flipH, setFlipH] = useState<boolean>(Boolean(initialCrop?.flipH));
  const [avatarShape, setAvatarShape] = useState<'circle' | 'rounded' | 'diamond'>(
    initialAvatarShape
  );
  const [bannerOverlayDim, setBannerOverlayDim] = useState<number>(initialBannerOverlayDim);
  const [ambientBlurFill, setAmbientBlurFill] = useState<boolean>(
    initialCrop?.ambientBlurFill ?? true
  );

  const stageCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const loadedImageRef = useRef<HTMLImageElement | null>(null);
  const [imgReadyTick, setImgReadyTick] = useState<number>(0);

  const isDraggingRef = useRef<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number; ox: number; oy: number }>({
    x: 0,
    y: 0,
    ox: 0,
    oy: 0
  });

  // Load HTMLImageElement whenever sourceDataUrl changes
  useEffect(() => {
    if (!sourceDataUrl) return;
    const img = new Image();
    img.onload = () => {
      loadedImageRef.current = img;
      // Auto-detect whether image is small pixel-art (<= 256px) or high-res photo
      if (!initialCrop) {
        setPixelated(img.width <= 256 && img.height <= 256);
      }
      setImgReadyTick((t) => t + 1);
    };
    img.src = sourceDataUrl;
  }, [sourceDataUrl, initialCrop]);

  // Crop box geometry inside the interactive stage canvas
  const stageW = mode === 'avatar' ? 420 : 620;
  const stageH = mode === 'avatar' ? 320 : 270;
  const cropW = mode === 'avatar' ? 220 : 540;
  const cropH = mode === 'avatar' ? 220 : 135;
  const cropX = Math.round((stageW - cropW) / 2);
  const cropY = Math.round((stageH - cropH) / 2);

  // Output resolution
  const outW = mode === 'avatar' ? 256 : 960;
  const outH = mode === 'avatar' ? 256 : 240;

  const drawImageTransformed = useCallback(
    (
      ctx: CanvasRenderingContext2D,
      img: HTMLImageElement,
      boxCenterX: number,
      boxCenterY: number,
      boxW: number,
      boxH: number,
      scaleFactor: number
    ) => {
      ctx.save();
      ctx.imageSmoothingEnabled = !pixelated;

      // Optional ambient blurred cover background so zooming out on a portrait image inside a wide banner never leaves empty dark bars on the sides
      if (ambientBlurFill) {
        ctx.save();
        ctx.filter = 'blur(18px) brightness(0.48) saturate(1.25)';
        const bgCoverScale =
          Math.max(boxW / Math.max(1, img.width), boxH / Math.max(1, img.height)) * 1.15;
        const bw = img.width * bgCoverScale;
        const bh = img.height * bgCoverScale;
        ctx.drawImage(img, boxCenterX - bw / 2, boxCenterY - bh / 2, bw, bh);
        ctx.restore();
      }

      // Base cover scale so at zoom=1 the image covers the crop box
      const baseScale = Math.max(boxW / Math.max(1, img.width), boxH / Math.max(1, img.height));
      const finalScale = baseScale * zoom;

      ctx.translate(
        boxCenterX + offsetX * scaleFactor,
        boxCenterY + offsetY * scaleFactor
      );
      if (rotation) {
        ctx.rotate((rotation * Math.PI) / 180);
      }
      if (flipH) {
        ctx.scale(-1, 1);
      }

      const drawW = img.width * finalScale;
      const drawH = img.height * finalScale;
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    },
    [zoom, offsetX, offsetY, pixelated, rotation, flipH, ambientBlurFill]
  );

  // Render interactive stage canvas + live cropped preview canvas
  useEffect(() => {
    const stageCanvas = stageCanvasRef.current;
    const prevCanvas = previewCanvasRef.current;
    const img = loadedImageRef.current;
    if (!stageCanvas || !prevCanvas) return;

    const sCtx = stageCanvas.getContext('2d');
    const pCtx = prevCanvas.getContext('2d');
    if (!sCtx || !pCtx) return;

    // 1. Draw Stage Canvas
    sCtx.clearRect(0, 0, stageW, stageH);
    sCtx.fillStyle = bgColor || '#131722';
    sCtx.fillRect(0, 0, stageW, stageH);

    // Subtle checkerboard inside crop area
    const chk = 12;
    for (let y = 0; y < stageH; y += chk) {
      for (let x = 0; x < stageW; x += chk) {
        if ((Math.floor(x / chk) + Math.floor(y / chk)) % 2 === 0) {
          sCtx.fillStyle = 'rgba(255, 255, 255, 0.03)';
          sCtx.fillRect(x, y, chk, chk);
        }
      }
    }

    if (img) {
      drawImageTransformed(
        sCtx,
        img,
        cropX + cropW / 2,
        cropY + cropH / 2,
        cropW,
        cropH,
        1
      );
    }

    // Darken outside of crop window so the user clearly sees both the full image and the selected region
    sCtx.save();
    sCtx.fillStyle = 'rgba(5, 7, 12, 0.72)';
    sCtx.beginPath();
    sCtx.rect(0, 0, stageW, stageH);
    if (mode === 'avatar' && avatarShape === 'circle') {
      sCtx.arc(cropX + cropW / 2, cropY + cropH / 2, cropW / 2, 0, Math.PI * 2, true);
    } else if (mode === 'avatar' && avatarShape === 'diamond') {
      const cx = cropX + cropW / 2;
      const cy = cropY + cropH / 2;
      const r = cropW / 2;
      sCtx.moveTo(cx, cy - r);
      sCtx.lineTo(cx - r, cy);
      sCtx.lineTo(cx, cy + r);
      sCtx.lineTo(cx + r, cy);
      sCtx.closePath();
    } else {
      // Counter-clockwise hole rectangle
      sCtx.moveTo(cropX, cropY);
      sCtx.lineTo(cropX, cropY + cropH);
      sCtx.lineTo(cropX + cropW, cropY + cropH);
      sCtx.lineTo(cropX + cropW, cropY);
      sCtx.closePath();
    }
    sCtx.fill();

    // Rule-of-thirds guide lines inside crop frame
    sCtx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    sCtx.lineWidth = 1;
    sCtx.beginPath();
    sCtx.moveTo(cropX + cropW / 3, cropY);
    sCtx.lineTo(cropX + cropW / 3, cropY + cropH);
    sCtx.moveTo(cropX + (cropW * 2) / 3, cropY);
    sCtx.lineTo(cropX + (cropW * 2) / 3, cropY + cropH);
    sCtx.moveTo(cropX, cropY + cropH / 3);
    sCtx.lineTo(cropX + cropW, cropY + cropH / 3);
    sCtx.moveTo(cropX, cropY + (cropH * 2) / 3);
    sCtx.lineTo(cropX + cropW, cropY + (cropH * 2) / 3);
    sCtx.stroke();

    // Bright accent border around the crop window
    sCtx.strokeStyle = '#F59E0B';
    sCtx.lineWidth = 2.5;
    sCtx.beginPath();
    if (mode === 'avatar' && avatarShape === 'circle') {
      sCtx.arc(cropX + cropW / 2, cropY + cropH / 2, cropW / 2, 0, Math.PI * 2);
    } else if (mode === 'avatar' && avatarShape === 'diamond') {
      const cx = cropX + cropW / 2;
      const cy = cropY + cropH / 2;
      const r = cropW / 2;
      sCtx.moveTo(cx, cy - r);
      sCtx.lineTo(cx + r, cy);
      sCtx.lineTo(cx, cy + r);
      sCtx.lineTo(cx - r, cy);
      sCtx.closePath();
    } else {
      sCtx.strokeRect(cropX, cropY, cropW, cropH);
    }
    sCtx.stroke();
    sCtx.restore();

    // 2. Render exact output onto previewCanvasRef
    prevCanvas.width = outW;
    prevCanvas.height = outH;
    pCtx.clearRect(0, 0, outW, outH);
    pCtx.fillStyle = bgColor || '#131722';
    pCtx.fillRect(0, 0, outW, outH);

    if (img) {
      const ratio = outW / cropW;
      drawImageTransformed(pCtx, img, outW / 2, outH / 2, outW, outH, ratio);
    }
  }, [
    imgReadyTick,
    mode,
    stageW,
    stageH,
    cropW,
    cropH,
    cropX,
    cropY,
    outW,
    outH,
    bgColor,
    avatarShape,
    drawImageTransformed
  ]);

  // Global mouse move / up for smooth dragging
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!isDraggingRef.current) return;
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      setOffsetX(Math.round(dragStartRef.current.ox + dx));
      setOffsetY(Math.round(dragStartRef.current.oy + dy));
    };
    const onUp = () => {
      isDraggingRef.current = false;
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  const handleApplyCrop = () => {
    const prevCanvas = previewCanvasRef.current;
    if (!prevCanvas) return;
    const croppedDataUrl = prevCanvas.toDataURL('image/png');
    onApply({
      croppedDataUrl,
      sourceDataUrl,
      crop: {
        zoom,
        offsetX,
        offsetY,
        pixelated,
        bgColor,
        rotation,
        flipH,
        ambientBlurFill
      },
      avatarShape: mode === 'avatar' ? avatarShape : undefined,
      bannerOverlayDim: mode === 'banner' ? bannerOverlayDim : undefined
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-wide cropper-studio-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>✂</span>
            <h3>
              {mode === 'avatar'
                ? 'Ajustar y Recortar Imagen de Perfil (Elige qué parte mostrar)'
                : 'Personalizar Encuadre de Imagen de Banner de tu Estudio'}
            </h3>
          </div>
          <button type="button" className="btn-icon" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-body">
          <div className="cropper-split-layout">
            {/* LEFT: INTERACTIVE DRAG & ZOOM STAGE */}
            <div className="cropper-stage-column">
              <div className="cropper-stage-header">
                <span>
                  🖱 <strong>Arrastra la imagen</strong> para mover qué parte se ve ·{' '}
                  <strong>Rueda del ratón</strong> para hacer Zoom
                </span>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={async () => {
                    const res = await api.pickAvatarImageDialog();
                    if (res.picked && res.dataUrl) {
                      setSourceDataUrl(res.dataUrl);
                      setOffsetX(0);
                      setOffsetY(0);
                      setZoom(1.2);
                    }
                  }}
                >
                  📁 Elegir otra imagen de mi PC...
                </button>
              </div>

              <div className="cropper-canvas-wrapper">
                <canvas
                  ref={stageCanvasRef}
                  width={stageW}
                  height={stageH}
                  className="cropper-interactive-canvas"
                  onMouseDown={(e) => {
                    isDraggingRef.current = true;
                    dragStartRef.current = {
                      x: e.clientX,
                      y: e.clientY,
                      ox: offsetX,
                      oy: offsetY
                    };
                  }}
                  onWheel={(e) => {
                    e.preventDefault();
                    const delta = e.deltaY < 0 ? 0.15 : -0.15;
                    setZoom((z) => Math.max(0.4, Math.min(8, Number((z + delta).toFixed(2)))));
                  }}
                />
              </div>

              {/* QUICK FRAMING PRESETS */}
              <div className="cropper-quick-presets">
                <span className="subtool-label">Encuadre Rápido:</span>
                <button
                  type="button"
                  className="subtool-chip"
                  onClick={() => {
                    setZoom(1);
                    setOffsetX(0);
                    setOffsetY(0);
                    setRotation(0);
                    setFlipH(false);
                  }}
                >
                  Centrar Todo (1x)
                </button>
                <button
                  type="button"
                  className="subtool-chip"
                  onClick={() => {
                    setZoom(1.85);
                    setOffsetX(0);
                    setOffsetY(mode === 'avatar' ? 28 : 18);
                  }}
                >
                  Enfocar Rostro / Superior
                </button>
                <button
                  type="button"
                  className="subtool-chip"
                  onClick={() => {
                    setZoom(2.6);
                    setOffsetX(0);
                    setOffsetY(0);
                  }}
                >
                  Detalle Cercano (2.6x)
                </button>
                <button
                  type="button"
                  className="subtool-chip"
                  onClick={() => setRotation((r) => (r - 90) % 360)}
                  title="Girar 90° a la izquierda"
                >
                  ↺ -90°
                </button>
                <button
                  type="button"
                  className="subtool-chip"
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  title="Girar 90° a la derecha"
                >
                  ↻ +90°
                </button>
                <button
                  type="button"
                  className={`subtool-chip ${flipH ? 'active' : ''}`}
                  onClick={() => setFlipH((f) => !f)}
                  title="Invertir horizontalmente"
                >
                  ⇄ Espejo
                </button>
              </div>

              {/* PICK FROM YOUR EXISTING GALLERY WORKS */}
              {recentProjects.length > 0 && (
                <div className="cropper-gallery-strip">
                  <small>O elige cualquiera de tus obras para recortar una sección:</small>
                  <div className="cropper-gallery-thumbs">
                    {recentProjects.map((w) =>
                      w.previewPngBase64 ? (
                        <button
                          key={w.id + w.filePath}
                          type="button"
                          className="cropper-work-thumb-btn"
                          onClick={() => {
                            setSourceDataUrl(`data:image/png;base64,${w.previewPngBase64}`);
                            setOffsetX(0);
                            setOffsetY(0);
                            setZoom(1.35);
                            setPixelated(true);
                          }}
                          title={`Usar "${w.name}" y elegir qué parte mostrar`}
                        >
                          <img
                            src={`data:image/png;base64,${w.previewPngBase64}`}
                            alt={w.name}
                          />
                        </button>
                      ) : null
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT: CONTROLS & LIVE PREVIEW */}
            <div className="cropper-controls-column">
              <div className="fx-section">
                <h4>1. Zoom, Posición y Nitidez</h4>
                <div className="form-row">
                  <label>Zoom / Acercamiento: {Math.round(zoom * 100)}%</label>
                  <input
                    type="range"
                    min={0.4}
                    max={8}
                    step={0.05}
                    value={zoom}
                    onChange={(e) => setZoom(Number(e.target.value))}
                  />
                </div>

                <div className="form-grid-2" style={{ marginTop: '6px' }}>
                  <div className="form-row">
                    <label>Desplazamiento X ({offsetX} px)</label>
                    <input
                      type="range"
                      min={-260}
                      max={260}
                      value={offsetX}
                      onChange={(e) => setOffsetX(Number(e.target.value))}
                    />
                  </div>
                  <div className="form-row">
                    <label>Desplazamiento Y ({offsetY} px)</label>
                    <input
                      type="range"
                      min={-260}
                      max={260}
                      value={offsetY}
                      onChange={(e) => setOffsetY(Number(e.target.value))}
                    />
                  </div>
                </div>

                <div className="form-grid-2" style={{ marginTop: '8px' }}>
                  <div className="form-row">
                    <label>Filtro de Escalado</label>
                    <div className="segmented-group">
                      <button
                        type="button"
                        className={pixelated ? 'active' : ''}
                        onClick={() => setPixelated(true)}
                      >
                        Pixel Art Nítido
                      </button>
                      <button
                        type="button"
                        className={!pixelated ? 'active' : ''}
                        onClick={() => setPixelated(false)}
                      >
                        Foto Suave
                      </button>
                    </div>
                  </div>

                  <div className="form-row">
                    <label>Color de Fondo</label>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <input
                        type="color"
                        value={bgColor}
                        onChange={(e) => setBgColor(e.target.value)}
                      />
                      {['#0B0D13', '#181C26', '#1F1624', '#11221C'].map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          className="accent-swatch-btn"
                          style={{ width: 20, height: 20, backgroundColor: hex }}
                          onClick={() => setBgColor(hex)}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {mode === 'avatar' && (
                  <div className="form-row" style={{ marginTop: '10px' }}>
                    <label>Forma del Marco de tu Imagen de Perfil</label>
                    <div className="segmented-group">
                      <button
                        type="button"
                        className={avatarShape === 'circle' ? 'active' : ''}
                        onClick={() => setAvatarShape('circle')}
                      >
                        ● Círculo
                      </button>
                      <button
                        type="button"
                        className={avatarShape === 'rounded' ? 'active' : ''}
                        onClick={() => setAvatarShape('rounded')}
                      >
                        ▢ Cuadrado Suave
                      </button>
                      <button
                        type="button"
                        className={avatarShape === 'diamond' ? 'active' : ''}
                        onClick={() => setAvatarShape('diamond')}
                      >
                        ❖ Diamante
                      </button>
                    </div>
                  </div>
                )}

                {mode === 'banner' && (
                  <>
                    <div className="form-row" style={{ marginTop: '10px' }}>
                      <label className="checkbox-line">
                        <input
                          type="checkbox"
                          checked={ambientBlurFill}
                          onChange={(e) => setAmbientBlurFill(e.target.checked)}
                        />
                        <strong>Relleno Ambiental Difuminado en Bordes</strong> (evita barras vacías a los lados si alejas una imagen vertical)
                      </label>
                    </div>
                    <div className="form-row" style={{ marginTop: '8px' }}>
                      <label>
                        Oscurecimiento / Contraste para Texto sobre el Banner ({bannerOverlayDim}%)
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={85}
                        value={bannerOverlayDim}
                        onChange={(e) => setBannerOverlayDim(Number(e.target.value))}
                      />
                    </div>
                  </>
                )}
              </div>

              <div className="fx-section" style={{ marginTop: '10px' }}>
                <h4>2. Vista Previa en Tiempo Real</h4>
                <div className="cropper-live-preview-box">
                  <canvas
                    ref={previewCanvasRef}
                    className={`cropper-output-preview ${
                      mode === 'avatar' ? `shape-${avatarShape}` : 'banner-output-preview'
                    }`}
                  />
                  {mode === 'avatar' ? (
                    <small style={{ color: 'var(--text-muted)' }}>
                      Así se verá exactamente la región elegida en tu Perfil y en la Barra Superior.
                    </small>
                  ) : (
                    <small style={{ color: 'var(--text-muted)' }}>
                      Así se verá tu Banner personalizado en la portada del Estudio.
                    </small>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancelar
          </button>
          <button type="button" className="btn-primary" onClick={handleApplyCrop}>
            ✓ Aplicar Recorte al {mode === 'avatar' ? 'Avatar de Perfil' : 'Banner del Estudio'}
          </button>
        </div>
      </div>
    </div>
  );
};
