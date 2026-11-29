import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  AppWorkspaceData,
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
  timelineHeight: 250,
  defaultCanvasWidth: 32,
  defaultCanvasHeight: 32,
  defaultFps: 10,
  autosaveIntervalSec: 30,
  pixelPerfectDefault: true,
  confirmBeforeDelete: true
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

  public loadWorkspace(): AppWorkspaceData {
    this.ensureDirectories();
    if (!fs.existsSync(this.workspaceFilePath)) {
      const initial: AppWorkspaceData = {
        schemaVersion: 1,
        preferences: { ...DEFAULT_PREFERENCES },
        recentProjects: [],
        customPalettes: [],
        activeProject: createStarterAnimatedKnightProject()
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

      return {
        schemaVersion: 1,
        preferences: { ...DEFAULT_PREFERENCES, ...(parsed.preferences || {}) },
        recentProjects: Array.isArray(parsed.recentProjects) ? parsed.recentProjects.slice(0, 20) : [],
        customPalettes: Array.isArray(parsed.customPalettes) ? parsed.customPalettes : [],
        activeProject
      };
    } catch {
      const fallback: AppWorkspaceData = {
        schemaVersion: 1,
        preferences: { ...DEFAULT_PREFERENCES },
        recentProjects: [],
        customPalettes: [],
        activeProject: createStarterAnimatedKnightProject()
      };
      return fallback;
    }
  }

  public saveWorkspace(data: AppWorkspaceData): AppWorkspaceData {
    this.ensureDirectories();
    const sanitized: AppWorkspaceData = {
      schemaVersion: 1,
      preferences: { ...DEFAULT_PREFERENCES, ...(data.preferences || {}) },
      recentProjects: Array.isArray(data.recentProjects) ? data.recentProjects.slice(0, 20) : [],
      customPalettes: Array.isArray(data.customPalettes) ? data.customPalettes : [],
      activeProject: this.sanitizeProject(data.activeProject)
    };

    const tmpFile = `${this.workspaceFilePath}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(sanitized, null, 2), 'utf8');
    fs.renameSync(tmpFile, this.workspaceFilePath);
    return sanitized;
  }

  public saveProjectToFile(project: SpriteProject, targetPath: string): SpriteProject {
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

    this.recordRecentProject(updated, targetPath);
    return updated;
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

  public recordRecentProject(project: SpriteProject, filePath: string): void {
    try {
      const ws = this.loadWorkspace();
      let previewPngBase64: string | undefined;
      try {
        const previewBuf = exportProjectSinglePng(project, {
          scale: project.width <= 32 ? 2 : 1,
          frameIndex: 0,
          onlyVisibleLayers: true
        });
        previewPngBase64 = previewBuf.toString('base64');
      } catch {
        previewPngBase64 = undefined;
      }

      const item: RecentProjectItem = {
        id: project.id,
        name: project.name,
        filePath,
        width: project.width,
        height: project.height,
        frameCount: project.frames.length,
        layerCount: project.layers.length,
        updatedAt: new Date().toISOString(),
        previewPngBase64
      };

      const filtered = ws.recentProjects.filter((r) => r.filePath !== filePath);
      ws.recentProjects = [item, ...filtered].slice(0, 15);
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
