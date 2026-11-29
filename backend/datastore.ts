import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  AppWorkspaceData,
  ArtistProfile,
  RecentProjectItem,
  SpriteProject,
  WorkspacePreferences
} from './types';
import {
  BUILT_IN_PALETTES,
  bufferToBase64,
  celKey,
  createBlankProject,
  createStarterAnimatedKnightProject
} from './rasterEngine';
import { decodePng, exportProjectSinglePng } from './codecs';

export function resolveDefaultDataDirectory(): string {
  if (process.platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local');
    return path.join(localAppData, 'Tesela');
  }
  const xdgData = process.env.XDG_DATA_HOME || path.join(os.homedir(), '.local', 'share');
  return path.join(xdgData, 'Tesela');
}

export const DEFAULT_PREFERENCES: WorkspacePreferences = {
  language: 'es',
  theme: 'obsidian',
  accentColor: '#F59E0B',
  showToolLabels: true,
  showContextualTips: true,
  showCrosshair: false,
  timelineHeight: 235,
  leftDockWidth: 248,
  rightDockWidth: 242,
  leftDockTab: 'color',
  rightDockTab: 'preview',
  bottomDockCollapsed: false,
  defaultCanvasWidth: 32,
  defaultCanvasHeight: 32,
  defaultFps: 10,
  autosaveIntervalSec: 30,
  pixelPerfectDefault: true,
  confirmBeforeDelete: true
};

export const DEFAULT_PROFILE: ArtistProfile = {
  displayName: 'Artista Pixel',
  title: 'Creador de Sprites & Animación 2D',
  bio: 'Colección personal de sprites, personajes animados y tilesets creados en Tesela.',
  avatarPresetId: 'knight',
  bannerColor: '#F59E0B'
};

export class DataStore {
  public readonly dataDirectory: string;
  public readonly workspaceFilePath: string;
  public readonly autosaveDir: string;
  public readonly projectsDir: string;

  constructor(customDirectory?: string) {
    this.dataDirectory = customDirectory || resolveDefaultDataDirectory();
    this.workspaceFilePath = path.join(this.dataDirectory, 'tesela-workspace.json');
    this.autosaveDir = path.join(this.dataDirectory, 'autosave');
    this.projectsDir = path.join(this.dataDirectory, 'projects');
    this.ensureDirectories();
  }

  private ensureDirectories(): void {
    fs.mkdirSync(this.dataDirectory, { recursive: true });
    fs.mkdirSync(this.autosaveDir, { recursive: true });
    fs.mkdirSync(this.projectsDir, { recursive: true });
  }

  private buildPreviewBase64(project: SpriteProject): string | undefined {
    try {
      const previewBuf = exportProjectSinglePng(project, {
        scale: project.width <= 32 ? 2 : 1,
        frameIndex: 0,
        onlyVisibleLayers: true
      });
      return previewBuf.toString('base64');
    } catch {
      return undefined;
    }
  }

