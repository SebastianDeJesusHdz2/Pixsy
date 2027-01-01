import {
  AppWorkspaceData,
  GifExportOptions,
  PalettePreset,
  PngExportOptions,
  RecentProjectItem,
  SpriteProject,
  SpritesheetExportOptions,
  UpdateStatus
} from './types';
import {
  BUILT_IN_PALETTES,
  createBlankProjectClient,
  createStarterProjectClient,
  generateShadingRampClient
} from './pixelCore';

interface TeselaBridge {
  loadWorkspace: () => Promise<{
    workspace: AppWorkspaceData;
    builtInPalettes: PalettePreset[];
    dataDirectory: string;
    version: string;
  }>;
  saveWorkspace: (data: AppWorkspaceData) => Promise<AppWorkspaceData>;
  newProject: (params: {
    name: string;
    width: number;
    height: number;
    paletteId?: string;
    backgroundColor?: string;
    template?: 'blank' | 'guardian';
  }) => Promise<SpriteProject>;
  openProjectDialog: (recover?:boolean) => Promise<{
    opened: boolean;
    project?: SpriteProject;
    filePath?: string;
    recentProjects?: RecentProjectItem[];
  }>;
  openProjectByPath: (filePath: string) => Promise<{
    opened: boolean;
    project?: SpriteProject;
    filePath?: string;
    recentProjects?: RecentProjectItem[];
    error?: string;
  }>;
  saveProjectDialog: (
    project: SpriteProject,
    saveAs?: boolean
  ) => Promise<{
    saved: boolean;
    project?: SpriteProject;
    filePath?: string;
    recentProjects?: RecentProjectItem[];
  }>;
  saveToGallery: (
    project: SpriteProject,
    favorite?: boolean
  ) => Promise<{
    saved: boolean;
    project: SpriteProject;
    recentProjects: RecentProjectItem[];
  }>;
  toggleFavoriteWork: (idOrPath: string) => Promise<{ recentProjects: RecentProjectItem[] }>;
  trash:(action:'list'|'restore'|'forget',key?:string)=>Promise<{entries:{key:string,name:string}[],recentProjects:RecentProjectItem[]}>,
  deleteGalleryWork: (idOrPath: string) => Promise<{ recentProjects: RecentProjectItem[] }>;
  pickAvatarImageDialog: () => Promise<{ picked: boolean; dataUrl?: string }>;
  importPngDialog: () => Promise<{ imported: boolean; project?: SpriteProject; filePath?: string }>;
  exportPngDialog: (
    project: SpriteProject,
    options: PngExportOptions
  ) => Promise<{ exported: boolean; path?: string }>;
  exportGifDialog: (
    project: SpriteProject,
    options: GifExportOptions
  ) => Promise<{ exported: boolean; path?: string }>;
  exportSpritesheetDialog: (
    project: SpriteProject,
    options: SpritesheetExportOptions
  ) => Promise<{
    exported: boolean;
    path?: string;
    jsonPath?: string;
    sheetWidth?: number;
    sheetHeight?: number;
  }>;
  previewSpritesheet: (
    project: SpriteProject,
    options: SpritesheetExportOptions
  ) => Promise<{
    pngBase64: string;
    sheetWidth: number;
    sheetHeight: number;
    atlasJson: string;
  }>;
  importPaletteDialog: () => Promise<{ imported: boolean; name?: string; colors?: string[] }>;
  exportPaletteDialog: (
    name: string,
    colors: string[],
    format: 'gpl' | 'hex'
  ) => Promise<{ exported: boolean; path?: string }>;
  applyBackendEffect: (params: {
    pixelsBase64: string;
    width: number;
    height: number;
    effect: 'outline' | 'hsb';
    outlineColor?: string;
    includeCorners?: boolean;
    hueShift?: number;
    satDelta?: number;
    valDelta?: number;
  }) => Promise<{ pixelsBase64: string }>;
  generateRamp: (baseHex: string, steps: number, hueShiftStrength: number) => Promise<string[]>;
  extractPalette: (project: SpriteProject) => Promise<string[]>;
  autosaveProject: (project: SpriteProject) => Promise<{ path: string; timestamp: string }>;
  openDataFolder: () => Promise<{ opened: boolean; path?: string }>;
  checkUpdates: () => Promise<UpdateStatus>;
  installUpdate: (downloadUrl: string) => Promise<{ started: boolean; error?: string }>;
  openExternalUrl: (url: string) => Promise<{ opened: boolean }>;
}

declare global {
  interface Window {
    teselaApi?: TeselaBridge;
  }
}

