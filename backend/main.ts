import { app, BrowserWindow, dialog, ipcMain, nativeImage, shell } from 'electron';
import fs from 'fs';
import path from 'path';
import { DataStore } from './datastore';
import {
  BUILT_IN_PALETTES,
  applyHsbAdjustment,
  applyPixelOutline,
  base64ToBuffer,
  bufferToBase64,
  createBlankProject,
  createStarterAnimatedKnightProject,
  extractPaletteFromProject,
  generateShadingRamp
} from './rasterEngine';
import {
  decodePaletteText,
  encodeGplPalette,
  exportProjectAnimatedGif,
  exportProjectSinglePng,
  generateSpritesheet
} from './codecs';
import { checkGitHubUpdate, downloadAndInstallUpdate } from './updater';
import {
  AppWorkspaceData,
  GifExportOptions,
  PngExportOptions,
  SpriteProject,
  SpritesheetExportOptions
} from './types';

const APP_VERSION = '5.1.0';
const APP_ID = 'com.sebastiandejesushdz2.tesela';
const isVerifyUi = process.argv.includes('--verify-ui');

if (process.platform === 'win32') {
  app.setAppUserModelId(APP_ID);
}

const store = new DataStore(
  isVerifyUi ? path.join(app.getPath('temp'), `TeselaVerify-${Date.now()}`) : undefined
);

let mainWindow: BrowserWindow | null = null;

function getIconPath(): string {
  const fileName = process.platform === 'win32' ? 'icon.ico' : 'icon.png';
  const candidates = [
    path.join(process.resourcesPath || '', 'app.asar.unpacked', 'assets', fileName),
    path.join(process.resourcesPath || '', 'assets', fileName),
    path.join(path.dirname(process.execPath), 'icon.ico'),
    path.join(__dirname, '..', '..', 'assets', fileName),
    path.join(__dirname, '..', '..', 'assets', 'icon.png'),
    path.join(process.cwd(), 'assets', fileName)
  ];
  for (const candidate of candidates) {
    if (candidate && fs.existsSync(candidate)) return candidate;
  }
  return candidates[3];
}

