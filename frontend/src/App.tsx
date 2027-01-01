import {Creative} from './components/Creative'
import {Brush,Library,Dot,readLibrary,libraryKey,region,combine,bezier,maskFrom,removeFrame} from './creative'
import {TOOL_LIST} from './tools'
import {FrameTile} from './components/FrameTile'
import {polygon,outline,warp} from './selection'
import {Transform} from './components/Transform'
import {Layers,Panel} from './components/Panels'
import { Commands, type Command } from './components/Commands';
import { importArtwork, paletteFromPixels, recolor, splitSheet } from './studio';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from './api';
import { ArtistProfileModal, PixelAvatarBadge, allowedProfile, requiredLevel } from './components/ArtistProfileModal';
import { ColorStudio } from './components/ColorStudio';
import { ActionSvg, BrushShapeSvg, ToolSvgIcon } from './components/Icons';
import {
  ExportStudioModal,
  FxStudioModal,
  InterfaceVisibilityModal,
  NewProjectModal,
  PreferencesModal,
  ResizeSpriteModal
} from './components/Modals';
import { QuickGuideModal } from './components/QuickGuideModal';
import { DEFAULT_EDITOR_VISIBILITY, StudioHubView } from './components/StudioHubView';
import {
  BUILT_IN_PALETTES,
  applyBrightnessContrastClient,
  applyDropShadowClient,
  applyGrayscaleClient,
  applyHsbClient,
  applyInvertClient,
  applyOutlineClient,
  applyPixelNoiseClient,
  applyPosterizeClient,
  autoTrimProjectClient,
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
  quantizeToPaletteClient,
  renderDitherGradientOnBuffer,
  replaceColorBufferClient,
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
  ArtistProfile,
  BlendMode,
  BrushShape,
  DitherMode,
  EditorVisibilityConfig,
  InkMode,
  PalettePreset,
  RecentProjectItem,
  SelectionBounds,
  ShadingRamp,
  SpriteCel,
  SpriteFrame,
  SpriteLayer,
  SpriteProject,
  SpriteSlice,
  TiledMode,
  ToolId,
  UpdateStatus,
  WorkspacePreferences
} from './types';

function snapshot(p: SpriteProject) {
  const { width, height, backgroundColor, palette, tags, slices, ramps, layers, frames } = p;
  return {
    width,height,backgroundColor,palette,tags,slices,ramps,layers,frames,cels:p.cels,symmetry:p.symmetry

  };
}
type HistoryEntry = ReturnType<typeof snapshot>;

interface PixelClipboard {
  w: number;
  h: number;
  x: number;
  y: number;
  bytes: Uint8ClampedArray;
}

