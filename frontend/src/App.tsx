import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api';
import { ColorStudio } from './components/ColorStudio';
import { ActionSvg, BrushShapeSvg, ToolSvgIcon } from './components/Icons';
import {
  ExportStudioModal,
  FxStudioModal,
  NewProjectModal,
  PreferencesModal,
  ResizeSpriteModal
} from './components/Modals';
import { QuickGuideModal } from './components/QuickGuideModal';
import {
  BUILT_IN_PALETTES,
  applyDropShadowClient,
  applyGrayscaleClient,
  applyHsbClient,
  applyInvertClient,
  applyOutlineClient,
  base64ToBytes,
  blendLayerOntoBuffer,
  bytesToBase64,
  celKey,
  centerBufferContentClient,
  compositeFrameClient,
  computeMagicWandBounds,
  createBlankProjectClient,
  cropProjectToBoundsClient,
  expandSymmetryPoints,
  filterPixelPerfectStroke,
  flipBufferHorizontalClient,
  flipBufferVerticalClient,
  floodFillClient,
  generateShadingRampClient,
  getBresenhamLine,
  getEffectiveFrameId,
  getEllipsePoints,
  getRectanglePoints,
  hexToRgba,
  renderDitherGradientOnBuffer,
  resizeProjectCanvasClient,
  resolveCelClient,
  rgbaToHex,
  rotateBuffer90Client,
  scaleProjectNearestClient,
  shiftBufferWrapClient,
  stampBrushOnBuffer
} from './pixelCore';
import {
  AnimationDirection,
  BlendMode,
  BrushShape,
  DitherMode,
  InkMode,
  PalettePreset,
  SelectionBounds,
  ShadingRamp,
  SpriteCel,
  SpriteFrame,
  SpriteLayer,
  SpriteProject,
  SpriteSlice,
  TiledMode,
  ToolId,
  WorkspacePreferences
} from './types';

interface HistoryEntry {
  cels: Record<string, SpriteCel>;
  layers: SpriteLayer[];
  frames: SpriteFrame[];
  width: number;
  height: number;
}

interface PixelClipboard {
  w: number;
  h: number;
  x: number;
  y: number;
  bytes: Uint8ClampedArray;
}

const LAYER_COLOR_TAGS = [
  '',
  '#F43F5E', // Coral
  '#38BDF8', // Cyan
  '#10B981', // Emerald
  '#F59E0B', // Amber
  '#A855F7'  // Violet
];

const TOOL_LIST: Array<{
  id: ToolId;
  shortName: string;
  label: string;
  key: string;
  tip: string;
}> = [
  {
    id: 'pencil',
    shortName: 'Lápiz',
    label: 'Lápiz Pixel Art',
    key: 'B',
    tip: 'Clic Izq: Pinta con Color 1° · Clic Der: Pinta con Color 2° · Alt+Clic: Captura color del lienzo.'
  },
  {
    id: 'eraser',
    shortName: 'Borrador',
    label: 'Borrador',
    key: 'E',
    tip: 'Arrastra sobre los píxeles de la capa activa para devolverlos a transparente.'
  },
  {
    id: 'eyedropper',
    shortName: 'Gotero',
    label: 'Cuentagotas',
    key: 'I',
    tip: 'Clic Izq: Captura Color 1° Primario · Clic Der: Captura Color 2° Secundario.'
  },
  {
    id: 'bucket',
    shortName: 'Cubeta',
    label: 'Cubeta de Relleno',
    key: 'G',
    tip: 'Clic Izq: Rellena con Color 1° · Clic Der: Color 2° · Respeta bordes de todas las capas visibles si "Muestrear Todas las Capas" está activo.'
  },
  {
    id: 'gradient',
    shortName: 'Degradado',
    label: 'Degradado con Trama',
    key: 'D',
    tip: 'Arrastra de un punto a otro para crear una transición entre Color 1° y Color 2° usando la matriz de Trama (Dither) elegida.'
  },
  {
    id: 'line',
    shortName: 'Línea',
    label: 'Línea Recta',
    key: 'L',
    tip: 'Haz clic y arrastra para trazar una línea recta pixelada perfecta entre dos puntos.'
  },
  {
    id: 'rect',
    shortName: 'Rectángulo',
    label: 'Rectángulo Contorno',
    key: 'U',
    tip: 'Arrastra para dibujar el borde de un rectángulo con el grosor del pincel actual.'
  },
  {
    id: 'filledRect',
    shortName: 'Rect. Relleno',
    label: 'Rectángulo Relleno',
    key: '⇧U',
    tip: 'Arrastra para dibujar una caja sólida rellena con Color 1° (Izq) o Color 2° (Der).'
  },
  {
    id: 'ellipse',
    shortName: 'Elipse',
    label: 'Elipse Contorno',
    key: 'O',
    tip: 'Arrastra para trazar el contorno de un círculo o elipse pixelada.'
  },
  {
    id: 'filledEllipse',
    shortName: 'Elipse Rell.',
    label: 'Elipse Rellena',
    key: '⇧O',
    tip: 'Arrastra para dibujar un círculo o elipse completamente rellena.'
  },
  {
    id: 'shading',
    shortName: 'Sombreado',
    label: 'Pincel de Sombreado',
    key: 'S',
    tip: 'Usa la Rampa Hue-Shift activa · Clic Izq sobre píxeles: Ilumina (+1 paso) · Clic Der: Oscurece (-1 paso).'
  },
  {
    id: 'jumble',
    shortName: 'Mezclar',
    label: 'Mezclador (Jumble)',
    key: 'J',
    tip: 'Arrastra sobre hojas, tierra o cabello para entremezclar orgánicamente los píxeles vecinos.'
  },
  {
    id: 'selectRect',
    shortName: 'Selección',
    label: 'Selección Rectangular',
    key: 'M',
    tip: 'Arrastra para delimitar un área · Solo podrás pintar dentro de ella y puedes Copiar (Ctrl+C), Cortar (Ctrl+X), Pegar (Ctrl+V) o Recortar.'
  },
  {
    id: 'magicWand',
    shortName: 'Varita',
    label: 'Varita Mágica',
    key: 'W',
    tip: 'Haz clic sobre cualquier región de color para seleccionarla automáticamente según la Tolerancia.'
  },
  {
    id: 'move',
    shortName: 'Mover',
    label: 'Mover Celda',
    key: 'V',
    tip: 'Arrastra en el lienzo para desplazar todos los píxeles de la celda activa.'
  },
  {
    id: 'slice',
    shortName: 'Hitbox',
    label: 'Definir Slice / Hitbox',
    key: 'K',
    tip: 'Arrastra para marcar una región con nombre (ej. hitbox, pivote) que se exportará en el Atlas JSON.'
  },
  {
    id: 'hand',
    shortName: 'Mano',
    label: 'Mano (Mover Vista)',
    key: 'H',
    tip: 'Arrastra para desplazar la cámara por el lienzo (también puedes arrastrar con el botón central de la rueda).'
  }
];

function choosePreferredDrawingLayerId(proj: SpriteProject): string {
  if (!proj.layers || proj.layers.length === 0) return '';
  const bodyLayer = proj.layers.find(
    (l) => l.visible && !l.locked && (l.id.includes('body') || l.name.toLowerCase().includes('guardi'))
  );
  if (bodyLayer) return bodyLayer.id;
  for (let i = proj.layers.length - 1; i >= 0; i--) {
    if (proj.layers[i].visible && !proj.layers[i].locked) {
      return proj.layers[i].id;
    }
  }
  return proj.layers[proj.layers.length - 1].id;
}

