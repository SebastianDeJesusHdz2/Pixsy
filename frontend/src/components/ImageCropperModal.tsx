import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
    bannerFitMode?: 'full' | 'cover';
  }) => void;
  onClose: () => void;
}

export const ImageCropperModal: React.FC<ImageCropperModalProps> = ({
  mode,
  initialSourceDataUrl,
  initialCrop,
  initialAvatarShape = 'circle',
  initialBannerOverlayDim = 28,
  recentProjects = [],
  onApply,
  onClose
}) => {
  const [sourceDataUrl, setSourceDataUrl] = useState<string>(initialSourceDataUrl);
  const [zoom, setZoom] = useState<number>(
    mode === 'avatar' ? Math.max(1, initialCrop?.zoom ?? 1.15) : initialCrop?.zoom ?? 1
  );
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

  // Crop box geometry inside the interactive stage canvas
  const stageW = mode === 'avatar' ? 420 : 620;
  const stageH = mode === 'avatar' ? 320 : 280;
  const cropW = mode === 'avatar' ? 220 : 540;
  const cropH = mode === 'avatar' ? 220 : 148;
  const cropX = Math.round((stageW - cropW) / 2);
  const cropY = Math.round((stageH - cropH) / 2);

  // High-resolution output canvas
  const outW = mode === 'avatar' ? 256 : 1080;
  const outH = mode === 'avatar' ? 256 : 296;

  // Compute effective image geometry & strict boundary limits ("topes")
  const geometryInfo = useMemo(() => {
    const img = loadedImageRef.current;
    if (!img) {
      return {
        effW: cropW,
        effH: cropH,
        baseCoverScale: 1,
        fullFitZoom: 1,
        minZoom: 1,
        maxOx: 0,
        maxOy: 0
      };
    }
    const isRot90 = Math.abs(rotation % 180) === 90;
    const effW = Math.max(1, isRot90 ? img.height : img.width);
    const effH = Math.max(1, isRot90 ? img.width : img.height);

    const baseCoverScale = Math.max(cropW / effW, cropH / effH);
    const containScale = Math.min(cropW / effW, cropH / effH);
    const fullFitZoom = Number((containScale / baseCoverScale).toFixed(3));

    // In Avatar mode, zoom can NEVER go below 1.0 so the image always fills 100% of the avatar frame
    const minZoom = mode === 'avatar' ? 1.0 : Math.min(0.15, fullFitZoom);
    const activeZoom = Math.max(minZoom, zoom);

    const drawW = effW * baseCoverScale * activeZoom;
    const drawH = effH * baseCoverScale * activeZoom;

    // Hard boundary stops ("topes"):
    // - For Avatar: drawW >= cropW and drawH >= cropH always, so maxOx = (drawW - cropW)/2 and maxOy = (drawH - cropH)/2.
    //   The image edge can NEVER cross inside the avatar crop window.
    // - For Banner: if zoomed in (drawW >= cropW), clamp so no empty gap enters; if in full-image mode (drawW < cropW),
    //   allow sliding horizontally within the banner box without ever leaving the frame.
    const maxOx =
      mode === 'avatar'
        ? Math.max(0, Math.floor((drawW - cropW) / 2))
        : Math.max(0, Math.floor(Math.abs(drawW - cropW) / 2));
    const maxOy =
      mode === 'avatar'
        ? Math.max(0, Math.floor((drawH - cropH) / 2))
        : drawH >= cropH
        ? Math.max(0, Math.floor((drawH - cropH) / 2))
        : 0;

    return {
      effW,
      effH,
      baseCoverScale,
      fullFitZoom,
      minZoom,
      maxOx,
      maxOy
    };
  }, [imgReadyTick, rotation, zoom, mode, cropW, cropH]);

  const clampOffsetPair = useCallback(
    (rawOx: number, rawOy: number, targetZoom?: number, targetRot?: number) => {
      const img = loadedImageRef.current;
      if (!img) return { ox: 0, oy: 0 };
      const rot = targetRot ?? rotation;
      const isRot90 = Math.abs(rot % 180) === 90;
      const effW = Math.max(1, isRot90 ? img.height : img.width);
      const effH = Math.max(1, isRot90 ? img.width : img.height);
      const baseCoverScale = Math.max(cropW / effW, cropH / effH);
      const containScale = Math.min(cropW / effW, cropH / effH);
      const fullFitZoom = Number((containScale / baseCoverScale).toFixed(3));
      const minZ = mode === 'avatar' ? 1.0 : Math.min(0.15, fullFitZoom);
      const z = Math.max(minZ, targetZoom ?? zoom);

      const drawW = effW * baseCoverScale * z;
      const drawH = effH * baseCoverScale * z;

      const limX =
        mode === 'avatar'
          ? Math.max(0, Math.floor((drawW - cropW) / 2))
          : Math.max(0, Math.floor(Math.abs(drawW - cropW) / 2));
      const limY =
        mode === 'avatar'
          ? Math.max(0, Math.floor((drawH - cropH) / 2))
          : drawH >= cropH
          ? Math.max(0, Math.floor((drawH - cropH) / 2))
          : 0;

      return {
        ox: Math.max(-limX, Math.min(limX, Math.round(rawOx))),
        oy: Math.max(-limY, Math.min(limY, Math.round(rawOy)))
      };
    },
    [rotation, zoom, mode, cropW, cropH]
  );

  // Load HTMLImageElement whenever sourceDataUrl changes
  useEffect(() => {
    if (!sourceDataUrl) return;
    const img = new Image();
    img.onload = () => {
      loadedImageRef.current = img;
      const isSmallPixelArt = img.width <= 256 && img.height <= 256;
      if (!initialCrop) {
        setPixelated(isSmallPixelArt);
      }

      const baseCover = Math.max(cropW / Math.max(1, img.width), cropH / Math.max(1, img.height));
      const contain = Math.min(cropW / Math.max(1, img.width), cropH / Math.max(1, img.height));
      const fullFitZ = Number((contain / baseCover).toFixed(3));

      if (mode === 'avatar') {
        // Enforce hard minimum zoom >= 1.0 and clamp existing offsets inside the photo bounds
        const safeZ = Math.max(1.0, initialCrop?.zoom ?? 1.15);
        setZoom(safeZ);
        const drawW = img.width * baseCover * safeZ;
        const drawH = img.height * baseCover * safeZ;
        const limX = Math.max(0, Math.floor((drawW - cropW) / 2));
        const limY = Math.max(0, Math.floor((drawH - cropH) / 2));
        setOffsetX((prev) => Math.max(-limX, Math.min(limX, prev)));
        setOffsetY((prev) => Math.max(-limY, Math.min(limY, prev)));
      } else {
        // In Banner mode, if no custom crop was set or image is portrait/standard, default to full-image fit so it shows completely!
        if (!initialCrop) {
          setZoom(fullFitZ < 0.95 ? fullFitZ : 1.0);
          setOffsetX(0);
          setOffsetY(0);
        } else {
          const safeZ = Math.max(Math.min(0.15, fullFitZ), initialCrop.zoom);
          setZoom(safeZ);
        }
      }

      setImgReadyTick((t) => t + 1);
    };
    img.src = sourceDataUrl;
  }, [sourceDataUrl, initialCrop, mode, cropW, cropH]);

  // Whenever zoom or rotation changes, automatically clamp offsetX and offsetY to the hard boundaries
  useEffect(() => {
    const clamped = clampOffsetPair(offsetX, offsetY, zoom, rotation);
    if (clamped.ox !== offsetX) setOffsetX(clamped.ox);
    if (clamped.oy !== offsetY) setOffsetY(clamped.oy);
  }, [zoom, rotation, clampOffsetPair, offsetX, offsetY]);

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

      // Ambient blurred cover background so viewing a complete vertical/16:9 banner image never leaves dark side bars
      if (mode === 'banner' && ambientBlurFill) {
        ctx.save();
        ctx.filter = 'blur(20px) brightness(0.46) saturate(1.28)';
        const bgCoverScale =
          Math.max(boxW / Math.max(1, img.width), boxH / Math.max(1, img.height)) * 1.15;
        const bw = img.width * bgCoverScale;
        const bh = img.height * bgCoverScale;
        ctx.drawImage(img, boxCenterX - bw / 2, boxCenterY - bh / 2, bw, bh);
        ctx.restore();
      }

      const isRot90 = Math.abs(rotation % 180) === 90;
      const effW = Math.max(1, isRot90 ? img.height : img.width);
      const effH = Math.max(1, isRot90 ? img.width : img.height);
      const baseScale = Math.max(boxW / effW, boxH / effH);
      const activeZoom = mode === 'avatar' ? Math.max(1.0, zoom) : zoom;
      const finalScale = baseScale * activeZoom;

      const clamped = clampOffsetPair(offsetX, offsetY, activeZoom, rotation);

      ctx.translate(
        boxCenterX + clamped.ox * scaleFactor,
        boxCenterY + clamped.oy * scaleFactor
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
    [mode, zoom, offsetX, offsetY, pixelated, rotation, flipH, ambientBlurFill, clampOffsetPair]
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

    // Darken outside of crop window
    sCtx.save();
    sCtx.fillStyle = 'rgba(5, 7, 12, 0.74)';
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

  // Global mouse move / up for smooth dragging WITH strict boundary stop ("tope")
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!isDraggingRef.current) return;
      const dx = e.clientX - dragStartRef.current.x;
      const dy = e.clientY - dragStartRef.current.y;
      const clamped = clampOffsetPair(
        dragStartRef.current.ox + dx,
        dragStartRef.current.oy + dy
      );
      setOffsetX(clamped.ox);
      setOffsetY(clamped.oy);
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
  }, [clampOffsetPair]);

  const handleApplyCrop = () => {
    const prevCanvas = previewCanvasRef.current;
    if (!prevCanvas) return;
    const croppedDataUrl = prevCanvas.toDataURL('image/png');
    const clamped = clampOffsetPair(offsetX, offsetY);
    onApply({
      croppedDataUrl,
      sourceDataUrl,
      crop: {
        zoom: Math.max(geometryInfo.minZoom, zoom),
        offsetX: clamped.ox,
        offsetY: clamped.oy,
        pixelated,
        bgColor,
        rotation,
        flipH,
        ambientBlurFill
      },
      avatarShape: mode === 'avatar' ? avatarShape : undefined,
      bannerOverlayDim: mode === 'banner' ? bannerOverlayDim : undefined,
      bannerFitMode:
        mode === 'banner'
          ? zoom <= geometryInfo.fullFitZoom + 0.05
            ? 'full'
            : 'cover'
          : undefined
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
                ? 'Ajustar Imagen de Perfil (Con Tope Automático de Bordes)'
                : 'Personalizar Banner de Portada (Modo Imagen Completa o Panorámico)'}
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
                  🖱 <strong>Arrastra la imagen</strong> (tope automático para no salirte de los bordes) ·{' '}
                  <strong>Rueda</strong> para Zoom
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
                    const delta = e.deltaY < 0 ? 0.12 : -0.12;
                    setZoom((z) =>
                      Math.max(
                        geometryInfo.minZoom,
                        Math.min(8, Number((z + delta).toFixed(2)))
                      )
                    );
                  }}
                />
              </div>

              {/* QUICK FRAMING PRESETS */}
              <div className="cropper-quick-presets">
                <span className="subtool-label">Encuadre Rápido:</span>
                {mode === 'banner' && (
                  <button
                    type="button"
                    className={`subtool-chip ${
                      Math.abs(zoom - geometryInfo.fullFitZoom) < 0.04 ? 'active' : ''
                    }`}
                    onClick={() => {
                      setZoom(geometryInfo.fullFitZoom);
                      setOffsetX(0);
                      setOffsetY(0);
                      setAmbientBlurFill(true);
                    }}
                    title="Encaja el 100% del alto y ancho de tu imagen para que se vea completa de principio a fin"
                  >
                    🖼 Ver Imagen Completa (100%)
                  </button>
                )}
                <button
                  type="button"
                  className={`subtool-chip ${Math.abs(zoom - 1) < 0.04 ? 'active' : ''}`}
                  onClick={() => {
                    setZoom(1);
                    setOffsetX(0);
                    setOffsetY(0);
                    setRotation(0);
                    setFlipH(false);
                  }}
                >
                  {mode === 'avatar' ? 'Encajar al Tope (100%)' : '↔ Cubrir Todo el Ancho (1x)'}
                </button>
                <button
                  type="button"
                  className="subtool-chip"
                  onClick={() => {
                    const nextZ = 1.65;
                    setZoom(nextZ);
                    const clamped = clampOffsetPair(0, mode === 'avatar' ? 45 : 35, nextZ);
                    setOffsetX(clamped.ox);
                    setOffsetY(clamped.oy);
                  }}
                >
                  Enfocar Rostro / Parte Superior
                </button>
                <button
                  type="button"
                  className="subtool-chip"
                  onClick={() => {
                    setZoom(2.4);
                    setOffsetX(0);
                    setOffsetY(0);
                  }}
                >
                  Detalle Cercano (2.4x)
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
                            setZoom(mode === 'avatar' ? 1.25 : 1.0);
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
                <h4>
                  1. Zoom y Desplazamiento{' '}
                  {mode === 'avatar' && (
                    <span style={{ color: 'var(--accent-emerald)', fontSize: '10.5px' }}>
                      (✓ Tope de Bordes Activo)
                    </span>
                  )}
                </h4>
                <div className="form-row">
                  <label>
                    Zoom / Acercamiento: {Math.round(zoom * 100)}%{' '}
                    {mode === 'avatar' && '(Mínimo 100% para cubrir siempre el marco)'}
                  </label>
                  <input
                    type="range"
                    min={geometryInfo.minZoom}
                    max={6}
                    step={0.02}
                    value={zoom}
                    onChange={(e) =>
                      setZoom(Math.max(geometryInfo.minZoom, Number(e.target.value)))
                    }
                  />
                </div>

                <div className="form-grid-2" style={{ marginTop: '6px' }}>
                  <div className="form-row">
                    <label>
                      Posición Horizontal ({offsetX} px · Tope ±{geometryInfo.maxOx}px)
                    </label>
                    <input
                      type="range"
                      min={-Math.max(1, geometryInfo.maxOx)}
                      max={Math.max(1, geometryInfo.maxOx)}
                      disabled={geometryInfo.maxOx === 0}
                      value={offsetX}
                      onChange={(e) =>
                        setOffsetX(clampOffsetPair(Number(e.target.value), offsetY).ox)
                      }
                    />
                  </div>
                  <div className="form-row">
                    <label>
                      Posición Vertical ({offsetY} px · Tope ±{geometryInfo.maxOy}px)
                    </label>
                    <input
                      type="range"
                      min={-Math.max(1, geometryInfo.maxOy)}
                      max={Math.max(1, geometryInfo.maxOy)}
                      disabled={geometryInfo.maxOy === 0}
                      value={offsetY}
                      onChange={(e) =>
                        setOffsetY(clampOffsetPair(offsetX, Number(e.target.value)).oy)
                      }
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
                    <label>Color Base</label>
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
                        <strong>Relleno Ambiental Difuminado en Bordes</strong> (permite ver tu imagen completa al 100% sin barras oscuras a los lados)
                      </label>
                    </div>
                    <div className="form-row" style={{ marginTop: '8px' }}>
                      <label>
                        Oscurecimiento Suave para Texto sobre el Banner ({bannerOverlayDim}%)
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
                      El tope automático garantiza que tu avatar siempre esté 100% cubierto por la imagen sin espacios vacíos.
                    </small>
                  ) : (
                    <small style={{ color: 'var(--text-muted)' }}>
                      Pulsa <strong>&ldquo;🖼 Ver Imagen Completa (100%)&rdquo;</strong> para que toda tu ilustración se vea completa en el banner.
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
            ✓ Aplicar al {mode === 'avatar' ? 'Avatar de Perfil' : 'Banner del Estudio'}
          </button>
        </div>
      </div>
    </div>
  );
};