function sanitizeFileName(name: string, fallback = 'sprite'): string {
  return (name || fallback).replace(/[<>:"/\\|?*]+/g, '-').trim() || fallback;
}

function createMainWindow(): void {
  const releasePreview = isVerifyUi && process.argv.includes('--capture-release');
  if (releasePreview) store.seedLocalShowcaseWorks();
  const iconPath = getIconPath();
  const appIcon = nativeImage.createFromPath(path.join(path.dirname(iconPath), 'icon.png'));

  mainWindow = new BrowserWindow({
    width: 1500,
    height: 930,
    minWidth: 1120,
    minHeight: 700,
    title: 'Biblioteca',
    icon: !appIcon.isEmpty() ? appIcon : iconPath,
    backgroundColor: '#11131A',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      backgroundThrottling: !isVerifyUi,
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  if (!appIcon.isEmpty() && process.platform === 'win32') {
    mainWindow.setIcon(appIcon);
    if (app.isPackaged) {
      mainWindow.setAppDetails({
        appId: APP_ID, appIconPath: process.execPath, appIconIndex: 0,
        relaunchCommand: `"${process.execPath}"`, relaunchDisplayName: 'Pixsy'
      });
    }
  }

  if (releasePreview) mainWindow.once('ready-to-show', () => mainWindow?.showInactive());
  if (!isVerifyUi) mainWindow.once('ready-to-show', () => mainWindow?.show());

  const devUrl = process.env.TESELA_DEV_URL;
  if (devUrl) {
    mainWindow.loadURL(devUrl);
  } else {
    const indexHtml = path.join(__dirname, '..', '..', 'dist-frontend', 'index.html');
    mainWindow.loadFile(indexHtml);
  }

  if (isVerifyUi) {
    mainWindow.webContents.once('did-finish-load', () => {
      setTimeout(async () => {
        try {
          if (mainWindow && !mainWindow.isDestroyed()) {
            const check = async (script: string) => {
              if (!await mainWindow!.webContents.executeJavaScript(script)) throw new Error(script);
            };
            const capture = async (name: string) => {
              if (!process.argv.includes('--capture-release')) return;
              await new Promise(resolve => setTimeout(resolve, 300));
              const shot = await mainWindow!.webContents.capturePage();
              fs.writeFileSync(path.join(process.cwd(), 'assets', 'showcase', name + '-5.1.0.png'), shot.toPNG());
            };
            await check("document.querySelector('[data-new-canvas]') && !document.querySelector('.hub-nav-menu')");
            await capture('library');
            if (process.argv.includes('--capture-home')) {
              await new Promise(resolve=>setTimeout(resolve,200));
              const shot = await mainWindow.webContents.capturePage();
              fs.writeFileSync(path.join(process.cwd(), 'assets', 'showcase', 'menu-0.3.png'), shot.toPNG());
            }
            await check("document.querySelector('[data-settings]').click(); true");
            await check("Boolean(document.querySelector('.home-general select'))");
            await capture('settings');
            await check("const language = document.querySelector('.home-general select'); language.value='en'; language.dispatchEvent(new Event('change',{bubbles:true})); true");
            await check("document.querySelector('.home-general').innerText.includes('Menu language')");
            await check("document.querySelector('.home-account').click(); true");
            await check("document.querySelector('.home-mini button').click(); true");
            await capture('artist');
            await check("document.querySelectorAll('.specialty-picker button').length >= 80");
            await check("document.querySelector('.specialty-picker button').click(); true");
            await check("document.querySelectorAll('.home-tabs button')[4].click(); true");
            await check("document.querySelector('.home-rewards').innerText.includes('Level 1')");
            if (process.argv.includes('--capture-home')) {
              await new Promise(resolve=>setTimeout(resolve,200));
              const shot = await mainWindow.webContents.capturePage();
              fs.writeFileSync(path.join(process.cwd(), 'assets', 'showcase', 'profile-0.3.png'), shot.toPNG());
            }
            await check("document.querySelector('.home-brand').click(); true");
            await check("document.querySelector('[data-new-canvas]').click(); true");
            await check("Boolean(document.querySelector('.hub-create-split'))");
            const waitFor = async (selector: string) => {
              for (let i=0; i<50; i++) {
                if (await mainWindow!.webContents.executeJavaScript(`Boolean(document.querySelector(${JSON.stringify(selector)}))`)) return;
                await new Promise(resolve=>setTimeout(resolve,100));
              }
              throw new Error(selector);
            };
            await check("document.querySelector('.hub-create-launch-btn').click(); true");
            await waitFor('.project-tab');
            await check("document.querySelectorAll('.project-tab').length===1");
            await check("document.querySelector('[data-workspace=paint]').getAttribute('aria-pressed')==='true' && !document.querySelector('.dock-right') && !!document.querySelector('.timeline-dock-v3.is-collapsed')");

            await check("document.querySelector('.layers5') && document.querySelector('.tool-btn[aria-label*=Lazo]')");
            await check("document.querySelector('.panel5 header button:last-child').click(); true");
            await waitFor('.floating5');
            await check("document.querySelector('.floating5 header button:last-child').click(); true");
            await check("document.querySelector('.creativeTrigger').click();true");
            await waitFor('.creative51[open] .grid51');
            await check("document.querySelectorAll('.grid51 button').length===81");
            for (const label of ['Atajos','Color','Recursos','Historial','Timelapse']){
              await check(`Array.from(document.querySelectorAll('.creative51 nav button')).find(b=>b.textContent==='${label}').click();true`);
              await check(`document.querySelector('.creative51 header strong').textContent==='${label}'`);
            }
            await check("document.querySelector('.creative51 header button').click();true");
            const point=await mainWindow.webContents.executeJavaScript("(()=>{const r=document.querySelector('.pixel-main-canvas').getBoundingClientRect();return {x:Math.floor(r.left+r.width/2),y:Math.floor(r.top+r.height/2)}})()");
            const clickCanvas=async()=>{
              mainWindow!.webContents.sendInputEvent({type:'mouseDown',button:'left',clickCount:1,...point});
              mainWindow!.webContents.sendInputEvent({type:'mouseUp',button:'left',clickCount:1,...point});
              await new Promise(resolve=>setTimeout(resolve,100));
            };
            await clickCanvas();
            await check("document.querySelector('.tool-btn[aria-label=Texto]').click();true");
            await clickCanvas();
            await waitFor('.creative51 textarea');
            await check("document.querySelector('.creative51 .btn-primary').click();true");
            await check("document.querySelectorAll('.context5 button')[1].click();true");
            await waitFor('.history51');
            await check("document.querySelectorAll('.history51 button').length>=2");
            await check("document.querySelector('.creative51 header button').click();true");
            await check("document.querySelector('.tool-btn[aria-label*=Lápiz]').click();true");
            await check("document.querySelector('.context5 button[title]').click();true");
            await waitFor('.transform5[open]');
            await check("document.querySelector('.transform5 footer button:last-child').click();true");
            await check("!document.querySelector('.transform5')");
            await check("document.querySelector('.command-trigger').click(); true");
            await waitFor('.commands[open]');
            await check("document.querySelectorAll('.commands button').length > 30");
            await check("document.querySelectorAll('.commands button')[3].click(); true");
            await waitFor('.sheet-dialog[open]');
            await check("document.querySelector('.sheet-dialog').close(); true");
            await check("document.querySelector('[data-workspace=animate]').click(); true");
            await check("!!document.querySelector('.dock-right') && !document.querySelector('.dock-left') && !document.querySelector('.timeline-dock-v3.is-collapsed')");

            await check("document.querySelector('.left-ear button').click(); true");
            await check("document.querySelector('[data-workspace=studio]').click(); true");
            await check("document.querySelector('[data-workspace=animate]').click(); true");
            await check("!!document.querySelector('.dock-left')");
            await check("document.querySelector('.workspace-options').click(); true");
            await check("document.querySelectorAll('.context-switch button')[1].click(); true");
            await check("Boolean(document.querySelector('.quick-jump-subtool'))");
            await check("document.querySelectorAll('.context-switch button')[0].click(); true");
            await check("!document.querySelector('.quick-jump-subtool')");
            await check("document.querySelector('.top-btn-hub-switch').click(); true");
            await waitFor('.home-library-heading');
            await check("!document.querySelector('.project-tab') && Boolean(document.querySelector('.hub-work-card-v2'))");
            await check(`(() => {
              const data = new DataTransfer();
              const bytes = Uint8Array.from(atob('R0lGODlhAgACAPAAAP8AAAAAACH/C05FVFNDQVBFMi4wAwEAAAAh+QQACgAAACwAAAAAAgACAAACAoRRACH5BAAPAAAALAAAAAACAAIAgAAA/wAAAAIChFEAOw=='), c=>c.charCodeAt(0));
              data.items.add(new File([bytes],'animated.gif',{type:'image/gif'}));
              const input = document.querySelector('input[accept*="image/gif"][hidden]');
              input.files=data.files;
              input.dispatchEvent(new Event('change',{bubbles:true}));
              return true;
            })()`);
            await waitFor('.project-tab');
            await check("document.querySelector('[data-workspace=animate]').click(); true");
            await waitFor('.frame-ms-v2');
            await check("document.querySelectorAll('.tl-frame-header-cell canvas').length===2");
            await check("Array.from(document.querySelectorAll('.frame-ms-v2')).map(e=>e.textContent).join(',')==='100ms,150ms'");
            await check("document.querySelector('.top-btn-hub-switch').click(); true");
            await waitFor('.home-library-heading');
            if (releasePreview) {
              await check("document.querySelector('[data-settings]').click(); true");
              await check("const lang = document.querySelector('.home-general select'); lang.value='es'; lang.dispatchEvent(new Event('change',{bubbles:true})); true");
              await check("document.querySelector('.home-brand').click(); true");
              await check("document.querySelector('.hub-work-thumb-box[title*=Magma]').click(); true");
              await waitFor('.project-tab');
              await check("document.querySelector('.workspace-options').click(); true");
              await check("document.querySelector('[data-workspace=paint]').click(); true");
              await capture('illustration');
              await check("document.querySelector('.creativeTrigger').click();true");
              await waitFor('.creative51[open]');
              await capture('brushes');
              await check("document.querySelectorAll('.creative51 nav button')[1].click();true");
              await capture('colors');
              await check("document.querySelector('.creative51 header button').click();true");
              await check("document.querySelector('[data-workspace=animate]').click(); true");
              await check("document.querySelector('.dock-left .dock-tabs-header > button')?.click(); true");
              await capture('animation');
            }
          }
          if (fs.existsSync(store.dataDirectory)) {
            fs.rmSync(store.dataDirectory, { recursive: true, force: true });
          }
        } catch (error) {
          console.error(error); app.exit(1); return;
        }
        app.exit(0);
      }, 650);
    });
  }
}

function registerIpcHandlers(): void {
  ipcMain.handle('tesela:loadWorkspace', () => {
    const workspace = store.loadWorkspace();
    if (workspace.activeProject) {
      // Preserve the last session before opening the library, including unsaved edits.
      store.createAutosaveSnapshot(workspace.activeProject);
    }
    return {
      workspace,
      builtInPalettes: BUILT_IN_PALETTES,
      dataDirectory: store.dataDirectory,
      version: APP_VERSION
    };
  });

  ipcMain.handle('tesela:saveWorkspace', (_event, data: AppWorkspaceData) => {
    return store.saveWorkspace(data);
  });

  ipcMain.handle(
    'tesela:newProject',
    (
      _event,
      params: {
        name: string;
        width: number;
        height: number;
        paletteId?: string;
        backgroundColor?: string;
        template?: 'blank' | 'guardian';
      }
    ) => {
      if (params.template === 'guardian') {
        return createStarterAnimatedKnightProject();
      }
      return createBlankProject(
        params.name || 'Nuevo Sprite',
        params.width || 32,
        params.height || 32,
        params.paletteId || 'tesela-32',
        params.backgroundColor || 'transparent'
      );
    }
  );

  ipcMain.handle('tesela:openProjectDialog', async (_event, recover = false) => {
    if (!mainWindow) return { opened: false };
    const result = await dialog.showOpenDialog(mainWindow, {
      title: recover ? 'Recuperar una copia' : 'Abrir proyecto de sprite',
      defaultPath: recover ? store.autosaveDir : undefined,
      filters: [{ name: 'Proyecto de dibujo', extensions: ['pixsy', 'tesela', 'json'] }],
      properties: ['openFile']
    });
    if (result.canceled || result.filePaths.length === 0) {
      return { opened: false };
    }
    const project = store.loadProjectFromFile(result.filePaths[0], recover);
    const ws = store.loadWorkspace();
    return {
      opened: true,
      project,
      filePath: result.filePaths[0],
      recentProjects: ws.recentProjects
    };
  });

  ipcMain.handle('tesela:openProjectByPath', (_event, filePath: string) => {
    if (!filePath || !fs.existsSync(filePath)) {
      return { opened: false, error: 'El archivo ya no existe en esa ubicación.' };
    }
    const project = store.loadProjectFromFile(filePath);
    const ws = store.loadWorkspace();
    return { opened: true, project, filePath, recentProjects: ws.recentProjects };
  });

  ipcMain.handle('tesela:saveProjectDialog', async (_event, project: SpriteProject, saveAs?: boolean) => {
    let targetPath = !saveAs && project.filePath ? project.filePath : null;
    if (!targetPath) {
      if (!mainWindow) return { saved: false };
      const safe = sanitizeFileName(project.name, 'sprite');
      const result = await dialog.showSaveDialog(mainWindow, {
        title: 'Guardar proyecto',
        defaultPath: `${safe}.pixsy`,
        filters: [{ name: 'Proyecto comprimido', extensions: ['pixsy'] }, { name: 'Proyecto clásico', extensions: ['tesela'] }]
      });
      if (result.canceled || !result.filePath) {
        return { saved: false };
      }
      targetPath = result.filePath;
    }
    const savedProject = store.saveProjectToFile(project, targetPath);
    const ws = store.loadWorkspace();
    return {
      saved: true,
      project: savedProject,
      filePath: targetPath,
      recentProjects: ws.recentProjects
    };
  });

  ipcMain.handle('tesela:saveToGallery', (_event, project: SpriteProject, favorite?: boolean) => {
    const res = store.saveProjectToGallery(project, favorite);
    return {
      saved: true,
      project: res.project,
      recentProjects: res.recentProjects
    };
  });

  ipcMain.handle('tesela:toggleFavoriteWork', (_event, idOrPath: string) => {
    const recentProjects = store.toggleFavoriteProject(idOrPath);
    return { recentProjects };
  });

  ipcMain.handle('tesela:trash',(_event,action,key)=>store.trash(action,key));
  ipcMain.handle('tesela:deleteGalleryWork', (_event, idOrPath: string) => {
    const recentProjects = store.deleteRecentProject(idOrPath);
    return { recentProjects };
  });

  ipcMain.handle('tesela:pickAvatarImageDialog', async () => {
    if (!mainWindow) return { picked: false };
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Seleccionar Imagen de Perfil',
      filters: [{ name: 'Imágenes (.png, .jpg, .jpeg, .gif, .webp)', extensions: ['png', 'jpg', 'jpeg', 'gif', 'webp'] }],
      properties: ['openFile']
    });
    if (result.canceled || result.filePaths.length === 0) return { picked: false };
    const filePath = result.filePaths[0];
    const ext = path.extname(filePath).toLowerCase().replace('.', '') || 'png';
    const mime = ext === 'jpg' ? 'image/jpeg' : `image/${ext}`;
    const b64 = fs.readFileSync(filePath).toString('base64');
    return {
      picked: true,
      dataUrl: `data:${mime};base64,${b64}`
    };
  });

  ipcMain.handle('tesela:importPngDialog', async () => {
    if (!mainWindow) return { imported: false };
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Importar imagen PNG como Sprite',
      filters: [{ name: 'Imagen PNG (.png)', extensions: ['png'] }],
      properties: ['openFile']
    });
    if (result.canceled || result.filePaths.length === 0) {
      return { imported: false };
    }
    const project = store.importPngAsProject(result.filePaths[0]);
    return { imported: true, project, filePath: result.filePaths[0] };
  });

  ipcMain.handle(
    'tesela:exportPngDialog',
    async (_event, project: SpriteProject, options: PngExportOptions) => {
      if (!mainWindow) return { exported: false };
      const safe = sanitizeFileName(project.name, 'sprite');
      const result = await dialog.showSaveDialog(mainWindow, {
        title: 'Exportar fotograma a PNG',
        defaultPath: `${safe}_f${(options.frameIndex || 0) + 1}_${options.scale || 1}x.png`,
        filters: [{ name: 'Imagen PNG (.png)', extensions: ['png'] }]
      });
      if (result.canceled || !result.filePath) return { exported: false };
      const pngBuf = exportProjectSinglePng(project, options);
      fs.writeFileSync(result.filePath, pngBuf);
      return { exported: true, path: result.filePath };
    }
  );

  ipcMain.handle(
    'tesela:exportGifDialog',
    async (_event, project: SpriteProject, options: GifExportOptions) => {
      if (!mainWindow) return { exported: false };
      const safe = sanitizeFileName(project.name, 'animacion');
      const result = await dialog.showSaveDialog(mainWindow, {
        title: 'Exportar animación a GIF89a',
        defaultPath: `${safe}_${options.scale || 1}x.gif`,
        filters: [{ name: 'GIF Animado (.gif)', extensions: ['gif'] }]
      });
      if (result.canceled || !result.filePath) return { exported: false };
      const gifBuf = exportProjectAnimatedGif(project, options);
      fs.writeFileSync(result.filePath, gifBuf);
      return { exported: true, path: result.filePath };
    }
  );

  ipcMain.handle(
    'tesela:exportSpritesheetDialog',
    async (_event, project: SpriteProject, options: SpritesheetExportOptions) => {
      if (!mainWindow) return { exported: false };
      const safe = sanitizeFileName(project.name, 'spritesheet');
      const result = await dialog.showSaveDialog(mainWindow, {
        title: 'Exportar Spritesheet PNG',
        defaultPath: `${safe}_sheet_${options.scale || 1}x.png`,
        filters: [{ name: 'Spritesheet PNG (.png)', extensions: ['png'] }]
      });
      if (result.canceled || !result.filePath) return { exported: false };
      const generated = generateSpritesheet(project, options);
      fs.writeFileSync(result.filePath, generated.pngBuffer);
      let jsonPath: string | undefined;
      if (options.includeJsonAtlas) {
        jsonPath = result.filePath.replace(/\.png$/i, '') + '.json';
        fs.writeFileSync(jsonPath, generated.atlasJson, 'utf8');
      }
      return {
        exported: true,
        path: result.filePath,
        jsonPath,
        sheetWidth: generated.sheetWidth,
        sheetHeight: generated.sheetHeight
      };
    }
  );

  ipcMain.handle(
    'tesela:previewSpritesheet',
    (_event, project: SpriteProject, options: SpritesheetExportOptions) => {
      const generated = generateSpritesheet(project, options);
      return {
        pngBase64: generated.pngBuffer.toString('base64'),
        sheetWidth: generated.sheetWidth,
        sheetHeight: generated.sheetHeight,
        atlasJson: generated.atlasJson
      };
    }
  );

  ipcMain.handle('tesela:importPaletteDialog', async () => {
    if (!mainWindow) return { imported: false };
    const result = await dialog.showOpenDialog(mainWindow, {
      title: 'Importar Paleta (.gpl, .hex)',
      filters: [{ name: 'Paletas de Pixel Art (.gpl, .hex, .txt)', extensions: ['gpl', 'hex', 'txt'] }],
      properties: ['openFile']
    });
    if (result.canceled || result.filePaths.length === 0) return { imported: false };
    const text = fs.readFileSync(result.filePaths[0], 'utf8');
    const decoded = decodePaletteText(text);
    return { imported: true, name: decoded.name, colors: decoded.colors };
  });

  ipcMain.handle(
    'tesela:exportPaletteDialog',
    async (_event, name: string, colors: string[], format: 'gpl' | 'hex') => {
      if (!mainWindow) return { exported: false };
      const safe = sanitizeFileName(name, 'paleta');
      const ext = format === 'hex' ? 'hex' : 'gpl';
      const result = await dialog.showSaveDialog(mainWindow, {
        title: `Exportar Paleta (.${ext})`,
        defaultPath: `${safe}.${ext}`,
        filters: [
          format === 'hex'
            ? { name: 'Lista HEX (.hex)', extensions: ['hex'] }
            : { name: 'Paleta GIMP/Aseprite (.gpl)', extensions: ['gpl'] }
        ]
      });
      if (result.canceled || !result.filePath) return { exported: false };
      const content =
        format === 'hex'
          ? colors.map((c) => c.replace(/^#/, '').toUpperCase()).join('\n') + '\n'
          : encodeGplPalette(name, colors);
      fs.writeFileSync(result.filePath, content, 'utf8');
      return { exported: true, path: result.filePath };
    }
  );

  ipcMain.handle(
    'tesela:applyBackendEffect',
    (
      _event,
      params: {
        pixelsBase64: string;
        width: number;
        height: number;
        effect: 'outline' | 'hsb';
        outlineColor?: string;
        includeCorners?: boolean;
        hueShift?: number;
        satDelta?: number;
        valDelta?: number;
      }
    ) => {
      const buf = base64ToBuffer(params.pixelsBase64, params.width, params.height);
      if (params.effect === 'outline') {
        const out = applyPixelOutline(
          buf,
          params.width,
          params.height,
          params.outlineColor || '#0B0D13',
          Boolean(params.includeCorners)
        );
        return { pixelsBase64: bufferToBase64(out) };
      }
      const out = applyHsbAdjustment(
        buf,
        params.hueShift || 0,
        params.satDelta || 0,
        params.valDelta || 0
      );
      return { pixelsBase64: bufferToBase64(out) };
    }
  );

  ipcMain.handle(
    'tesela:generateRamp',
    (_event, baseHex: string, steps: number, hueShiftStrength: number) => {
      return generateShadingRamp(baseHex, steps || 7, hueShiftStrength ?? 18);
    }
  );

  ipcMain.handle('tesela:extractPalette', (_event, project: SpriteProject) => {
    return extractPaletteFromProject(project);
  });

  ipcMain.handle('tesela:autosaveProject', (_event, project: SpriteProject) => {
    const autosavePath = store.createAutosaveSnapshot(project);
    return { path: autosavePath, timestamp: new Date().toISOString() };
  });

  ipcMain.handle('tesela:openDataFolder', async () => {
    await shell.openPath(store.dataDirectory);
    return { opened: true, path: store.dataDirectory };
  });

  ipcMain.handle('tesela:checkUpdates', async () => {
    return checkGitHubUpdate(APP_VERSION);
  });

  ipcMain.handle('tesela:installUpdate', async (_event, downloadUrl: string) => {
    const res = await downloadAndInstallUpdate(downloadUrl);
    if (res.started) {
      if(process.platform==='linux')app.releaseSingleInstanceLock();
      setTimeout(() => app.quit(), 600);
    }
    return res;
  });

  ipcMain.handle('tesela:openExternalUrl', async (_event, url: string) => {
    if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
      await shell.openExternal(url);
      return { opened: true };
    }
    return { opened: false };
  });
}

const gotSingleInstanceLock = isVerifyUi ? true : app.requestSingleInstanceLock();

if (!gotSingleInstanceLock) {
  app.quit();
} else {
  if (!isVerifyUi) {
    app.on('second-instance', () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        if (mainWindow.isMinimized()) mainWindow.restore();
        if (!mainWindow.isVisible()) mainWindow.show();
        mainWindow.focus();
      }
    });
  }

  app.whenReady().then(() => {
    registerIpcHandlers();
    createMainWindow();

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) {
        createMainWindow();
      }
    });
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