export const api: TeselaBridge = {
  async loadWorkspace() {
    if (window.teselaApi) {
      return window.teselaApi.loadWorkspace();
    }
    const activeProject = createStarterProjectClient();
    return {
      workspace: {
        schemaVersion: 1,
        preferences: {
          language: 'es',
          theme: 'obsidian',
          defaultCanvasWidth: 32,
          defaultCanvasHeight: 32,
          defaultFps: 10,
          autosaveIntervalSec: 30,
          pixelPerfectDefault: true,
          confirmBeforeDelete: true
        },
        profile: {
          displayName: 'Artista Pixel',
          title: 'Creador de Sprites & Animación 2D',
          bio: 'Colección personal de sprites creados.',
          avatarPresetId: 'knight',
          bannerColor: '#F59E0B'
        },
        recentProjects: [],
        customPalettes: [],
        activeProject
      },
      builtInPalettes: BUILT_IN_PALETTES,
      dataDirectory: 'LocalStorage (Modo Web)',
      version: '0.3.2'
    };
  },
  async saveWorkspace(data) {
    if (window.teselaApi) return window.teselaApi.saveWorkspace(data);
    return data;
  },
  async newProject(params) {
    if (window.teselaApi) return window.teselaApi.newProject(params);
    if (params.template === 'guardian') return createStarterProjectClient();
    return createBlankProjectClient(
      params.name,
      params.width,
      params.height,
      params.paletteId,
      params.backgroundColor
    );
  },
  async openProjectDialog(recover=false) {
    if (window.teselaApi) return window.teselaApi.openProjectDialog(recover);
    return { opened: false };
  },
  async openProjectByPath(filePath) {
    if (window.teselaApi) return window.teselaApi.openProjectByPath(filePath);
    return { opened: false };
  },
  async saveProjectDialog(project, saveAs) {
    if (window.teselaApi) return window.teselaApi.saveProjectDialog(project, saveAs);
    return { saved: false };
  },
  async saveToGallery(project, favorite) {
    if (window.teselaApi) return window.teselaApi.saveToGallery(project, favorite);
    return { saved: true, project, recentProjects: [] };
  },
  async toggleFavoriteWork(idOrPath) {
    if (window.teselaApi) return window.teselaApi.toggleFavoriteWork(idOrPath);
    return { recentProjects: [] };
  },
  async trash(action,key){return window.teselaApi?.trash(action,key)??{entries:[],recentProjects:[]}},
  async deleteGalleryWork(idOrPath) {
    if (window.teselaApi) return window.teselaApi.deleteGalleryWork(idOrPath);
    return { recentProjects: [] };
  },
  async pickAvatarImageDialog() {
    if (window.teselaApi) return window.teselaApi.pickAvatarImageDialog();
    return { picked: false };
  },
  async importPngDialog() {
    if (window.teselaApi) return window.teselaApi.importPngDialog();
    return { imported: false };
  },
  async exportPngDialog(project, options) {
    if (window.teselaApi) return window.teselaApi.exportPngDialog(project, options);
    return { exported: false };
  },
  async exportGifDialog(project, options) {
    if (window.teselaApi) return window.teselaApi.exportGifDialog(project, options);
    return { exported: false };
  },
  async exportSpritesheetDialog(project, options) {
    if (window.teselaApi) return window.teselaApi.exportSpritesheetDialog(project, options);
    return { exported: false };
  },
  async previewSpritesheet(project, options) {
    if (window.teselaApi) return window.teselaApi.previewSpritesheet(project, options);
    return { pngBase64: '', sheetWidth: project.width, sheetHeight: project.height, atlasJson: '{}' };
  },
  async importPaletteDialog() {
    if (window.teselaApi) return window.teselaApi.importPaletteDialog();
    return { imported: false };
  },
  async exportPaletteDialog(name, colors, format) {
    if (window.teselaApi) return window.teselaApi.exportPaletteDialog(name, colors, format);
    return { exported: false };
  },
  async applyBackendEffect(params) {
    if (window.teselaApi) return window.teselaApi.applyBackendEffect(params);
    return { pixelsBase64: params.pixelsBase64 };
  },
  async generateRamp(baseHex, steps, hueShiftStrength) {
    if (window.teselaApi) return window.teselaApi.generateRamp(baseHex, steps, hueShiftStrength);
    return generateShadingRampClient(baseHex, steps, hueShiftStrength);
  },
  async extractPalette(project) {
    if (window.teselaApi) return window.teselaApi.extractPalette(project);
    return project.palette;
  },
  async autosaveProject(project) {
    if (window.teselaApi) return window.teselaApi.autosaveProject(project);
    return { path: 'autosave.tesela', timestamp: new Date().toISOString() };
  },
  async openDataFolder() {
    if (window.teselaApi) return window.teselaApi.openDataFolder();
    return { opened: false };
  },
  async checkUpdates() {
    if (window.teselaApi) return window.teselaApi.checkUpdates();
    return {
      checking: false,
      available: false,
      currentVersion: '0.1.3',
      latestVersion: '0.1.3'
    };
  },
  async installUpdate(downloadUrl) {
    if (window.teselaApi) return window.teselaApi.installUpdate(downloadUrl);
    return { started: false };
  },
  async openExternalUrl(url) {
    if (window.teselaApi) return window.teselaApi.openExternalUrl(url);
    window.open(url, '_blank');
    return { opened: true };
  }
};