export const App: React.FC = () => {
  const [projects, setProjects] = useState<SpriteProject[]>([createBlankProjectClient()]);
  const [activeTabIdx, setActiveTabIdx] = useState<number>(0);
  const project = projects[Math.min(activeTabIdx, projects.length - 1)] || projects[0];

  const [palettes, setPalettes] = useState<PalettePreset[]>(BUILT_IN_PALETTES);
  const [preferences, setPreferences] = useState<WorkspacePreferences>({
    language: 'es',
    theme: 'obsidian',
    accentColor: '#F59E0B',
    showToolLabels: true,
    showContextualTips: true,
    showCrosshair: false,
    timelineHeight: 250,
    defaultCanvasWidth: 32,
    defaultCanvasHeight: 32,
    defaultFps: 10,
    autosaveIntervalSec: 30,
    pixelPerfectDefault: true,
    confirmBeforeDelete: true
  });
  const [dataDirectory, setDataDirectory] = useState<string>('');
  const [appVersion, setAppVersion] = useState<string>('0.1.2');

  // Panel visibility & layout customization
  const [showLeftDock, setShowLeftDock] = useState<boolean>(true);
  const [showRightDock, setShowRightDock] = useState<boolean>(true);
  const [timelineHeight, setTimelineHeight] = useState<number>(250);
  const isResizingTimelineRef = useRef<boolean>(false);

  // Layer Solo, Search & Filter for projects with many layers
  const [soloLayerId, setSoloLayerId] = useState<string | null>(null);
  const [layerSearchQuery, setLayerSearchQuery] = useState<string>('');
  const [layerColorFilter, setLayerColorFilter] = useState<string>('');
  const [focusActiveTagFrames, setFocusActiveTagFrames] = useState<boolean>(false);

  // Active layer, frame, and playback
  const [activeLayerId, setActiveLayerId] = useState<string>(() =>
    choosePreferredDrawingLayerId(project)
  );
  const [activeFrameIdx, setActiveFrameIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [previewTagId, setPreviewTagId] = useState<string>('all');
  const [previewScale, setPreviewScale] = useState<number>(3);
  const [previewFrameIdx, setPreviewFrameIdx] = useState<number>(0);

  // Active Tool & Sub-toolbar Settings
  const [activeTool, setActiveTool] = useState<ToolId>('pencil');
  const [brushSize, setBrushSize] = useState<number>(1);
  const [brushShape, setBrushShape] = useState<BrushShape>('square');
  const [pixelPerfect, setPixelPerfect] = useState<boolean>(true);
  const [inkMode, setInkMode] = useState<InkMode>('simple');
  const [ditherMode, setDitherMode] = useState<DitherMode>('none');
  const [radialGradient, setRadialGradient] = useState<boolean>(false);
  const [fillContiguous, setFillContiguous] = useState<boolean>(true);
  const [fillTolerance, setFillTolerance] = useState<number>(0);
  const [sampleAllLayers, setSampleAllLayers] = useState<boolean>(true);
  const [eightConnectedFill, setEightConnectedFill] = useState<boolean>(false);

  // Colors, Recent History & Shading Ramp
  const [primaryColor, setPrimaryColor] = useState<string>('#F05B4F');
  const [secondaryColor, setSecondaryColor] = useState<string>('#293040');
  const [recentColors, setRecentColors] = useState<string[]>([
    '#F05B4F',
    '#FFF0A8',
    '#38BDF8',
    '#10B981',
    '#92A3C4',
    '#0B0D13'
  ]);
  const [activeRampIdx, setActiveRampIdx] = useState<number>(0);
  const [colorAlpha, setColorAlpha] = useState<number>(255);

  const pushRecentColor = useCallback((hex: string) => {
    const clean = hex.toUpperCase();
    setRecentColors((prev) => [clean, ...prev.filter((c) => c.toUpperCase() !== clean)].slice(0, 12));
  }, []);

  // Selection & Clipboard
  const [selectionBounds, setSelectionBounds] = useState<SelectionBounds | null>(null);
  const [clipboard, setClipboard] = useState<PixelClipboard | null>(null);

  // Viewport Zoom & Pan
  const [zoom, setZoom] = useState<number>(14);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [hoverPixel, setHoverPixel] = useState<{ x: number; y: number } | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>(
    'Tesela listo · Usa las pestañas de animación o el buscador de capas para cambiar rápidamente'
  );

  // Undo / Redo Stacks per project ID
  const [undoMap, setUndoMap] = useState<Record<string, HistoryEntry[]>>({});
  const [redoMap, setRedoMap] = useState<Record<string, HistoryEntry[]>>({});

  // Modals
  const [showNewModal, setShowNewModal] = useState<boolean>(false);
  const [showResizeModal, setShowResizeModal] = useState<boolean>(false);
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [showFxModal, setShowFxModal] = useState<boolean>(false);
  const [showPrefsModal, setShowPrefsModal] = useState<boolean>(false);
  const [showGuideModal, setShowGuideModal] = useState<boolean>(false);

  // New Tag Creator state in right panel
  const [newTagName, setNewTagName] = useState<string>('');
  const [newTagFrom, setNewTagFrom] = useState<number>(1);
  const [newTagTo, setNewTagTo] = useState<number>(2);
  const [newTagDir, setNewTagDir] = useState<AnimationDirection>('forward');

  // Canvas & interaction refs
  const mainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportContainerRef = useRef<HTMLDivElement | null>(null);

  const isDraggingRef = useRef<boolean>(false);
  const dragButtonRef = useRef<number>(0);
  const dragStartPixelRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragStartPanRef = useRef<{ x: number; y: number; clientX: number; clientY: number }>({
    x: 0,
    y: 0,
    clientX: 0,
    clientY: 0
  });
  const strokePointsRef = useRef<Array<{ x: number; y: number }>>([]);
  const baseCelBytesRef = useRef<Uint8ClampedArray | null>(null);
  const workingCelBytesRef = useRef<Uint8ClampedArray | null>(null);
  const [liveBufferTick, setLiveBufferTick] = useState<number>(0);

  // Load workspace from backend on mount
  useEffect(() => {
    api.loadWorkspace().then((res) => {
      if (res.workspace?.activeProject) {
        const loaded = res.workspace.activeProject;
        setProjects([loaded]);
        setActiveTabIdx(0);
        setActiveLayerId(choosePreferredDrawingLayerId(loaded));
        setActiveFrameIdx(0);
      }
      if (res.builtInPalettes?.length) {
        setPalettes(res.builtInPalettes);
      }
      if (res.workspace?.preferences) {
        const prefs = {
          showToolLabels: true,
          showContextualTips: true,
          accentColor: '#F59E0B',
          timelineHeight: 250,
          ...res.workspace.preferences
        };
        setPreferences(prefs);
        setPixelPerfect(prefs.pixelPerfectDefault);
        if (prefs.timelineHeight) setTimelineHeight(prefs.timelineHeight);
      }
      setDataDirectory(res.dataDirectory || '');
      setAppVersion(res.version || '0.1.2');
    });
  }, []);

  // Drag-resize handler for Timeline Height
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!isResizingTimelineRef.current) return;
      const newH = Math.max(150, Math.min(520, window.innerHeight - e.clientY));
      setTimelineHeight(newH);
    };
    const onUp = () => {
      if (isResizingTimelineRef.current) {
        isResizingTimelineRef.current = false;
        setPreferences((prev) => ({ ...prev, timelineHeight }));
      }
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [timelineHeight]);

  // Ensure valid active layer and frame when switching projects
  useEffect(() => {
    if (!project) return;
    if (!project.layers.some((l) => l.id === activeLayerId)) {
      setActiveLayerId(choosePreferredDrawingLayerId(project));
    }
    if (activeFrameIdx >= project.frames.length) {
      setActiveFrameIdx(Math.max(0, project.frames.length - 1));
    }
  }, [project, activeLayerId, activeFrameIdx]);

  // Project adjusted for Solo Layer mode (if Solo is active on a layer, only that layer is visible on canvas)
  const effectiveRenderProject = useMemo<SpriteProject>(() => {
    if (!soloLayerId || !project.layers.some((l) => l.id === soloLayerId)) {
      return project;
    }
    return {
      ...project,
      layers: project.layers.map((l) => ({
        ...l,
        visible: l.id === soloLayerId
      }))
    };
  }, [project, soloLayerId]);

  const fitCanvasToViewport = useCallback(
    (targetW = project.width, targetH = project.height) => {
      const container = viewportContainerRef.current;
      if (!container) {
        setZoom(targetW <= 32 ? 14 : targetW <= 64 ? 8 : 4);
        setPan({ x: 0, y: 0 });
        return;
      }
      const availW = Math.max(200, container.clientWidth - 48);
      const availH = Math.max(200, container.clientHeight - 48);
      const multX = project.tiledMode === 'x' || project.tiledMode === 'both' ? 3 : 1;
      const multY = project.tiledMode === 'y' || project.tiledMode === 'both' ? 3 : 1;
      const ideal = Math.floor(
        Math.min(availW / (targetW * multX), availH / (targetH * multY))
      );
      setZoom(Math.max(1, Math.min(48, ideal)));
      setPan({ x: 0, y: 0 });
    },
    [project.width, project.height, project.tiledMode]
  );

  const updateActiveProject = useCallback(
    (updater: (prev: SpriteProject) => SpriteProject, recordHistory = false) => {
      setProjects((prevList) => {
        const idx = Math.min(activeTabIdx, prevList.length - 1);
        const current = prevList[idx];
        if (!current) return prevList;

        if (recordHistory) {
          const snap: HistoryEntry = {
            cels: JSON.parse(JSON.stringify(current.cels)),
            layers: JSON.parse(JSON.stringify(current.layers)),
            frames: JSON.parse(JSON.stringify(current.frames)),
            width: current.width,
            height: current.height
          };
          setUndoMap((u) => ({
            ...u,
            [current.id]: [...(u[current.id] || []).slice(-35), snap]
          }));
          setRedoMap((r) => ({ ...r, [current.id]: [] }));
        }

        const nextProj = updater(current);
        const copy = [...prevList];
        copy[idx] = { ...nextProj, updatedAt: new Date().toISOString() };
        return copy;
      });
    },
    [activeTabIdx]
  );

  // Persist workspace changes periodically
  useEffect(() => {
    const timer = setTimeout(() => {
      api.saveWorkspace({
        schemaVersion: 1,
        preferences,
        recentProjects: [],
        customPalettes: [],
        activeProject: project
      });
    }, 1200);
    return () => clearTimeout(timer);
  }, [project, preferences]);

  const handleUndo = useCallback(() => {
    const stack = undoMap[project.id] || [];
    if (stack.length === 0) return;
    const prevSnap = stack[stack.length - 1];
    const currentSnap: HistoryEntry = {
      cels: JSON.parse(JSON.stringify(project.cels)),
      layers: JSON.parse(JSON.stringify(project.layers)),
      frames: JSON.parse(JSON.stringify(project.frames)),
      width: project.width,
      height: project.height
    };
    setUndoMap((u) => ({ ...u, [project.id]: stack.slice(0, -1) }));
    setRedoMap((r) => ({
      ...r,
      [project.id]: [...(r[project.id] || []), currentSnap]
    }));
    updateActiveProject((p) => ({
      ...p,
      width: prevSnap.width,
      height: prevSnap.height,
      layers: prevSnap.layers,
      frames: prevSnap.frames,
      cels: prevSnap.cels
    }));
    setStatusMessage('Deshacer aplicado (Ctrl+Z)');
  }, [project, undoMap, updateActiveProject]);

  const handleRedo = useCallback(() => {
    const stack = redoMap[project.id] || [];
    if (stack.length === 0) return;
    const nextSnap = stack[stack.length - 1];
    const currentSnap: HistoryEntry = {
      cels: JSON.parse(JSON.stringify(project.cels)),
      layers: JSON.parse(JSON.stringify(project.layers)),
      frames: JSON.parse(JSON.stringify(project.frames)),
      width: project.width,
      height: project.height
    };
    setRedoMap((r) => ({ ...r, [project.id]: stack.slice(0, -1) }));
    setUndoMap((u) => ({
      ...u,
      [project.id]: [...(u[project.id] || []), currentSnap]
    }));
    updateActiveProject((p) => ({
      ...p,
      width: nextSnap.width,
      height: nextSnap.height,
      layers: nextSnap.layers,
      frames: nextSnap.frames,
      cels: nextSnap.cels
    }));
    setStatusMessage('Rehacer aplicado (Ctrl+Y)');
  }, [project, redoMap, updateActiveProject]);

  // Animation playback sequence
  const playbackSequence = useMemo(() => {
    const total = project.frames.length;
    if (total === 0) return [0];
    if (previewTagId === 'all') {
      return project.frames.map((_, i) => i);
    }
    const tag = project.tags.find((t) => t.id === previewTagId);
    if (!tag) return project.frames.map((_, i) => i);
    const start = Math.max(0, Math.min(total - 1, tag.fromFrame));
    const end = Math.max(start, Math.min(total - 1, tag.toFrame));
    const seq: number[] = [];
    for (let i = start; i <= end; i++) seq.push(i);
    if (tag.direction === 'reverse') return [...seq].reverse();
    if (tag.direction === 'pingpong' && seq.length > 2) {
      return [...seq, ...seq.slice(1, -1).reverse()];
    }
    return seq;
  }, [project.frames, project.tags, previewTagId]);

  // Visible frames in the timeline (supports focusing only on the selected Animation Tag!)
  const visibleTimelineFrames = useMemo(() => {
    const all = project.frames.map((frame, fIdx) => ({ frame, fIdx }));
    if (!focusActiveTagFrames || previewTagId === 'all') return all;
    const tag = project.tags.find((t) => t.id === previewTagId);
    if (!tag) return all;
    return all.filter(({ fIdx }) => fIdx >= tag.fromFrame && fIdx <= tag.toFrame);
  }, [project.frames, project.tags, focusActiveTagFrames, previewTagId]);

  // Visible layers in the timeline (supports search query & color tag filtering!)
  const visibleTimelineLayers = useMemo(() => {
    const reversed = [...project.layers].reverse();
    return reversed.filter((layer) => {
      if (
        layerSearchQuery.trim() &&
        !layer.name.toLowerCase().includes(layerSearchQuery.trim().toLowerCase())
      ) {
        return false;
      }
      if (layerColorFilter && (layer.colorTag || '') !== layerColorFilter) {
        return false;
      }
      return true;
    });
  }, [project.layers, layerSearchQuery, layerColorFilter]);

  const [seqPointer, setSeqPointer] = useState<number>(0);

  useEffect(() => {
    const currentFrame = playbackSequence[seqPointer % playbackSequence.length] ?? 0;
    setPreviewFrameIdx(currentFrame);
    if (isPlaying) {
      setActiveFrameIdx(currentFrame);
    }
  }, [seqPointer, playbackSequence, isPlaying]);

  useEffect(() => {
    if (!isPlaying) return;
    const currentFrame = project.frames[previewFrameIdx];
    const baseDelay = Math.max(20, currentFrame?.durationMs || 100);
    const delay = Math.max(15, Math.round(baseDelay / playbackSpeed));
    const timer = setTimeout(() => {
      setSeqPointer((p) => (p + 1) % Math.max(1, playbackSequence.length));
    }, delay);
    return () => clearTimeout(timer);
  }, [isPlaying, previewFrameIdx, project.frames, playbackSequence.length, playbackSpeed]);

  useEffect(() => {
    if (isPlaying) return;
    setPreviewFrameIdx(activeFrameIdx);
  }, [activeFrameIdx, isPlaying]);

  const activeRamp = useMemo(() => {
    if (project.ramps && project.ramps[activeRampIdx]) {
      return project.ramps[activeRampIdx].colors;
    }
    return generateShadingRampClient(primaryColor, 7, 18);
  }, [project.ramps, activeRampIdx, primaryColor]);

  const currentFrameComposite = useMemo(
    () => compositeFrameClient(effectiveRenderProject, activeFrameIdx),
    [effectiveRenderProject, activeFrameIdx]
  );

  const hoverColorHex = useMemo(() => {
    if (!hoverPixel) return null;
    if (
      hoverPixel.x < 0 ||
      hoverPixel.y < 0 ||
      hoverPixel.x >= project.width ||
      hoverPixel.y >= project.height
    ) {
      return null;
    }
    const idx = (hoverPixel.y * project.width + hoverPixel.x) * 4;
    if (currentFrameComposite[idx + 3] === 0) return 'Transparente';
    return rgbaToHex({
      r: currentFrameComposite[idx],
      g: currentFrameComposite[idx + 1],
      b: currentFrameComposite[idx + 2],
      a: 255
    });
  }, [hoverPixel, project.width, project.height, currentFrameComposite]);

  // Render Main Interactive Canvas
  useEffect(() => {
    const canvas = mainCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height, grid, tiledMode, onionSkin, symmetry } = effectiveRenderProject;
    const tileMultX = tiledMode === 'x' || tiledMode === 'both' ? 3 : 1;
    const tileMultY = tiledMode === 'y' || tiledMode === 'both' ? 3 : 1;

    const displayW = Math.max(1, Math.round(width * tileMultX * zoom));
    const displayH = Math.max(1, Math.round(height * tileMultY * zoom));
    if (canvas.width !== displayW || canvas.height !== displayH) {
      canvas.width = displayW;
      canvas.height = displayH;
    }

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, displayW, displayH);

    // 1. Checkerboard background
    const chk = Math.max(1, grid.checkerSize || 4) * zoom;
    for (let y = 0; y < displayH; y += chk) {
      for (let x = 0; x < displayW; x += chk) {
        const isEven = (Math.floor(x / chk) + Math.floor(y / chk)) % 2 === 0;
        ctx.fillStyle = isEven ? grid.checkerColorA || '#1E222D' : grid.checkerColorB || '#151821';
        ctx.fillRect(x, y, chk, chk);
      }
    }

    const activeFrame = effectiveRenderProject.frames[activeFrameIdx];
    const effectiveFrameId = activeFrame
      ? getEffectiveFrameId(effectiveRenderProject, activeLayerId, activeFrame.id)
      : '';

    const overrideCel =
      isDraggingRef.current && workingCelBytesRef.current && activeFrame
        ? {
            layerId: activeLayerId,
            frameId: effectiveFrameId,
            bytes: workingCelBytesRef.current
          }
        : undefined;

    const drawRgbaBuffer = (
      rgba: Uint8ClampedArray,
      tint?: { r: number; g: number; b: number },
      alpha = 1
    ) => {
      const off = document.createElement('canvas');
      off.width = width;
      off.height = height;
      const offCtx = off.getContext('2d');
      if (!offCtx) return;
      const imgData = offCtx.createImageData(width, height);
      if (tint) {
        for (let i = 0; i < rgba.length; i += 4) {
          if (rgba[i + 3] === 0) continue;
          imgData.data[i] = Math.round(rgba[i] * 0.35 + tint.r * 0.65);
          imgData.data[i + 1] = Math.round(rgba[i + 1] * 0.35 + tint.g * 0.65);
          imgData.data[i + 2] = Math.round(rgba[i + 2] * 0.35 + tint.b * 0.65);
          imgData.data[i + 3] = rgba[i + 3];
        }
      } else {
        imgData.data.set(rgba);
      }
      offCtx.putImageData(imgData, 0, 0);

      ctx.save();
      ctx.globalAlpha = alpha;
      for (let ty = 0; ty < tileMultY; ty++) {
        for (let tx = 0; tx < tileMultX; tx++) {
          const isCenterTile =
            (tileMultX === 1 || tx === 1) && (tileMultY === 1 || ty === 1);
          ctx.globalAlpha = isCenterTile ? alpha : alpha * 0.65;
          ctx.drawImage(
            off,
            tx * width * zoom,
            ty * height * zoom,
            width * zoom,
            height * zoom
          );
        }
      }
      ctx.restore();
    };

    // 2. Onion Skinning
    if (onionSkin.enabled && effectiveRenderProject.frames.length > 1) {
      for (let p = onionSkin.prevFrames; p >= 1; p--) {
        const idx = activeFrameIdx - p;
        if (idx >= 0) {
          const buf = compositeFrameClient(effectiveRenderProject, idx);
          const fade = (onionSkin.maxOpacity || 0.35) * (1 - (p - 1) / Math.max(1, onionSkin.prevFrames));
          drawRgbaBuffer(buf, onionSkin.tintModes ? { r: 244, g: 63, b: 94 } : undefined, fade);
        }
      }
      for (let n = onionSkin.nextFrames; n >= 1; n--) {
        const idx = activeFrameIdx + n;
        if (idx < effectiveRenderProject.frames.length) {
          const buf = compositeFrameClient(effectiveRenderProject, idx);
          const fade = (onionSkin.maxOpacity || 0.35) * (1 - (n - 1) / Math.max(1, onionSkin.nextFrames));
          drawRgbaBuffer(buf, onionSkin.tintModes ? { r: 56, g: 189, b: 248 } : undefined, fade);
        }
      }
    }

    // 3. Active Composite Frame
    const currentComposite = compositeFrameClient(effectiveRenderProject, activeFrameIdx, overrideCel);
    drawRgbaBuffer(currentComposite, undefined, 1);

    const centerOffsetX = (tileMultX === 3 ? 1 : 0) * width * zoom;
    const centerOffsetY = (tileMultY === 3 ? 1 : 0) * height * zoom;

    // 4. Pixel Grid
    if (grid.showPixelGrid && zoom >= 6) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= width * tileMultX; x++) {
        const px = Math.floor(x * zoom) + 0.5;
        ctx.moveTo(px, 0);
        ctx.lineTo(px, displayH);
      }
      for (let y = 0; y <= height * tileMultY; y++) {
        const py = Math.floor(y * zoom) + 0.5;
        ctx.moveTo(0, py);
        ctx.lineTo(displayW, py);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 5. Tile Grid
    if (grid.showTileGrid) {
      const tw = Math.max(2, grid.tileWidth || 16) * zoom;
      const th = Math.max(2, grid.tileHeight || 16) * zoom;
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= displayW; x += tw) {
        ctx.moveTo(Math.floor(x) + 0.5, 0);
        ctx.lineTo(Math.floor(x) + 0.5, displayH);
      }
      for (let y = 0; y <= displayH; y += th) {
        ctx.moveTo(0, Math.floor(y) + 0.5);
        ctx.lineTo(displayW, Math.floor(y) + 0.5);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 6. Tiled Mode center boundary highlight
    if (tileMultX > 1 || tileMultY > 1) {
      ctx.save();
      ctx.strokeStyle = preferences.accentColor || '#F59E0B';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(
        centerOffsetX + 0.5,
        centerOffsetY + 0.5,
        width * zoom - 1,
        height * zoom - 1
      );
      ctx.restore();
    }

    // 7. Symmetry Axes
    if (symmetry.horizontal || symmetry.vertical || symmetry.radial) {
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.lineWidth = 1.5;
      if (symmetry.horizontal || symmetry.radial) {
        ctx.strokeStyle = '#38BDF8';
        const sx = centerOffsetX + symmetry.axisX * zoom;
        ctx.beginPath();
        ctx.moveTo(sx, centerOffsetY);
        ctx.lineTo(sx, centerOffsetY + height * zoom);
        ctx.stroke();
      }
      if (symmetry.vertical || symmetry.radial) {
        ctx.strokeStyle = '#F43F5E';
        const sy = centerOffsetY + symmetry.axisY * zoom;
        ctx.beginPath();
        ctx.moveTo(centerOffsetX, sy);
        ctx.lineTo(centerOffsetX + width * zoom, sy);
        ctx.stroke();
      }
      ctx.restore();
    }

    // 8. Slices / Hitboxes overlay
    if (activeTool === 'slice' || effectiveRenderProject.slices.length > 0) {
      ctx.save();
      for (const s of effectiveRenderProject.slices) {
        const sx = centerOffsetX + s.x * zoom;
        const sy = centerOffsetY + s.y * zoom;
        const sw = s.w * zoom;
        const sh = s.h * zoom;
        ctx.strokeStyle = s.color || '#10B981';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(sx + 0.5, sy + 0.5, sw - 1, sh - 1);
        if (activeTool === 'slice') {
          ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
          ctx.fillRect(sx, sy, sw, sh);
          ctx.fillStyle = s.color || '#10B981';
          ctx.font = '10px sans-serif';
          ctx.fillText(s.name, sx + 4, sy + 12);
        }
      }
      ctx.restore();
    }

    // 9. Active Selection Marquee
    if (selectionBounds) {
      const sx = centerOffsetX + selectionBounds.x * zoom;
      const sy = centerOffsetY + selectionBounds.y * zoom;
      const sw = selectionBounds.w * zoom;
      const sh = selectionBounds.h * zoom;
      ctx.save();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(sx + 0.5, sy + 0.5, sw - 1, sh - 1);
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = '#0B0D13';
      ctx.strokeRect(sx + 0.5, sy + 0.5, sw - 1, sh - 1);
      ctx.restore();
    }

    // 10. Optional Precision Crosshair & Hover Brush Cursor Preview
    if (hoverPixel && !isDraggingRef.current && activeTool !== 'hand') {
      const hx = centerOffsetX + hoverPixel.x * zoom;
      const hy = centerOffsetY + hoverPixel.y * zoom;
      ctx.save();

      if (preferences.showCrosshair) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(hx + zoom / 2, 0);
        ctx.lineTo(hx + zoom / 2, displayH);
        ctx.moveTo(0, hy + zoom / 2);
        ctx.lineTo(displayW, hy + zoom / 2);
        ctx.stroke();
      }

      ctx.strokeStyle = preferences.accentColor || 'rgba(245, 158, 11, 0.95)';
      ctx.lineWidth = 1.25;
      const isSinglePxTool =
        activeTool === 'bucket' ||
        activeTool === 'eyedropper' ||
        activeTool === 'magicWand' ||
        activeTool === 'selectRect' ||
        activeTool === 'slice';
      const effSize = isSinglePxTool ? 1 : brushSize;
      const half = Math.floor(effSize / 2);
      ctx.strokeRect(
        hx - half * zoom + 0.5,
        hy - half * zoom + 0.5,
        effSize * zoom - 1,
        effSize * zoom - 1
      );
      ctx.restore();
    }
  }, [
    effectiveRenderProject,
    activeFrameIdx,
    activeLayerId,
    zoom,
    hoverPixel,
    brushSize,
    activeTool,
    selectionBounds,
    liveBufferTick,
    preferences.accentColor,
    preferences.showCrosshair
  ]);

  // Render Live Preview Mini-Canvas
  useEffect(() => {
    const pCanvas = previewCanvasRef.current;
    if (!pCanvas) return;
    const ctx = pCanvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = project;
    const pw = width * previewScale;
    const ph = height * previewScale;
    if (pCanvas.width !== pw || pCanvas.height !== ph) {
      pCanvas.width = pw;
      pCanvas.height = ph;
    }

    ctx.imageSmoothingEnabled = false;
    const chk = Math.max(4, 4 * previewScale);
    for (let y = 0; y < ph; y += chk) {
      for (let x = 0; x < pw; x += chk) {
        const even = (Math.floor(x / chk) + Math.floor(y / chk)) % 2 === 0;
        ctx.fillStyle = even ? '#1E222D' : '#151821';
        ctx.fillRect(x, y, chk, chk);
      }
    }

    const buf = compositeFrameClient(project, previewFrameIdx);
    const off = document.createElement('canvas');
    off.width = width;
    off.height = height;
    const offCtx = off.getContext('2d');
    if (offCtx) {
      const imgData = offCtx.createImageData(width, height);
      imgData.data.set(buf);
      offCtx.putImageData(imgData, 0, 0);
      ctx.drawImage(off, 0, 0, pw, ph);
    }
  }, [project, previewFrameIdx, previewScale, liveBufferTick]);

  const getCanvasPixelCoords = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } => {
      const canvas = mainCanvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      const tileMultX = project.tiledMode === 'x' || project.tiledMode === 'both' ? 3 : 1;
      const tileMultY = project.tiledMode === 'y' || project.tiledMode === 'both' ? 3 : 1;
      const centerOffsetX = (tileMultX === 3 ? 1 : 0) * project.width * zoom;
      const centerOffsetY = (tileMultY === 3 ? 1 : 0) * project.height * zoom;

      const rawX = Math.floor((clientX - rect.left - centerOffsetX) / zoom);
      const rawY = Math.floor((clientY - rect.top - centerOffsetY) / zoom);
      return { x: rawX, y: rawY };
    },
    [project.width, project.height, project.tiledMode, zoom]
  );

  const commitWorkingBufferToCel = useCallback(
    (finalBytes: Uint8ClampedArray) => {
      const activeFrame = project.frames[activeFrameIdx];
      if (!activeFrame) return;
      const effectiveFrameId = getEffectiveFrameId(project, activeLayerId, activeFrame.id);
      const key = celKey(activeLayerId, effectiveFrameId);
      const encoded = bytesToBase64(finalBytes);

      updateActiveProject((prev) => {
        const existingCel = prev.cels[key];
        return {
          ...prev,
          cels: {
            ...prev.cels,
            [key]: existingCel
              ? { ...existingCel, pixelsBase64: encoded }
              : {
                  id: `cel-${Date.now()}`,
                  layerId: activeLayerId,
                  frameId: effectiveFrameId,
                  linkedFrameId: null,
                  opacity: 255,
                  offsetX: 0,
                  offsetY: 0,
                  pixelsBase64: encoded
                }
          }
        };
      }, true);
    },
    [project, activeFrameIdx, activeLayerId, updateActiveProject]
  );

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const pt = getCanvasPixelCoords(e.clientX, e.clientY);

    if (e.button === 1 || activeTool === 'hand') {
      isDraggingRef.current = true;
      dragButtonRef.current = 1;
      dragStartPanRef.current = {
        x: pan.x,
        y: pan.y,
        clientX: e.clientX,
        clientY: e.clientY
      };
      return;
    }

    const wrapX = project.tiledMode === 'x' || project.tiledMode === 'both';
    const wrapY = project.tiledMode === 'y' || project.tiledMode === 'both';
    const targetX = wrapX ? ((pt.x % project.width) + project.width) % project.width : pt.x;
    const targetY = wrapY ? ((pt.y % project.height) + project.height) % project.height : pt.y;

    if (targetX < 0 || targetY < 0 || targetX >= project.width || targetY >= project.height) {
      return;
    }

    // Alt+Click or Eyedropper picks color from composite frame
    if (e.altKey || activeTool === 'eyedropper') {
      const comp = compositeFrameClient(effectiveRenderProject, activeFrameIdx);
      const idx = (targetY * project.width + targetX) * 4;
      if (comp[idx + 3] > 0) {
        const picked = rgbaToHex({
          r: comp[idx],
          g: comp[idx + 1],
          b: comp[idx + 2],
          a: 255
        });
        if (e.button === 2) {
          setSecondaryColor(picked);
          setStatusMessage(`Color secundario capturado: ${picked}`);
        } else {
          setPrimaryColor(picked);
          setStatusMessage(`Color primario capturado: ${picked}`);
        }
        pushRecentColor(picked);
      }
      return;
    }

    const activeLayer = project.layers.find((l) => l.id === activeLayerId);
    if (!activeLayer || activeLayer.locked || (!activeLayer.visible && soloLayerId !== activeLayerId)) {
      setStatusMessage('La capa activa está bloqueada u oculta. Desbloquéala o elige otra capa.');
      return;
    }

    const activeFrame = project.frames[activeFrameIdx];
    if (!activeFrame) return;

    const resolvedCel = resolveCelClient(project, activeLayerId, activeFrame.id);
    const currentBytes = resolvedCel?.pixelsBase64
      ? base64ToBytes(resolvedCel.pixelsBase64, project.width, project.height)
      : new Uint8ClampedArray(project.width * project.height * 4);

    const isRight = e.button === 2;
    const pRgba = { ...hexToRgba(primaryColor), a: colorAlpha };
    const sRgba = { ...hexToRgba(secondaryColor), a: colorAlpha };
    pushRecentColor(isRight ? secondaryColor : primaryColor);

    if (activeTool === 'bucket') {
      const nextBytes = new Uint8ClampedArray(currentBytes);
      const sampleBuf = sampleAllLayers
        ? compositeFrameClient(effectiveRenderProject, activeFrameIdx)
        : currentBytes;

      const fillTargets = expandSymmetryPoints(
        targetX,
        targetY,
        project.width,
        project.height,
        project.symmetry,
        project.tiledMode
      );

      let totalFilled = 0;
      for (const ft of fillTargets) {
        totalFilled += floodFillClient(
          nextBytes,
          project.width,
          project.height,
          ft.x,
          ft.y,
          isRight ? sRgba : pRgba,
          fillTolerance,
          fillContiguous,
          ditherMode,
          isRight ? pRgba : sRgba,
          {
            sampleBuffer: sampleBuf,
            selectionBounds,
            eightConnected: eightConnectedFill,
            alphaLock: inkMode === 'alphaLock'
          }
        );
      }

      commitWorkingBufferToCel(nextBytes);
      setStatusMessage(
        `Cubeta de relleno: ${totalFilled} píxeles pintados en "${activeLayer.name}" (${
          sampleAllLayers ? 'Muestreo multicapa' : 'Solo capa activa'
        }).`
      );
      return;
    }

    if (activeTool === 'magicWand') {
      const sampleBuf = sampleAllLayers
        ? compositeFrameClient(effectiveRenderProject, activeFrameIdx)
        : currentBytes;
      const bounds = computeMagicWandBounds(
        sampleBuf,
        project.width,
        project.height,
        targetX,
        targetY,
        fillTolerance
      );
      setSelectionBounds(bounds);
      if (bounds) {
        setStatusMessage(`Varita mágica: área ${bounds.w}×${bounds.h} px seleccionada en (${bounds.x}, ${bounds.y})`);
      }
      return;
    }

    isDraggingRef.current = true;
    dragButtonRef.current = e.button;
    dragStartPixelRef.current = { x: targetX, y: targetY };
    strokePointsRef.current = [{ x: targetX, y: targetY }];
    baseCelBytesRef.current = new Uint8ClampedArray(currentBytes);
    workingCelBytesRef.current = new Uint8ClampedArray(currentBytes);

    if (
      activeTool === 'pencil' ||
      activeTool === 'eraser' ||
      activeTool === 'shading' ||
      activeTool === 'jumble'
    ) {
      const effectiveInk: InkMode =
        activeTool === 'shading'
          ? 'shading'
          : activeTool === 'jumble'
          ? 'jumble'
          : inkMode;

      stampBrushOnBuffer(
        workingCelBytesRef.current,
        project.width,
        project.height,
        targetX,
        targetY,
        {
          color: pRgba,
          secondaryColor: sRgba,
          brushSize,
          brushShape,
          inkMode: effectiveInk,
          isRightButton: isRight,
          isEraser: activeTool === 'eraser',
          rampColors: activeRamp,
          symmetry: project.symmetry,
          tiledMode: project.tiledMode,
          selectionBounds
        }
      );
      setLiveBufferTick((t) => t + 1);
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPixelCoords(e.clientX, e.clientY);
    setHoverPixel(pt);

    if (!isDraggingRef.current) return;

    if (dragButtonRef.current === 1 || activeTool === 'hand') {
      setPan({
        x: dragStartPanRef.current.x + (e.clientX - dragStartPanRef.current.clientX),
        y: dragStartPanRef.current.y + (e.clientY - dragStartPanRef.current.clientY)
      });
      return;
    }

    if (!baseCelBytesRef.current || !workingCelBytesRef.current) return;

    const isRight = dragButtonRef.current === 2;
    const pRgba = { ...hexToRgba(primaryColor), a: colorAlpha };
    const sRgba = { ...hexToRgba(secondaryColor), a: colorAlpha };
    const startPt = dragStartPixelRef.current;

    if (
      activeTool === 'pencil' ||
      activeTool === 'eraser' ||
      activeTool === 'shading' ||
      activeTool === 'jumble'
    ) {
      const prevPt = strokePointsRef.current[strokePointsRef.current.length - 1] || pt;
      const lineSegment = getBresenhamLine(prevPt.x, prevPt.y, pt.x, pt.y);
      for (let i = 1; i < lineSegment.length; i++) {
        strokePointsRef.current.push(lineSegment[i]);
      }

      const effectiveInk: InkMode =
        activeTool === 'shading'
          ? 'shading'
          : activeTool === 'jumble'
          ? 'jumble'
          : inkMode;

      const pointsToPaint =
        pixelPerfect && brushSize === 1 && activeTool === 'pencil'
          ? filterPixelPerfectStroke(strokePointsRef.current)
          : strokePointsRef.current;

      workingCelBytesRef.current = new Uint8ClampedArray(baseCelBytesRef.current);
      for (const sp of pointsToPaint) {
        stampBrushOnBuffer(
          workingCelBytesRef.current,
          project.width,
          project.height,
          sp.x,
          sp.y,
          {
            color: pRgba,
            secondaryColor: sRgba,
            brushSize,
            brushShape,
            inkMode: effectiveInk,
            isRightButton: isRight,
            isEraser: activeTool === 'eraser',
            rampColors: activeRamp,
            symmetry: project.symmetry,
            tiledMode: project.tiledMode,
            selectionBounds
          }
        );
      }
      setLiveBufferTick((t) => t + 1);
      return;
    }

    if (
      activeTool === 'line' ||
      activeTool === 'rect' ||
      activeTool === 'filledRect' ||
      activeTool === 'ellipse' ||
      activeTool === 'filledEllipse'
    ) {
      workingCelBytesRef.current = new Uint8ClampedArray(baseCelBytesRef.current);
      let shapePts: Array<{ x: number; y: number }> = [];
      if (activeTool === 'line') {
        shapePts = getBresenhamLine(startPt.x, startPt.y, pt.x, pt.y);
      } else if (activeTool === 'rect' || activeTool === 'filledRect') {
        shapePts = getRectanglePoints(
          startPt.x,
          startPt.y,
          pt.x,
          pt.y,
          activeTool === 'filledRect'
        );
      } else {
        shapePts = getEllipsePoints(
          startPt.x,
          startPt.y,
          pt.x,
          pt.y,
          activeTool === 'filledEllipse'
        );
      }

      for (const sp of shapePts) {
        stampBrushOnBuffer(
          workingCelBytesRef.current,
          project.width,
          project.height,
          sp.x,
          sp.y,
          {
            color: pRgba,
            secondaryColor: sRgba,
            brushSize: activeTool.startsWith('filled') ? 1 : brushSize,
            brushShape,
            inkMode,
            isRightButton: isRight,
            isEraser: false,
            rampColors: activeRamp,
            symmetry: project.symmetry,
            tiledMode: project.tiledMode,
            selectionBounds
          }
        );
      }
      setLiveBufferTick((t) => t + 1);
      return;
    }

    if (activeTool === 'gradient') {
      workingCelBytesRef.current = new Uint8ClampedArray(baseCelBytesRef.current);
      renderDitherGradientOnBuffer(
        workingCelBytesRef.current,
        project.width,
        project.height,
        startPt.x,
        startPt.y,
        pt.x,
        pt.y,
        isRight ? sRgba : pRgba,
        isRight ? pRgba : sRgba,
        ditherMode,
        radialGradient,
        selectionBounds
      );
      setLiveBufferTick((t) => t + 1);
      return;
    }

    if (activeTool === 'move') {
      const dx = pt.x - startPt.x;
      const dy = pt.y - startPt.y;
      workingCelBytesRef.current = shiftBufferWrapClient(
        baseCelBytesRef.current,
        project.width,
        project.height,
        dx,
        dy
      );
      setLiveBufferTick((t) => t + 1);
      return;
    }

    if (activeTool === 'selectRect') {
      const minX = Math.max(0, Math.min(startPt.x, pt.x));
      const minY = Math.max(0, Math.min(startPt.y, pt.y));
      const maxX = Math.min(project.width - 1, Math.max(startPt.x, pt.x));
      const maxY = Math.min(project.height - 1, Math.max(startPt.y, pt.y));
      setSelectionBounds({
        x: minX,
        y: minY,
        w: Math.max(1, maxX - minX + 1),
        h: Math.max(1, maxY - minY + 1)
      });
      return;
    }
  };

  const handleCanvasMouseUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;

    if (dragButtonRef.current === 1 || activeTool === 'hand') {
      return;
    }

    const pt = getCanvasPixelCoords(e.clientX, e.clientY);
    const startPt = dragStartPixelRef.current;

    if (activeTool === 'slice') {
      const minX = Math.max(0, Math.min(startPt.x, pt.x));
      const minY = Math.max(0, Math.min(startPt.y, pt.y));
      const maxX = Math.min(project.width - 1, Math.max(startPt.x, pt.x));
      const maxY = Math.min(project.height - 1, Math.max(startPt.y, pt.y));
      const w = Math.max(1, maxX - minX + 1);
      const h = Math.max(1, maxY - minY + 1);
      const newSlice: SpriteSlice = {
        id: `slice-${Date.now()}`,
        name: `Slice_${project.slices.length + 1}`,
        color: '#10B981',
        x: minX,
        y: minY,
        w,
        h,
        pivotX: Math.round(minX + w / 2),
        pivotY: Math.round(minY + h / 2),
        nineSlice: null
      };
      updateActiveProject((prev) => ({
        ...prev,
        slices: [...prev.slices, newSlice]
      }));
      setStatusMessage(`Slice "${newSlice.name}" creado (${w}×${h} px)`);
      return;
    }

    if (activeTool === 'selectRect') {
      return;
    }

    if (workingCelBytesRef.current) {
      commitWorkingBufferToCel(workingCelBytesRef.current);
      workingCelBytesRef.current = null;
      baseCelBytesRef.current = null;
      setLiveBufferTick((t) => t + 1);
    }
  };

  const transformActiveCel = useCallback(
    (
      fn: (bytes: Uint8ClampedArray, w: number, h: number) => Uint8ClampedArray,
      applyAllFrames = false
    ) => {
      const targetFrames = applyAllFrames
        ? project.frames
        : [project.frames[activeFrameIdx]].filter(Boolean);

      updateActiveProject((prev) => {
        const nextCels = { ...prev.cels };
        const visitedFrameIds = new Set<string>();

        for (const frame of targetFrames) {
          const effFrameId = getEffectiveFrameId(prev, activeLayerId, frame.id);
          if (visitedFrameIds.has(effFrameId)) continue;
          visitedFrameIds.add(effFrameId);

          const key = celKey(activeLayerId, effFrameId);
          const cel = nextCels[key];
          const src = cel?.pixelsBase64
            ? base64ToBytes(cel.pixelsBase64, prev.width, prev.height)
            : new Uint8ClampedArray(prev.width * prev.height * 4);
          const transformed = fn(src, prev.width, prev.height);
          nextCels[key] = cel
            ? { ...cel, pixelsBase64: bytesToBase64(transformed) }
            : {
                id: `cel-${Date.now()}-${effFrameId}`,
                layerId: activeLayerId,
                frameId: effFrameId,
                linkedFrameId: null,
                opacity: 255,
                offsetX: 0,
                offsetY: 0,
                pixelsBase64: bytesToBase64(transformed)
              };
        }
        return { ...prev, cels: nextCels };
      }, true);
    },
    [project.frames, activeFrameIdx, activeLayerId, updateActiveProject]
  );

  // Selection & Clipboard Operations
  const handleCopySelection = useCallback(() => {
    const activeFrame = project.frames[activeFrameIdx];
    if (!activeFrame) return;
    const resolved = resolveCelClient(project, activeLayerId, activeFrame.id);
    const src = resolved?.pixelsBase64
      ? base64ToBytes(resolved.pixelsBase64, project.width, project.height)
      : new Uint8ClampedArray(project.width * project.height * 4);

    const bounds = selectionBounds || { x: 0, y: 0, w: project.width, h: project.height };
    const clipBytes = new Uint8ClampedArray(bounds.w * bounds.h * 4);

    for (let y = 0; y < bounds.h; y++) {
      for (let x = 0; x < bounds.w; x++) {
        const sx = bounds.x + x;
        const sy = bounds.y + y;
        if (sx < 0 || sy < 0 || sx >= project.width || sy >= project.height) continue;
        const sIdx = (sy * project.width + sx) * 4;
        const dIdx = (y * bounds.w + x) * 4;
        clipBytes[dIdx] = src[sIdx];
        clipBytes[dIdx + 1] = src[sIdx + 1];
        clipBytes[dIdx + 2] = src[sIdx + 2];
        clipBytes[dIdx + 3] = src[sIdx + 3];
      }
    }

    setClipboard({ ...bounds, bytes: clipBytes });
    setStatusMessage(`Copiado al portapapeles (${bounds.w}×${bounds.h} px).`);
  }, [project, activeFrameIdx, activeLayerId, selectionBounds]);

  const handleClearSelectionOrCel = useCallback(() => {
    transformActiveCel((bytes, w, h) => {
      if (!selectionBounds) {
        return new Uint8ClampedArray(w * h * 4);
      }
      const copy = new Uint8ClampedArray(bytes);
      for (let y = selectionBounds.y; y < selectionBounds.y + selectionBounds.h; y++) {
        for (let x = selectionBounds.x; x < selectionBounds.x + selectionBounds.w; x++) {
          if (x < 0 || y < 0 || x >= w || y >= h) continue;
          const idx = (y * w + x) * 4;
          copy[idx] = 0;
          copy[idx + 1] = 0;
          copy[idx + 2] = 0;
          copy[idx + 3] = 0;
        }
      }
      return copy;
    });
    setStatusMessage(selectionBounds ? 'Área seleccionada borrada.' : 'Celda limpiada.');
  }, [selectionBounds, transformActiveCel]);

  const handleCutSelection = useCallback(() => {
    handleCopySelection();
    handleClearSelectionOrCel();
    setStatusMessage('Selección cortada al portapapeles (Ctrl+X).');
  }, [handleCopySelection, handleClearSelectionOrCel]);

  const handlePasteSelection = useCallback(() => {
    if (!clipboard) {
      setStatusMessage('El portapapeles de píxeles está vacío.');
      return;
    }
    const destX = selectionBounds ? selectionBounds.x : clipboard.x;
    const destY = selectionBounds ? selectionBounds.y : clipboard.y;

    transformActiveCel((bytes, w, h) => {
      const out = new Uint8ClampedArray(bytes);
      for (let y = 0; y < clipboard.h; y++) {
        for (let x = 0; x < clipboard.w; x++) {
          const tx = destX + x;
          const ty = destY + y;
          if (tx < 0 || ty < 0 || tx >= w || ty >= h) continue;
          const sIdx = (y * clipboard.w + x) * 4;
          if (clipboard.bytes[sIdx + 3] === 0) continue;
          const dIdx = (ty * w + tx) * 4;
          out[dIdx] = clipboard.bytes[sIdx];
          out[dIdx + 1] = clipboard.bytes[sIdx + 1];
          out[dIdx + 2] = clipboard.bytes[sIdx + 2];
          out[dIdx + 3] = clipboard.bytes[sIdx + 3];
        }
      }
      return out;
    });
    setStatusMessage(`Pegado desde portapapeles (${clipboard.w}×${clipboard.h} px).`);
  }, [clipboard, selectionBounds, transformActiveCel]);

  const handleFillSelectionWithPrimary = useCallback(() => {
    const c = { ...hexToRgba(primaryColor), a: colorAlpha };
    transformActiveCel((bytes, w, h) => {
      const out = new Uint8ClampedArray(bytes);
      const b = selectionBounds || { x: 0, y: 0, w, h };
      for (let y = b.y; y < b.y + b.h; y++) {
        for (let x = b.x; x < b.x + b.w; x++) {
          if (x < 0 || y < 0 || x >= w || y >= h) continue;
          const idx = (y * w + x) * 4;
          if (inkMode === 'alphaLock' && out[idx + 3] === 0) continue;
          out[idx] = c.r;
          out[idx + 1] = c.g;
          out[idx + 2] = c.b;
          out[idx + 3] = c.a;
        }
      }
      return out;
    });
    pushRecentColor(primaryColor);
    setStatusMessage(`Área rellenada con ${primaryColor}.`);
  }, [primaryColor, colorAlpha, selectionBounds, inkMode, transformActiveCel, pushRecentColor]);

  // Quick Layer Stepper (Alt + Up / Down or UI buttons)
  const handleStepActiveLayer = useCallback(
    (dir: -1 | 1) => {
      const idx = project.layers.findIndex((l) => l.id === activeLayerId);
      if (idx < 0) return;
      const nextIdx = (idx + dir + project.layers.length) % project.layers.length;
      const nextLayer = project.layers[nextIdx];
      if (nextLayer) {
        setActiveLayerId(nextLayer.id);
        setStatusMessage(`Capa activa: "${nextLayer.name}"`);
      }
    },
    [project.layers, activeLayerId]
  );

  // Layer operations
  const handleAddLayer = () => {
    const newId = `layer-${Date.now()}`;
    const emptyB64 = bytesToBase64(new Uint8ClampedArray(project.width * project.height * 4));
    updateActiveProject((prev) => {
      const nextCels = { ...prev.cels };
      prev.frames.forEach((f, idx) => {
        nextCels[celKey(newId, f.id)] = {
          id: `cel-${Date.now()}-${idx}`,
          layerId: newId,
          frameId: f.id,
          linkedFrameId: null,
          opacity: 255,
          offsetX: 0,
          offsetY: 0,
          pixelsBase64: emptyB64
        };
      });
      return {
        ...prev,
        layers: [
          ...prev.layers,
          {
            id: newId,
            name: `Capa ${prev.layers.length + 1}`,
            visible: true,
            locked: false,
            continuous: false,
            opacity: 255,
            blendMode: 'normal',
            colorTag: LAYER_COLOR_TAGS[(prev.layers.length + 1) % LAYER_COLOR_TAGS.length]
          }
        ],
        cels: nextCels
      };
    }, true);
    setActiveLayerId(newId);
    setStatusMessage('Nueva capa añadida encima.');
  };

  const handleDuplicateLayer = () => {
    const sourceLayer = project.layers.find((l) => l.id === activeLayerId);
    if (!sourceLayer) return;
    const newId = `layer-${Date.now()}`;
    updateActiveProject((prev) => {
      const nextCels = { ...prev.cels };
      prev.frames.forEach((f, idx) => {
        const srcCel = prev.cels[celKey(sourceLayer.id, f.id)];
        nextCels[celKey(newId, f.id)] = {
          id: `cel-${Date.now()}-${idx}`,
          layerId: newId,
          frameId: f.id,
          linkedFrameId: srcCel?.linkedFrameId || null,
          opacity: srcCel?.opacity ?? 255,
          offsetX: srcCel?.offsetX ?? 0,
          offsetY: srcCel?.offsetY ?? 0,
          pixelsBase64: srcCel?.pixelsBase64 || ''
        };
      });
      return {
        ...prev,
        layers: [
          ...prev.layers,
          {
            ...sourceLayer,
            id: newId,
            name: `${sourceLayer.name} (Copia)`
          }
        ],
        cels: nextCels
      };
    }, true);
    setActiveLayerId(newId);
    setStatusMessage(`Capa "${sourceLayer.name}" duplicada.`);
  };

  const handleMergeLayerDown = () => {
    const idx = project.layers.findIndex((l) => l.id === activeLayerId);
    if (idx <= 0) {
      setStatusMessage('La capa seleccionada ya es la capa inferior.');
      return;
    }
    const topLayer = project.layers[idx];
    const bottomLayer = project.layers[idx - 1];

    updateActiveProject((prev) => {
      const nextCels = { ...prev.cels };
      for (const frame of prev.frames) {
        const botResolved = resolveCelClient(prev, bottomLayer.id, frame.id);
        const topResolved = resolveCelClient(prev, topLayer.id, frame.id);

        const merged = botResolved?.pixelsBase64
          ? base64ToBytes(botResolved.pixelsBase64, prev.width, prev.height)
          : new Uint8ClampedArray(prev.width * prev.height * 4);

        if (topResolved?.pixelsBase64) {
          const topBytes = base64ToBytes(topResolved.pixelsBase64, prev.width, prev.height);
          const totalOp = (topLayer.opacity / 255) * (topResolved.opacity / 255);
          blendLayerOntoBuffer(
            merged,
            topBytes,
            prev.width,
            prev.height,
            topLayer.blendMode,
            totalOp,
            topResolved.offsetX || 0,
            topResolved.offsetY || 0
          );
        }

        nextCels[celKey(bottomLayer.id, frame.id)] = {
          id: `cel-${Date.now()}-${frame.id}`,
          layerId: bottomLayer.id,
          frameId: frame.id,
          linkedFrameId: null,
          opacity: 255,
          offsetX: 0,
          offsetY: 0,
          pixelsBase64: bytesToBase64(merged)
        };
      }

      return {
        ...prev,
        layers: prev.layers.filter((l) => l.id !== topLayer.id),
        cels: nextCels
      };
    }, true);

    setActiveLayerId(bottomLayer.id);
    setStatusMessage(`Capa "${topLayer.name}" combinada sobre "${bottomLayer.name}".`);
  };

  const handleFlattenVisibleLayers = () => {
    if (project.layers.length <= 1) return;
    const flatLayerId = `layer-flat-${Date.now()}`;
    updateActiveProject((prev) => {
      const nextCels: Record<string, SpriteCel> = {};
      prev.frames.forEach((frame, fIdx) => {
        const comp = compositeFrameClient(prev, fIdx);
        nextCels[celKey(flatLayerId, frame.id)] = {
          id: `cel-flat-${Date.now()}-${fIdx}`,
          layerId: flatLayerId,
          frameId: frame.id,
          linkedFrameId: null,
          opacity: 255,
          offsetX: 0,
          offsetY: 0,
          pixelsBase64: bytesToBase64(comp)
        };
      });
      return {
        ...prev,
        layers: [
          {
            id: flatLayerId,
            name: 'Sprite Aplanado',
            visible: true,
            locked: false,
            continuous: false,
            opacity: 255,
            blendMode: 'normal'
          }
        ],
        cels: nextCels
      };
    }, true);
    setActiveLayerId(flatLayerId);
    setSoloLayerId(null);
    setStatusMessage('Todas las capas visibles se han aplanado en una sola capa.');
  };

  const handleDeleteLayer = (layerId: string) => {
    if (project.layers.length <= 1) {
      setStatusMessage('El sprite debe conservar al menos una capa.');
      return;
    }
    if (soloLayerId === layerId) setSoloLayerId(null);
    updateActiveProject((prev) => {
      const filtered = prev.layers.filter((l) => l.id !== layerId);
      return { ...prev, layers: filtered };
    }, true);
  };

  const handleMoveLayerOrder = (layerId: string, dir: -1 | 1) => {
    updateActiveProject((prev) => {
      const idx = prev.layers.findIndex((l) => l.id === layerId);
      if (idx < 0) return prev;
      const targetIdx = idx + dir;
      if (targetIdx < 0 || targetIdx >= prev.layers.length) return prev;
      const copy = [...prev.layers];
      const [item] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, item);
      return { ...prev, layers: copy };
    }, true);
  };

  const handleCycleLayerColorTag = (layerId: string) => {
    updateActiveProject((prev) => ({
      ...prev,
      layers: prev.layers.map((l) => {
        if (l.id !== layerId) return l;
        const curIdx = LAYER_COLOR_TAGS.indexOf(l.colorTag || '');
        const nextTag = LAYER_COLOR_TAGS[(curIdx + 1) % LAYER_COLOR_TAGS.length];
        return { ...l, colorTag: nextTag };
      })
    }));
  };

  // Frame operations
  const handleAddFrame = (cloneCurrent = true) => {
    const newFrameId = `frame-${Date.now()}`;
    const curFrame = project.frames[activeFrameIdx];
    const emptyB64 = bytesToBase64(new Uint8ClampedArray(project.width * project.height * 4));

    updateActiveProject((prev) => {
      const nextCels = { ...prev.cels };
      for (const layer of prev.layers) {
        const srcCel = curFrame ? prev.cels[celKey(layer.id, curFrame.id)] : undefined;
        nextCels[celKey(layer.id, newFrameId)] = {
          id: `cel-${Date.now()}-${layer.id}`,
          layerId: layer.id,
          frameId: newFrameId,
          linkedFrameId:
            layer.continuous && curFrame
              ? srcCel?.linkedFrameId || curFrame.id
              : null,
          opacity: 255,
          offsetX: 0,
          offsetY: 0,
          pixelsBase64: cloneCurrent && srcCel ? srcCel.pixelsBase64 : emptyB64
        };
      }

      const nextFrames = [...prev.frames];
      const insertAt = activeFrameIdx + 1;
      nextFrames.splice(insertAt, 0, {
        id: newFrameId,
        durationMs: curFrame?.durationMs || 100
      });
      return {
        ...prev,
        frames: nextFrames,
        cels: nextCels
      };
    }, true);
    setActiveFrameIdx((idx) => idx + 1);
    setStatusMessage(cloneCurrent ? 'Fotograma clonado.' : 'Fotograma en blanco añadido.');
  };

  const handleMoveFrameOrder = (dir: -1 | 1) => {
    const targetIdx = activeFrameIdx + dir;
    if (targetIdx < 0 || targetIdx >= project.frames.length) return;
    updateActiveProject((prev) => {
      const copy = [...prev.frames];
      const [item] = copy.splice(activeFrameIdx, 1);
      copy.splice(targetIdx, 0, item);
      return { ...prev, frames: copy };
    }, true);
    setActiveFrameIdx(targetIdx);
    setStatusMessage(`Fotograma movido a la posición #${targetIdx + 1}.`);
  };

  const handleApplyDurationToAllFrames = () => {
    const curMs = project.frames[activeFrameIdx]?.durationMs || 100;
    updateActiveProject((prev) => ({
      ...prev,
      frames: prev.frames.map((f) => ({ ...f, durationMs: curMs }))
    }), true);
    setStatusMessage(`Duración de ${curMs} ms aplicada a todos los fotogramas.`);
  };

  const handleDeleteFrame = (frameIdx: number) => {
    if (project.frames.length <= 1) {
      setStatusMessage('El proyecto debe tener al menos un fotograma.');
      return;
    }
    updateActiveProject((prev) => {
      const nextFrames = prev.frames.filter((_, i) => i !== frameIdx);
      return { ...prev, frames: nextFrames };
    }, true);
    setActiveFrameIdx((idx) => Math.max(0, Math.min(project.frames.length - 2, idx)));
  };

  const handleToggleLinkCel = (layerId: string, frameIdx: number) => {
    if (frameIdx <= 0) {
      setStatusMessage('El fotograma #1 es el origen base de las celdas vinculadas.');
      return;
    }
    const frame = project.frames[frameIdx];
    const prevFrame = project.frames[frameIdx - 1];
    if (!frame || !prevFrame) return;

    updateActiveProject((prev) => {
      const key = celKey(layerId, frame.id);
      const curCel = prev.cels[key];
      const prevEffId = getEffectiveFrameId(prev, layerId, prevFrame.id);
      const isCurrentlyLinked = Boolean(curCel?.linkedFrameId);

      const srcCel = prev.cels[celKey(layerId, prevEffId)];
      return {
        ...prev,
        cels: {
          ...prev.cels,
          [key]: {
            ...(curCel || {
              id: `cel-${Date.now()}`,
              layerId,
              frameId: frame.id,
              opacity: 255,
              offsetX: 0,
              offsetY: 0,
              pixelsBase64: srcCel?.pixelsBase64 || ''
            }),
            linkedFrameId: isCurrentlyLinked ? null : prevEffId,
            pixelsBase64: isCurrentlyLinked
              ? srcCel?.pixelsBase64 || curCel?.pixelsBase64 || ''
              : curCel?.pixelsBase64 || ''
          }
        }
      };
    }, true);
    setStatusMessage('Vínculo de celda actualizado.');
  };

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }

      if (e.altKey && e.key === 'ArrowUp') {
        e.preventDefault();
        handleStepActiveLayer(1);
        return;
      }
      if (e.altKey && e.key === 'ArrowDown') {
        e.preventDefault();
        handleStepActiveLayer(-1);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
        e.preventDefault();
        handleCopySelection();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'x') {
        e.preventDefault();
        handleCutSelection();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        handlePasteSelection();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        setSelectionBounds({ x: 0, y: 0, w: project.width, h: project.height });
        setStatusMessage(`Lienzo completo seleccionado (${project.width}×${project.height} px).`);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        api.saveProjectDialog(project, e.shiftKey).then((res) => {
          if (res.saved && res.project) {
            updateActiveProject(() => res.project!);
            setStatusMessage(`Proyecto guardado en: ${res.filePath}`);
          }
        });
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setShowNewModal(true);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        setShowExportModal(true);
        return;
      }

      if (e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        handleAddFrame(true);
        return;
      }

      switch (e.key.toLowerCase()) {
        case 'b':
          setActiveTool('pencil');
          break;
        case 'e':
          setActiveTool('eraser');
          break;
        case 'i':
          setActiveTool('eyedropper');
          break;
        case 'g':
          setActiveTool('bucket');
          break;
        case 'd':
          setActiveTool('gradient');
          break;
        case 'l':
          setActiveTool('line');
          break;
        case 'u':
          setActiveTool(e.shiftKey ? 'filledRect' : 'rect');
          break;
        case 'o':
          setActiveTool(e.shiftKey ? 'filledEllipse' : 'ellipse');
          break;
        case 's':
          setActiveTool('shading');
          break;
        case 'j':
          setActiveTool('jumble');
          break;
        case 'm':
          setActiveTool('selectRect');
          break;
        case 'w':
          setActiveTool('magicWand');
          break;
        case 'v':
          setActiveTool('move');
          break;
        case 'k':
          setActiveTool('slice');
          break;
        case 'h':
          setActiveTool('hand');
          break;
        case 'f':
          handleFillSelectionWithPrimary();
          break;
        case 'x': {
          const tmp = primaryColor;
          setPrimaryColor(secondaryColor);
          setSecondaryColor(tmp);
          break;
        }
        case 'enter':
        case ' ':
          e.preventDefault();
          setIsPlaying((p) => !p);
          break;
        case ',':
          setIsPlaying(false);
          setActiveFrameIdx((idx) => (idx - 1 + project.frames.length) % project.frames.length);
          break;
        case '.':
          setIsPlaying(false);
          setActiveFrameIdx((idx) => (idx + 1) % project.frames.length);
          break;
        case 'escape':
          setSelectionBounds(null);
          break;
        case 'delete':
        case 'backspace':
          handleClearSelectionOrCel();
          break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    project,
    primaryColor,
    secondaryColor,
    handleStepActiveLayer,
    handleUndo,
    handleRedo,
    handleCopySelection,
    handleCutSelection,
    handlePasteSelection,
    handleFillSelectionWithPrimary,
    handleClearSelectionOrCel,
    updateActiveProject
  ]);

  const activeLayerObj = useMemo(
    () => project.layers.find((l) => l.id === activeLayerId) || project.layers[0],
    [project.layers, activeLayerId]
  );

  const activeToolObj = useMemo(
    () => TOOL_LIST.find((t) => t.id === activeTool) || TOOL_LIST[0],
    [activeTool]
  );

  const customAccentStyle = useMemo(() => {
    if (!preferences.accentColor) return undefined;
    return {
      '--accent': preferences.accentColor,
      '--accent-hover': preferences.accentColor
    } as React.CSSProperties;
  }, [preferences.accentColor]);

  return (
    <div
      className={`studio-shell theme-${preferences.theme}`}
      style={customAccentStyle}
    >
      {/* 1. TOP MENU & COMMAND BAR WITH SVG ICONS + QUICK GUIDE + CUSTOMIZATION */}
      <header className="studio-topbar">
        <div className="brand-pill">
          <span className="brand-tesela-icon">❖</span>
          <strong>TESELA</strong>
          <span className="version-tag">v{appVersion}</span>
        </div>

        <div className="topbar-actions">
          <div className="btn-cluster">
            <button className="top-btn" onClick={() => setShowNewModal(true)} title="Nuevo Sprite (Ctrl+N)">
              <ActionSvg name="newFile" size={14} />
              <span>Nuevo</span>
            </button>
            <button
              className="top-btn"
              onClick={async () => {
                const res = await api.openProjectDialog();
                if (res.opened && res.project) {
                  setProjects((prev) => [...prev, res.project!]);
                  setActiveTabIdx(projects.length);
                  setActiveLayerId(choosePreferredDrawingLayerId(res.project));
                  setStatusMessage(`Abierto: ${res.filePath}`);
                }
              }}
              title="Abrir archivo .tesela"
            >
              <ActionSvg name="open" size={14} />
              <span>Abrir</span>
            </button>
            <button
              className="top-btn"
              onClick={async () => {
                const res = await api.importPngDialog();
                if (res.imported && res.project) {
                  setProjects((prev) => [...prev, res.project!]);
                  setActiveTabIdx(projects.length);
                  setActiveLayerId(choosePreferredDrawingLayerId(res.project));
                  setStatusMessage(`PNG importado: ${res.filePath}`);
                }
              }}
              title="Importar imagen PNG como Sprite"
            >
              <ActionSvg name="importImg" size={14} />
              <span>Importar PNG</span>
            </button>
            <button
              className="top-btn"
              onClick={async () => {
                const res = await api.saveProjectDialog(project, false);
                if (res.saved && res.project) {
                  updateActiveProject(() => res.project!);
                  setStatusMessage(`Guardado en: ${res.filePath}`);
                }
              }}
              title="Guardar proyecto .tesela (Ctrl+S)"
            >
              <ActionSvg name="save" size={14} />
              <span>Guardar</span>
            </button>
            <button
              className="top-btn top-btn-accent"
              onClick={() => setShowExportModal(true)}
              title="Exportar PNG, GIF89a Animado o Spritesheet + JSON (Ctrl+E)"
            >
              <ActionSvg name="export" size={14} />
              <span>Exportar</span>
            </button>
          </div>

          <div className="btn-cluster">
            <button
              className="top-btn"
              onClick={handleUndo}
              disabled={!(undoMap[project.id]?.length > 0)}
              title="Deshacer (Ctrl+Z)"
            >
              <ActionSvg name="undo" size={14} />
              <span>Deshacer</span>
            </button>
            <button
              className="top-btn"
              onClick={handleRedo}
              disabled={!(redoMap[project.id]?.length > 0)}
              title="Rehacer (Ctrl+Y)"
            >
              <ActionSvg name="redo" size={14} />
              <span>Rehacer</span>
            </button>
            <button
              className="top-btn"
              onClick={() =>
                transformActiveCel((b, w, h) => flipBufferHorizontalClient(b, w, h, selectionBounds))
              }
              title="Voltear Horizontalmente"
            >
              <ActionSvg name="flipH" size={14} />
            </button>
            <button
              className="top-btn"
              onClick={() =>
                transformActiveCel((b, w, h) => flipBufferVerticalClient(b, w, h, selectionBounds))
              }
              title="Voltear Verticalmente"
            >
              <ActionSvg name="flipV" size={14} />
            </button>
            <button
              className="top-btn"
              onClick={() => transformActiveCel((b, w, h) => rotateBuffer90Client(b, w, h, true))}
              title="Rotar 90° en sentido horario"
            >
              <ActionSvg name="rotateCW" size={14} />
              <span>90°</span>
            </button>
          </div>

          <div className="btn-cluster">
            <button
              className="top-btn"
              onClick={() => setShowResizeModal(true)}
              title="Cambiar tamaño de Sprite o Lienzo"
            >
              <ActionSvg name="canvas" size={14} />
              <span>Lienzo ({project.width}×{project.height})</span>
            </button>
            <button
              className="top-btn"
              onClick={() => setShowFxModal(true)}
              title="Efectos Pixel Art: Contorno 1px, Sombra Paralela, HSB"
            >
              <ActionSvg name="fx" size={14} />
              <span>Efectos FX</span>
            </button>
            <button
              className="top-btn top-btn-guide"
              onClick={() => setShowGuideModal(true)}
              title="Abrir Guía Rápida de Uso e Instrucciones Paso a Paso"
            >
              <span>📖 Guía Rápida</span>
            </button>
            <button
              className="top-btn"
              onClick={() => setShowPrefsModal(true)}
              title="Personalizar Tema, Acento, Interfaz y Actualizador"
            >
              <ActionSvg name="settings" size={14} />
              <span>Personalizar</span>
            </button>
          </div>
        </div>
      </header>

      {/* 2. CONTEXTUAL SUB-TOOLBAR + QUICK LAYER/ANIMATION SWITCHERS */}
      <div className="studio-subtoolbar">
        {/* Quick Layer & Animation Jumpers right in the subtoolbar! */}
        <div className="subtool-group quick-jump-subtool">
          <span className="subtool-label">Capa Activa:</span>
          <select
            className="subtool-select strong-select"
            value={activeLayerId}
            onChange={(e) => setActiveLayerId(e.target.value)}
            title="Saltar rápidamente a cualquier capa (Alt + ↑/↓)"
          >
            {[...project.layers].reverse().map((l, idx) => (
              <option key={l.id} value={l.id}>
                #{project.layers.length - idx} · {l.name} {l.locked ? '🔒' : ''} {!l.visible ? '(Oculta)' : ''}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="subtool-chip"
            onClick={() => handleStepActiveLayer(1)}
            title="Ir a la capa superior (Alt+↑)"
          >
            ↑
          </button>
          <button
            type="button"
            className="subtool-chip"
            onClick={() => handleStepActiveLayer(-1)}
            title="Ir a la capa inferior (Alt+↓)"
          >
            ↓
          </button>
        </div>

        <div className="subtool-group">
          <span className="subtool-label">Pincel:</span>
          {(['square', 'circle', 'diamond', 'cross'] as BrushShape[]).map((sh) => (
            <button
              key={sh}
              className={`subtool-chip ${brushShape === sh ? 'active' : ''}`}
              onClick={() => setBrushShape(sh)}
              title={`Forma de punta: ${sh}`}
            >
              <BrushShapeSvg shape={sh} size={13} />
            </button>
          ))}
          <input
            type="range"
            min={1}
            max={16}
            value={brushSize}
            onChange={(e) => setBrushSize(Number(e.target.value))}
            style={{ width: '62px' }}
          />
          <span className="subtool-badge">{brushSize}px</span>
          <button
            className={`subtool-chip ${pixelPerfect ? 'active' : ''}`}
            onClick={() => setPixelPerfect((p) => !p)}
            title="Filtro Pixel-Perfect: elimina esquinas en L accidentales al dibujar a mano alzada"
          >
            Pixel-Perfect
          </button>
        </div>

        <div className="subtool-group">
          <span className="subtool-label">Tinta:</span>
          <select
            value={inkMode}
            onChange={(e) => setInkMode(e.target.value as InkMode)}
            className="subtool-select"
          >
            <option value="simple">Tinta Normal</option>
            <option value="alphaLock">Bloqueo Alfa (Solo Opacos)</option>
            <option value="shading">Sombreado por Rampa</option>
            <option value="replaceColor">Reemplazar Color 2°</option>
            <option value="jumble">Mezclador (Jumble)</option>
          </select>
        </div>

        {(activeTool === 'bucket' || activeTool === 'magicWand') && (
          <div className="subtool-group highlight-subtool">
            <span className="subtool-label">
              {activeTool === 'bucket' ? 'Cubeta:' : 'Varita:'}
            </span>
            <button
              className={`subtool-chip ${fillContiguous ? 'active' : ''}`}
              onClick={() => setFillContiguous((c) => !c)}
            >
              {fillContiguous ? 'Área Contigua' : 'Color Global'}
            </button>
            <button
              className={`subtool-chip ${sampleAllLayers ? 'active' : ''}`}
              onClick={() => setSampleAllLayers((s) => !s)}
            >
              {sampleAllLayers ? 'Muestrear Todas las Capas' : 'Solo Capa Activa'}
            </button>
            {activeTool === 'bucket' && (
              <button
                className={`subtool-chip ${eightConnectedFill ? 'active' : ''}`}
                onClick={() => setEightConnectedFill((e) => !e)}
              >
                {eightConnectedFill ? '8-Dir' : '4-Dir'}
              </button>
            )}
            <span className="subtool-label">Tol: {fillTolerance}</span>
            <input
              type="range"
              min={0}
              max={128}
              value={fillTolerance}
              onChange={(e) => setFillTolerance(Number(e.target.value))}
              style={{ width: '54px' }}
            />
          </div>
        )}

        <div className="subtool-group">
          <span className="subtool-label">Trama:</span>
          <select
            value={ditherMode}
            onChange={(e) => setDitherMode(e.target.value as DitherMode)}
            className="subtool-select"
          >
            <option value="none">Relleno Sólido</option>
            <option value="bayer2">Bayer 2×2</option>
            <option value="bayer4">Bayer 4×4</option>
            <option value="checker50">Ajedrez 50%</option>
            <option value="scanlineH">Scanlines H</option>
            <option value="scanlineV">Scanlines V</option>
            <option value="diag25">Diagonal 25%</option>
            <option value="diag75">Diagonal 75%</option>
          </select>
        </div>

        <div className="subtool-group">
          <span className="subtool-label">Simetría:</span>
          <button
            className={`subtool-chip ${project.symmetry.horizontal ? 'active' : ''}`}
            onClick={() =>
              updateActiveProject((p) => ({
                ...p,
                symmetry: { ...p.symmetry, horizontal: !p.symmetry.horizontal }
              }))
            }
            title="Simetría Horizontal"
          >
            <ActionSvg name="symH" size={13} />
            <span>H</span>
          </button>
          <button
            className={`subtool-chip ${project.symmetry.vertical ? 'active' : ''}`}
            onClick={() =>
              updateActiveProject((p) => ({
                ...p,
                symmetry: { ...p.symmetry, vertical: !p.symmetry.vertical }
              }))
            }
            title="Simetría Vertical"
          >
            <ActionSvg name="symV" size={13} />
            <span>V</span>
          </button>
          <button
            className={`subtool-chip ${project.symmetry.radial ? 'active' : ''}`}
            onClick={() =>
              updateActiveProject((p) => ({
                ...p,
                symmetry: { ...p.symmetry, radial: !p.symmetry.radial }
              }))
            }
            title="Simetría Radial"
          >
            <ActionSvg name="symRadial" size={13} />
          </button>
        </div>

        <div className="subtool-group">
          <span className="subtool-label">Vista:</span>
          <button
            className={`subtool-chip ${project.grid.showPixelGrid ? 'active' : ''}`}
            onClick={() =>
              updateActiveProject((p) => ({
                ...p,
                grid: { ...p.grid, showPixelGrid: !p.grid.showPixelGrid }
              }))
            }
          >
            <ActionSvg name="gridPixel" size={13} />
            <span>Píxel</span>
          </button>
          <select
            value={project.tiledMode}
            onChange={(e) =>
              updateActiveProject((p) => ({
                ...p,
                tiledMode: e.target.value as TiledMode
              }))
            }
            className="subtool-select"
          >
            <option value="none">Mosaico: Off</option>
            <option value="both">Mosaico 3×3</option>
            <option value="x">Mosaico X</option>
            <option value="y">Mosaico Y</option>
          </select>
          <button
            className={`subtool-chip ${project.onionSkin.enabled ? 'active' : ''}`}
            onClick={() =>
              updateActiveProject((p) => ({
                ...p,
                onionSkin: { ...p.onionSkin, enabled: !p.onionSkin.enabled }
              }))
            }
          >
            <ActionSvg name="onion" size={13} />
            <span>Cebolla</span>
          </button>
          <button
            className={`subtool-chip ${showLeftDock ? 'active' : ''}`}
            onClick={() => setShowLeftDock((v) => !v)}
            title="Mostrar / Ocultar Panel Izquierdo de Color"
          >
            🎨
          </button>
          <button
            className={`subtool-chip ${showRightDock ? 'active' : ''}`}
            onClick={() => setShowRightDock((v) => !v)}
            title="Mostrar / Ocultar Panel Derecho de Vista Previa"
          >
            🎬
          </button>
        </div>
      </div>

      {/* 3. MAIN WORKSPACE AREA */}
      <div className="studio-main">
        {/* LEFT DOCK: 2D COLOR STUDIO */}
        {showLeftDock && (
          <ColorStudio
            primaryColor={primaryColor}
            secondaryColor={secondaryColor}
            colorAlpha={colorAlpha}
            palette={project.palette}
            ramps={project.ramps}
            activeRampIdx={activeRampIdx}
            builtInPalettes={palettes}
            recentColors={recentColors}
            onChangePrimary={(hex) => setPrimaryColor(hex)}
            onChangeSecondary={(hex) => setSecondaryColor(hex)}
            onChangeAlpha={(a) => setColorAlpha(a)}
            onSwapColors={() => {
              const tmp = primaryColor;
              setPrimaryColor(secondaryColor);
              setSecondaryColor(tmp);
            }}
            onUpdatePalette={(newColors) =>
              updateActiveProject((p) => ({ ...p, palette: newColors }))
            }
            onUpdateRamps={(newRamps: ShadingRamp[], newIdx?: number) => {
              updateActiveProject((p) => ({ ...p, ramps: newRamps }));
              if (newIdx !== undefined) setActiveRampIdx(newIdx);
            }}
            onSelectRampIdx={(idx) => setActiveRampIdx(idx)}
            onExtractPalette={async () => {
              const extracted = await api.extractPalette(project);
              if (extracted.length > 0) {
                updateActiveProject((p) => ({ ...p, palette: extracted }));
                setStatusMessage(`${extracted.length} colores extraídos del sprite.`);
              }
            }}
            onImportPalette={async () => {
              const res = await api.importPaletteDialog();
              if (res.imported && res.colors) {
                updateActiveProject((p) => ({ ...p, palette: res.colors! }));
                setStatusMessage(`Paleta importada: ${res.name}`);
              }
            }}
            onExportPalette={async () => {
              const res = await api.exportPaletteDialog(project.name, project.palette, 'gpl');
              if (res.exported) {
                setStatusMessage(`Paleta exportada en: ${res.path}`);
              }
            }}
          />
        )}

        {/* FRIENDLY VERTICAL TOOL DOCK (Supports Icon + Label mode or Compact Icon mode!) */}
        <nav className={`tool-strip ${preferences.showToolLabels !== false ? 'labeled-mode' : ''}`}>
          <button
            type="button"
            className="tool-mode-toggle"
            onClick={() =>
              setPreferences((prev) => ({
                ...prev,
                showToolLabels: prev.showToolLabels === false
              }))
            }
            title="Alternar entre barra de herramientas con nombres o modo compacto de iconos"
          >
            {preferences.showToolLabels !== false ? '« Compactar' : '» Nombres'}
          </button>

          <div className="tools-scroll-container">
            {TOOL_LIST.map((tool) => (
              <button
                key={tool.id}
                className={`tool-btn ${activeTool === tool.id ? 'active' : ''}`}
                onClick={() => setActiveTool(tool.id)}
                title={`${tool.label} (${tool.key})\n${tool.tip}`}
              >
                <div className="tool-icon-wrap">
                  <ToolSvgIcon tool={tool.id} size={16} />
                </div>
                {preferences.showToolLabels !== false ? (
                  <div className="tool-label-col">
                    <span className="tool-friendly-name">{tool.shortName}</span>
                    <span className="tool-shortcut">{tool.key}</span>
                  </div>
                ) : (
                  <span className="tool-shortcut">{tool.key}</span>
                )}
              </button>
            ))}
          </div>
        </nav>

        {/* CENTER VIEWPORT */}
        <main className="center-stage">
          {/* Open Project Tabs */}
          <div className="project-tabs-bar">
            {projects.map((p, idx) => (
              <div
                key={p.id}
                className={`project-tab ${idx === activeTabIdx ? 'active' : ''}`}
                onClick={() => setActiveTabIdx(idx)}
              >
                <span className="tab-title">{p.name}</span>
                <span className="tab-dim">{p.width}×{p.height}</span>
                {projects.length > 1 && (
                  <button
                    className="tab-close"
                    onClick={(e) => {
                      e.stopPropagation();
                      setProjects((list) => list.filter((_, i) => i !== idx));
                      setActiveTabIdx((cur) => Math.max(0, Math.min(projects.length - 2, cur)));
                    }}
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
            <button
              className="tab-add-btn"
              onClick={() => setShowNewModal(true)}
              title="Crear nuevo sprite en otra pestaña"
            >
              <ActionSvg name="plus" size={13} />
            </button>

            {soloLayerId && (
              <div className="solo-mode-banner">
                <span>👁 Modo Solo activo: mostrando únicamente <strong>{activeLayerObj?.name}</strong></span>
                <button type="button" onClick={() => setSoloLayerId(null)}>
                  Mostrar Todas
                </button>
              </div>
            )}
          </div>

          {/* FRIENDLY CONTEXTUAL TOOL TIP BAR */}
          {preferences.showContextualTips !== false && (
            <div className="contextual-tip-bar">
              <span className="tip-tool-pill">
                <ToolSvgIcon tool={activeToolObj.id} size={13} />
                <strong>{activeToolObj.label} ({activeToolObj.key})</strong>
              </span>
              <span className="tip-description">{activeToolObj.tip}</span>
              <button
                type="button"
                className="tip-close-btn"
                onClick={() =>
                  setPreferences((prev) => ({ ...prev, showContextualTips: false }))
                }
                title="Ocultar barra de consejos (puedes reactivarla en Personalizar)"
              >
                ✕
              </button>
            </div>
          )}

          {/* Interactive Pixel Viewport */}
          <div
            ref={viewportContainerRef}
            className="canvas-viewport"
            onWheel={(e) => {
              e.preventDefault();
              const delta = e.deltaY < 0 ? 2 : -2;
              setZoom((z) => Math.max(1, Math.min(48, z + delta)));
            }}
          >
            <div
              className="canvas-pan-wrapper"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px)`
              }}
            >
              <canvas
                ref={mainCanvasRef}
                className="pixel-main-canvas"
                onMouseDown={handleCanvasMouseDown}
                onMouseMove={handleCanvasMouseMove}
                onMouseUp={handleCanvasMouseUp}
                onMouseLeave={() => {
                  setHoverPixel(null);
                  if (isDraggingRef.current && workingCelBytesRef.current) {
                    isDraggingRef.current = false;
                    commitWorkingBufferToCel(workingCelBytesRef.current);
                    workingCelBytesRef.current = null;
                    baseCelBytesRef.current = null;
                  }
                }}
                onContextMenu={(e) => e.preventDefault()}
              />
            </div>
          </div>

          {/* BOTTOM CANVAS ACTION DOCK */}
          <footer className="bottom-action-dock">
            <div className="action-pod telemetry-pod">
              <span className="coords-pill" title="Coordenadas X, Y del cursor">
                XY: <strong>{hoverPixel ? `${hoverPixel.x}, ${hoverPixel.y}` : '—'}</strong>
              </span>
              {hoverColorHex && (
                <span className="coords-pill hover-color-pill" title="Color exacto bajo el cursor">
                  {hoverColorHex !== 'Transparente' && (
                    <i className="mini-color-dot" style={{ backgroundColor: hoverColorHex }} />
                  )}
                  {hoverColorHex}
                </span>
              )}
              <span className="coords-pill">
                {project.width}×{project.height}px
              </span>
            </div>

            <div className="action-pod">
              <span className="pod-title">Selección:</span>
              <button
                type="button"
                className="action-pill-btn"
                onClick={() => {
                  setSelectionBounds({ x: 0, y: 0, w: project.width, h: project.height });
                  setStatusMessage('Todo el lienzo seleccionado (Ctrl+A).');
                }}
                title="Seleccionar Todo (Ctrl+A)"
              >
                <ActionSvg name="selectAll" size={13} />
                <span>Todo</span>
              </button>
              {selectionBounds && (
                <button
                  type="button"
                  className="action-pill-btn active-warn"
                  onClick={() => setSelectionBounds(null)}
                  title="Deseleccionar (Esc)"
                >
                  <ActionSvg name="deselect" size={13} />
                  <span>{selectionBounds.w}×{selectionBounds.h}</span>
                </button>
              )}
              <button
                type="button"
                className="action-pill-btn"
                onClick={handleCopySelection}
                title="Copiar selección o celda (Ctrl+C)"
              >
                <ActionSvg name="copy" size={13} />
                <span>Copiar</span>
              </button>
              <button
                type="button"
                className="action-pill-btn"
                onClick={handleCutSelection}
                title="Cortar selección o celda (Ctrl+X)"
              >
                <ActionSvg name="cut" size={13} />
                <span>Cortar</span>
              </button>
              <button
                type="button"
                className="action-pill-btn"
                disabled={!clipboard}
                onClick={handlePasteSelection}
                title="Pegar desde portapapeles (Ctrl+V)"
              >
                <ActionSvg name="paste" size={13} />
                <span>Pegar</span>
              </button>
              <button
                type="button"
                className="action-pill-btn"
                onClick={handleFillSelectionWithPrimary}
                title="Rellenar selección o celda con Color Primario (F)"
              >
                <ToolSvgIcon tool="bucket" size={13} />
                <span>Rellenar</span>
              </button>
              {selectionBounds && (
                <button
                  type="button"
                  className="action-pill-btn"
                  onClick={() => {
                    updateActiveProject(
                      (prev) => cropProjectToBoundsClient(prev, selectionBounds),
                      true
                    );
                    setSelectionBounds(null);
                    setStatusMessage('Sprite recortado al área seleccionada.');
                  }}
                  title="Recortar el lienzo al área seleccionada (Crop)"
                >
                  <ActionSvg name="crop" size={13} />
                  <span>Recortar</span>
                </button>
              )}
              <button
                type="button"
                className="action-pill-btn"
                onClick={handleClearSelectionOrCel}
                title="Limpiar selección o celda activa (Supr)"
              >
                <ActionSvg name="trash" size={13} />
                <span>Limpiar</span>
              </button>
            </div>

            <div className="action-pod">
              <span className="pod-title">Mover 1px:</span>
              <button
                type="button"
                className="action-icon-btn"
                onClick={() => transformActiveCel((b, w, h) => shiftBufferWrapClient(b, w, h, -1, 0))}
                title="Desplazar píxeles 1px a la Izquierda"
              >
                <ActionSvg name="left" size={13} />
              </button>
              <button
                type="button"
                className="action-icon-btn"
                onClick={() => transformActiveCel((b, w, h) => shiftBufferWrapClient(b, w, h, 0, -1))}
                title="Desplazar píxeles 1px Arriba"
              >
                <ActionSvg name="up" size={13} />
              </button>
              <button
                type="button"
                className="action-icon-btn"
                onClick={() => transformActiveCel((b, w, h) => shiftBufferWrapClient(b, w, h, 0, 1))}
                title="Desplazar píxeles 1px Abajo"
              >
                <ActionSvg name="down" size={13} />
              </button>
              <button
                type="button"
                className="action-icon-btn"
                onClick={() => transformActiveCel((b, w, h) => shiftBufferWrapClient(b, w, h, 1, 0))}
                title="Desplazar píxeles 1px a la Derecha"
              >
                <ActionSvg name="right" size={13} />
              </button>
              <button
                type="button"
                className="action-pill-btn"
                onClick={() => {
                  transformActiveCel(centerBufferContentClient);
                  setStatusMessage('Contenido de la celda centrado en el lienzo.');
                }}
                title="Centrar automáticamente el dibujo de la celda en el lienzo"
              >
                <ActionSvg name="center" size={13} />
                <span>Centrar</span>
              </button>
            </div>

            <div className="action-pod zoom-pod">
              <button
                type="button"
                className="action-icon-btn"
                onClick={() => setZoom((z) => Math.max(1, z - 2))}
              >
                −
              </button>
              <input
                type="range"
                min={1}
                max={48}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="zoom-slider"
              />
              <span className="zoom-readout">{zoom * 100}%</span>
              <button
                type="button"
                className="action-icon-btn"
                onClick={() => setZoom((z) => Math.min(48, z + 2))}
              >
                ＋
              </button>
              <button
                type="button"
                className="action-pill-btn"
                onClick={() => fitCanvasToViewport()}
              >
                Ajustar
              </button>
            </div>
          </footer>
        </main>

        {/* RIGHT DOCK: LIVE ANIMATION PREVIEW, TAGS & SLICES */}
        {showRightDock && (
          <aside className="dock-right">
            <div className="dock-section">
              <div className="dock-title-row">
                <span>Vista Previa Animada</span>
                <select
                  value={previewScale}
                  onChange={(e) => setPreviewScale(Number(e.target.value))}
                  className="subtool-select"
                >
                  <option value={1}>1x</option>
                  <option value={2}>2x</option>
                  <option value={3}>3x</option>
                  <option value={4}>4x</option>
                  <option value={6}>6x</option>
                </select>
              </div>

              <div className="live-preview-stage">
                <canvas ref={previewCanvasRef} className="preview-mini-canvas" />
              </div>

              <div className="preview-controls-row">
                <button
                  className={`btn-play ${isPlaying ? 'playing' : ''}`}
                  onClick={() => setIsPlaying((p) => !p)}
                >
                  <ActionSvg name={isPlaying ? 'pause' : 'play'} size={12} />
                  <span>{isPlaying ? 'Pausar' : 'Reproducir'}</span>
                </button>
                <select
                  value={previewTagId}
                  onChange={(e) => {
                    setPreviewTagId(e.target.value);
                    setSeqPointer(0);
                  }}
                  className="subtool-select"
                  style={{ flex: 1 }}
                >
                  <option value="all">Todo ({project.frames.length} f.)</option>
                  {project.tags.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.fromFrame + 1}..{t.toFrame + 1})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="dock-section">
              <div className="dock-title-row">
                <span>Papel Cebolla (Onion Skin)</span>
                <input
                  type="checkbox"
                  checked={project.onionSkin.enabled}
                  onChange={(e) =>
                    updateActiveProject((p) => ({
                      ...p,
                      onionSkin: { ...p.onionSkin, enabled: e.target.checked }
                    }))
                  }
                />
              </div>
              <div className="onion-grid">
                <div>
                  <small>Anteriores (Rojo)</small>
                  <input
                    type="number"
                    min={0}
                    max={5}
                    value={project.onionSkin.prevFrames}
                    onChange={(e) =>
                      updateActiveProject((p) => ({
                        ...p,
                        onionSkin: { ...p.onionSkin, prevFrames: Number(e.target.value) || 0 }
                      }))
                    }
                  />
                </div>
                <div>
                  <small>Siguientes (Cian)</small>
                  <input
                    type="number"
                    min={0}
                    max={5}
                    value={project.onionSkin.nextFrames}
                    onChange={(e) =>
                      updateActiveProject((p) => ({
                        ...p,
                        onionSkin: { ...p.onionSkin, nextFrames: Number(e.target.value) || 0 }
                      }))
                    }
                  />
                </div>
              </div>
            </div>

            <div className="dock-section">
              <div className="dock-title-row">
                <span>Crear / Editar Animaciones ({project.tags.length})</span>
              </div>
              <div className="tags-list">
                {project.tags.map((tag) => (
                  <div
                    key={tag.id}
                    className={`tag-item ${previewTagId === tag.id ? 'active' : ''}`}
                    onClick={() => {
                      setPreviewTagId(tag.id);
                      setActiveFrameIdx(tag.fromFrame);
                    }}
                  >
                    <span className="tag-dot" style={{ backgroundColor: tag.color }} />
                    <div className="tag-info">
                      <strong>{tag.name}</strong>
                      <small>
                        F{tag.fromFrame + 1}..F{tag.toFrame + 1} · {tag.direction}
                      </small>
                    </div>
                    <button
                      className="btn-icon-tiny"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (previewTagId === tag.id) setPreviewTagId('all');
                        updateActiveProject((p) => ({
                          ...p,
                          tags: p.tags.filter((t) => t.id !== tag.id)
                        }));
                      }}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>

              <div className="new-tag-form">
                <input
                  type="text"
                  placeholder="Nueva animación (ej. Salto)"
                  value={newTagName}
                  onChange={(e) => setNewTagName(e.target.value)}
                />
                <div className="new-tag-row">
                  <input
                    type="number"
                    min={1}
                    max={project.frames.length}
                    value={newTagFrom}
                    onChange={(e) => setNewTagFrom(Number(e.target.value) || 1)}
                    title="Fotograma inicial"
                  />
                  <span>a</span>
                  <input
                    type="number"
                    min={1}
                    max={project.frames.length}
                    value={newTagTo}
                    onChange={(e) => setNewTagTo(Number(e.target.value) || 1)}
                    title="Fotograma final"
                  />
                  <select
                    value={newTagDir}
                    onChange={(e) => setNewTagDir(e.target.value as AnimationDirection)}
                  >
                    <option value="forward">→</option>
                    <option value="reverse">←</option>
                    <option value="pingpong">↔</option>
                  </select>
                  <button
                    className="btn-mini"
                    onClick={() => {
                      if (!newTagName.trim()) return;
                      const colors = ['#38BDF8', '#10B981', '#F59E0B', '#EC4899', '#A855F7'];
                      const fromIdx = Math.max(0, Math.min(project.frames.length - 1, newTagFrom - 1));
                      const toIdx = Math.max(fromIdx, Math.min(project.frames.length - 1, newTagTo - 1));
                      updateActiveProject((p) => ({
                        ...p,
                        tags: [
                          ...p.tags,
                          {
                            id: `tag-${Date.now()}`,
                            name: newTagName.trim(),
                            fromFrame: fromIdx,
                            toFrame: toIdx,
                            direction: newTagDir,
                            color: colors[p.tags.length % colors.length],
                            repeat: 0
                          }
                        ]
                      }));
                      setNewTagName('');
                    }}
                  >
                    ＋
                  </button>
                </div>
              </div>
            </div>

            <div className="dock-section">
              <div className="dock-title-row">
                <span>Slices & Hitboxes ({project.slices.length})</span>
                <button
                  className="btn-mini"
                  onClick={() => setActiveTool('slice')}
                >
                  Usar K
                </button>
              </div>
              <div className="slices-list">
                {project.slices.length === 0 ? (
                  <small className="empty-hint">
                    Selecciona Hitbox (K) y arrastra sobre el lienzo para definir colisiones o pivotes.
                  </small>
                ) : (
                  project.slices.map((s) => (
                    <div key={s.id} className="slice-item">
                      <span>
                        <strong>{s.name}</strong> ({s.x},{s.y} · {s.w}×{s.h})
                      </span>
                      <button
                        className="btn-icon-tiny"
                        onClick={() =>
                          updateActiveProject((p) => ({
                            ...p,
                            slices: p.slices.filter((item) => item.id !== s.id)
                          }))
                        }
                      >
                        ✕
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* 4. GAP-FREE RESIZABLE TIMELINE & LAYER STUDIO DOCK V3 */}
      <section
        className="timeline-dock-v3"
        style={{ height: `${timelineHeight}px` }}
      >
        {/* Top Draggable Resize Splitter Handle */}
        <div
          className="timeline-resize-handle"
          onMouseDown={() => {
            isResizingTimelineRef.current = true;
          }}
          title="Arrastra arriba o abajo para cambiar la altura de la línea de tiempo y ver más capas"
        >
          <span className="resize-grip-bar" />
        </div>

        {/* BAR 1: QUICK ANIMATION TAG SWITCHER & TIMELINE HEIGHT PRESETS */}
        <div className="animation-tags-switcher-bar">
          <div className="anim-pills-scroll">
            <span className="anim-bar-title">🎬 Animaciones:</span>
            <button
              type="button"
              className={`anim-tag-pill ${previewTagId === 'all' ? 'active' : ''}`}
              onClick={() => {
                setPreviewTagId('all');
                setFocusActiveTagFrames(false);
              }}
            >
              Todas ({project.frames.length} frames)
            </button>
            {project.tags.map((tag) => (
              <button
                key={tag.id}
                type="button"
                className={`anim-tag-pill ${previewTagId === tag.id ? 'active' : ''}`}
                style={
                  previewTagId === tag.id
                    ? { borderColor: tag.color, boxShadow: `0 0 0 1px ${tag.color}` }
                    : undefined
                }
                onClick={() => {
                  setPreviewTagId(tag.id);
                  setActiveFrameIdx(tag.fromFrame);
                  setSeqPointer(0);
                }}
              >
                <span className="anim-pill-dot" style={{ backgroundColor: tag.color }} />
                <strong>{tag.name}</strong>
                <small>F{tag.fromFrame + 1}–F{tag.toFrame + 1}</small>
              </button>
            ))}

            {previewTagId !== 'all' && (
              <label className="focus-tag-toggle" title="Muestra en la tabla únicamente los fotogramas de esta animación">
                <input
                  type="checkbox"
                  checked={focusActiveTagFrames}
                  onChange={(e) => setFocusActiveTagFrames(e.target.checked)}
                />
                <span>Enfocar solo esta animación</span>
              </label>
            )}
          </div>

          <div className="timeline-height-presets">
            <span className="anim-bar-title">Altura Panel:</span>
            <button
              type="button"
              className={`subtool-chip ${timelineHeight <= 195 ? 'active' : ''}`}
              onClick={() => setTimelineHeight(185)}
            >
              Compacto
            </button>
            <button
              type="button"
              className={`subtool-chip ${timelineHeight > 195 && timelineHeight < 310 ? 'active' : ''}`}
              onClick={() => setTimelineHeight(255)}
            >
              Medio
            </button>
            <button
              type="button"
              className={`subtool-chip ${timelineHeight >= 310 ? 'active' : ''}`}
              onClick={() => setTimelineHeight(360)}
            >
              Expandido (Muchas Capas)
            </button>
          </div>
        </div>

        {/* BAR 2: DUAL LAYER & FRAME ACTION TOOLBAR */}
        <div className="timeline-header-split">
          <div className="layer-studio-toolbar">
            <div className="layer-crud-btns">
              <button
                type="button"
                className="tl-studio-btn primary-tl"
                onClick={handleAddLayer}
                title="Crear Nueva Capa"
              >
                <ActionSvg name="plus" size={13} />
                <span>Capa</span>
              </button>
              <button
                type="button"
                className="tl-studio-btn"
                onClick={handleDuplicateLayer}
                title="Duplicar Capa Activa"
              >
                <ActionSvg name="copy" size={13} />
                <span>Duplicar</span>
              </button>
              <button
                type="button"
                className="tl-studio-btn"
                onClick={handleMergeLayerDown}
                title="Combinar Capa Activa Hacia Abajo (Merge Down)"
              >
                <ActionSvg name="mergeDown" size={13} />
                <span>Combinar</span>
              </button>
              <button
                type="button"
                className="tl-studio-btn"
                onClick={handleFlattenVisibleLayers}
                title="Aplanar Todas las Capas Visibles"
              >
                <ActionSvg name="flatten" size={13} />
                <span>Aplanar</span>
              </button>
              <button
                type="button"
                className="tl-icon-only"
                onClick={() => handleMoveLayerOrder(activeLayerId, 1)}
                title="Subir Capa en el Orden"
              >
                <ActionSvg name="up" size={13} />
              </button>
              <button
                type="button"
                className="tl-icon-only"
                onClick={() => handleMoveLayerOrder(activeLayerId, -1)}
                title="Bajar Capa en el Orden"
              >
                <ActionSvg name="down" size={13} />
              </button>
              <button
                type="button"
                className="tl-icon-only danger-hover"
                onClick={() => handleDeleteLayer(activeLayerId)}
                title="Eliminar Capa Activa"
              >
                <ActionSvg name="trash" size={13} />
              </button>
            </div>

            {activeLayerObj && (
              <div className="active-layer-inspector">
                <select
                  className="subtool-select"
                  value={activeLayerObj.blendMode}
                  onChange={(e) => {
                    const mode = e.target.value as BlendMode;
                    updateActiveProject((prev) => ({
                      ...prev,
                      layers: prev.layers.map((l) =>
                        l.id === activeLayerObj.id ? { ...l, blendMode: mode } : l
                      )
                    }));
                  }}
                >
                  <option value="normal">Fusión: Normal</option>
                  <option value="multiply">Multiplicar</option>
                  <option value="screen">Trama (Screen)</option>
                  <option value="overlay">Superponer</option>
                  <option value="darken">Oscurecer</option>
                  <option value="lighten">Aclarar</option>
                  <option value="addition">Adición</option>
                  <option value="subtract">Sustraer</option>
                  <option value="difference">Diferencia</option>
                </select>
                <div className="inspector-opacity">
                  <span>Opacidad:</span>
                  <input
                    type="range"
                    min={0}
                    max={255}
                    value={activeLayerObj.opacity}
                    onChange={(e) => {
                      const op = Number(e.target.value);
                      updateActiveProject((prev) => ({
                        ...prev,
                        layers: prev.layers.map((l) =>
                          l.id === activeLayerObj.id ? { ...l, opacity: op } : l
                        )
                      }));
                    }}
                  />
                  <strong>{Math.round((activeLayerObj.opacity / 255) * 100)}%</strong>
                </div>
              </div>
            )}
          </div>

          <div className="frame-studio-toolbar">
            <div className="transport-pod">
              <button
                type="button"
                className="tl-icon-only"
                onClick={() => setActiveFrameIdx(0)}
                title="Primer Fotograma"
              >
                <ActionSvg name="first" size={13} />
              </button>
              <button
                type="button"
                className="tl-icon-only"
                onClick={() =>
                  setActiveFrameIdx((i) => (i - 1 + project.frames.length) % project.frames.length)
                }
                title="Fotograma Anterior (,)"
              >
                <ActionSvg name="prev" size={13} />
              </button>
              <button
                type="button"
                className={`tl-play-btn ${isPlaying ? 'playing' : ''}`}
                onClick={() => setIsPlaying((p) => !p)}
              >
                <ActionSvg name={isPlaying ? 'pause' : 'play'} size={13} />
                <span>{isPlaying ? 'Pausar' : 'Play'}</span>
              </button>
              <button
                type="button"
                className="tl-icon-only"
                onClick={() => setActiveFrameIdx((i) => (i + 1) % project.frames.length)}
                title="Fotograma Siguiente (.)"
              >
                <ActionSvg name="next" size={13} />
              </button>
              <button
                type="button"
                className="tl-icon-only"
                onClick={() => setActiveFrameIdx(project.frames.length - 1)}
                title="Último Fotograma"
              >
                <ActionSvg name="last" size={13} />
              </button>

              <select
                value={playbackSpeed}
                onChange={(e) => setPlaybackSpeed(Number(e.target.value))}
                className="subtool-select"
              >
                <option value={0.5}>0.5x</option>
                <option value={1}>1.0x</option>
                <option value={1.5}>1.5x</option>
                <option value={2}>2.0x</option>
              </select>
            </div>

            <div className="frame-timing-pod">
              <span className="frame-counter-badge">
                Frame <strong>#{activeFrameIdx + 1}</strong>/{project.frames.length}
              </span>
              <div className="ms-input-group">
                <input
                  type="number"
                  min={20}
                  max={5000}
                  step={10}
                  value={project.frames[activeFrameIdx]?.durationMs || 100}
                  onChange={(e) => {
                    const ms = Math.max(20, Number(e.target.value) || 100);
                    updateActiveProject((prev) => ({
                      ...prev,
                      frames: prev.frames.map((f, idx) =>
                        idx === activeFrameIdx ? { ...f, durationMs: ms } : f
                      )
                    }));
                  }}
                />
                <span>ms</span>
                <button
                  type="button"
                  className="btn-apply-all-ms"
                  onClick={handleApplyDurationToAllFrames}
                  title="Aplicar esta duración a todos los fotogramas"
                >
                  = Todos
                </button>
              </div>
            </div>

            <div className="frame-crud-pod">
              <button
                type="button"
                className="tl-studio-btn primary-tl"
                onClick={() => handleAddFrame(true)}
                title="Clonar Fotograma Actual (Alt+N)"
              >
                <ActionSvg name="copy" size={13} />
                <span>Clonar Frame</span>
              </button>
              <button
                type="button"
                className="tl-studio-btn"
                onClick={() => handleAddFrame(false)}
                title="Insertar Fotograma En Blanco"
              >
                <ActionSvg name="plus" size={13} />
                <span>Frame Vacío</span>
              </button>
              <button
                type="button"
                className="tl-icon-only"
                onClick={() => handleMoveFrameOrder(-1)}
                disabled={activeFrameIdx <= 0}
                title="Mover Fotograma a la Izquierda"
              >
                <ActionSvg name="left" size={13} />
              </button>
              <button
                type="button"
                className="tl-icon-only"
                onClick={() => handleMoveFrameOrder(1)}
                disabled={activeFrameIdx >= project.frames.length - 1}
                title="Mover Fotograma a la Derecha"
              >
                <ActionSvg name="right" size={13} />
              </button>
              <button
                type="button"
                className="tl-studio-btn"
                onClick={() => handleToggleLinkCel(activeLayerId, activeFrameIdx)}
                title="Vincular / Desvincular Celda con el Fotograma Anterior"
              >
                <ActionSvg name="link" size={13} />
                <span>Vincular Celda</span>
              </button>
              <button
                type="button"
                className="tl-icon-only danger-hover"
                onClick={() => handleDeleteFrame(activeFrameIdx)}
                title="Eliminar Fotograma Actual"
              >
                <ActionSvg name="trash" size={13} />
              </button>
            </div>
          </div>
        </div>

        {/* GAP-FREE SYNCHRONIZED FLEX-ROW MATRIX (CAPAS × FOTOGRAMAS) */}
        <div className="timeline-matrix-scroll-v3">
          {/* Header Row: Layer Search/Filter on Left + Frame Columns Immediately Next to It */}
          <div className="tl-matrix-row tl-matrix-header-row">
            <div className="tl-layer-pane tl-layer-header-pane">
              <span className="tl-col-title">Capas ({project.layers.length})</span>
              <input
                type="text"
                className="layer-search-input"
                placeholder="🔍 Filtrar capa..."
                value={layerSearchQuery}
                onChange={(e) => setLayerSearchQuery(e.target.value)}
              />
              <div className="layer-color-filter-dots" title="Filtrar capas por etiqueta de color">
                {LAYER_COLOR_TAGS.filter(Boolean).map((cHex) => (
                  <button
                    key={cHex}
                    type="button"
                    className={`color-filter-dot ${layerColorFilter === cHex ? 'active' : ''}`}
                    style={{ backgroundColor: cHex }}
                    onClick={() =>
                      setLayerColorFilter((cur) => (cur === cHex ? '' : cHex))
                    }
                  />
                ))}
              </div>
            </div>

            <div className="tl-cels-track">
              {visibleTimelineFrames.map(({ frame, fIdx }) => {
                const matchingTag = project.tags.find(
                  (t) => fIdx >= t.fromFrame && fIdx <= t.toFrame
                );
                return (
                  <div
                    key={frame.id}
                    className={`tl-frame-header-cell ${fIdx === activeFrameIdx ? 'active' : ''}`}
                    onClick={() => setActiveFrameIdx(fIdx)}
                  >
                    {matchingTag ? (
                      <div
                        className="frame-tag-ribbon-v2"
                        style={{ backgroundColor: matchingTag.color }}
                        title={`Animación: ${matchingTag.name} (${matchingTag.direction})`}
                      >
                        {fIdx === matchingTag.fromFrame ? matchingTag.name : '━'}
                      </div>
                    ) : (
                      <div className="frame-tag-placeholder" />
                    )}
                    <div className="frame-num-v2">#{fIdx + 1}</div>
                    <div className="frame-ms-v2">{frame.durationMs}ms</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Layer Rows: Sticky Layer Controls + Immediate Adjacent Cel Slots (0px Gap!) */}
          {visibleTimelineLayers.map((layer) => {
            const isLayerActive = layer.id === activeLayerId;
            const isSolo = soloLayerId === layer.id;

            return (
              <div
                key={layer.id}
                className={`tl-matrix-row ${isLayerActive ? 'active-layer-row-v3' : ''}`}
              >
                <div
                  className="tl-layer-pane"
                  onClick={() => setActiveLayerId(layer.id)}
                >
                  {/* Color Tag Dot */}
                  <button
                    type="button"
                    className="layer-color-tag-btn"
                    style={{
                      backgroundColor: layer.colorTag || 'transparent',
                      borderColor: layer.colorTag || 'var(--border-strong)'
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleCycleLayerColorTag(layer.id);
                    }}
                    title="Clic para cambiar etiqueta de color de esta capa"
                  />

                  {/* Visibility Eye */}
                  <button
                    type="button"
                    className={`layer-flag-v2 ${layer.visible ? 'on' : 'off'}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      updateActiveProject((prev) => ({
                        ...prev,
                        layers: prev.layers.map((l) =>
                          l.id === layer.id ? { ...l, visible: !l.visible } : l
                        )
                      }));
                    }}
                    title={layer.visible ? 'Visible (Clic para ocultar)' : 'Oculta'}
                  >
                    <ActionSvg name={layer.visible ? 'eyeOpen' : 'eyeClosed'} size={12} />
                  </button>

                  {/* Solo Mode Button ("S") */}
                  <button
                    type="button"
                    className={`layer-flag-v2 solo-btn ${isSolo ? 'on-solo' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSoloLayerId((cur) => (cur === layer.id ? null : layer.id));
                      setActiveLayerId(layer.id);
                    }}
                    title="Modo Solo (S): Aísla visualmente esta capa ocultando las demás temporalmente"
                  >
                    S
                  </button>

                  {/* Lock */}
                  <button
                    type="button"
                    className={`layer-flag-v2 ${layer.locked ? 'on-warn' : 'off'}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      updateActiveProject((prev) => ({
                        ...prev,
                        layers: prev.layers.map((l) =>
                          l.id === layer.id ? { ...l, locked: !l.locked } : l
                        )
                      }));
                    }}
                    title={layer.locked ? 'Capa Bloqueada' : 'Capa Desbloqueada'}
                  >
                    <ActionSvg name={layer.locked ? 'lock' : 'unlock'} size={12} />
                  </button>

                  {/* Continuous Linked Cel Flag */}
                  <button
                    type="button"
                    className={`layer-flag-v2 ${layer.continuous ? 'on-cyan' : 'off'}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      updateActiveProject((prev) => ({
                        ...prev,
                        layers: prev.layers.map((l) =>
                          l.id === layer.id ? { ...l, continuous: !l.continuous } : l
                        )
                      }));
                    }}
                    title="Modo Continuo: vincula automáticamente nuevas celdas"
                  >
                    <ActionSvg name="link" size={12} />
                  </button>

                  {/* Layer Name */}
                  <input
                    type="text"
                    className="layer-name-input-v2"
                    value={layer.name}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateActiveProject((prev) => ({
                        ...prev,
                        layers: prev.layers.map((l) =>
                          l.id === layer.id ? { ...l, name: val } : l
                        )
                      }));
                    }}
                  />

                  <span className="layer-badge-info">
                    {Math.round((layer.opacity / 255) * 100)}%
                  </span>
                </div>

                {/* Cels Track Immediately Adjacent to Layer Pane! */}
                <div className="tl-cels-track">
                  {visibleTimelineFrames.map(({ frame, fIdx }) => {
                    const rawCel = project.cels[celKey(layer.id, frame.id)];
                    const resolved = resolveCelClient(project, layer.id, frame.id);
                    const isLinked = Boolean(rawCel?.linkedFrameId);
                    const nextFrame = project.frames[fIdx + 1];
                    const nextCel = nextFrame
                      ? project.cels[celKey(layer.id, nextFrame.id)]
                      : undefined;
                    const isNextLinkedToSame =
                      Boolean(nextCel?.linkedFrameId) &&
                      getEffectiveFrameId(project, layer.id, nextFrame.id) ===
                        getEffectiveFrameId(project, layer.id, frame.id);
                    const isSelected = isLayerActive && fIdx === activeFrameIdx;

                    let hasPixels = false;
                    if (resolved?.pixelsBase64) {
                      const bytes = base64ToBytes(
                        resolved.pixelsBase64,
                        project.width,
                        project.height
                      );
                      for (let i = 3; i < bytes.length; i += 4) {
                        if (bytes[i] > 0) {
                          hasPixels = true;
                          break;
                        }
                      }
                    }

                    return (
                      <div
                        key={frame.id}
                        className={`tl-cel-cell ${isSelected ? 'selected' : ''} ${
                          isLinked ? 'is-linked' : ''
                        }`}
                        onClick={() => {
                          setActiveLayerId(layer.id);
                          setActiveFrameIdx(fIdx);
                        }}
                        onDoubleClick={() => handleToggleLinkCel(layer.id, fIdx)}
                        title={`Capa: ${layer.name} | Fotograma #${fIdx + 1}\n${
                          isLinked
                            ? 'Celda Vinculada (Doble clic para desvincular)'
                            : 'Doble clic para vincular con el fotograma anterior'
                        }`}
                      >
                        <div className="cel-visual-pill">
                          {isLinked && <span className="cel-link-bridge-left" />}
                          <span
                            className={`cel-dot-node ${
                              hasPixels ? 'filled' : 'empty'
                            } ${isLinked ? 'linked-node' : ''}`}
                          />
                          {isNextLinkedToSame && <span className="cel-link-bridge-right" />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Status Message Strip at bottom of Timeline */}
        <div className="studio-notification-strip">
          <span className="notif-indicator">●</span>
          <span className="notif-text">{statusMessage}</span>
          <span className="notif-right-hint">
            Herramienta: <strong>{activeToolObj.label}</strong> · Capa:{' '}
            <strong>{activeLayerObj?.name}</strong> · Frame: <strong>#{activeFrameIdx + 1}</strong>
          </span>
        </div>
      </section>

      {/* MODALS */}
      {showGuideModal && (
        <QuickGuideModal
          onClose={() => setShowGuideModal(false)}
          onOpenCustomization={() => setShowPrefsModal(true)}
        />
      )}

      {showNewModal && (
        <NewProjectModal
          palettes={palettes}
          onClose={() => setShowNewModal(false)}
          onCreate={async (params) => {
            const created = await api.newProject(params);
            setProjects((prev) => [...prev, created]);
            setActiveTabIdx(projects.length);
            setActiveLayerId(choosePreferredDrawingLayerId(created));
            setActiveFrameIdx(0);
            setShowNewModal(false);
            setStatusMessage(`Nuevo proyecto creado: ${created.name} (${created.width}×${created.height} px)`);
          }}
        />
      )}

      {showResizeModal && (
        <ResizeSpriteModal
          project={project}
          onClose={() => setShowResizeModal(false)}
          onScaleSprite={(nw, nh) => {
            updateActiveProject((prev) => scaleProjectNearestClient(prev, nw, nh), true);
            setStatusMessage(`Sprite escalado a ${nw}×${nh} px (Nearest-Neighbor).`);
          }}
          onResizeCanvas={(nw, nh, ax, ay) => {
            updateActiveProject((prev) => resizeProjectCanvasClient(prev, nw, nh, ax, ay), true);
            setStatusMessage(`Lienzo redimensionado a ${nw}×${nh} px.`);
          }}
        />
      )}

      {showExportModal && (
        <ExportStudioModal
          project={project}
          currentFrameIndex={activeFrameIdx}
          onClose={() => setShowExportModal(false)}
          onNotify={(msg) => setStatusMessage(msg)}
        />
      )}

      {showFxModal && (
        <FxStudioModal
          primaryColor={primaryColor}
          onClose={() => setShowFxModal(false)}
          onApplyOutline={(color, corners, allFrames) => {
            transformActiveCel((b, w, h) => applyOutlineClient(b, w, h, color, corners), allFrames);
            setStatusMessage('Contorno automático de 1px aplicado.');
          }}
          onApplyDropShadow={(ox, oy, color, opacity, allFrames) => {
            transformActiveCel(
              (b, w, h) => applyDropShadowClient(b, w, h, ox, oy, color, opacity),
              allFrames
            );
            setStatusMessage('Sombra paralela pixelada aplicada.');
          }}
          onApplyHsb={(h, s, v, allFrames) => {
            transformActiveCel((b) => applyHsbClient(b, h, s, v), allFrames);
            setStatusMessage('Ajuste HSB aplicado.');
          }}
          onApplyInvert={(allFrames) => {
            transformActiveCel((b) => applyInvertClient(b), allFrames);
            setStatusMessage('Colores invertidos.');
          }}
          onApplyGrayscale={(allFrames) => {
            transformActiveCel((b) => applyGrayscaleClient(b), allFrames);
            setStatusMessage('Conversión a escala de grises aplicada.');
          }}
        />
      )}

      {showPrefsModal && (
        <PreferencesModal
          preferences={preferences}
          project={project}
          dataDirectory={dataDirectory}
          version={appVersion}
          onUpdatePreferences={(prefs) => setPreferences(prefs)}
          onUpdateGridChecker={(size, colA, colB) =>
            updateActiveProject((prev) => ({
              ...prev,
              grid: {
                ...prev.grid,
                checkerSize: size,
                checkerColorA: colA,
                checkerColorB: colB
              }
            }))
          }
          onClose={() => setShowPrefsModal(false)}
        />
      )}
    </div>
  );
};

export default App;
