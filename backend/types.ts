export type ColorMode = 'rgba' | 'indexed' | 'grayscale';

export type BlendMode =
  | 'normal'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'addition'
  | 'subtract'
  | 'difference';

export type AnimationDirection = 'forward' | 'reverse' | 'pingpong';

export type TiledMode = 'none' | 'x' | 'y' | 'both';

export type DitherMode =
  | 'none'
  | 'bayer2'
  | 'bayer4'
  | 'checker50'
  | 'scanlineH'
  | 'scanlineV'
  | 'diag25'
  | 'diag75';

export type InkMode =
  | 'simple'
  | 'alphaLock'
  | 'shading'
  | 'replaceColor'
  | 'jumble';

export type BrushShape = 'square' | 'circle' | 'cross' | 'diamond';

export interface RgbaColor {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface PaletteEntry {
  id: string;
  hex: string;
  name?: string;
}

export interface ShadingRamp {
  id: string;
  name: string;
  colors: string[]; // Ordered dark -> light HEX colors (#RRGGBB or #RRGGBBAA)
}

export interface PalettePreset {
  id: string;
  name: string;
  author: string;
  colors: string[];
  ramps: ShadingRamp[];
}

export interface SpriteLayer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  continuous: boolean;
  opacity: number; // 0..255
  blendMode: BlendMode;
  colorTag?: string;
}

export interface SpriteFrame {
  id: string;
  durationMs: number; // e.g. 100
}

export interface SpriteCel {
  id: string;
  layerId: string;
  frameId: string;
  linkedFrameId?: string | null;
  opacity: number; // 0..255
  offsetX: number;
  offsetY: number;
  /**
   * Raw RGBA buffer (width * height * 4 bytes) encoded in base64 for deterministic JSON persistence
   */
  pixelsBase64: string;
}

export interface AnimationTag {
  id: string;
  name: string;
  fromFrame: number; // 0-based index
  toFrame: number; // 0-based inclusive index
  direction: AnimationDirection;
  color: string;
  repeat: number; // 0 = infinite
}

export interface SpriteSlice {
  id: string;
  name: string;
  color: string;
  x: number;
  y: number;
  w: number;
  h: number;
  pivotX?: number;
  pivotY?: number;
  nineSlice?: {
    x: number;
    y: number;
    w: number;
    h: number;
  } | null;
}

export interface SymmetryConfig {
  horizontal: boolean;
  vertical: boolean;
  radial: boolean;
  axisX: number; // in pixel coordinates (can be half-pixel like width / 2)
  axisY: number;
}

export interface GridConfig {
  showPixelGrid: boolean;
  showTileGrid: boolean;
  tileWidth: number;
  tileHeight: number;
  checkerSize: number;
  checkerColorA: string;
  checkerColorB: string;
}

export interface OnionSkinConfig {
  enabled: boolean;
  prevFrames: number;
  nextFrames: number;
  maxOpacity: number; // 0..1
  tintModes: boolean; // red for previous, cyan/green for next
  loopTag: boolean;
}

export interface SpriteProject {
  schemaVersion: number;
  id: string;
  name: string;
  filePath?: string | null;
  width: number;
  height: number;
  colorMode: ColorMode;
  pixelRatio: '1:1' | '2:1' | '1:2';
  tiledMode: TiledMode;
  backgroundColor: string; // 'transparent' or hex
  layers: SpriteLayer[];
  frames: SpriteFrame[];
  /**
   * Keyed by `${layerId}::${frameId}`
   */
  cels: Record<string, SpriteCel>;
  tags: AnimationTag[];
  slices: SpriteSlice[];
  palette: string[];
  ramps: ShadingRamp[];
  symmetry: SymmetryConfig;
  grid: GridConfig;
  onionSkin: OnionSkinConfig;
  createdAt: string;
  updatedAt: string;
}

export type SpritesheetLayout = 'horizontal' | 'vertical' | 'grid' | 'byTag';

export interface SpritesheetExportOptions {
  layout: SpritesheetLayout;
  columns: number;
  scale: number; // 1, 2, 4, 8, 16
  padding: number;
  innerSpacing: number;
  tagId?: string | 'all';
  onlyVisibleLayers: boolean;
  includeJsonAtlas: boolean;
}

export interface GifExportOptions {
  scale: number; // 1, 2, 4, 8, 16
  loop: boolean;
  tagId?: string | 'all';
  onlyVisibleLayers: boolean;
}

export interface PngExportOptions {
  scale: number; // 1, 2, 4, 8, 16
  frameIndex: number;
  onlyVisibleLayers: boolean;
  layerId?: string | 'all';
}

export interface RecentProjectItem {
  id: string;
  name: string;
  filePath: string;
  width: number;
  height: number;
  frameCount: number;
  layerCount: number;
  updatedAt: string;
  previewPngBase64?: string;
  favorite?: boolean;
  tags?: string[];
}

export interface ImageCropSettings {
  zoom: number;
  offsetX: number;
  offsetY: number;
  pixelated: boolean;
  bgColor?: string;
  rotation?: number;
  flipH?: boolean;
  ambientBlurFill?: boolean;
}

export type AvatarFrameEffect =
  | 'none'
  | 'neon-pulse'
  | 'golden-crown'
  | 'cyber-circuit'
  | 'sakura-bloom'
  | 'fire-ember'
  | 'prismatic-rainbow';

export type BannerParticleEffect =
  | 'none'
  | 'stars'
  | 'embers'
  | 'sakura'
  | 'cyber-rain'
  | 'pixel-dust';

