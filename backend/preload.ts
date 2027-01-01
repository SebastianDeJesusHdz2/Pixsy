import { contextBridge, ipcRenderer } from 'electron';
import {
  AppWorkspaceData,
  GifExportOptions,
  PngExportOptions,
  SpriteProject,
  SpritesheetExportOptions
} from './types';

contextBridge.exposeInMainWorld('teselaApi', {
  loadWorkspace: () => ipcRenderer.invoke('tesela:loadWorkspace'),
  saveWorkspace: (data: AppWorkspaceData) => ipcRenderer.invoke('tesela:saveWorkspace', data),
  newProject: (params: {
    name: string;
    width: number;
    height: number;
    paletteId?: string;
    backgroundColor?: string;
    template?: 'blank' | 'guardian';
  }) => ipcRenderer.invoke('tesela:newProject', params),
  openProjectDialog: (recover?:boolean) => ipcRenderer.invoke('tesela:openProjectDialog', recover),
  openProjectByPath: (filePath: string) => ipcRenderer.invoke('tesela:openProjectByPath', filePath),
  saveProjectDialog: (project: SpriteProject, saveAs?: boolean) =>
    ipcRenderer.invoke('tesela:saveProjectDialog', project, saveAs),
  saveToGallery: (project: SpriteProject, favorite?: boolean) =>
    ipcRenderer.invoke('tesela:saveToGallery', project, favorite),
  toggleFavoriteWork: (idOrPath: string) =>
    ipcRenderer.invoke('tesela:toggleFavoriteWork', idOrPath),
  trash:(action:string,key?:string)=>ipcRenderer.invoke('tesela:trash',action,key),
  deleteGalleryWork: (idOrPath: string) =>
    ipcRenderer.invoke('tesela:deleteGalleryWork', idOrPath),
  pickAvatarImageDialog: () => ipcRenderer.invoke('tesela:pickAvatarImageDialog'),
  importPngDialog: () => ipcRenderer.invoke('tesela:importPngDialog'),
  exportPngDialog: (project: SpriteProject, options: PngExportOptions) =>
    ipcRenderer.invoke('tesela:exportPngDialog', project, options),
  exportGifDialog: (project: SpriteProject, options: GifExportOptions) =>
    ipcRenderer.invoke('tesela:exportGifDialog', project, options),
  exportSpritesheetDialog: (project: SpriteProject, options: SpritesheetExportOptions) =>
    ipcRenderer.invoke('tesela:exportSpritesheetDialog', project, options),
  previewSpritesheet: (project: SpriteProject, options: SpritesheetExportOptions) =>
    ipcRenderer.invoke('tesela:previewSpritesheet', project, options),
  importPaletteDialog: () => ipcRenderer.invoke('tesela:importPaletteDialog'),
  exportPaletteDialog: (name: string, colors: string[], format: 'gpl' | 'hex') =>
    ipcRenderer.invoke('tesela:exportPaletteDialog', name, colors, format),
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
  }) => ipcRenderer.invoke('tesela:applyBackendEffect', params),
  generateRamp: (baseHex: string, steps: number, hueShiftStrength: number) =>
    ipcRenderer.invoke('tesela:generateRamp', baseHex, steps, hueShiftStrength),
  extractPalette: (project: SpriteProject) => ipcRenderer.invoke('tesela:extractPalette', project),
  autosaveProject: (project: SpriteProject) => ipcRenderer.invoke('tesela:autosaveProject', project),
  openDataFolder: () => ipcRenderer.invoke('tesela:openDataFolder'),
  checkUpdates: () => ipcRenderer.invoke('tesela:checkUpdates'),
  installUpdate: (downloadUrl: string) => ipcRenderer.invoke('tesela:installUpdate', downloadUrl),
  openExternalUrl: (url: string) => ipcRenderer.invoke('tesela:openExternalUrl', url)
});