  public loadWorkspace(): AppWorkspaceData {
    this.ensureDirectories();
    if (!fs.existsSync(this.workspaceFilePath)) {
      const starter = createStarterAnimatedKnightProject();
      const starterPath = path.join(this.projectsDir, 'guardian-de-tesela.tesela');
      starter.filePath = starterPath;
      fs.writeFileSync(starterPath, JSON.stringify(starter, null, 2), 'utf8');

      const starterItem: RecentProjectItem = {
        id: starter.id,
        name: starter.name,
        filePath: starterPath,
        width: starter.width,
        height: starter.height,
        frameCount: starter.frames.length,
        layerCount: starter.layers.length,
        updatedAt: new Date().toISOString(),
        previewPngBase64: this.buildPreviewBase64(starter),
        favorite: true
      };

      const initial: AppWorkspaceData = {
        schemaVersion: 1,
        preferences: { ...DEFAULT_PREFERENCES },
        profile: { ...DEFAULT_PROFILE },
        recentProjects: [starterItem],
        customPalettes: [],
        activeProject: starter
      };
      this.saveWorkspace(initial);
      return initial;
    }

    try {
      const raw = fs.readFileSync(this.workspaceFilePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<AppWorkspaceData>;
      const activeProject =
        parsed.activeProject && parsed.activeProject.width && parsed.activeProject.layers
          ? this.sanitizeProject(parsed.activeProject)
          : createStarterAnimatedKnightProject();

      let recentProjects = Array.isArray(parsed.recentProjects)
        ? parsed.recentProjects.slice(0, 30)
        : [];

      if (recentProjects.length === 0) {
        const defaultPath = path.join(this.projectsDir, `${activeProject.id}.tesela`);
        if (!fs.existsSync(defaultPath)) {
          fs.writeFileSync(defaultPath, JSON.stringify(activeProject, null, 2), 'utf8');
        }
        recentProjects = [
          {
            id: activeProject.id,
            name: activeProject.name,
            filePath: activeProject.filePath || defaultPath,
            width: activeProject.width,
            height: activeProject.height,
            frameCount: activeProject.frames.length,
            layerCount: activeProject.layers.length,
            updatedAt: activeProject.updatedAt || new Date().toISOString(),
            previewPngBase64: this.buildPreviewBase64(activeProject),
            favorite: true
          }
        ];
      }

      return {
        schemaVersion: 1,
        preferences: { ...DEFAULT_PREFERENCES, ...(parsed.preferences || {}) },
        profile: { ...DEFAULT_PROFILE, ...(parsed.profile || {}) },
        recentProjects,
        customPalettes: Array.isArray(parsed.customPalettes) ? parsed.customPalettes : [],
        activeProject
      };
    } catch {
      const fallback: AppWorkspaceData = {
        schemaVersion: 1,
        preferences: { ...DEFAULT_PREFERENCES },
        profile: { ...DEFAULT_PROFILE },
        recentProjects: [],
        customPalettes: [],
        activeProject: createStarterAnimatedKnightProject()
      };
      return fallback;
    }
  }

  public saveWorkspace(data: AppWorkspaceData): AppWorkspaceData {
    this.ensureDirectories();
    const current = fs.existsSync(this.workspaceFilePath)
      ? (() => {
          try {
            return JSON.parse(fs.readFileSync(this.workspaceFilePath, 'utf8')) as Partial<AppWorkspaceData>;
          } catch {
            return {};
          }
        })()
      : {};

    const preservedRecents =
      Array.isArray(data.recentProjects) && data.recentProjects.length > 0
        ? data.recentProjects
        : Array.isArray(current.recentProjects)
        ? current.recentProjects
        : [];

    const sanitized: AppWorkspaceData = {
      schemaVersion: 1,
      preferences: { ...DEFAULT_PREFERENCES, ...(data.preferences || {}) },
      profile: { ...DEFAULT_PROFILE, ...(current.profile || {}), ...(data.profile || {}) },
      recentProjects: preservedRecents.slice(0, 30),
      customPalettes: Array.isArray(data.customPalettes) ? data.customPalettes : [],
      activeProject: this.sanitizeProject(data.activeProject)
    };

    const tmpFile = `${this.workspaceFilePath}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(sanitized, null, 2), 'utf8');
    fs.renameSync(tmpFile, this.workspaceFilePath);
    return sanitized;
  }

  public saveProjectToFile(project: SpriteProject, targetPath: string, favorite?: boolean): SpriteProject {
    this.ensureDirectories();
    const updated: SpriteProject = {
      ...this.sanitizeProject(project),
      filePath: targetPath,
      updatedAt: new Date().toISOString()
    };

    const dir = path.dirname(targetPath);
    fs.mkdirSync(dir, { recursive: true });
    const tmp = `${targetPath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(updated, null, 2), 'utf8');
    fs.renameSync(tmp, targetPath);

    this.recordRecentProject(updated, targetPath, favorite);
    return updated;
  }

  public saveProjectToGallery(
    project: SpriteProject,
    favorite?: boolean
  ): { project: SpriteProject; recentProjects: RecentProjectItem[] } {
    this.ensureDirectories();
    const safeName = (project.name || 'sprite')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'sprite';
    const targetPath =
      project.filePath && fs.existsSync(path.dirname(project.filePath))
        ? project.filePath
        : path.join(this.projectsDir, `${safeName}-${project.id.slice(-6)}.tesela`);

    const saved = this.saveProjectToFile(project, targetPath, favorite);
    const ws = this.loadWorkspace();
    return { project: saved, recentProjects: ws.recentProjects };
  }

  public toggleFavoriteProject(idOrPath: string): RecentProjectItem[] {
    const ws = this.loadWorkspace();
    ws.recentProjects = ws.recentProjects.map((item) => {
      if (item.id === idOrPath || item.filePath === idOrPath) {
        return { ...item, favorite: !item.favorite };
      }
      return item;
    });
    this.saveWorkspace(ws);
    return ws.recentProjects;
  }

  public deleteRecentProject(idOrPath: string): RecentProjectItem[] {
    const ws = this.loadWorkspace();
    ws.recentProjects = ws.recentProjects.filter(
      (item) => item.id !== idOrPath && item.filePath !== idOrPath
    );
    this.saveWorkspace(ws);
    return ws.recentProjects;
  }

  public loadProjectFromFile(filePath: string): SpriteProject {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw) as SpriteProject;
    const sanitized = this.sanitizeProject({
      ...parsed,
      filePath
    });
    this.recordRecentProject(sanitized, filePath);
    return sanitized;
  }