export type UiBorderDecoration =
  | 'clean'
  | 'neon-glow'
  | 'pixel-corners'
  | 'glass-crystal'
  | 'gold-trim';

export type UiBackdropPattern =
  | 'solid'
  | 'dots'
  | 'grid'
  | 'nebula'
  | 'scanlines';

export interface ArtistProfile {
  displayName: string;
  title: string;
  motto?: string;
  bio: string;
  specialtyTags?: string[];
  currentGoal?: string;
  avatarDataUrl?: string;
  avatarSourceDataUrl?: string;
  avatarShape?: 'circle' | 'rounded' | 'diamond';
  avatarFrameEffect?: AvatarFrameEffect;
  avatarCrop?: ImageCropSettings;
  avatarPresetId?: string;
  bannerColor?: string;
  bannerSecondaryColor?: string;
  bannerPattern?: 'mosaic' | 'stars' | 'waves' | 'grid' | 'solid';
  bannerImageDataUrl?: string;
  bannerSourceDataUrl?: string;
  bannerCrop?: ImageCropSettings;
  bannerFitMode?: 'full' | 'cover';
  bannerOverlayDim?: number;
  bannerParticleEffect?: BannerParticleEffect;
  badges?: string[];
  statusEmoji?: string;
  statusText?: string;
  favoriteTool?: string;
  favoritePalette?: string;
  locationOrStudio?: string;
  socialHandle?: string;
  featuredWorkIds?: string[];
  profileCardTheme?: 'royal-gold' | 'cyber-neon' | 'sakura-dream' | 'crimson-abyss' | 'emerald-sanctuary';
}

export interface CustomThemeColors {
  enabled: boolean;
  name?: string;
  bgDeep?: string;
  bgPanel: string;
  bgPanelAlt?: string;
  bgCanvas: string;
  borderStrong?: string;
  accent: string;
  accentSecondary: string;
  textMain: string;
}

export interface SavedUserTheme {
  id: string;
  name: string;
  colors: CustomThemeColors;
}

export type StudioThemeId =
  | 'obsidian'
  | 'graphite'
  | 'midnight'
  | 'amber-crt'
  | 'jade-forest'
  | 'nebula-violet'
  | 'crimson-moon'
  | 'abyssal-ocean'
  | 'espresso-warm'
  | 'daylight-ivory';

export interface HubVisibleSections {
  showHeroBanner: boolean;
  showContinueCard: boolean;
  showStatsRow: boolean;
  showQuickFormatStrip: boolean;
}

export interface EditorVisibilityConfig {
  showTopQuickActions: boolean;
  showSubtoolbar: boolean;
  showLayerQuickJump: boolean;
  showBrushControls: boolean;
  showInkAndDither: boolean;
  showSymmetryControls: boolean;
  showGridAndTiledControls: boolean;
  showPixelRulers: boolean;
  showCompositionGuides: boolean;
  showFloatingNavigator: boolean;
  showReferenceWindow: boolean;
  showBottomActionDock: boolean;
  showTelemetryPod: boolean;
  showSelectionPod: boolean;
  showNudgePod: boolean;
  showZoomPod: boolean;
}

export interface WorkspacePreferences {
  language: 'es';
  theme: StudioThemeId;
  accentColor?: string;
  customThemeColors?: CustomThemeColors;
  savedUserThemes?: SavedUserTheme[];
  gridColorOverride?: string;
  uiBorderDecoration?: UiBorderDecoration;
  uiBackdropPattern?: UiBackdropPattern;
  openHubOnStartup?: boolean;
  hubLayoutStyle?: 'sidebar' | 'topdeck' | 'minimal';
  hubCardSize?: 'large' | 'medium' | 'compact';
  menuBorderRadius?: 'soft' | 'studio' | 'pixel';
  topbarStyle?: 'pill' | 'classic' | 'compact';
  hubAmbientGlow?: boolean;
  customGreeting?: string;
  hubVisibleSections?: HubVisibleSections;
  editorVisibility?: Partial<EditorVisibilityConfig>;
  compositionGuideMode?: 'none' | 'thirds' | 'center' | 'golden' | 'isometric';
  autosaveEnabled?: boolean;
  autosaveIntervalSec: number;
  autosaveOnCloseOrSwitch?: boolean;
  maxUndoSteps?: number;
  autoFitOnOpen?: boolean;
  showToolLabels?: boolean;
  showContextualTips?: boolean;
  showCrosshair?: boolean;
  timelineHeight?: number;
  leftDockWidth?: number;
  rightDockWidth?: number;
  leftDockTab?: 'color' | 'palette' | 'ramps' | 'all';
  rightDockTab?: 'preview' | 'tags' | 'slices' | 'profile';
  bottomDockCollapsed?: boolean;
  defaultCanvasWidth: number;
  defaultCanvasHeight: number;
  defaultFps: number;
  pixelPerfectDefault: boolean;
  confirmBeforeDelete: boolean;
}

export interface AppWorkspaceData {
  schemaVersion: number;
  preferences: WorkspacePreferences;
  profile?: ArtistProfile;
  recentProjects: RecentProjectItem[];
  customPalettes: PalettePreset[];
  activeProject: SpriteProject;
}

export interface UpdateStatus {
  checking: boolean;
  available: boolean;
  currentVersion: string;
  latestVersion: string;
  downloadUrl?: string;
  releaseUrl?: string;
  notes?: string;
  error?: string;
}