const LAYER_COLOR_TAGS = [
  '',
  '#F43F5E',
  '#38BDF8',
  '#10B981',
  '#F59E0B',
  '#A855F7'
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
  const [projects, setProjects] = useState<SpriteProject[]>([]);
  const [activeTabIdx, setActiveTabIdx] = useState<number>(0);
  const placeholder = useMemo(() => createBlankProjectClient(), []);
  const [ready, setReady] = useState(false);
  const project = projects[Math.min(activeTabIdx, projects.length - 1)] || placeholder;

  const [palettes, setPalettes] = useState<PalettePreset[]>(BUILT_IN_PALETTES);
  const [preferences, setPreferences] = useState<WorkspacePreferences>({
    language: 'es',
    theme: 'obsidian',
    accentColor: '#9875F9',
    showToolLabels: false,
    showContextualTips: false,
    showCrosshair: false,
    openHubOnStartup: true,
    autosaveEnabled: true,
    autosaveIntervalSec: 15,
    autosaveOnCloseOrSwitch: true,
    maxUndoSteps: 60,
    autoFitOnOpen: true,
    timelineHeight: 235,
    leftDockWidth: 248,
    rightDockWidth: 244,
    leftDockTab: 'color',
    rightDockTab: 'preview',
    bottomDockCollapsed: false,
    defaultCanvasWidth: 32,
    defaultCanvasHeight: 32,
    defaultFps: 10,
    pixelPerfectDefault: true,
    confirmBeforeDelete: true
  });

  const [profile, setProfile] = useState<ArtistProfile>({
    displayName: 'Artista Pixel',
    title: 'Creador de Sprites & Animación 2D',
    motto: 'Cada píxel cuenta una historia.',
    bio: 'Colección personal de sprites, personajes animados y escenas pixel art creados.',
    specialtyTags: ['Pixel Art', 'Sprites RPG', 'Animación 2D', 'Escenarios'],
    currentGoal: 'Creando mi galería de personajes y mundos',
    avatarPresetId: 'knight',
    bannerColor: '#F59E0B',
    bannerSecondaryColor: '#38BDF8',
    bannerPattern: 'mosaic'
  });
  const [recentProjects, setRecentProjects] = useState<RecentProjectItem[]>([]);
  const [dataDirectory, setDataDirectory] = useState<string>('');
  const [appVersion, setAppVersion] = useState<string>('0.2.1');
  const [liveUpdateInfo, setLiveUpdateInfo] = useState<UpdateStatus | null>(null);
  const celHasPixelsCacheRef = useRef(new WeakMap<SpriteCel,boolean>());

  const [viewMode, setViewMode] = useState<'hub' | 'editor'>('hub');
  const [openTopMenu, setOpenTopMenu] = useState<
    'file' | 'edit' | 'image' | 'fx' | 'view' | null
  >(null);
  const [showVisibilityModal, setShowVisibilityModal] = useState<boolean>(false);
  const [referenceImageDataUrl, setReferenceImageDataUrl] = useState<string>('');
  const [referenceOpacity, setReferenceOpacity] = useState<number>(90);

  const [dirtyRevision, setDirtyRevision] = useState<number>(0);
  const lastSavedRevisionRef = useRef<number>(0);
  const [autosaveStatusText, setAutosaveStatusText] = useState<string>('✓ Autoguardado activo');

  const [showLeftDock, setShowLeftDock] = useState<boolean>(true);
  const [showRightDock, setShowRightDock] = useState<boolean>(true);
  const [leftDockWidth, setLeftDockWidth] = useState<number>(248);
  const [rightDockWidth, setRightDockWidth] = useState<number>(244);
  const [timelineHeight, setTimelineHeight] = useState<number>(235);
  const [leftDockTab, setLeftDockTab] = useState<'color' | 'palette' | 'ramps' | 'all'>('color');
  const [rightDockTab, setRightDockTab] = useState<'preview' | 'tags' | 'slices' | 'profile'>('preview');
  const [bottomDockTab, setBottomDockTab] = useState<'timeline' | 'gallery'>('timeline');
  const [bottomDockCollapsed, setBottomDockCollapsed] = useState<boolean>(false);

  const [optionsOpen, setOptionsOpen] = useState(false);
  type Workspace = NonNullable<WorkspacePreferences['editorWorkspace']>;
  const workspace = preferences.editorWorkspace || 'paint';
  const switchWorkspace = (next: Workspace) => {
    if (workspace === next) return;
    const layouts = { ...preferences.workspaceLayouts,
      [workspace]: { showLeftDock, showRightDock, bottomDockCollapsed, leftDockTab, rightDockTab, showToolLabels: preferences.showToolLabels }
    };
    const layout = layouts[next];
    setShowLeftDock(layout?.showLeftDock ?? next !== 'animate');
    setShowRightDock(layout?.showRightDock ?? next !== 'paint');
    setBottomDockCollapsed(layout?.bottomDockCollapsed ?? next === 'paint');
    setLeftDockTab(layout?.leftDockTab || 'color');
    setRightDockTab(layout?.rightDockTab || 'preview');
    if (next === 'animate') setBottomDockTab('timeline');
    setPreferences(prev => ({ ...prev, editorWorkspace: next, workspaceLayouts: layouts, showToolLabels: layout?.showToolLabels ?? next === 'studio' }));
  };

  const isResizingTimelineRef = useRef<boolean>(false);
  const isResizingLeftRef = useRef<boolean>(false);
  const isResizingRightRef = useRef<boolean>(false);

  const [soloLayerId, setSoloLayerId] = useState<string | null>(null);
  const [layerSearchQuery, setLayerSearchQuery] = useState<string>('');
  const [layerColorFilter, setLayerColorFilter] = useState<string>('');
  const [focusActiveTagFrames, setFocusActiveTagFrames] = useState<boolean>(false);

  const [activeLayerId, setActiveLayerId] = useState<string>(() =>
    choosePreferredDrawingLayerId(project)
  );
  const [activeFrameIdx, setActiveFrameIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1);
  const [previewTagId, setPreviewTagId] = useState<string>('all');
  const [previewScale, setPreviewScale] = useState<number>(3);
  const [previewFrameIdx, setPreviewFrameIdx] = useState<number>(0);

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

  const [selectionBounds, setSelectionBounds] = useState<SelectionBounds | null>(null);
  const [page,openPage]=useState('')
  const [library,setLibrary]=useState(readLibrary)
  function saveLibrary(next:Library){
    try{localStorage.setItem(libraryKey,JSON.stringify(next));setLibrary(next)}catch{alert('No hay espacio disponible para guardar el recurso.')}
  }
  const [brush,chooseBrush]=useState<Brush|null>(null)
  const [smooth,stabilize]=useState(Number(localStorage.getItem('smoothing'))||0)
  const [pressure,pen]=useState(localStorage.getItem('pen')!=='off')
  const [mode,setMode]=useState('replace')
  const [nodes,setNodes]=useState<Dot[]>([])
  const [textPoint,positionText]=useState({x:0,y:0})
  const [selectedFrames,markFrames]=useState<string[]>([])
  const prior=useRef<SelectionBounds|null>(null)
  const [running,record]=useState(false)
  const [film,setFilm]=useState<string[]>([])
  const recordings=useRef(new Map<string,string[]>())
  const filmKey=project.id+'/'+project.width+'x'+project.height
  const [transform,setTransform]=useState<Uint8ClampedArray|null>(null)
  useEffect(()=>setSelectionBounds(null),[project.id,project.width,project.height])
  useEffect(()=>{
    record(false);setFilm(recordings.current.get(filmKey)||[]);markFrames([])
  },[filmKey])
  useEffect(()=>{
    if(!projects.length){recordings.current.clear();return}
    for(const key of recordings.current.keys())if(!projects.some(p=>key===p.id+'/'+p.width+'x'+p.height))recordings.current.delete(key)
  },[projects])
  useEffect(()=>setNodes([]),[project.id,activeTool,activeFrameIdx,activeLayerId,project.width,project.height])
  useEffect(()=>{if(page)setIsPlaying(false)},[page])
  const [layerViews,layoutLayers]=useState<Record<string,boolean>>(()=>JSON.parse(localStorage.getItem('layers5')||'{}'))
  const layersHidden=layerViews[workspace]??workspace!=='paint'
  function hideLayers(hidden:boolean){
    const next={...layerViews,[workspace]:hidden}
    layoutLayers(next);localStorage.setItem('layers5',JSON.stringify(next))
  }
  const [toolsAt,setToolsAt]=useState<number|null>(null)
  const [timelineTools,tools]=useState(false)
  const [thumbs,showThumbs]=useState(true)
  const [context,showContext]=useState<{x:number,y:number}|null>(null)
  const [clipboard, setClipboard] = useState<PixelClipboard | null>(null);

  const [requestedZoom, setZoom] = useState<number>(14);
  // Bound backing-store memory to about 64 MiB, including repeated tiles.
  const tileWidth=project.width*(['x','both'].includes(project.tiledMode)?3:1)
  const tileHeight=project.height*(['y','both'].includes(project.tiledMode)?3:1)
  const zoomLimit=Math.max(1,Math.floor(Math.min(48,8192/tileWidth,8192/tileHeight,Math.sqrt(16777216/(tileWidth*tileHeight)))))
  const zoom=Math.min(zoomLimit,requestedZoom)
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [hoverPixel, setHoverPixel] = useState<{ x: number; y: number } | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>(
    'Estudio de píxeles'
  );

  const [undoMap, setUndoMap] = useState<Record<string, HistoryEntry[]>>({});
  const [redoMap, setRedoMap] = useState<Record<string, HistoryEntry[]>>({});

  const [showNewModal, setShowNewModal] = useState<boolean>(false);
  const [showResizeModal, setShowResizeModal] = useState<boolean>(false);
  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [showFxModal, setShowFxModal] = useState<boolean>(false);
  const [showPrefsModal, setShowPrefsModal] = useState<boolean>(false);
  const [showGuideModal, setShowGuideModal] = useState<boolean>(false);
  const [showProfileModal, setShowProfileModal] = useState<boolean>(false);

  const [newTagName, setNewTagName] = useState<string>('');
  const [newTagFrom, setNewTagFrom] = useState<number>(1);
  const [newTagTo, setNewTagTo] = useState<number>(2);
  const [newTagDir, setNewTagDir] = useState<AnimationDirection>('forward');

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

  useEffect(() => {
    api.loadWorkspace().then((res) => {
      const saved = res.workspace.profile;
      if (saved) {
        const day = new Date().toLocaleDateString('en-CA');
        const progress = saved.progress || { xp: 0, edited: [], day };
        setProfile(allowedProfile({...saved, progress: {...progress, day,
          xp: progress.xp + (progress.day !== day ? 50 : 0)}}));
      }
      setReady(true);
      if (Array.isArray(res.workspace?.recentProjects)) {
        setRecentProjects(res.workspace.recentProjects);
      }
      if (res.builtInPalettes?.length) {
        setPalettes(res.builtInPalettes);
      }
      if (res.workspace?.preferences) {
        const prefs: WorkspacePreferences = {
          showToolLabels: false,
          showContextualTips: false,
          openHubOnStartup: true,
          autosaveEnabled: true,
          autosaveOnCloseOrSwitch: true,
          maxUndoSteps: 60,
          autoFitOnOpen: true,
          accentColor: '#9875F9',
          timelineHeight: 235,
          leftDockWidth: 248,
          rightDockWidth: 244,
          leftDockTab: 'color' as const,
          rightDockTab: 'preview' as const,
          bottomDockCollapsed: false,
          ...res.workspace.preferences
        };
        if(!prefs.studioVersion){
          if(prefs.accentColor?.toLowerCase()==='#f59e0b')prefs.accentColor='#9875F9'
          prefs.showContextualTips=false
          prefs.showToolLabels=false
          prefs.studioVersion=5
        }
        const level = 1 + Math.floor((saved?.progress?.xp || 0) / 500);
        if (requiredLevel(prefs.uiBorderDecoration || 'clean') > level) prefs.uiBorderDecoration = 'clean';
        if (requiredLevel(prefs.uiBackdropPattern || 'nebula') > level) prefs.uiBackdropPattern = 'nebula';
        if (!prefs.editorWorkspace) {
          const {showLeftDock, showRightDock, bottomDockCollapsed, leftDockTab, rightDockTab, showToolLabels} = prefs;
          prefs.workspaceLayouts = {studio: {showLeftDock, showRightDock, bottomDockCollapsed, leftDockTab, rightDockTab, showToolLabels}};
          Object.assign(prefs, {editorWorkspace: 'paint', showRightDock: false, bottomDockCollapsed: true, showToolLabels: false});
        }
        setPreferences(prefs);
        setPixelPerfect(prefs.pixelPerfectDefault);
        setViewMode('hub');
        if (prefs.timelineHeight) setTimelineHeight(prefs.timelineHeight);
        if (prefs.leftDockWidth) setLeftDockWidth(prefs.leftDockWidth);
        if (prefs.rightDockWidth) setRightDockWidth(prefs.rightDockWidth);
        if (prefs.leftDockTab) setLeftDockTab(prefs.leftDockTab);
        if (prefs.rightDockTab) setRightDockTab(prefs.rightDockTab);
        setShowLeftDock(prefs.showLeftDock ?? true);
        setShowRightDock(prefs.showRightDock ?? true);
        if (prefs.bottomDockCollapsed !== undefined) setBottomDockCollapsed(prefs.bottomDockCollapsed);
      }
      setDataDirectory(res.dataDirectory || '');
      setAppVersion(res.version || '0.2.0');
    });

    api.checkUpdates().then((info) => {
      setLiveUpdateInfo(info);
    }).catch(() => void 0);
  }, []);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (isResizingTimelineRef.current) {
        const newH = Math.max(135, Math.min(520, window.innerHeight - e.clientY));
        setTimelineHeight(newH);
      } else if (isResizingLeftRef.current) {
        const newW = Math.max(195, Math.min(410, e.clientX));
        setLeftDockWidth(newW);
      } else if (isResizingRightRef.current) {
        const newW = Math.max(195, Math.min(410, window.innerWidth - e.clientX));
        setRightDockWidth(newW);
      }
    };
    const onUp = () => {
      if (
        isResizingTimelineRef.current ||
        isResizingLeftRef.current ||
        isResizingRightRef.current
      ) {
        isResizingTimelineRef.current = false;
        isResizingLeftRef.current = false;
        isResizingRightRef.current = false;
        setPreferences((prev) => ({
          ...prev,
          timelineHeight,
          leftDockWidth,
          rightDockWidth
        }));
      }
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [timelineHeight, leftDockWidth, rightDockWidth]);

  useEffect(() => {
    if (!project) return;
    if (!project.layers.some((l) => l.id === activeLayerId)) {
      setActiveLayerId(choosePreferredDrawingLayerId(project));
    }
    if (activeFrameIdx >= project.frames.length) {
      setActiveFrameIdx(Math.max(0, project.frames.length - 1));
    }
  }, [project, activeLayerId, activeFrameIdx]);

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
        setZoom(targetW <= 32 ? 14 : targetW <= 64 ? 8 : targetW <= 128 ? 5 : 3);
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

  const maxHistorySteps = Math.max(3,Math.min(preferences.maxUndoSteps||60,Math.floor(96*1024*1024/(project.width*project.height*6))));

  const updateActiveProject = useCallback(
    (updater: (prev: SpriteProject) => SpriteProject, recordHistory = false) => {
      if(recordHistory){
        const snap=snapshot(project)
        setUndoMap(u=>({...u,[project.id]:[...(u[project.id]||[]),snap].slice(-maxHistorySteps)}))
        setRedoMap(r=>({...r,[project.id]:[]}))
      }
      setProjects((prevList) => {
        const idx = Math.min(activeTabIdx, prevList.length - 1);
        const current = prevList[idx];
        if (!current) return prevList;

        const nextProj = updater(current);
        const copy = [...prevList];
        copy[idx] = { ...nextProj, updatedAt: new Date().toISOString() };
        return copy;
      });
      if (recordHistory) setProfile(prev => {
        const progress = prev.progress;
        if (!progress || progress.edited.includes(project.id)) return prev;
        return {...prev, progress: {...progress, xp: progress.xp + 125, edited: [...progress.edited, project.id]}};
      });
      setDirtyRevision((rev) => rev + 1);
    },
    [activeTabIdx, maxHistorySteps, project]
  );

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      api.saveWorkspace({
        schemaVersion: 1,
        preferences: {
          ...preferences,
          leftDockTab,
          rightDockTab,
          bottomDockCollapsed, showLeftDock, showRightDock, leftDockWidth, rightDockWidth, timelineHeight
        },
        profile,
        recentProjects,
        customPalettes: [],
        activeProject: projects.length ? project : null
      });
    }, 1000);
    return () => clearTimeout(timer);
  }, [ready, projects.length, project, preferences, profile, recentProjects, leftDockTab, rightDockTab, bottomDockCollapsed, showLeftDock, showRightDock, leftDockWidth, rightDockWidth, timelineHeight]);

  useEffect(() => {
    if(!projects.length)return;
    if (preferences.autosaveEnabled === false) {
      setAutosaveStatusText('⏸ Autoguardado desactivado');
      return;
    }
    if (dirtyRevision <= lastSavedRevisionRef.current) {
      return;
    }
    const intervalMs = Math.max(4, preferences.autosaveIntervalSec || 15) * 1000;
    const timer = setTimeout(async () => {
      const res = await api.saveToGallery(project);
      if (res.saved) {
        lastSavedRevisionRef.current = dirtyRevision;
        setRecentProjects(res.recentProjects);
        const timeStr = new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        });
        setAutosaveStatusText(`✓ Autoguardado ${timeStr}`);
      }
    }, intervalMs);

    return () => clearTimeout(timer);
  }, [dirtyRevision, preferences.autosaveEnabled, preferences.autosaveIntervalSec, project]);

  const flushAutosaveNow = useCallback(async () => {
    if (
      preferences.autosaveEnabled !== false &&
      preferences.autosaveOnCloseOrSwitch !== false &&
      dirtyRevision > lastSavedRevisionRef.current
    ) {
      const res = await api.saveToGallery(project);
      if (res.saved) {
        lastSavedRevisionRef.current = dirtyRevision;
        setRecentProjects(res.recentProjects);
        const timeStr = new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit'
        });
        setAutosaveStatusText(`✓ Autoguardado ${timeStr}`);
      }
    }
  }, [
    preferences.autosaveEnabled,
    preferences.autosaveOnCloseOrSwitch,
    dirtyRevision,
    project
  ]);

  const handleSaveCurrentToGallery = useCallback(
    async (markFavorite?: boolean) => {
      const res = await api.saveToGallery(project, markFavorite);
      if (res.saved) {
        lastSavedRevisionRef.current = dirtyRevision;
        updateActiveProject(() => res.project);
        setRecentProjects(res.recentProjects);
        const timeStr = new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit'
        });
        setAutosaveStatusText(`Autoguardado ${timeStr}`);
        setStatusMessage(
          markFavorite
            ? `♥ "${project.name}" guardado en tu galería de favoritos.`
            : `"${project.name}" guardado en tu galería de trabajos.`
        );
      }
    },
    [project, dirtyRevision, updateActiveProject]
  );

  const handleToggleFavoriteWork = useCallback(async (idOrPath: string) => {
    const res = await api.toggleFavoriteWork(idOrPath);
    setRecentProjects(res.recentProjects);
  }, []);

  const handleDeleteGalleryWork = useCallback(
    async (idOrPath: string) => {
      if (preferences.confirmBeforeDelete !== false) {
        const target = recentProjects.find(
          (r) => r.id === idOrPath || r.filePath === idOrPath
        );
        const ok = window.confirm(
          `¿Enviar "${target?.name || 'este trabajo'}" a la papelera?`
        );
        if (!ok) return;
      }
      const res = await api.deleteGalleryWork(idOrPath).catch(()=>null);
      if(!res){alert('No fue posible crear una copia en la papelera. Se conservó la obra.');return}
      setRecentProjects(res.recentProjects);
      setStatusMessage('Obra enviada a la papelera.');
    },
    [preferences.confirmBeforeDelete, recentProjects]
  );

  const handleOpenGalleryWork = useCallback(
    async (filePath: string) => {
      await flushAutosaveNow();
      const res = await api.openProjectByPath(filePath);
      if (res.opened && res.project) {
        const openedProj = res.project;
        setProjects((prev) => {
          const existingIdx = prev.findIndex((p) => p.id === openedProj.id);
          if (existingIdx >= 0) {
            const copy = [...prev];
            copy[existingIdx] = openedProj;
            setActiveTabIdx(existingIdx);
            return copy;
          }
          setActiveTabIdx(prev.length);
          return [...prev, openedProj];
        });
        setActiveLayerId(choosePreferredDrawingLayerId(openedProj));
        setActiveFrameIdx(0);
        if (res.recentProjects) setRecentProjects(res.recentProjects);
        setViewMode('editor');
        if (preferences.autoFitOnOpen !== false) {
          setTimeout(() => fitCanvasToViewport(openedProj.width, openedProj.height), 40);
        }
        setStatusMessage(`Abierto desde tu galería: ${openedProj.name} (${openedProj.width}×${openedProj.height} px)`);
      } else if (res.error) {
        setStatusMessage(res.error);
      }
    },
    [flushAutosaveNow, preferences.autoFitOnOpen, fitCanvasToViewport]
  );

  const handleUndo = useCallback(() => {
    const stack = undoMap[project.id] || [];
    if (stack.length === 0) return;
    const prevSnap = stack[stack.length - 1];
    const currentSnap = snapshot(project);
    setUndoMap((u) => ({ ...u, [project.id]: stack.slice(0, -1) }));
    setRedoMap((r) => ({
      ...r,
      [project.id]: [...(r[project.id] || []), currentSnap]
    }));
    updateActiveProject((p) => ({
      ...p,
      ...prevSnap
    }));
    setStatusMessage('Deshacer aplicado (Ctrl+Z)');
  }, [project, undoMap, updateActiveProject]);

  const handleRedo = useCallback(() => {
    const stack = redoMap[project.id] || [];
    if (stack.length === 0) return;
    const nextSnap = stack[stack.length - 1];
    const currentSnap = snapshot(project);
    setRedoMap((r) => ({ ...r, [project.id]: stack.slice(0, -1) }));
    setUndoMap((u) => ({
      ...u,
      [project.id]: [...(u[project.id] || []), currentSnap]
    }));
    updateActiveProject((p) => ({
      ...p,
      ...nextSnap
    }));
    setStatusMessage('Rehacer aplicado (Ctrl+Y)');
  }, [project, redoMap, updateActiveProject]);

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

  const visibleTimelineFrames = useMemo(() => {
    const all = project.frames.map((frame, fIdx) => ({ frame, fIdx }));
    if (!focusActiveTagFrames || previewTagId === 'all') return all;
    const tag = project.tags.find((t) => t.id === previewTagId);
    if (!tag) return all;
    return all.filter(({ fIdx }) => fIdx >= tag.fromFrame && fIdx <= tag.toFrame);
  }, [project.frames, project.tags, focusActiveTagFrames, previewTagId]);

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

  const lastCapture=useRef(-1)
  useEffect(()=>{
   if(!running||viewMode!=='editor'||lastCapture.current===dirtyRevision)return
   lastCapture.current=dirtyRevision
   const image=bytesToBase64(currentFrameComposite)
   setFilm(prev=>{
    if(prev.at(-1)===image)return prev
    const limit=Math.max(3,Math.min(512,Math.floor(8*1024*1024/(project.width*project.height))))
    const samples=prev.length>=limit?prev.filter((_,i)=>i%2===0):prev
    return [...samples,image]
   })
  },[dirtyRevision,running,currentFrameComposite,viewMode,project.width,project.height])
  useEffect(()=>{
    if(film.length&&film[0].length===4*Math.ceil(project.width*project.height*4/3))recordings.current.set(filmKey,film)
  },[film])
  const neighbors=useMemo(()=>{
   const {onionSkin:o,frames}=effectiveRenderProject
   const cache=new Map<number,Uint8ClampedArray>()
   if(o.enabled&&frames.length>1){
    for(let i=Math.max(0,activeFrameIdx-o.prevFrames);i<=Math.min(frames.length-1,activeFrameIdx+o.nextFrames);i++)
     if(i!==activeFrameIdx)cache.set(i,compositeFrameClient(effectiveRenderProject,i))
   }
   return cache
  },[effectiveRenderProject,activeFrameIdx])
  const previewScratch=useRef<HTMLCanvasElement|null>(null)
  const checker=useRef<{key:string,pattern:CanvasPattern}|null>(null)
  const scratch = useRef<HTMLCanvasElement | null>(null);
  const needsPreview = showProfileModal || (preferences.editorVisibility?.showReferenceWindow && !referenceImageDataUrl);
  const currentSpriteDataUrl = useMemo(() => {
    if (!needsPreview) return undefined;
    try {
      const off = document.createElement('canvas');
      off.width = project.width;
      off.height = project.height;
      const ctx = off.getContext('2d');
      if (!ctx) return undefined;
      const imgData = ctx.createImageData(project.width, project.height);
      imgData.data.set(currentFrameComposite);
      ctx.putImageData(imgData, 0, 0);
      return off.toDataURL('image/png');
    } catch {
      return undefined;
    }
  }, [project.width, project.height, currentFrameComposite, needsPreview]);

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

    const chk = Math.max(1, grid.checkerSize || 4) * zoom;
    const key=[chk,grid.checkerColorA,grid.checkerColorB].join('/')
    if(checker.current?.key!==key){
      const tile=document.createElement('canvas')
      tile.width=tile.height=2
      const t=tile.getContext('2d')!
      t.fillStyle=grid.checkerColorA||'#1E222D';t.fillRect(0,0,2,2)
      t.fillStyle=grid.checkerColorB||'#151821';t.fillRect(1,0,1,1);t.fillRect(0,1,1,1)
      const pattern=ctx.createPattern(tile,'repeat')!
      pattern.setTransform(new DOMMatrix().scale(chk))
      checker.current={key,pattern}
    }
    ctx.fillStyle=checker.current.pattern;ctx.fillRect(0,0,displayW,displayH)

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
      const off = scratch.current ??= document.createElement('canvas');
      if (off.width !== width) off.width = width;
      if (off.height !== height) off.height = height;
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

    if (onionSkin.enabled && effectiveRenderProject.frames.length > 1) {
      for (let p = onionSkin.prevFrames; p >= 1; p--) {
        const idx = activeFrameIdx - p;
        if (idx >= 0) {
          const buf = neighbors.get(idx); if(!buf)continue;
          const fade = (onionSkin.maxOpacity || 0.35) * (1 - (p - 1) / Math.max(1, onionSkin.prevFrames));
          drawRgbaBuffer(buf, onionSkin.tintModes ? { r: 244, g: 63, b: 94 } : undefined, fade);
        }
      }
      for (let n = onionSkin.nextFrames; n >= 1; n--) {
        const idx = activeFrameIdx + n;
        if (idx < effectiveRenderProject.frames.length) {
          const buf = neighbors.get(idx); if(!buf)continue;
          const fade = (onionSkin.maxOpacity || 0.35) * (1 - (n - 1) / Math.max(1, onionSkin.nextFrames));
          drawRgbaBuffer(buf, onionSkin.tintModes ? { r: 56, g: 189, b: 248 } : undefined, fade);
        }
      }
    }

    const currentComposite = overrideCel ? compositeFrameClient(effectiveRenderProject, activeFrameIdx, overrideCel) : currentFrameComposite;
    drawRgbaBuffer(currentComposite, undefined, 1);

    const centerOffsetX = (tileMultX === 3 ? 1 : 0) * width * zoom;
    const centerOffsetY = (tileMultY === 3 ? 1 : 0) * height * zoom;

    if (grid.showPixelGrid && zoom >= 6) {
      ctx.save();
      if (preferences.gridColorOverride) {
        const gc = hexToRgba(preferences.gridColorOverride);
        ctx.strokeStyle = `rgba(${gc.r}, ${gc.g}, ${gc.b}, 0.22)`;
      } else {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)';
      }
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

    if (preferences.editorVisibility?.showCompositionGuides) {
      const cw = width * zoom;
      const ch = height * zoom;
      ctx.save();
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.35)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1;
      ctx.beginPath();

      ctx.moveTo(centerOffsetX + cw / 3, centerOffsetY);
      ctx.lineTo(centerOffsetX + cw / 3, centerOffsetY + ch);
      ctx.moveTo(centerOffsetX + (cw * 2) / 3, centerOffsetY);
      ctx.lineTo(centerOffsetX + (cw * 2) / 3, centerOffsetY + ch);
      ctx.moveTo(centerOffsetX, centerOffsetY + ch / 3);
      ctx.lineTo(centerOffsetX + cw, centerOffsetY + ch / 3);
      ctx.moveTo(centerOffsetX, centerOffsetY + (ch * 2) / 3);
      ctx.lineTo(centerOffsetX + cw, centerOffsetY + (ch * 2) / 3);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.beginPath();
      ctx.moveTo(centerOffsetX + cw / 2, centerOffsetY);
      ctx.lineTo(centerOffsetX + cw / 2, centerOffsetY + ch);
      ctx.moveTo(centerOffsetX, centerOffsetY + ch / 2);
      ctx.lineTo(centerOffsetX + cw, centerOffsetY + ch / 2);
      ctx.stroke();
      ctx.restore();
    }

    if (preferences.editorVisibility?.showPixelRulers !== false && zoom >= 4) {
      ctx.save();
      ctx.fillStyle = 'rgba(11, 13, 19, 0.72)';
      ctx.fillRect(0, 0, displayW, 14);
      ctx.fillRect(0, 14, 18, displayH - 14);
      ctx.fillStyle = 'rgba(237, 242, 255, 0.7)';
      ctx.font = '9px Consolas, monospace';
      const step = width <= 32 ? 4 : width <= 64 ? 8 : 16;
      for (let x = 0; x <= width; x += step) {
        const px = centerOffsetX + x * zoom;
        ctx.fillRect(px, 10, 1, 4);
        if (x > 0) ctx.fillText(String(x), px + 2, 9);
      }
      for (let y = 0; y <= height; y += step) {
        const py = centerOffsetY + y * zoom;
        ctx.fillRect(14, py, 4, 1);
        if (y > 0) ctx.fillText(String(y), 1, py + 8);
      }
      if (hoverPixel) {
        ctx.fillStyle = preferences.accentColor || '#F59E0B';
        ctx.fillRect(centerOffsetX + hoverPixel.x * zoom, 0, Math.max(2, zoom), 3);
        ctx.fillRect(0, centerOffsetY + hoverPixel.y * zoom, 3, Math.max(2, zoom));
      }
      ctx.restore();
    }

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

    if (selectionBounds) {
      outline(ctx,selectionBounds,project.width,zoom,centerOffsetX,centerOffsetY)

    }

    if(nodes.length){
      ctx.save();ctx.fillStyle='#bda6ff';ctx.strokeStyle='#bda6ff';ctx.beginPath()
      const dots=[...nodes,...(hoverPixel?[hoverPixel]:[])]
      const path=activeTool==='curve'&&dots.length===4?bezier(dots):dots
      for(const d of path)ctx.lineTo(centerOffsetX+(d.x+.5)*zoom,centerOffsetY+(d.y+.5)*zoom)
      ctx.stroke()
      for(const d of nodes)ctx.fillRect(centerOffsetX+(d.x+.5)*zoom-3,centerOffsetY+(d.y+.5)*zoom-3,6,6)
      ctx.restore()
    }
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
      if(brush&&['pencil','eraser','shading','jumble'].includes(activeTool)){
       ctx.globalAlpha=.55;ctx.fillStyle=primaryColor
       for(const d of brush.points)ctx.fillRect(hx+d.dx*zoom,hy+d.dy*zoom,zoom,zoom)
      }else ctx.strokeRect(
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
    hoverPixel,nodes,brush,primaryColor,
    brushSize,
    activeTool,
    selectionBounds,
    liveBufferTick,
    preferences.accentColor,
    preferences.showCrosshair,
    preferences.gridColorOverride,
    preferences.editorVisibility,
    viewMode
  ]);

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

    const buf = previewFrameIdx===activeFrameIdx&&project===effectiveRenderProject?currentFrameComposite:compositeFrameClient(project, previewFrameIdx);
    const off = previewScratch.current??=document.createElement('canvas');
    if(off.width!==width)off.width = width;
    if(off.height!==height)off.height = height;
    const offCtx = off.getContext('2d');
    if (offCtx) {
      const imgData = offCtx.createImageData(width, height);
      imgData.data.set(buf);
      offCtx.putImageData(imgData, 0, 0);
      ctx.drawImage(off, 0, 0, pw, ph);
    }
  }, [project, previewFrameIdx, previewScale, rightDockTab, showRightDock, viewMode]);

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

      if(project.cels[key]?.pixelsBase64===encoded)return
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

  function tip(e:React.MouseEvent<HTMLCanvasElement>){
   const pointer=e.nativeEvent as PointerEvent
   return {footprint:brush?.points,brushSize:pressure&&pointer.pointerType==='pen'?Math.max(1,Math.round(brushSize*pointer.pressure)):brushSize}
  }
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

    prior.current=selectionBounds
    if(activeTool==='text'){positionText({x:targetX,y:targetY});openPage('Texto');return}
    if(activeTool==='polygonSelect'||activeTool==='curve'){
     const next=[...nodes,{x:targetX,y:targetY}]
     if(activeTool==='curve'&&next.length===4){
      for(const dot of bezier(next))stampBrushOnBuffer(currentBytes,project.width,project.height,dot.x,dot.y,{
      color:pRgba,secondaryColor:sRgba,brushShape,brushSize,inkMode,isRightButton:isRight,rampColors:activeRamp,symmetry:project.symmetry,tiledMode:project.tiledMode,selectionBounds})
      commitWorkingBufferToCel(currentBytes);setNodes([])
     }else setNodes(next)
     return
    }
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
      setSelectionBounds(combine(selectionBounds,bounds,mode,project.width,project.height));
      if (bounds) {
        setStatusMessage(`Varita mágica: área ${bounds.w}×${bounds.h} px seleccionada en (${bounds.x}, ${bounds.y})`);
      }
      return;
    }

    isDraggingRef.current = true;
    dragButtonRef.current = e.button;
    dragStartPixelRef.current = { x: targetX, y: targetY };
    strokePointsRef.current = [{ x: targetX, y: targetY }];
    baseCelBytesRef.current = currentBytes;
    workingCelBytesRef.current = new Uint8ClampedArray(currentBytes);
    if(['lasso','selectRect','ovalSelect'].includes(activeTool)){
      setSelectionBounds({x:targetX,y:targetY,w:1,h:1})
      return
    }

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
          ...tip(e),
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
    if(isDraggingRef.current&&dragButtonRef.current!==1&&activeTool!=='hand'&&project.tiledMode==='none'){
      pt.x=Math.max(0,Math.min(project.width-1,pt.x));pt.y=Math.max(0,Math.min(project.height-1,pt.y))
    }
    setHoverPixel(last=>last?.x===pt.x&&last?.y===pt.y?last:pt);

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
      const ease=(start:number,end:number)=>start+Math.sign(end-start)*Math.ceil(Math.abs(end-start)*(1-smooth/100))
      const lineSegment = getBresenhamLine(prevPt.x,prevPt.y,ease(prevPt.x,pt.x),ease(prevPt.y,pt.y))
      if(lineSegment.length<2)return
      for (let i = 1; i < lineSegment.length; i++) {
        strokePointsRef.current.push(lineSegment[i]);
      }

      const effectiveInk: InkMode =
        activeTool === 'shading'
          ? 'shading'
          : activeTool === 'jumble'
          ? 'jumble'
          : inkMode;

      const perfect=pixelPerfect&&brushSize===1&&!brush&&activeTool==='pencil'
      // Only the trailing corner can change when the next pointer sample arrives.
      const pointsToPaint=perfect?filterPixelPerfectStroke(strokePointsRef.current):lineSegment.slice(1)
      if(perfect){
        workingCelBytesRef.current.set(baseCelBytesRef.current)
        const stable=Math.max(0,pointsToPaint.length-2)
        strokePointsRef.current=pointsToPaint.slice(stable)
      }else strokePointsRef.current=[lineSegment[lineSegment.length-1]]
      for (let index=0;index<pointsToPaint.length;index++) {
        const sp=pointsToPaint[index]
        if(perfect&&index===pointsToPaint.length-2)baseCelBytesRef.current.set(workingCelBytesRef.current)
        stampBrushOnBuffer(
          workingCelBytesRef.current,
          project.width,
          project.height,
          sp.x,
          sp.y,
          {
            color: pRgba,
            secondaryColor: sRgba,
            ...tip(e),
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
      if(!selectionBounds)workingCelBytesRef.current = shiftBufferWrapClient(
        baseCelBytesRef.current,
        project.width,
        project.height,
        dx,
        dy
      );
      if(selectionBounds){
        const b=selectionBounds
        workingCelBytesRef.current=warp(baseCelBytesRef.current,project.width,project.height,b,{x:b.x+b.w/2+dx,y:b.y+b.h/2+dy,width:b.w,height:b.h,angle:0})
      }
      setLiveBufferTick((t) => t + 1);
      return;
    }

    if(activeTool==='lasso'){
      const points=strokePointsRef.current
      if(points.at(-1)?.x!==pt.x||points.at(-1)?.y!==pt.y)points.push(pt)
      if(points.length>=3)setSelectionBounds(polygon(points,project.width,project.height) || {x:startPt.x,y:startPt.y,w:1,h:1})
      return
    }
    if (activeTool === 'selectRect'||activeTool==='ovalSelect') {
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
      workingCelBytesRef.current=null; baseCelBytesRef.current=null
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

    if(activeTool==='move'&&selectionBounds)setSelectionBounds(null)
    if(['lasso','selectRect','ovalSelect'].includes(activeTool)){
      let b=selectionBounds
      if(b&&activeTool==='ovalSelect'){
       const box=b
       b=region(project.width,project.height,(x,y)=>((x+.5-box.x)*2/box.w-1)**2+((y+.5-box.y)*2/box.h-1)**2<=1)
      }
      setSelectionBounds(combine(prior.current,b,mode,project.width,project.height))
      workingCelBytesRef.current=null; baseCelBytesRef.current=null; return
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
      if(project.layers.find(l=>l.id===activeLayerId)?.locked)return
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
    [project.layers, project.frames, activeFrameIdx, activeLayerId, updateActiveProject]
  );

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
        if(selectionBounds?.mask&&!selectionBounds.mask[sy*project.width+sx])continue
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
          if(selectionBounds.mask&&!selectionBounds.mask[y*w+x])continue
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
          if(selectionBounds?.mask&&!selectionBounds.mask[y*w+x])continue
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

    if(topLayer.locked||bottomLayer.locked||!topLayer.visible||!bottomLayer.visible){
      alert('Muestra y desbloquea ambas capas antes de combinarlas.');return
    }
    updateActiveProject((prev) => {
      const nextCels = { ...prev.cels };
      const pair={...prev,backgroundColor:'transparent',layers:[bottomLayer,topLayer]}
      for (const [index,frame] of prev.frames.entries()) {
        const merged=compositeFrameClient(pair,index)
        delete nextCels[celKey(topLayer.id,frame.id)]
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
        layers: prev.layers.filter((l) => l.id !== topLayer.id).map(l=>l.id===bottomLayer.id?{...l,opacity:255,mask:undefined,blendMode:'normal' as const}:l),
        cels: nextCels
      };
    }, true);

    setActiveLayerId(bottomLayer.id);
    setStatusMessage(`Capa "${topLayer.name}" combinada sobre "${bottomLayer.name}".`);
  };

  const handleFlattenVisibleLayers = () => {
    if (project.layers.length <= 1) return;
    if(project.layers.some(l=>l.locked||!l.visible)){alert('Muestra y desbloquea las capas antes de aplanar.');return}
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
      return { ...prev, layers: filtered,cels:Object.fromEntries(Object.entries(prev.cels).filter(([,c])=>c.layerId!==layerId)) };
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

  const handleAddFrame = (cloneCurrent = true) => {
    const newFrameId = `frame-${Date.now()}`;
    const curFrame = project.frames[activeFrameIdx];
    const emptyB64 = bytesToBase64(new Uint8ClampedArray(project.width * project.height * 4));

    updateActiveProject((prev) => {
      const nextCels = { ...prev.cels };
      for (const layer of prev.layers) {
        const srcCel = curFrame ? resolveCelClient(prev,layer.id,curFrame.id) : undefined;
        nextCels[celKey(layer.id, newFrameId)] = {
          id: `cel-${Date.now()}-${layer.id}`,
          layerId: layer.id,
          frameId: newFrameId,
          linkedFrameId:
            cloneCurrent && layer.continuous && curFrame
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
        tags:prev.tags.map(t=>({...t,fromFrame:t.fromFrame+Number(t.fromFrame>=insertAt),toFrame:t.toFrame+Number(t.toFrame>=insertAt)})),
        cels: nextCels
      };
    }, true);
    markFrames([]);setActiveFrameIdx((idx) => idx + 1);
    setStatusMessage(cloneCurrent ? 'Fotograma clonado.' : 'Fotograma en blanco añadido.');
  };

  const handleMoveFrameOrder = (dir: -1 | 1) => {
    moveFrame(activeFrameIdx,activeFrameIdx+dir)
  };
  const moveFrame=(from:number,targetIdx:number)=>{
    if(from<0||from>=project.frames.length||from===targetIdx)return
    if (targetIdx < 0 || targetIdx >= project.frames.length) return;
    updateActiveProject((prev) => {
      const copy = [...prev.frames];
      const [item] = copy.splice(from, 1);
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
      frames: prev.frames.map(f=>!selectedFrames.length||selectedFrames.includes(f.id)?{...f,durationMs:curMs}:f)
    }), true);
    setStatusMessage(`Duración de ${curMs} ms aplicada a ${selectedFrames.length||project.frames.length} fotogramas.`);
  };

  const handleDeleteFrame = (frameIdx: number) => {
    if (project.frames.length <= 1) {
      setStatusMessage('El proyecto debe tener al menos un fotograma.');
      return;
    }
    updateActiveProject(prev=>removeFrame(prev,frameIdx),true);markFrames([])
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

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (viewMode !== 'editor' || document.querySelector('.modal-backdrop,dialog[open]')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase()==='k') {
        e.preventDefault();
        setOpenTopMenu(null);
        setCommandsOpen(true);
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }

      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='t'){
        e.preventDefault();beginTransform();return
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
            if (res.recentProjects) setRecentProjects(res.recentProjects);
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

      if(e.ctrlKey||e.metaKey||e.altKey)return
      if(e.key==='Enter'&&activeTool==='polygonSelect'){
        if(nodes.length>=3)setSelectionBounds(combine(selectionBounds,polygon(nodes,project.width,project.height),mode,project.width,project.height))
        setNodes([]);return
      }
      const hot=(e.shiftKey?'⇧':'')+e.key.toUpperCase()
      const mapped=TOOL_LIST.find(t=>(library.keys[t.id]||t.key)===hot)
      if(mapped){setActiveTool(mapped.id);return}
      switch (e.key.toLowerCase()) {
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
          showContext(null);setToolsAt(null);setNodes([]);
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
    viewMode, project, activeLayerId, activeFrameIdx,library,nodes,mode,activeTool,selectionBounds,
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

  function beginTransform(){
    const cel=resolveCelClient(project,activeLayerId,project.frames[activeFrameIdx].id)
    if(activeLayerObj?.locked||!cel?.pixelsBase64)return
    setIsPlaying(false)
    setTransform(base64ToBytes(cel.pixelsBase64,project.width,project.height))
  }
  const customThemeStyle = useMemo(() => {
    const vars: Record<string, string> = {};
    if (preferences.accentColor) {
      vars['--accent'] = preferences.accentColor;
      vars['--accent-hover'] = preferences.accentColor;
    }
    if (preferences.customThemeColors?.enabled) {
      const c = preferences.customThemeColors;
      if (c.accent) {
        vars['--accent'] = c.accent;
        vars['--accent-hover'] = c.accent;
      }
      if (c.accentSecondary) vars['--accent-cyan'] = c.accentSecondary;
      if (c.bgDeep) vars['--bg-deep'] = c.bgDeep;
      if (c.bgPanel) vars['--bg-panel'] = c.bgPanel;
      if (c.bgPanelAlt) vars['--bg-panel-alt'] = c.bgPanelAlt;
      if (c.bgCanvas) vars['--bg-canvas'] = c.bgCanvas;
      if (c.borderStrong) vars['--border-strong'] = c.borderStrong;
      if (c.textMain) vars['--text-main'] = c.textMain;
    }
    return vars as React.CSSProperties;
  }, [preferences.accentColor, preferences.customThemeColors]);

  const updatePreferences = (next: WorkspacePreferences) => {
    const level = 1 + Math.floor((profile.progress?.xp || 0) / 500);
    setPreferences({...next,
      uiBorderDecoration: requiredLevel(next.uiBorderDecoration || 'clean') <= level ? next.uiBorderDecoration : 'clean',
      uiBackdropPattern: requiredLevel(next.uiBackdropPattern || 'nebula') <= level ? next.uiBackdropPattern : 'nebula'
    });
  };
  const favWorksCount = useMemo(
    () => recentProjects.filter((r) => r.favorite).length,
    [recentProjects]
  );

  const handleOpenFromDiskDialog = useCallback(async (recover=false) => {
    await flushAutosaveNow();
    const res = await api.openProjectDialog(recover).catch(error=>{
      window.alert('No se pudo abrir el proyecto. '+String(error));
      return undefined;
    });
    if (!res) return;
    if (res.opened && res.project) {
      const opened = res.project;
      const existing = projects.findIndex(p=>p.id===opened.id);
      if (existing>=0) { setActiveTabIdx(existing); setViewMode('editor'); return; }
      setProjects((prev) => [...prev, opened]);
      setActiveTabIdx(projects.length);
      setActiveLayerId(choosePreferredDrawingLayerId(opened));
      setActiveFrameIdx(0);
      if (res.recentProjects) setRecentProjects(res.recentProjects);
      setViewMode('editor');
      if (preferences.autoFitOnOpen !== false) {
        setTimeout(() => fitCanvasToViewport(opened.width, opened.height), 40);
      }
      setStatusMessage(`Abierto: ${res.filePath}`);
    }
  }, [flushAutosaveNow, projects, preferences.autoFitOnOpen, fitCanvasToViewport]);

  const imageInput = useRef<HTMLInputElement>(null);
  const handleImportPngDialog = () => imageInput.current?.click();
  const openArtwork = async (imported:SpriteProject) => {
    await flushAutosaveNow();
    setIsPlaying(false);
    setProjects(prev=>[...prev,imported]);
    setActiveTabIdx(projects.length);
    setActiveLayerId(choosePreferredDrawingLayerId(imported));
    setActiveFrameIdx(0);
    setSelectionBounds(null);
    setViewMode('editor');
    if (preferences.autoFitOnOpen !== false)
      setTimeout(()=>fitCanvasToViewport(imported.width,imported.height),40);
    setStatusMessage(imported.name+' · '+imported.frames.length+' cuadros');
  };

  const handleCreateNewProjectAndOpen = useCallback(
    async (params: {
      name: string;
      width: number;
      height: number;
      paletteId: string;
      backgroundColor: string;
      template: 'blank' | 'guardian';
    }) => {
      await flushAutosaveNow();
      const created = await api.newProject(params);
      setProjects((prev) => [...prev, created]);
      setActiveTabIdx(projects.length);
      setActiveLayerId(choosePreferredDrawingLayerId(created));
      setActiveFrameIdx(0);
      setShowNewModal(false);
      setViewMode('editor');
      if (preferences.autoFitOnOpen !== false) {
        setTimeout(() => fitCanvasToViewport(created.width, created.height), 40);
      }
      if (preferences.autosaveEnabled !== false) {
        api.saveToGallery(created).then((savedRes) => {
          if (savedRes.saved) {
            setRecentProjects(savedRes.recentProjects);
          }
        });
      }
      setStatusMessage(`Nuevo proyecto creado: ${created.name} (${created.width}×${created.height} px)`);
    },
    [
      flushAutosaveNow,
      projects.length,
      preferences.autoFitOnOpen,
      preferences.autosaveEnabled,
      fitCanvasToViewport
    ]
  );

  const editorVis: EditorVisibilityConfig = useMemo(
    () => ({
      ...DEFAULT_EDITOR_VISIBILITY,
      ...(preferences.editorVisibility || {})
    }),
    [preferences.editorVisibility]
  );

  const toggleEditorVisField = useCallback(
    (key: keyof EditorVisibilityConfig) => {
      setPreferences((prev) => {
        const cur: EditorVisibilityConfig = {
          ...DEFAULT_EDITOR_VISIBILITY,
          ...(prev.editorVisibility || {})
        };
        return {
          ...prev,
          editorVisibility: {
            ...cur,
            [key]: !cur[key]
          }
        };
      });
    },
    []
  );

  const previousDocks = useRef<[boolean, boolean, boolean]>([true, true, false]);
  const handleToggleZenMode = useCallback(() => {
    const isCurrentlyZen = !showLeftDock && !showRightDock && bottomDockCollapsed;
    if (isCurrentlyZen) {
      const [left, right, collapsed] = previousDocks.current;
      setShowLeftDock(left);
      setShowRightDock(right);
      setBottomDockCollapsed(collapsed);
      setStatusMessage('Paneles restaurados.');
    } else {
      previousDocks.current = [showLeftDock, showRightDock, bottomDockCollapsed];
      setShowLeftDock(false);
      setShowRightDock(false);
      setBottomDockCollapsed(true);
      setStatusMessage('Modo Enfoque / Zen activado (solo lienzo).');
    }
  }, [showLeftDock, showRightDock, bottomDockCollapsed]);

  useEffect(()=>{
    const onKey=(e:KeyboardEvent)=>{
      if(viewMode==='editor'&&e.key==='Tab'&&!e.shiftKey&&!e.ctrlKey&&!e.altKey&&(e.target===document.body||e.target===mainCanvasRef.current)&&!document.querySelector('dialog[open],.modal-backdrop')){
        e.preventDefault();handleToggleZenMode()
      }
    }
    window.addEventListener('keydown',onKey)
    return ()=>window.removeEventListener('keydown',onKey)
  },[handleToggleZenMode,viewMode])
  const [commandsOpen,setCommandsOpen] = useState(false);
  const sheetDialog = useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    document.title = viewMode==='editor' ? project.name : preferences.language==='en' ? 'Library' : 'Biblioteca';
  },[viewMode,project.name,preferences.language]);

  const commands:Command[] = commandsOpen ? [
    ['Ajustar lienzo a la ventana',()=>fitCanvasToViewport()],
    ['Enfoque · Ocultar o restaurar paneles',handleToggleZenMode],
    ['Importar imagen · PNG, JPEG, WebP o GIF animado',handleImportPngDialog],
    ['Dividir hoja de sprites en cuadros',()=>{setIsPlaying(false);sheetDialog.current?.showModal();}],
    ['Extraer paleta del cuadro · 64 colores frecuentes',()=>{
      const palette = paletteFromPixels(currentFrameComposite);
      if (!palette.length) return setStatusMessage('El cuadro está vacío.');
      updateActiveProject(p=>({...p,palette}),true);
      setShowLeftDock(true); setLeftDockTab('color');
      setStatusMessage(palette.length+' colores extraídos');
    }],
    ['Ordenar paleta por luminosidad',()=>{
      const light = (hex:string)=>{const {r,g,b}=hexToRgba(hex);return r*0.2126+g*0.7152+b*0.0722;};
      updateActiveProject(p=>({...p,palette:[...p.palette].sort((a,b)=>light(a)-light(b))}),true);
    }],
    ['Reemplazar '+primaryColor+' por '+secondaryColor+' · Todos los cuadros sin bloqueo',
      ()=>updateActiveProject(p=>recolor(p,primaryColor,secondaryColor),true)],
    ['Mosaico · Activar o quitar repetición 3 × 3',()=>updateActiveProject(p=>({...p,tiledMode:p.tiledMode==='both'?'none':'both'}))],
    ['Transformar selección o capa',beginTransform],
    ['Capas · Mostrar u ocultar',()=>hideLayers(!layersHidden)],
    ['Referencia · Mostrar u ocultar',()=>toggleEditorVisField('showReferenceWindow')],
    ['Guías de composición',()=>toggleEditorVisField('showCompositionGuides')],
    ['Lienzo · Cambiar tamaño',()=>setShowResizeModal(true)],
    ['Archivo · Nuevo',()=>setShowNewModal(true),'Ctrl N'],
    ['Archivo · Abrir proyecto',handleOpenFromDiskDialog],
    ['Archivo · Recuperar una copia',()=>handleOpenFromDiskDialog(true)],
    ['Exportar PNG, GIF o spritesheet',()=>setShowExportModal(true),'Ctrl E'],
    ['Efectos',()=>setShowFxModal(true)],
    ['Preferencias',()=>setShowPrefsModal(true)],
    ['Personalizar interfaz',()=>setShowVisibilityModal(true)],
    ['Espacio · Ilustración',()=>switchWorkspace('paint')],
    ['Espacio · Animación',()=>switchWorkspace('animate')],
    ['Espacio · Estudio completo',()=>switchWorkspace('studio')],
    ['Capa · Nueva',handleAddLayer],
    ['Capa · Duplicar',handleDuplicateLayer],
    ['Capa · Aislar o restaurar',()=>setSoloLayerId(id=>id===activeLayerId?null:activeLayerId)],
    ['Cuadro · Duplicar',()=>handleAddFrame(true)],
    ['Cuadro · Insertar en blanco',()=>handleAddFrame(false)],
    ['Animación · Reproducir o pausar',()=>setIsPlaying(prev=>!prev)],
    ['Deshacer',handleUndo,'Ctrl Z'], ['Rehacer',handleRedo,'Ctrl Y'],
    ...['Pinceles','Color','Recursos','Historial','Timelapse','Atajos'].map((name):Command=>[name,()=>openPage(name)]),
    ...TOOL_LIST.map((tool):Command=>['Herramienta · '+tool.label,()=>setActiveTool(tool.id),library.keys[tool.id]||tool.key])
  ] : [];

  return (
    <div
      className={`studio-shell mode-${viewMode} ${preferences.reduceMotion ? 'reduce-motion' : ''} ${preferences.strongFocus ? 'strong-focus' : ''} ${preferences.spaciousControls ? 'spacious-controls' : ''} theme-${preferences.theme} ui-border-${
        preferences.uiBorderDecoration || 'clean'
      } ui-backdrop-${preferences.uiBackdropPattern || 'nebula'}`}
      style={customThemeStyle}
      onClick={() => {
        if (openTopMenu) setOpenTopMenu(null);
      }}
    >

      <input hidden ref={imageInput} type="file" accept="image/png,image/jpeg,image/webp,image/gif"
        onChange={async e=>{
          const file=e.target.files?.[0]; e.target.value='';
          if (!file) return;
          try {await openArtwork(await importArtwork(file));}
          catch(error){window.alert('No se pudo importar la imagen. '+String(error));}
        }}/>
      {page&&<Creative page={page} open={openPage} editor={viewMode==='editor'} project={project} frame={activeFrameIdx} layer={activeLayerId} primary={primaryColor} color={setPrimaryColor} selection={selectionBounds} lib={library} store={saveLibrary}
      brush={brush} choose={b=>{chooseBrush(b);setActiveTool('pencil')}} change={p=>updateActiveProject(()=>p,true)} recent={setRecentProjects}
      history={(undoMap[project.id]||[]).map(h=>({...project,...h}))} restore={p=>{updateActiveProject(()=>p,true);setSelectionBounds(null)}}
      film={film} running={running} record={v=>{lastCapture.current=-1;record(v)}} clear={()=>{recordings.current.delete(filmKey);record(false);setFilm([])}}
      smooth={smooth} stabilize={n=>{stabilize(n);localStorage.setItem('smoothing',String(n))}} pressure={pressure} pen={v=>{pen(v);localStorage.setItem('pen',v?'on':'off')}}
      textPoint={textPoint} commit={commitWorkingBufferToCel} createVariant={p=>void openArtwork({...p,id:crypto.randomUUID(),name:p.name+' · Variante',filePath:null})}/>}
      {commandsOpen && <Commands items={commands} close={()=>setCommandsOpen(false)}/>}
      {transform&&<Transform src={transform} w={project.width} h={project.height} box={selectionBounds||{x:0,y:0,w:project.width,h:project.height}} close={result=>{
        if(result){transformActiveCel(()=>result);setSelectionBounds(null)}setTransform(null)
      }}/>}
       {toolsAt!==null&&<div className="veil5" onClick={()=>setToolsAt(null)} onContextMenu={e=>{e.preventDefault();setToolsAt(null)}}>
        <div className="menu5" style={{left:52,top:toolsAt,width:248,maxHeight:435,overflow:'auto'}}>
          {TOOL_LIST.map(t=><button key={t.id} onClick={()=>setActiveTool(t.id)}><ToolSvgIcon tool={t.id} size={16}/> {t.shortName} <kbd>{library.keys[t.id]||t.key}</kbd></button>)}
        </div></div>}
      {context&&<div className="veil5" onClick={()=>showContext(null)} onContextMenu={e=>{e.preventDefault();showContext(null)}}>
        <div className="menu5" style={{left:context.x,top:context.y}}>
          <button onClick={beginTransform} title="Ctrl + T">Transformar</button><button onClick={handleCopySelection}>Copiar</button>
          <button onClick={handlePasteSelection}>Pegar</button><button onClick={handleFillSelectionWithPrimary}>Rellenar</button>
          <button onClick={()=>setSelectionBounds(null)}>Deseleccionar</button>
        </div></div>}
      <dialog ref={sheetDialog} className="sheet-dialog" onKeyDown={e=>e.stopPropagation()}>
        <form onSubmit={e=>{
          e.preventDefault();
          const data=new FormData(e.currentTarget);
          try {
            const animation=splitSheet(project,currentFrameComposite,Number(data.get('w')),Number(data.get('h')));
            sheetDialog.current?.close();
            void openArtwork(animation);
          } catch(error){window.alert(String(error));}
        }}>
          <strong>Dividir hoja de sprites</strong>
          <p>El cuadro visible de {project.width} × {project.height} px se leerá por filas en un proyecto nuevo.</p>
          <label>Ancho por cuadro <input type="number" name="w" min="1" required defaultValue="16"/></label>
          <label>Alto por cuadro <input type="number" name="h" min="1" required defaultValue="16"/></label>
          <footer><button type="button" className="top-btn" onClick={()=>sheetDialog.current?.close()}>Cancelar</button>
          <button className="top-btn top-btn-accent">Crear animación</button></footer>
        </form>
      </dialog>
      {viewMode === 'editor' && <header className="studio-topbar">

        <div className="topbar-actions">

          <div className="btn-cluster" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className={`top-btn top-btn-hub-switch`}
              onClick={async () => {
                setOpenTopMenu(null);
                try {
                  for (const work of projects) {
                    const result = await api.saveToGallery(work);
                    if (!result.saved) throw new Error('No se pudo guardar la obra.');
                    setRecentProjects(result.recentProjects);
                  }
                  setProjects([]);setUndoMap({});setRedoMap({}); setActiveTabIdx(0); setIsPlaying(false);
                  setUndoMap({}); setRedoMap({}); setDirtyRevision(0);
                  lastSavedRevisionRef.current = 0;
                  setViewMode('hub');
                } catch (error) { window.alert(String(error)); }
              }}
              title="Guardar y cerrar los lienzos abiertos"
            >
              <span>Inicio</span>
            </button>

            <div className="top-dropdown-wrap">
              <button
                type="button"
                className={`top-btn ${openTopMenu === 'file' ? 'menu-open' : ''}`}
                onClick={() => setOpenTopMenu(openTopMenu === 'file' ? null : 'file')}
              >
                <ActionSvg name="newFile" size={13} />
                <span>Archivo ▾</span>
              </button>
              {openTopMenu === 'file' && (
                <div className="top-dropdown-menu">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenTopMenu(null);
                      setShowNewModal(true);
                    }}
                  >
                    <span>✨ Nuevo Lienzo...</span>
                    <kbd>Ctrl+N</kbd>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenTopMenu(null);
                      handleOpenFromDiskDialog();
                    }}
                  >
                    <span>📂 Abrir proyecto…</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenTopMenu(null);
                      handleImportPngDialog();
                    }}
                  >
                    <span>🖼 Importar imagen o GIF…</span>
                  </button>
                  <div className="dropdown-sep" />
                  <button
                    type="button"
                    onClick={async () => {
                      setOpenTopMenu(null);
                      const res = await api.saveProjectDialog(project, false);
                      if (res.saved && res.project) {
                        lastSavedRevisionRef.current = dirtyRevision;
                        updateActiveProject(() => res.project!);
                        if (res.recentProjects) setRecentProjects(res.recentProjects);
                        setStatusMessage(`Guardado en: ${res.filePath}`);
                      }
                    }}
                  >
                    <span>💾 Guardar proyecto</span>
                    <kbd>Ctrl+S</kbd>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenTopMenu(null);
                      handleSaveCurrentToGallery(true);
                    }}
                  >
                    <span>♥ Guardar en Mis Favoritos</span>
                  </button>
                  <div className="dropdown-sep" />
                  <button
                    type="button"
                    className="accent-menu-item"
                    onClick={() => {
                      setOpenTopMenu(null);
                      setShowExportModal(true);
                    }}
                  >
                    <span>📤 Exportar PNG / GIF89a / Spritesheet...</span>
                    <kbd>Ctrl+E</kbd>
                  </button>
                </div>
              )}
            </div>

            {viewMode === 'editor' && (
              <>

                <div className="top-dropdown-wrap">
                  <button
                    type="button"
                    className={`top-btn ${openTopMenu === 'edit' ? 'menu-open' : ''}`}
                    onClick={() => setOpenTopMenu(openTopMenu === 'edit' ? null : 'edit')}
                  >
                    <span>Editar ▾</span>
                  </button>
                  {openTopMenu === 'edit' && (
                    <div className="top-dropdown-menu">
                      <button
                        type="button"
                        disabled={!(undoMap[project.id]?.length > 0)}
                        onClick={() => {
                          setOpenTopMenu(null);
                          handleUndo();
                        }}
                      >
                        <span>↩ Deshacer</span>
                        <kbd>Ctrl+Z</kbd>
                      </button>
                      <button
                        type="button"
                        disabled={!(redoMap[project.id]?.length > 0)}
                        onClick={() => {
                          setOpenTopMenu(null);
                          handleRedo();
                        }}
                      >
                        <span>↪ Rehacer</span>
                        <kbd>Ctrl+Y</kbd>
                      </button>
                      <div className="dropdown-sep" />
                      <button
                        type="button"
                        onClick={() => {
                          setOpenTopMenu(null);
                          setSelectionBounds({ x: 0, y: 0, w: project.width, h: project.height });
                          setStatusMessage('Todo el lienzo seleccionado.');
                        }}
                      >
                        <span>▢ Seleccionar Todo</span>
                        <kbd>Ctrl+A</kbd>
                      </button>
                      <button
                        type="button"
                        disabled={!selectionBounds}
                        onClick={() => {
                          setOpenTopMenu(null);
                          setSelectionBounds(null);
                        }}
                      >
                        <span>✕ Deseleccionar</span>
                        <kbd>Esc</kbd>
                      </button>
                      <div className="dropdown-sep" />
                      <button
                        type="button"
                        onClick={() => {
                          setOpenTopMenu(null);
                          handleCopySelection();
                        }}
                      >
                        <span>📋 Copiar</span>
                        <kbd>Ctrl+C</kbd>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenTopMenu(null);
                          handleCutSelection();
                        }}
                      >
                        <span>✂ Cortar</span>
                        <kbd>Ctrl+X</kbd>
                      </button>
                      <button
                        type="button"
                        disabled={!clipboard}
                        onClick={() => {
                          setOpenTopMenu(null);
                          handlePasteSelection();
                        }}
                      >
                        <span>📥 Pegar</span>
                        <kbd>Ctrl+V</kbd>
                      </button>
                      <div className="dropdown-sep" />
                      <button
                        type="button"
                        onClick={() => {
                          setOpenTopMenu(null);
                          handleFillSelectionWithPrimary();
                        }}
                      >
                        <span>🪣 Rellenar con Color Primario</span>
                        <kbd>F</kbd>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenTopMenu(null);
                          handleClearSelectionOrCel();
                        }}
                      >
                        <span>🗑 Limpiar Celda o Selección</span>
                        <kbd>Supr</kbd>
                      </button>
                    </div>
                  )}
                </div>

                <div className="top-dropdown-wrap">
                  <button
                    type="button"
                    className={`top-btn ${openTopMenu === 'image' ? 'menu-open' : ''}`}
                    onClick={() => setOpenTopMenu(openTopMenu === 'image' ? null : 'image')}
                  >
                    <ActionSvg name="canvas" size={13} />
                    <span>Lienzo ▾</span>
                  </button>
                  {openTopMenu === 'image' && (
                    <div className="top-dropdown-menu">
                      <button
                        type="button"
                        className="accent-menu-item"
                        onClick={() => {
                          setOpenTopMenu(null);
                          setShowResizeModal(true);
                        }}
                      >
                        <span>📐 Dimensiones ({project.width}×{project.height} px)...</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenTopMenu(null);
                          updateActiveProject((prev) => autoTrimProjectClient(prev), true);
                          setStatusMessage('Bordes transparentes recortados automáticamente (Auto-Trim).');
                        }}
                      >
                        <span>✂ Recortar Bordes Transparentes (Auto-Trim)</span>
                      </button>
                      {selectionBounds && (
                        <button
                          type="button"
                          onClick={() => {
                            setOpenTopMenu(null);
                            updateActiveProject(
                              (prev) => cropProjectToBoundsClient(prev, selectionBounds),
                              true
                            );
                            setSelectionBounds(null);
                            setStatusMessage('Lienzo recortado a la selección.');
                          }}
                        >
                          <span>◩ Recortar Lienzo a la Selección Activa</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setOpenTopMenu(null);
                          transformActiveCel(centerBufferContentClient);
                          setStatusMessage('Contenido centrado en el lienzo.');
                        }}
                      >
                        <span>🎯 Centrar Contenido en el Lienzo</span>
                      </button>
                      <div className="dropdown-sep" />
                      <button
                        type="button"
                        onClick={() => {
                          setOpenTopMenu(null);
                          transformActiveCel((b, w, h) =>
                            flipBufferHorizontalClient(b, w, h, selectionBounds)
                          );
                        }}
                      >
                        <span>⇄ Voltear Horizontalmente (Espejo H)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenTopMenu(null);
                          transformActiveCel((b, w, h) =>
                            flipBufferVerticalClient(b, w, h, selectionBounds)
                          );
                        }}
                      >
                        <span>⇅ Voltear Verticalmente (Espejo V)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenTopMenu(null);
                          transformActiveCel((b, w, h) => rotateBuffer90Client(b, w, h, true));
                        }}
                      >
                        <span>↻ Rotar 90° en Sentido Horario</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenTopMenu(null);
                          transformActiveCel((b, w, h) => rotateBuffer90Client(b, w, h, false));
                        }}
                      >
                        <span>↺ Rotar 90° en Sentido Antihorario</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenTopMenu(null);
                          transformActiveCel((b, w, h) =>
                            rotateBuffer90Client(rotateBuffer90Client(b, w, h, true), w, h, true)
                          );
                        }}
                      >
                        <span>🔄 Rotar 180°</span>
                      </button>
                      <div className="dropdown-sep" />
                      <button
                        type="button"
                        onClick={() => {
                          setOpenTopMenu(null);
                          handleFlattenVisibleLayers();
                        }}
                      >
                        <span>⧉ Aplanar Todas las Capas Visibles</span>
                      </button>
                    </div>
                  )}
                </div>

                <div className="top-dropdown-wrap">
                  <button
                    type="button"
                    className={`top-btn ${openTopMenu === 'fx' ? 'menu-open' : ''}`}
                    onClick={() => setOpenTopMenu(openTopMenu === 'fx' ? null : 'fx')}
                  >
                    <ActionSvg name="fx" size={13} />
                    <span>Efectos ▾</span>
                  </button>
                  {openTopMenu === 'fx' && (
                    <div className="top-dropdown-menu">
                      <button
                        type="button"
                        className="accent-menu-item"
                        onClick={() => {
                          setOpenTopMenu(null);
                          setShowFxModal(true);
                        }}
                      >
                        <span>✨ Abrir Laboratorio Completo de Efectos (FX)...</span>
                      </button>
                      <div className="dropdown-sep" />
                      <button
                        type="button"
                        onClick={() => {
                          setOpenTopMenu(null);
                          transformActiveCel((b, w, h) =>
                            applyOutlineClient(b, w, h, primaryColor || '#0B0D13', false)
                          );
                          setStatusMessage('Contorno rápido de 1px generado con tu Color Primario.');
                        }}
                      >
                        <span>▢ Contorno Rápido 1px (con Color Primario)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenTopMenu(null);
                          transformActiveCel((b, w, h) =>
                            applyDropShadowClient(b, w, h, 1, 1, '#0B0D13', 180)
                          );
                          setStatusMessage('Sombra paralela rápida 1px aplicada.');
                        }}
                      >
                        <span>◐ Sombra Paralela Rápida (1px)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenTopMenu(null);
                          transformActiveCel((b) =>
                            replaceColorBufferClient(b, primaryColor, secondaryColor, 14)
                          );
                          setStatusMessage(
                            `Color ${primaryColor} reemplazado por ${secondaryColor} en la celda.`
                          );
                        }}
                      >
                        <span>⇄ Reemplazar Color 1° por Color 2°</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenTopMenu(null);
                          transformActiveCel((b) => quantizeToPaletteClient(b, project.palette));
                          setStatusMessage('Colores del sprite adaptados a la paleta activa.');
                        }}
                      >
                        <span>🎨 Adaptar Píxeles a la Paleta Actual</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenTopMenu(null);
                          transformActiveCel((b) => applyPosterizeClient(b, 4));
                          setStatusMessage('Posterización retro (4 niveles) aplicada.');
                        }}
                      >
                        <span>▤ Posterizar Retro (4 Niveles)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenTopMenu(null);
                          transformActiveCel((b) => applyPixelNoiseClient(b, 16, true));
                          setStatusMessage('Textura de grano pixelado aplicada.');
                        }}
                      >
                        <span>⠿ Añadir Textura / Grano Pixelado</span>
                      </button>
                      <div className="dropdown-sep" />
                      <button
                        type="button"
                        onClick={() => {
                          setOpenTopMenu(null);
                          transformActiveCel((b) => applyInvertClient(b));
                        }}
                      >
                        <span>◑ Invertir Colores</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenTopMenu(null);
                          transformActiveCel((b) => applyGrayscaleClient(b));
                        }}
                      >
                        <span>▦ Escala de Grises</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}

            <div className="top-dropdown-wrap">
              <button
                type="button"
                className={`top-btn ${openTopMenu === 'view' ? 'menu-open' : ''}`}
                onClick={() => setOpenTopMenu(openTopMenu === 'view' ? null : 'view')}
              >
                <span>Vista ▾</span>
              </button>
              {openTopMenu === 'view' && (
                <div className="top-dropdown-menu">
                  <button
                    type="button"
                    className="accent-menu-item"
                    onClick={() => {
                      setOpenTopMenu(null);
                      setShowVisibilityModal(true);
                    }}
                  >
                    <span>👁 Configurar Qué Ver en la Interfaz...</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenTopMenu(null);
                      setShowPrefsModal(true);
                    }}
                  >
                    <span>🎨 Temas, Colores UI y Preferencias...</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenTopMenu(null);
                      setShowGuideModal(true);
                    }}
                  >
                    <span>📖 Guía Rápida de Uso y Atajos...</span>
                  </button>
                  {viewMode === 'editor' && (
                    <>
                      <div className="dropdown-sep" />
                      <button
                        type="button"
                        onClick={() => {
                          setOpenTopMenu(null);
                          handleToggleZenMode();
                        }}
                      >
                        <span>🧘 Alternar Modo Enfoque / Zen (Solo Lienzo)</span>
                      </button>
                      <div className="dropdown-sep" />
                      <button
                        type="button"
                        onClick={() => toggleEditorVisField('showPixelRulers')}
                      >
                        <span>
                          {editorVis.showPixelRulers ? '✓ ' : '   '}Reglas Graduadas de Píxeles (X/Y)
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleEditorVisField('showCompositionGuides')}
                      >
                        <span>
                          {editorVis.showCompositionGuides ? '✓ ' : '   '}Guías de Composición (Tercios 3×3)
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleEditorVisField('showReferenceWindow')}
                      >
                        <span>
                          {editorVis.showReferenceWindow ? '✓ ' : '   '}Ventana Flotante de Referencia
                        </span>
                      </button>
                      <div className="dropdown-sep" />
                      <button
                        type="button"
                        onClick={() => setShowLeftDock((s) => !s)}
                      >
                        <span>{showLeftDock ? '✓ ' : '   '}Panel Izquierdo (Color y Paleta)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowRightDock((s) => !s)}
                      >
                        <span>{showRightDock ? '✓ ' : '   '}Panel Derecho (Vista Previa y Clips)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setBottomDockCollapsed((c) => !c)}
                      >
                        <span>
                          {!bottomDockCollapsed ? '✓ ' : '   '}Panel Inferior (Línea de Tiempo)
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleEditorVisField('showSubtoolbar')}
                      >
                        <span>
                          {editorVis.showSubtoolbar ? '✓ ' : '   '}Sub-Barra Contextual Superior
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleEditorVisField('showBottomActionDock')}
                      >
                        <span>
                          {editorVis.showBottomActionDock ? '✓ ' : '   '}Barra Inferior del Lienzo
                        </span>
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {viewMode === 'editor' && editorVis.showTopQuickActions && (
            <div className="btn-cluster">
              <button
                className="top-btn"
                onClick={handleUndo}
                disabled={!(undoMap[project.id]?.length > 0)}
                title="Deshacer (Ctrl+Z)"
              >
                <ActionSvg name="undo" size={14} />
              </button>
              <button
                className="top-btn"
                onClick={handleRedo}
                disabled={!(redoMap[project.id]?.length > 0)}
                title="Rehacer (Ctrl+Y)"
              >
                <ActionSvg name="redo" size={14} />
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
          )}

          <div className="btn-cluster" style={{ marginLeft: 'auto', flexShrink: 0 }}>
            <button
              type="button"
              className={`autosave-pill-badge ${preferences.autosaveEnabled === false ? 'is-off' : ''}`}
              onClick={() => setShowPrefsModal(true)}
              title="Estado de Autoguardado (Clic para configurar)"
            >
              {preferences.autosaveEnabled === false ? 'Autoguardado Off' : 'Autoguardado'}
            </button>

            {liveUpdateInfo?.available && (
              <button
                className="top-btn top-btn-update-ready"
                onClick={async () => {
                  if (liveUpdateInfo.downloadUrl) {
                    setStatusMessage(`Descargando actualización v${liveUpdateInfo.latestVersion}...`);
                    const res = await api.installUpdate(liveUpdateInfo.downloadUrl);
                    if (!res.started && res.error) {
                      setStatusMessage(res.error);
                      setShowPrefsModal(true);
                    }
                  } else {
                    setShowPrefsModal(true);
                  }
                }}
                title={`Nueva versión v${liveUpdateInfo.latestVersion} disponible en GitHub`}
              >
                ⬆ Actualizar v{liveUpdateInfo.latestVersion}
              </button>
            )}

            <button
              type="button"
              className="top-btn"
              onClick={() => setShowVisibilityModal(true)}
              title="Elegir qué barras, reglas y módulos quieres ver u ocultar para una interfaz más limpia"
            >
              <span>Paneles</span>
            </button>

            <button
              className="top-btn"
              onClick={() => setShowPrefsModal(true)}
              title="Personalizar Tema, Colores de Interfaz, Autoguardado y Actualizador GitHub"
            >
              <ActionSvg name="settings" size={14} />
            </button>

            <button
              type="button"
              className="artist-topbar-pill"
              onClick={() => setShowProfileModal(true)}
              title="Abrir tu Perfil de Artista, Imagen de Perfil y Galería de Trabajos Favoritos"
            >
              <PixelAvatarBadge profile={profile} size={24} />
              <span className="artist-pill-name">{profile.displayName || 'Artista'}</span>
              <span className="artist-pill-favs">♥ {favWorksCount}</span>
            </button>
          </div>
        </div>
      </header>}

      {viewMode === 'hub' ? (
        <StudioHubView openLibrary={openPage}
          profile={profile}
          recentProjects={recentProjects}
          palettes={palettes}
          preferences={preferences}
          currentSpriteDataUrl={undefined}
          version={appVersion}
          liveUpdateInfo={liveUpdateInfo}
          onUpdateProfile={(next) => setProfile(allowedProfile(next))}
          onUpdatePreferences={updatePreferences}
          onOpenWork={(fp) => handleOpenGalleryWork(fp)}
          onCreateQuickProject={(params) => handleCreateNewProjectAndOpen(params)}
          onOpenNewProjectModal={() => setShowNewModal(true)}
          onOpenFileFromDisk={handleOpenFromDiskDialog}
          onImportPngFromDisk={handleImportPngDialog}
          onToggleFavorite={(idOrPath) => handleToggleFavoriteWork(idOrPath)}
          onDeleteWork={(idOrPath) => handleDeleteGalleryWork(idOrPath)}
          onOpenPreferencesModal={() => setShowPrefsModal(true)}
          onOpenGuideModal={() => setShowGuideModal(true)}
        />
      ) : (
        <>

          <div className="workspace-bar">
            <nav aria-label="Vistas del editor" className="workspace-picker">
              {(['paint', 'animate', 'studio'] as const).map((id, index) => (
                <button key={id} data-workspace={id} aria-pressed={workspace === id} onClick={() => switchWorkspace(id)}>
                  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
                    <path d={['M4 20l5-1 12-12-4-4L5 15z M14 6l4 4', 'M3 5h18v14H3z M9 8l6 4-6 4z', 'M3 4h18v16H3z M8 4v16 M8 15h13'][index]}/>
                  </svg>
                  {(preferences.language === 'en' ? ['Illustration','Animation','Full studio'] : ['Ilustración','Animación','Estudio'])[index]}
                </button>
              ))}
            </nav>
            <div className="context5">
            <button className="creativeTrigger" onClick={()=>openPage('Pinceles')}>{brush?.name||'Pinceles'}</button>
            <button onClick={()=>openPage('Historial')}>{running?'● Grabando':'Historial'}</button>
            {['lasso','magicWand','selectRect','ovalSelect','polygonSelect'].includes(activeTool)&&<select value={mode} onChange={e=>setMode(e.target.value)}><option value="replace">Reemplazar</option><option value="add">Sumar</option><option value="subtract">Restar</option></select>}
            {activeTool==='polygonSelect'&&<span>Enter para cerrar</span>}
            {activeTool==='curve'&&<span>{['Inicio','Final','Control 1','Control 2'][nodes.length]}</span>}
            {['pencil','eraser','line','rect','ellipse','shading','jumble'].includes(activeTool)&&<label>Tamaño <input type="number" min="1" max="32" value={brushSize} onChange={e=>setBrushSize(Math.min(32,Math.max(1,+e.target.value)))}/> px</label>}
            {['magicWand','bucket'].includes(activeTool)&&<label>Tolerancia <input type="number" min="0" max="255" value={fillTolerance} onChange={e=>setFillTolerance(Math.min(255,Math.max(0,+e.target.value)))}/></label>}
            <button disabled={activeLayerObj?.locked} onClick={beginTransform} title="Ctrl + T">Transformar</button>
            <button aria-pressed={!layersHidden} onClick={()=>hideLayers(!layersHidden)}>Capas</button>
            </div>
            {editorVis.showSubtoolbar && <button className="workspace-options" aria-expanded={optionsOpen} onClick={() => setOptionsOpen(open => !open)}>{preferences.language === 'en' ? 'Tool options' : 'Opciones'} {optionsOpen ? '▴' : '▾'}</button>}
            <button className="workspace-options command-trigger" onClick={()=>setCommandsOpen(true)}>
              {preferences.language==='en'?'Commands':'Comandos'} <kbd>Ctrl K</kbd>
            </button>

          </div>
          {editorVis.showSubtoolbar && optionsOpen && (
          <div className="studio-subtoolbar">
        <nav className="context-switch" aria-label="Opciones del editor">
          {(['draw','canvas'] as const).map(tab => <button type="button" key={tab}
            aria-pressed={(preferences.contextTab || 'draw') === tab}
            onClick={() => setPreferences(prev => ({...prev,contextTab:tab}))}>
            {tab === 'draw' ? 'Dibujo' : 'Lienzo'}
          </button>)}
        </nav>
        {preferences.contextTab === 'canvas' && editorVis.showLayerQuickJump && (
        <div className="subtool-group quick-jump-subtool">
          <span className="subtool-label">Capa:</span>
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
        )}

        {preferences.contextTab !== 'canvas' && editorVis.showBrushControls && (
        <div className="subtool-group">
          <span className="subtool-label">Pincel:</span>
          {(['square', 'circle', 'diamond', 'cross'] as BrushShape[]).map((sh) => (
            <button
              key={sh}
              className={`subtool-chip ${brushShape === sh ? 'active' : ''}`}
              onClick={() => setBrushShape(sh)}
              title={`Punta: ${sh}`}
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
            style={{ width: '56px' }}
          />
          <span className="subtool-badge">{brushSize}px</span>
          <button
            className={`subtool-chip ${pixelPerfect ? 'active' : ''}`}
            onClick={() => setPixelPerfect((p) => !p)}
            title="Filtro Pixel-Perfect"
          >
            Pixel-Perfect
          </button>
        </div>
        )}

        {preferences.contextTab !== 'canvas' && editorVis.showInkAndDither && (
        <div className="subtool-group">
          <span className="subtool-label">Tinta:</span>
          <select
            value={inkMode}
            onChange={(e) => setInkMode(e.target.value as InkMode)}
            className="subtool-select"
          >
            <option value="simple">Tinta Normal</option>
            <option value="alphaLock">Bloqueo Alfa</option>
            <option value="shading">Sombreado Rampa</option>
            <option value="replaceColor">Reemplazar Color 2°</option>
            <option value="jumble">Mezclador (Jumble)</option>
          </select>
        </div>
        )}

        {preferences.contextTab !== 'canvas' && (activeTool === 'bucket' || activeTool === 'magicWand') && (
          <div className="subtool-group highlight-subtool">
            <button
              className={`subtool-chip ${fillContiguous ? 'active' : ''}`}
              onClick={() => setFillContiguous((c) => !c)}
            >
              {fillContiguous ? 'Contiguo' : 'Global'}
            </button>
            <button
              className={`subtool-chip ${sampleAllLayers ? 'active' : ''}`}
              onClick={() => setSampleAllLayers((s) => !s)}
            >
              {sampleAllLayers ? 'Todas las Capas' : 'Capa Activa'}
            </button>
            {activeTool === 'bucket' && (
              <button
                className={`subtool-chip ${eightConnectedFill ? 'active' : ''}`}
                onClick={() => setEightConnectedFill((e) => !e)}
              >
                {eightConnectedFill ? '8-Dir' : '4-Dir'}
              </button>
            )}
            <span className="subtool-label">Tol:{fillTolerance}</span>
            <input
              type="range"
              min={0}
              max={128}
              value={fillTolerance}
              onChange={(e) => setFillTolerance(Number(e.target.value))}
              style={{ width: '48px' }}
            />
          </div>
        )}

        {preferences.contextTab !== 'canvas' && editorVis.showInkAndDither && (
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
        )}

        {preferences.contextTab === 'canvas' && editorVis.showSymmetryControls && (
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
          >
            <ActionSvg name="symRadial" size={13} />
          </button>
        </div>
        )}

        {preferences.contextTab === 'canvas' && editorVis.showGridAndTiledControls && (
        <div className="subtool-group">
          <button
            className={`subtool-chip ${project.grid.showPixelGrid ? 'active' : ''}`}
            onClick={() =>
              updateActiveProject((p) => ({
                ...p,
                grid: { ...p.grid, showPixelGrid: !p.grid.showPixelGrid }
              }))
            }
            title="Cuadrícula de píxeles"
          >
            <ActionSvg name="gridPixel" size={13} />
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
            title="Papel Cebolla"
          >
            <ActionSvg name="onion" size={13} />
          </button>
        </div>
        )}

      </div>
      )}

      <div className="studio-main">

        {showLeftDock ? (
          <Panel name="Color" key={workspace+"color"} space={workspace}>
          <ColorStudio
            collapsedSections={preferences.colorSections || {}}
            onToggleSection={section=>setPreferences(prev=>({...prev,colorSections:{
              ...prev.colorSections,[section]:!prev.colorSections?.[section]
            }}))}
            width={leftDockWidth}
            activeTab={leftDockTab}
            primaryColor={primaryColor}
            secondaryColor={secondaryColor}
            colorAlpha={colorAlpha}
            palette={project.palette}
            ramps={project.ramps}
            activeRampIdx={activeRampIdx}
            builtInPalettes={palettes}
            recentColors={recentColors}
            onChangeTab={(t) => setLeftDockTab(t)}
            onStartResizeWidth={() => {
              isResizingLeftRef.current = true;
            }}
            onCollapseDock={() => setShowLeftDock(false)}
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
          </Panel>
        ) : (
          <div className="collapsed-dock-ear left-ear">
            <button
              type="button"
              onClick={() => setShowLeftDock(true)}
              title="Desplegar Panel Izquierdo de Color y Paleta"
            >
              <span>▶</span>
              <span className="ear-vertical-text">Color</span>
            </button>
          </div>
        )}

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
            {preferences.showToolLabels !== false ? '« Compactar' : '☰'}
          </button>

          <div className="tools-scroll-container">
            {TOOL_LIST.map((tool) => (
              <button
                key={tool.id}
                aria-label={tool.label}
                aria-pressed={activeTool === tool.id}
                className={`tool-btn ${activeTool === tool.id ? 'active' : ''}`}
                onContextMenu={e=>{e.preventDefault();setToolsAt(Math.min(innerHeight-450,e.clientY))}}
                onClick={() => setActiveTool(tool.id)}
                title={`${tool.label} (${library.keys[tool.id]||tool.key})\n${tool.tip}`}
              >
                <div className="tool-icon-wrap">
                  <ToolSvgIcon tool={tool.id} size={16} />
                </div>
                {preferences.showToolLabels !== false ? (
                  <div className="tool-label-col">
                    <span className="tool-friendly-name">{tool.shortName}</span>
                    <span className="tool-shortcut">{library.keys[tool.id]||tool.key}</span>
                  </div>
                ) : (
                  <span className="tool-shortcut">{library.keys[tool.id]||tool.key}</span>
                )}
              </button>
            ))}
          </div>
        </nav>

        <main className="center-stage">
          <div className="project-tabs-bar">
            {projects.map((p, idx) => (
              <div
                key={p.id}
                className={`project-tab ${idx === activeTabIdx ? 'active' : ''}`}
                onClick={async () => {
                  if (idx===activeTabIdx) return;
                  await flushAutosaveNow();
                  setIsPlaying(false); setSelectionBounds(null); setActiveTabIdx(idx);setActiveFrameIdx(0);setActiveLayerId(choosePreferredDrawingLayerId(p));
                }}
              >
                <span className="tab-title">{p.name}</span>
                <span className="tab-dim">{p.width}×{p.height}</span>
                {projects.length > 1 && (
                  <button
                    className="tab-close"
                    onClick={async (e) => {
                      e.stopPropagation();
                      if (preferences.autosaveEnabled===false && !window.confirm('¿Cerrar sin guardar los cambios?')) return;
                      if (preferences.autosaveEnabled!==false) {
                        const saved = await api.saveToGallery(p);
                        if (!saved.saved) return;
                        setRecentProjects(saved.recentProjects);
                      }
                      setUndoMap(({[p.id]:removed,...rest})=>rest);
                      setRedoMap(({[p.id]:removed,...rest})=>rest);
                      setProjects((list) => list.filter((_, i) => i !== idx));
                      setActiveTabIdx((cur) => Math.max(0, Math.min(projects.length - 2, idx < cur ? cur-1 : cur)));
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
                <span>👁 Modo Solo: mostrando únicamente <strong>{activeLayerObj?.name}</strong></span>
                <button type="button" onClick={() => setSoloLayerId(null)}>
                  Ver Todas
                </button>
              </div>
            )}
          </div>

          {preferences.showContextualTips !== false && (
            <div className="contextual-tip-bar">
              <span className="tip-tool-pill">
                <ToolSvgIcon tool={activeToolObj.id} size={13} />
                <strong>{activeToolObj.label} ({library.keys[activeTool]||activeToolObj.key})</strong>
              </span>
              <span className="tip-description">{activeToolObj.tip}</span>
              <button
                type="button"
                className="tip-close-btn"
                onClick={() =>
                  setPreferences((prev) => ({ ...prev, showContextualTips: false }))
                }
                title="Ocultar barra de consejos"
              >
                ✕
              </button>
            </div>
          )}

          <div
            ref={viewportContainerRef}
            className="canvas-viewport"
            onWheel={(e) => {
              e.preventDefault();
              const delta = e.deltaY < 0 ? 2 : -2;
              setZoom(Math.max(1, Math.min(zoomLimit,zoom + delta)));
            }}
          >

            {editorVis.showReferenceWindow && (
              <div className="floating-reference-window">
                <div className="floating-ref-header">
                  <strong>🖼 Referencia Visual</strong>
                  <div className="floating-ref-controls">
                    <input
                      type="range"
                      min={0.2}
                      max={1}
                      step={0.05}
                      value={referenceOpacity}
                      onChange={(e) => setReferenceOpacity(Number(e.target.value))}
                      title="Opacidad de la ventana de referencia"
                      style={{ width: '52px' }}
                    />
                    <button
                      type="button"
                      className="btn-icon-tiny"
                      onClick={async () => {
                        const res = await api.pickAvatarImageDialog();
                        if (res.picked && res.dataUrl) {
                          setReferenceImageDataUrl(res.dataUrl);
                        }
                      }}
                      title="Cargar imagen de referencia desde tu PC"
                    >
                      📂
                    </button>
                    <button
                      type="button"
                      className="btn-icon-tiny"
                      onClick={() => toggleEditorVisField('showReferenceWindow')}
                      title="Cerrar ventana de referencia"
                    >
                      ✕
                    </button>
                  </div>
                </div>
                <div className="floating-ref-body" style={{ opacity: referenceOpacity }}>
                  {referenceImageDataUrl ? (
                    <img src={referenceImageDataUrl} alt="Referencia" />
                  ) : currentSpriteDataUrl ? (
                    <img src={currentSpriteDataUrl} alt="Referencia del Sprite Actual" />
                  ) : (
                    <div className="floating-ref-empty">
                      <span>Sin imagen cargada</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div
              className="canvas-pan-wrapper"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px)`
              }}
            >
              <canvas
                ref={mainCanvasRef}
                className="pixel-main-canvas" tabIndex={-1}
                style={{touchAction:'none'}}
                onPointerDown={e=>{if(!e.isPrimary)return;e.currentTarget.focus();if(e.button===2&&e.shiftKey){showContext({x:Math.min(innerWidth-180,e.clientX),y:Math.min(innerHeight-210,e.clientY)});return}e.currentTarget.setPointerCapture(e.pointerId);handleCanvasMouseDown(e)}}
                onPointerMove={e=>{if(e.isPrimary)handleCanvasMouseMove(e)}}
                onPointerUp={e=>{if(e.isPrimary)handleCanvasMouseUp(e)}}
                onPointerCancel={()=>{isDraggingRef.current=false;workingCelBytesRef.current=null;baseCelBytesRef.current=null;setLiveBufferTick(t=>t+1)}}
                onPointerLeave={()=>setHoverPixel(null)}
                onContextMenu={(e) => e.preventDefault()}
              />
            </div>
          </div>

          {editorVis.showBottomActionDock && (
          <footer className="bottom-action-dock">
            {editorVis.showTelemetryPod && (
            <div className="action-pod telemetry-pod">
              <span className="coords-pill">
                XY: <strong>{hoverPixel ? `${hoverPixel.x}, ${hoverPixel.y}` : '—'}</strong>
              </span>
              {hoverColorHex && (
                <span className="coords-pill hover-color-pill">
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
            )}

            {editorVis.showSelectionPod && (
            <div className="action-pod">
              <span className="pod-title">Selección:</span>
              <button
                type="button"
                className="action-pill-btn"
                onClick={() => {
                  setSelectionBounds({ x: 0, y: 0, w: project.width, h: project.height });
                  setStatusMessage('Todo el lienzo seleccionado (Ctrl+A).');
                }}
              >
                <ActionSvg name="selectAll" size={13} />
                <span>Todo</span>
              </button>
              {selectionBounds && (
                <button
                  type="button"
                  className="action-pill-btn active-warn"
                  onClick={() => setSelectionBounds(null)}
                >
                  <ActionSvg name="deselect" size={13} />
                  <span>{selectionBounds.w}×{selectionBounds.h}</span>
                </button>
              )}
              <button
                type="button"
                className="action-pill-btn"
                onClick={handleCopySelection}
                title="Copiar (Ctrl+C)"
              >
                <ActionSvg name="copy" size={13} />
                <span>Copiar</span>
              </button>
              <button
                type="button"
                className="action-pill-btn"
                onClick={handleCutSelection}
                title="Cortar (Ctrl+X)"
              >
                <ActionSvg name="cut" size={13} />
                <span>Cortar</span>
              </button>
              <button
                type="button"
                className="action-pill-btn"
                disabled={!clipboard}
                onClick={handlePasteSelection}
                title="Pegar (Ctrl+V)"
              >
                <ActionSvg name="paste" size={13} />
                <span>Pegar</span>
              </button>
              <button
                type="button"
                className="action-pill-btn"
                onClick={handleFillSelectionWithPrimary}
                title="Rellenar con Color 1° (F)"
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
                >
                  <ActionSvg name="crop" size={13} />
                  <span>Recortar</span>
                </button>
              )}
              <button
                type="button"
                className="action-pill-btn"
                onClick={handleClearSelectionOrCel}
              >
                <ActionSvg name="trash" size={13} />
                <span>Limpiar</span>
              </button>
            </div>
            )}

            {editorVis.showNudgePod && (
            <div className="action-pod">
              <span className="pod-title">1px:</span>
              <button
                type="button"
                className="action-icon-btn"
                onClick={() => transformActiveCel((b, w, h) => shiftBufferWrapClient(b, w, h, -1, 0))}
              >
                <ActionSvg name="left" size={13} />
              </button>
              <button
                type="button"
                className="action-icon-btn"
                onClick={() => transformActiveCel((b, w, h) => shiftBufferWrapClient(b, w, h, 0, -1))}
              >
                <ActionSvg name="up" size={13} />
              </button>
              <button
                type="button"
                className="action-icon-btn"
                onClick={() => transformActiveCel((b, w, h) => shiftBufferWrapClient(b, w, h, 0, 1))}
              >
                <ActionSvg name="down" size={13} />
              </button>
              <button
                type="button"
                className="action-icon-btn"
                onClick={() => transformActiveCel((b, w, h) => shiftBufferWrapClient(b, w, h, 1, 0))}
              >
                <ActionSvg name="right" size={13} />
              </button>
              <button
                type="button"
                className="action-pill-btn"
                onClick={() => {
                  transformActiveCel(centerBufferContentClient);
                  setStatusMessage('Contenido centrado en el lienzo.');
                }}
              >
                <ActionSvg name="center" size={13} />
                <span>Centrar</span>
              </button>
            </div>
            )}

            {editorVis.showZoomPod && (
            <div className="action-pod zoom-pod">
              <button
                type="button"
                className="action-icon-btn"
                onClick={() => setZoom(Math.max(1,zoom-2))}
              >
                −
              </button>
              <input
                type="range"
                min={1}
                max={zoomLimit}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="zoom-slider"
              />
              <span className="zoom-readout">{zoom * 100}%</span>
              <button
                type="button"
                className="action-icon-btn"
                onClick={() => setZoom(Math.min(zoomLimit,zoom+2))}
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
            )}
          </footer>
          )}
        </main>

        {showRightDock ? (
          <Panel name="Inspector" key={workspace+"preview"} space={workspace}>
          <aside className="dock-right" style={{ width: `${rightDockWidth}px` }}>

            <div
              className="dock-vertical-resizer left-edge"
              onMouseDown={() => {
                isResizingRightRef.current = true;
              }}
              title="Arrastra para agrandar o encoger el panel derecho"
            >
              <button
                type="button"
                className="splitter-floating-collapse-btn right-rail-pill"
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  setShowRightDock(false);
                }}
                title="Colapsar Panel Derecho (▶)"
              >
                ▶
              </button>
            </div>

            <div className="dock-tabs-header">
              <button
                type="button"
                className="dock-collapse-icon-btn pinned-collapse-btn"
                onClick={() => setShowRightDock(false)}
                title="Colapsar / Ocultar Panel Derecho (Siempre accesible aunque encogas la sección)"
              >
                ▶
              </button>
              <div className="dock-tabs-scroll-strip">
                <button
                  type="button"
                  className={`dock-tab-btn ${rightDockTab === 'preview' ? 'active' : ''}`}
                  onClick={() => setRightDockTab('preview')}
                  title="Vista Previa Animada y Papel Cebolla"
                >
                  <span className="dock-tab-label">Previa</span>
                </button>
                <button
                  type="button"
                  className={`dock-tab-btn ${rightDockTab === 'tags' ? 'active' : ''}`}
                  onClick={() => setRightDockTab('tags')}
                  title="Clips y Etiquetas de Animación"
                >
                  <span className="dock-tab-label">Clips</span>
                </button>
                <button
                  type="button"
                  className={`dock-tab-btn ${rightDockTab === 'slices' ? 'active' : ''}`}
                  onClick={() => setRightDockTab('slices')}
                  title="Slices y Hitboxes"
                >
                  <span className="dock-tab-label">Hitbox</span>
                </button>
                <button
                  type="button"
                  className={`dock-tab-btn ${rightDockTab === 'profile' ? 'active' : ''}`}
                  onClick={() => setRightDockTab('profile')}
                  title="Galería Rápida de Mis Trabajos"
                >
                  <span className="dock-tab-label">Galería</span>
                </button>
              </div>
            </div>

            <div className="dock-content-body">
              {rightDockTab === 'preview' && (
                <>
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
                        <span>{isPlaying ? 'Pausar' : 'Play'}</span>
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
                </>
              )}

              {rightDockTab === 'tags' && (
                <div className="dock-section">
                  <div className="dock-title-row">
                    <span>Clips de Animación ({project.tags.length})</span>
                  </div>
                  <div className="tags-list" style={{ maxHeight: '210px' }}>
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

                  <div className="new-tag-form" style={{ marginTop: '8px' }}>
                    <input
                      type="text"
                      placeholder="Nombre (ej. Ataque)"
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
                      />
                      <span>a</span>
                      <input
                        type="number"
                        min={1}
                        max={project.frames.length}
                        value={newTagTo}
                        onChange={(e) => setNewTagTo(Number(e.target.value) || 1)}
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
              )}

              {rightDockTab === 'slices' && (
                <div className="dock-section">
                  <div className="dock-title-row">
                    <span>Slices & Hitboxes ({project.slices.length})</span>
                    <button className="btn-mini" onClick={() => setActiveTool('slice')}>
                      Herramienta K
                    </button>
                  </div>
                  <div className="slices-list" style={{ maxHeight: '260px' }}>
                    {project.slices.length === 0 ? (
                      <small className="empty-hint">
                        Elige la herramienta Hitbox (K) y arrastra sobre el lienzo para definir colisiones o pivotes.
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
              )}

              {rightDockTab === 'profile' && (
                <div className="dock-section">
                  <div className="dock-profile-mini-card">
                    <PixelAvatarBadge profile={profile} size={42} />
                    <div className="dock-profile-info">
                      <strong>{profile.displayName}</strong>
                      <small>{profile.title}</small>
                    </div>
                    <button
                      type="button"
                      className="btn-mini"
                      onClick={() => setShowProfileModal(true)}
                    >
                      Abrir »
                    </button>
                  </div>

                  <div className="dock-title-row" style={{ marginTop: '10px' }}>
                    <span>Mis Trabajos ({recentProjects.length})</span>
                    <button
                      type="button"
                      className="btn-mini"
                      onClick={() => handleSaveCurrentToGallery(false)}
                    >
                      + Guardar Actual
                    </button>
                  </div>

                  <div className="dock-works-list">
                    {recentProjects.map((work) => (
                      <div key={work.id + work.filePath} className="dock-work-row">
                        {work.previewPngBase64 ? (
                          <img
                            src={`data:image/png;base64,${work.previewPngBase64}`}
                            alt={work.name}
                            className="dock-work-thumb"
                          />
                        ) : (
                          <span className="dock-work-thumb-placeholder">❖</span>
                        )}
                        <div
                          className="dock-work-meta"
                          onClick={() => handleOpenGalleryWork(work.filePath)}
                        >
                          <strong>{work.name}</strong>
                          <small>
                            {work.width}×{work.height} · {work.frameCount}f
                          </small>
                        </div>
                        <button
                          type="button"
                          className={`work-heart-inline ${work.favorite ? 'liked' : ''}`}
                          onClick={() => handleToggleFavoriteWork(work.id || work.filePath)}
                          title="Favorito"
                        >
                          {work.favorite ? '♥' : '♡'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>
          </Panel>
        ) : (
          <div className="collapsed-dock-ear right-ear">
            <button
              type="button"
              onClick={() => setShowRightDock(true)}
              title="Desplegar Panel Derecho de Previa y Galería"
            >
              <span>◀</span>
              <span className="ear-vertical-text">Inspector</span>
            </button>
          </div>
        )}
        {!layersHidden&&(showLeftDock||showRightDock||!bottomDockCollapsed)&&<Panel name="Capas" space={workspace} key={workspace+"layers"}>
          <Layers key={project.id} project={project} frame={activeFrameIdx} selection={selectionBounds} layers={project.layers} id={activeLayerId} activate={setActiveLayerId} change={layers=>updateActiveProject(p=>({...p,layers}),true)} add={handleAddLayer} duplicate={handleDuplicateLayer}/>
        </Panel>}
      </div>

      <section
        className={`timeline-dock-v3 ${bottomDockCollapsed ? 'is-collapsed' : ''}`}
        style={{ height: bottomDockCollapsed ? '32px' : `${timelineHeight}px` }}
      >

        {!bottomDockCollapsed && (
          <div
            className="timeline-resize-handle"
            onMouseDown={() => {
              isResizingTimelineRef.current = true;
            }}
            title="Arrastra para agrandar o encoger la sección inferior"
          >
            <span className="resize-grip-bar" />
            <button
              type="button"
              className="splitter-floating-collapse-btn bottom-rail-pill"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setBottomDockCollapsed(true);
              }}
              title="Colapsar Panel Inferior (▾)"
            >
              ▾
            </button>
          </div>
        )}

        <div className="animation-tags-switcher-bar">
          <div className="anim-pills-scroll">

            <div className="bottom-section-tabs">
              <button
                type="button"
                className={`bottom-sec-tab ${
                  !bottomDockCollapsed && bottomDockTab === 'timeline' ? 'active' : ''
                }`}
                onClick={() => {
                  setBottomDockCollapsed(false);
                  setBottomDockTab('timeline');
                }}
              >
                Línea de tiempo ({project.layers.length} capas)
              </button>
              <button
                type="button"
                className={`bottom-sec-tab ${
                  !bottomDockCollapsed && bottomDockTab === 'gallery' ? 'active' : ''
                }`}
                onClick={() => {
                  setBottomDockCollapsed(false);
                  setBottomDockTab('gallery');
                }}
              >
                Mis obras ({recentProjects.length})
              </button>
            </div>

            {!bottomDockCollapsed && bottomDockTab === 'timeline' && (
              <>
                <span className="tl-divider" />
                <button
                  type="button"
                  className={`anim-tag-pill ${previewTagId === 'all' ? 'active' : ''}`}
                  onClick={() => {
                    setPreviewTagId('all');
                    setFocusActiveTagFrames(false);
                  }}
                >
                  Todas ({project.frames.length}f)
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
                  <label className="focus-tag-toggle">
                    <input
                      type="checkbox"
                      checked={focusActiveTagFrames}
                      onChange={(e) => setFocusActiveTagFrames(e.target.checked)}
                    />
                    <span>Enfocar etiqueta</span>
                  </label>
                )}
              </>
            )}
          </div>

          <div className="timeline-height-presets">
            {!bottomDockCollapsed && (
              <>
                <button
                  type="button"
                  className={`subtool-chip ${timelineHeight <= 195 ? 'active' : ''}`}
                  onClick={() => setTimelineHeight(180)}
                >
                  Compacto
                </button>
                <button
                  type="button"
                  className={`subtool-chip ${timelineHeight > 195 && timelineHeight < 310 ? 'active' : ''}`}
                  onClick={() => setTimelineHeight(240)}
                >
                  Medio
                </button>
                <button
                  type="button"
                  className={`subtool-chip ${timelineHeight >= 310 ? 'active' : ''}`}
                  onClick={() => setTimelineHeight(350)}
                >
                  Alto
                </button>
              </>
            )}
            <button
              type="button"
              className="subtool-chip"
              onClick={() => setBottomDockCollapsed((c) => !c)}
              title={
                bottomDockCollapsed
                  ? 'Desplegar panel inferior'
                  : 'Guardar panel inferior en pestaña para ampliar el lienzo'
              }
            >
              {bottomDockCollapsed ? '▴ Desplegar Panel' : '▾ Minimizar'}
            </button>
          </div>
        </div>

        {!bottomDockCollapsed && bottomDockTab === 'timeline' && (
          <>
            <div className={'timeline-header-split '+(timelineTools?'':'quiet5')}>
              <button className="view5" onClick={()=>tools(!timelineTools)}>{timelineTools?'Menos':'Edición'}</button>
              <button className="view5" onClick={()=>showThumbs(!thumbs)}>{thumbs?'Compactar':'Miniaturas'}</button>
              <div className="layer-studio-toolbar">
                <div className="layer-crud-btns">
                  <button
                    type="button"
                    className="tl-studio-btn primary-tl"
                    onClick={handleAddLayer}
                  >
                    <ActionSvg name="plus" size={13} />
                    <span>Capa</span>
                  </button>
                  <button
                    type="button"
                    className="tl-studio-btn"
                    onClick={handleDuplicateLayer}
                  >
                    <ActionSvg name="copy" size={13} />
                    <span>Duplicar</span>
                  </button>
                  <button
                    type="button"
                    className="tl-studio-btn"
                    onClick={handleMergeLayerDown}
                  >
                    <ActionSvg name="mergeDown" size={13} />
                    <span>Combinar</span>
                  </button>
                  <button
                    type="button"
                    className="tl-studio-btn"
                    onClick={handleFlattenVisibleLayers}
                  >
                    <ActionSvg name="flatten" size={13} />
                    <span>Aplanar</span>
                  </button>
                  <button
                    type="button"
                    className="tl-icon-only"
                    onClick={() => handleMoveLayerOrder(activeLayerId, 1)}
                  >
                    <ActionSvg name="up" size={13} />
                  </button>
                  <button
                    type="button"
                    className="tl-icon-only"
                    onClick={() => handleMoveLayerOrder(activeLayerId, -1)}
                  >
                    <ActionSvg name="down" size={13} />
                  </button>
                  <button
                    type="button"
                    className="tl-icon-only danger-hover"
                    onClick={() => handleDeleteLayer(activeLayerId)}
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
                  >
                    <ActionSvg name="first" size={13} />
                  </button>
                  <button
                    type="button"
                    className="tl-icon-only"
                    onClick={() =>
                      setActiveFrameIdx((i) => (i - 1 + project.frames.length) % project.frames.length)
                    }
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
                  >
                    <ActionSvg name="next" size={13} />
                  </button>
                  <button
                    type="button"
                    className="tl-icon-only"
                    onClick={() => setActiveFrameIdx(project.frames.length - 1)}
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
                    >
                      {selectedFrames.length?"= "+selectedFrames.length:"= Todos"}
                    </button>
                  </div>
                </div>

                <div className="frame-crud-pod">
                  <button
                    type="button"
                    className="tl-studio-btn primary-tl"
                    onClick={() => handleAddFrame(true)}
                  >
                    <ActionSvg name="copy" size={13} />
                    <span>Duplicar</span>
                  </button>
                  <button
                    type="button"
                    className="tl-studio-btn"
                    onClick={() => handleAddFrame(false)}
                  >
                    <ActionSvg name="plus" size={13} />
                    <span>Vacío</span>
                  </button>
                  <button
                    type="button"
                    className="tl-icon-only"
                    onClick={() => handleMoveFrameOrder(-1)}
                    disabled={activeFrameIdx <= 0}
                  >
                    <ActionSvg name="left" size={13} />
                  </button>
                  <button
                    type="button"
                    className="tl-icon-only"
                    onClick={() => handleMoveFrameOrder(1)}
                    disabled={activeFrameIdx >= project.frames.length - 1}
                  >
                    <ActionSvg name="right" size={13} />
                  </button>
                  <button
                    type="button"
                    className="tl-studio-btn"
                    onClick={() => handleToggleLinkCel(activeLayerId, activeFrameIdx)}
                  >
                    <ActionSvg name="link" size={13} />
                    <span>Vincular Celda</span>
                  </button>
                  <button
                    type="button"
                    className="tl-icon-only danger-hover"
                    onClick={() => handleDeleteFrame(activeFrameIdx)}
                  >
                    <ActionSvg name="trash" size={13} />
                  </button>
                </div>
              </div>
            </div>

            <div className="timeline-matrix-scroll-v3">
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
                  <div className="layer-color-filter-dots">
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
                        draggable title="Arrastra para reordenar · Clic derecho para más acciones"
                        onContextMenu={e=>{e.preventDefault();setActiveFrameIdx(fIdx);tools(true)}}
                        onDragStart={e=>e.dataTransfer.setData('frame',frame.id)}
                        onDragOver={e=>e.preventDefault()}
                        onDrop={e=>moveFrame(project.frames.findIndex(f=>f.id===e.dataTransfer.getData('frame')),fIdx)}
                        className={`tl-frame-header-cell ${selectedFrames.includes(frame.id)?'batch51':''} ${fIdx === activeFrameIdx ? 'active' : ''}`}
                        onClick={e=>{
                         if(e.ctrlKey||e.metaKey)markFrames(list=>list.includes(frame.id)?list.filter(id=>id!==frame.id):[...new Set([...list,project.frames[activeFrameIdx].id,frame.id])])
                         else if(e.shiftKey)markFrames(project.frames.slice(Math.min(fIdx,activeFrameIdx),Math.max(fIdx,activeFrameIdx)+1).map(f=>f.id))
                         else{markFrames([]);setActiveFrameIdx(fIdx)}
                        }}
                      >
                        {matchingTag ? (
                          <div
                            className="frame-tag-ribbon-v2"
                            style={{ backgroundColor: matchingTag.color }}
                          >
                            {fIdx === matchingTag.fromFrame ? matchingTag.name : '━'}
                          </div>
                        ) : (
                          <div className="frame-tag-placeholder" />
                        )}
                        {thumbs&&timelineHeight>195&&<FrameTile project={project} index={fIdx}/>}<div className="frame-num-v2">#{fIdx + 1}</div>
                        <div className="frame-ms-v2">{frame.durationMs}ms</div>
                      </div>
                    );
                  })}
                </div>
              </div>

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
                      />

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
                      >
                        <ActionSvg name={layer.visible ? 'eyeOpen' : 'eyeClosed'} size={12} />
                      </button>

                      <button
                        type="button"
                        className={`layer-flag-v2 solo-btn ${isSolo ? 'on-solo' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSoloLayerId((cur) => (cur === layer.id ? null : layer.id));
                          setActiveLayerId(layer.id);
                        }}
                      >
                        S
                      </button>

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
                      >
                        <ActionSvg name={layer.locked ? 'lock' : 'unlock'} size={12} />
                      </button>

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
                      >
                        <ActionSvg name="link" size={12} />
                      </button>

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
                          const cached = celHasPixelsCacheRef.current.get(resolved);
                          if (cached !== undefined) {
                            hasPixels = cached;
                          } else {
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
                            celHasPixelsCacheRef.current.set(resolved, hasPixels);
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
          </>
        )}

        {!bottomDockCollapsed && bottomDockTab === 'gallery' && (
          <div className="bottom-gallery-strip">
            <div className="bottom-gallery-cards">
              <div
                className="bottom-work-card add-current-card"
                onClick={() => handleSaveCurrentToGallery(true)}
              >
                <span className="add-heart-icon">♥</span>
                <strong>Guardar &ldquo;{project.name}&rdquo;</strong>
                <small>Añadir versión actual a Favoritos</small>
              </div>

              {recentProjects.map((work) => (
                <div
                  key={work.id + work.filePath}
                  className={`bottom-work-card ${work.favorite ? 'fav' : ''}`}
                >
                  <div
                    className="bottom-work-thumb-box"
                    onClick={() => handleOpenGalleryWork(work.filePath)}
                  >
                    {work.previewPngBase64 ? (
                      <img
                        src={`data:image/png;base64,${work.previewPngBase64}`}
                        alt={work.name}
                      />
                    ) : (
                      <span>❖</span>
                    )}
                    <button
                      type="button"
                      className={`work-heart-btn ${work.favorite ? 'liked' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleFavoriteWork(work.id || work.filePath);
                      }}
                    >
                      {work.favorite ? '♥' : '♡'}
                    </button>
                  </div>
                  <div className="bottom-work-info">
                    <strong onClick={() => handleOpenGalleryWork(work.filePath)}>
                      {work.name}
                    </strong>
                    <small>
                      {work.width}×{work.height}px · {work.frameCount}f
                    </small>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
      </>
      )}

      {showProfileModal && (
        <ArtistProfileModal
          profile={profile}
          recentProjects={recentProjects}
          activeProject={project}
          currentSpriteDataUrl={currentSpriteDataUrl}
          onUpdateProfile={(next) => setProfile(allowedProfile(next))}
          onSaveCurrentToGallery={(fav) => handleSaveCurrentToGallery(fav)}
          onToggleFavorite={(idOrPath) => handleToggleFavoriteWork(idOrPath)}
          onDeleteWork={(idOrPath) => handleDeleteGalleryWork(idOrPath)}
          onOpenWork={(filePath) => handleOpenGalleryWork(filePath)}
          onClose={() => setShowProfileModal(false)}
        />
      )}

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
          onCreate={(params) => handleCreateNewProjectAndOpen(params)}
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
          secondaryColor={secondaryColor}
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
          onApplyPosterize={(levels, allFrames) => {
            transformActiveCel((b) => applyPosterizeClient(b, levels), allFrames);
            setStatusMessage(`Posterizado retro (${levels} niveles por canal) aplicado.`);
          }}
          onApplyBrightnessContrast={(br, ct, allFrames) => {
            transformActiveCel((b) => applyBrightnessContrastClient(b, br, ct), allFrames);
            setStatusMessage('Brillo y contraste aplicados.');
          }}
          onApplyReplaceColor={(srcHex, dstHex, tol, allFrames) => {
            transformActiveCel((b) => replaceColorBufferClient(b, srcHex, dstHex, tol), allFrames);
            setStatusMessage(`Color ${srcHex} reemplazado por ${dstHex}.`);
          }}
          onApplyQuantizePalette={(allFrames) => {
            transformActiveCel((b) => quantizeToPaletteClient(b, project.palette), allFrames);
            setStatusMessage(`Colores cuantizados a la paleta activa (${project.palette.length} colores).`);
          }}
          onApplyPixelNoise={(amount, mono, allFrames) => {
            transformActiveCel((b) => applyPixelNoiseClient(b, amount, mono), allFrames);
            setStatusMessage('Ruido/grano pixelado aplicado.');
          }}
        />
      )}

      {showVisibilityModal && (
        <InterfaceVisibilityModal
          preferences={preferences}
          showLeftDock={showLeftDock}
          showRightDock={showRightDock}
          bottomDockCollapsed={bottomDockCollapsed}
          onUpdatePreferences={updatePreferences}
          onToggleLeftDock={(show) => setShowLeftDock(show)}
          onToggleRightDock={(show) => setShowRightDock(show)}
          onToggleBottomDock={(collapsed) => setBottomDockCollapsed(collapsed)}
          onClose={() => setShowVisibilityModal(false)}
        />
      )}

      {showPrefsModal && (
        <PreferencesModal
          preferences={preferences}
          project={project}
          dataDirectory={dataDirectory}
          version={appVersion}
          onUpdatePreferences={updatePreferences}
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
