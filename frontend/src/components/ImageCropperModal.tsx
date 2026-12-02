import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api';
import { AvatarShape, ImageCropSettings, RecentProjectItem } from '../types';

interface ImageCropperModalProps {
  language?: 'es' | 'en';
  mode: 'avatar' | 'banner';
  initialSourceDataUrl: string;
  initialCrop?: ImageCropSettings;
  initialAvatarShape?: AvatarShape;
  initialBannerOverlayDim?: number;
  recentProjects?: RecentProjectItem[];
  onApply: (result: {
    croppedDataUrl: string;
    sourceDataUrl: string;
    crop: ImageCropSettings;
    avatarShape?: AvatarShape;
    bannerOverlayDim?: number;
    bannerFitMode?: 'full' | 'cover';
  }) => void;
  onClose: () => void;
}

export const ImageCropperModal: React.FC<ImageCropperModalProps> = ({
  language,
  mode,
  initialSourceDataUrl,
  initialCrop,
  initialAvatarShape = 'circle',
  initialBannerOverlayDim = 28,
  recentProjects = [],
  onApply,
  onClose
}) => {
  const tr = (es: string,en: string) => language==='en' ? en : es;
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
  const [avatarShape, setAvatarShape] = useState<AvatarShape>(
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

  const stageW = mode === 'avatar' ? 420 : 620;
  const stageH = mode === 'avatar' ? 320 : 300;
  const cropW = mode === 'avatar' ? 220 : 540;
  const cropH = mode === 'avatar' ? 220 : 196;
  const cropX = Math.round((stageW - cropW) / 2);
  const cropY = Math.round((stageH - cropH) / 2);

  const outW = mode === 'avatar' ? 256 : 1080;
  const outH = mode === 'avatar' ? 256 : 392;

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

    const minZoom = 1;
    const activeZoom = Math.max(minZoom, zoom);

    const drawW = effW * baseCoverScale * activeZoom;
    const drawH = effH * baseCoverScale * activeZoom;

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
      const minZ = 1;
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

        const safeZ = Math.max(1.0, initialCrop?.zoom ?? 1.15);
        setZoom(safeZ);
        const drawW = img.width * baseCover * safeZ;
        const drawH = img.height * baseCover * safeZ;
        const limX = Math.max(0, Math.floor((drawW - cropW) / 2));
        const limY = Math.max(0, Math.floor((drawH - cropH) / 2));
        setOffsetX((prev) => Math.max(-limX, Math.min(limX, prev)));
        setOffsetY((prev) => Math.max(-limY, Math.min(limY, prev)));
      } else {

        if (!initialCrop) {
          setZoom(1);
          setOffsetX(0);
          setOffsetY(0);
        } else {
          const safeZ = Math.max(1, initialCrop.zoom);
          setZoom(safeZ);
        }
      }

      setImgReadyTick((t) => t + 1);
    };
    img.src = sourceDataUrl;
  }, [sourceDataUrl, initialCrop, mode, cropW, cropH]);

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
      const activeZoom = Math.max(1, zoom);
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

  useEffect(() => {
    const stageCanvas = stageCanvasRef.current;
    const prevCanvas = previewCanvasRef.current;
    const img = loadedImageRef.current;
    if (!stageCanvas || !prevCanvas) return;

    const sCtx = stageCanvas.getContext('2d');
    const pCtx = prevCanvas.getContext('2d');
    if (!sCtx || !pCtx) return;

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
      bannerFitMode: mode === 'banner' ? 'cover' : undefined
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
                ? tr('Encuadrar avatar','Crop avatar')
                : tr('Encuadrar banner','Crop banner')}
            </h3>
          </div>
          <button type="button" className="btn-icon" onClick={onClose}>
            ✕
          </button>
        </div>

        <div className="modal-body">
          <div className="cropper-split-layout">

            <div className="cropper-stage-column">
              <div className="cropper-stage-header">
                <span>
                  🖱 <strong>{tr("Arrastra la imagen", "Drag the image")}</strong> {tr("(tope automático para no salirte de los bordes) ·", "within the crop boundaries ·")}{' '}
                  <strong>Rueda</strong> {tr("para Zoom", "to zoom")}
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
                  {tr("📁 Elegir otra imagen de mi PC...", "Choose an image…")}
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

              <div className="cropper-quick-presets">
                <span className="subtool-label">{tr("Encuadre Rápido:", "Quick framing")}</span>
                {mode === 'banner' && (
                  <button
                    type="button"
                    className={`subtool-chip ${
                      Math.abs(zoom - geometryInfo.fullFitZoom) < 0.04 ? 'active' : ''
                    }`}
                    onClick={() => {
                      setZoom(1);
                      setOffsetX(0);
                      setOffsetY(0);
                      setAmbientBlurFill(true);
                    }}
                    title="Encaja el 100% del alto y ancho de tu imagen para que se vea completa de principio a fin"
                  >
                    {tr("Centrar encuadre", "Center crop")}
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
                  {tr("Enfocar Rostro / Parte Superior", "Focus on face")}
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
                  {tr("Detalle Cercano (2.4x)", "Close-up (2.4×)")}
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
                  {tr("⇄ Espejo", "Mirror")}
                </button>
              </div>

              {recentProjects.length > 0 && (
                <div className="cropper-gallery-strip">
                  <small>{tr("O elige cualquiera de tus obras para recortar una sección:", "Or crop one of your artworks")}</small>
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

            <div className="cropper-controls-column">
              <div className="fx-section">
                <h4>
                  {tr("1. Zoom y Desplazamiento", "Zoom and position")}{' '}
                  {mode === 'avatar' && (
                    <span style={{ color: 'var(--accent-emerald)', fontSize: '10.5px' }}>
                      {tr("(✓ Tope de Bordes Activo)", "Edge limits enabled")}
                    </span>
                  )}
                </h4>
                <div className="form-row">
                  <label>
                    {tr("Zoom / Acercamiento:", "Zoom")} {Math.round(zoom * 100)}%{' '}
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
                      {tr("Posición Horizontal (", "Horizontal position (")}{offsetX} {tr("px · Tope ±", "px · limit ±")}{geometryInfo.maxOx}px)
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
                      {tr("Posición Vertical (", "Vertical position (")}{offsetY} {tr("px · Tope ±", "px · limit ±")}{geometryInfo.maxOy}px)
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
                    <label>{tr("Filtro de Escalado", "Scaling filter")}</label>
                    <div className="segmented-group">
                      <button
                        type="button"
                        className={pixelated ? 'active' : ''}
                        onClick={() => setPixelated(true)}
                      >
                        {tr("Pixel Art Nítido", "Sharp pixels")}
                      </button>
                      <button
                        type="button"
                        className={!pixelated ? 'active' : ''}
                        onClick={() => setPixelated(false)}
                      >
                        {tr("Foto Suave", "Smooth photo")}
                      </button>
                    </div>
                  </div>

                  <div className="form-row">
                    <label>{tr("Color Base", "Base color")}</label>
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
                    <label>{tr("Forma del Marco de tu Imagen de Perfil", "Avatar frame shape")}</label>
                    <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                      {(
                        [
                          ['circle', '● Círculo'],
                          ['rounded', '▢ Cuadrado Suave'],
                          ['diamond', '❖ Diamante'],
                          ['hexagon', '⬡ Hexágono'],
                          ['octagon', '⯃ Octágono'],
                          ['shield', '🛡 Escudo'],
                          ['pixel-box', '🕹 Pixel']
                        ] as Array<[AvatarShape, string]>
                      ).map(([id, label]) => (
                        <button
                          key={id}
                          type="button"
                          className={`subtool-chip ${avatarShape === id ? 'active' : ''}`}
                          onClick={() => setAvatarShape(id)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {mode === 'banner' && (
                  <>

                    <div className="form-row" style={{ marginTop: '8px' }}>
                      <label>
                        {tr("Oscurecimiento Suave para Texto sobre el Banner (", "Banner shading (")}{bannerOverlayDim}%)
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
                <h4>{tr("2. Vista Previa en Tiempo Real", "Live preview")}</h4>
                <div className="cropper-live-preview-box">
                  <canvas
                    ref={previewCanvasRef}
                    className={`cropper-output-preview ${
                      mode === 'avatar' ? `shape-${avatarShape}` : 'banner-output-preview'
                    }`}
                  />
                  {mode === 'avatar' ? (
                    <small style={{ color: 'var(--text-muted)' }}>
                      {tr("El tope automático garantiza que tu avatar siempre esté 100% cubierto por la imagen sin espacios vacíos.", "Your avatar always fills the frame.")}
                    </small>
                  ) : (
                    <small style={{ color: 'var(--text-muted)' }}>
                      Pulsa <strong>&ldquo;Centrar encuadre&rdquo;</strong> para centrar la imagen y cubrir todo el banner.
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