  public importPngAsProject(pngFilePath: string): SpriteProject {
    const buf = fs.readFileSync(pngFilePath);
    const decoded = decodePng(buf);
    const baseName = path.basename(pngFilePath, path.extname(pngFilePath)) || 'Sprite Importado';
    const proj = createBlankProject(baseName, decoded.width, decoded.height);
    const firstLayer = proj.layers[0];
    const firstFrame = proj.frames[0];
    const key = celKey(firstLayer.id, firstFrame.id);
    proj.cels[key].pixelsBase64 = bufferToBase64(decoded.rgba);
    return proj;
  }

  public recordRecentProject(project: SpriteProject, filePath: string, forceFavorite?: boolean): void {
    try {
      const ws = this.loadWorkspace();
      const existing = ws.recentProjects.find(
        (r) => r.filePath === filePath || r.id === project.id
      );

      const item: RecentProjectItem = {
        id: project.id,
        name: project.name,
        filePath,
        width: project.width,
        height: project.height,
        frameCount: project.frames.length,
        layerCount: project.layers.length,
        updatedAt: new Date().toISOString(),
        previewPngBase64: this.buildPreviewBase64(project),
        favorite: forceFavorite !== undefined ? forceFavorite : Boolean(existing?.favorite)
      };

      const filtered = ws.recentProjects.filter(
        (r) => r.filePath !== filePath && r.id !== project.id
      );
      ws.recentProjects = [item, ...filtered].slice(0, 30);
      ws.activeProject = project;
      this.saveWorkspace(ws);
    } catch {
      void 0;
    }
  }

  public createAutosaveSnapshot(project: SpriteProject): string {
    this.ensureDirectories();
    const safeName = (project.name || 'sprite').replace(/[^a-zA-Z0-9_-]+/g, '_');
    const filePath = path.join(this.autosaveDir, `${safeName}-autosave.tesela`);
    fs.writeFileSync(filePath, JSON.stringify(this.sanitizeProject(project), null, 2), 'utf8');
    return filePath;
  }

  public sanitizeProject(project: SpriteProject): SpriteProject {
    if (!project || typeof project !== 'object') {
      return createStarterAnimatedKnightProject();
    }
    const width = Math.max(1, Math.min(1024, Math.round(project.width || 32)));
    const height = Math.max(1, Math.min(1024, Math.round(project.height || 32)));
    const defaultPreset = BUILT_IN_PALETTES[0];

    return {
      schemaVersion: 1,
      id: project.id || `proj-${Date.now()}`,
      name: (project.name || 'Sin título').trim(),
      filePath: project.filePath || null,
      width,
      height,
      colorMode: project.colorMode || 'rgba',
      pixelRatio: project.pixelRatio || '1:1',
      tiledMode: project.tiledMode || 'none',
      backgroundColor: project.backgroundColor || 'transparent',
      layers:
        Array.isArray(project.layers) && project.layers.length > 0
          ? project.layers
          : [
              {
                id: 'layer-1',
                name: 'Capa 1',
                visible: true,
                locked: false,
                continuous: false,
                opacity: 255,
                blendMode: 'normal'
              }
            ],
      frames:
        Array.isArray(project.frames) && project.frames.length > 0
          ? project.frames
          : [{ id: 'frame-1', durationMs: 100 }],
      cels: project.cels && typeof project.cels === 'object' ? project.cels : {},
      tags: Array.isArray(project.tags) ? project.tags : [],
      slices: Array.isArray(project.slices) ? project.slices : [],
      palette:
        Array.isArray(project.palette) && project.palette.length > 0
          ? project.palette
          : [...defaultPreset.colors],
      ramps:
        Array.isArray(project.ramps) && project.ramps.length > 0
          ? project.ramps
          : [...defaultPreset.ramps],
      symmetry: project.symmetry || {
        horizontal: false,
        vertical: false,
        radial: false,
        axisX: width / 2,
        axisY: height / 2
      },
      grid: project.grid || {
        showPixelGrid: true,
        showTileGrid: false,
        tileWidth: 16,
        tileHeight: 16,
        checkerSize: 4,
        checkerColorA: '#1E222D',
        checkerColorB: '#151821'
      },
      onionSkin: project.onionSkin || {
        enabled: false,
        prevFrames: 1,
        nextFrames: 1,
        maxOpacity: 0.35,
        tintModes: true,
        loopTag: true
      },
      createdAt: project.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  }
}
