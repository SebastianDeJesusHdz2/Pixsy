import {createHash} from 'node:crypto';
import { spawn } from 'child_process';
import fs from 'fs';
import https from 'https';
import os from 'os';
import { pipeline } from 'stream/promises';
import path from 'path';
import { UpdateStatus } from './types';

const GITHUB_OWNER = 'SebastianDeJesusHdz2';
const GITHUB_REPO = 'Pixsy';

export function compareSemver(a: string, b: string): number {
  // The December releases 0.3.11 and 0.3.11.1 preceded 0.3.2.
  const releaseOrder = (version: string) => version.replace(/^v?0\.3\.11(\.1)?$/i, (_, hotfix) => hotfix ? '0.3.1.2' : '0.3.1.1');
  const pa = releaseOrder(a).replace(/^v/i, '').split(/[.-]/).map((n) => parseInt(n, 10) || 0);
  const pb = releaseOrder(b).replace(/^v/i, '').split(/[.-]/).map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length, 4);
  for (let i = 0; i < len; i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function fetchJson<T = Record<string, unknown>>(url: string): Promise<T> {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        headers: {
          'User-Agent': 'Tesela-Desktop-Updater/0.3.0',
          Accept: 'application/vnd.github+json'
        },
        timeout: 7000
      },
      (res) => {
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          fetchJson<T>(res.headers.location).then(resolve).catch(reject);
          return;
        }
        if (res.statusCode !== 200) {
          reject(new Error(`HTTP ${res.statusCode}`));
          return;
        }
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          try {
            resolve(JSON.parse(body) as T);
          } catch (err) {
            reject(err);
          }
        });
      }
    );
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Tiempo de espera agotado al consultar GitHub.'));
    });
  });
}

export async function checkGitHubUpdate(currentVersion: string): Promise<UpdateStatus> {
  const isWin = process.platform === 'win32';
  let latestReleaseVer = currentVersion;
  let downloadUrl: string | undefined;
  let releaseUrl = `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases`;
  let notes = '';

  try {
    const release = await fetchJson<Record<string, unknown>>(
      `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`
    );
    const tagName = String(release.tag_name || currentVersion).replace(/^v/i, '');
    const assets = Array.isArray(release.assets)
      ? (release.assets as Array<Record<string, unknown>>)
      : [];

    const matchingAsset = assets.find((a) => {
      const name = String(a.name || '').toLowerCase();
      return isWin
        ? name.endsWith('.exe') && !name.includes('uninstaller')
        : name.endsWith('.appimage');
    });

    latestReleaseVer = tagName;
    if (matchingAsset && matchingAsset.browser_download_url) {
      downloadUrl = String(matchingAsset.browser_download_url);
    }
    if (release.html_url) {
      releaseUrl = String(release.html_url);
    }
    notes = String(release.body || `Versión v${tagName} disponible en GitHub Releases.`);
  } catch {
    return { checking: false, available: false, currentVersion, latestVersion: currentVersion,
      error: 'No se pudo consultar GitHub Releases.' };
  }

  const available = compareSemver(latestReleaseVer, currentVersion) > 0;
  if (!notes) {
    notes = available
      ? `Nueva versión v${latestReleaseVer} lista para descargar e instalar.`
      : `Estás ejecutando la versión más reciente (v${currentVersion}).`;
  }

  return {
    checking: false,
    available,
    currentVersion,
    latestVersion: latestReleaseVer,
    downloadUrl:
      downloadUrl ||
      (available
        ? `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/tag/v${latestReleaseVer}`
        : undefined),
    releaseUrl,
    notes
  };
}

type InstallResult = { started: boolean; error?: string };
let pendingInstall: Promise<InstallResult> | undefined;

export function downloadAndInstallUpdate(downloadUrl: string): Promise<InstallResult> {
  if (!pendingInstall) {
    pendingInstall = installRelease(downloadUrl)
      .catch((error: Error) => ({ started: false, error: error.message }))
      .then(result => {
        if (!result.started) pendingInstall = undefined;
        return result;
      });
  }
  return pendingInstall;
}

async function installRelease(
  downloadUrl: string
): Promise<{ started: boolean; error?: string }> {
  if (!downloadUrl) {
    return { started: false, error: 'No se especificó una URL de descarga para la actualización.' };
  }

  const isWin = process.platform === 'win32';
  let digest='';
  {

    try {
      const release = await fetchJson<Record<string, unknown>>(
        `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`
      );
      const assets = Array.isArray(release.assets)
        ? (release.assets as Array<Record<string, unknown>>)
        : [];
      const found = assets.find((a) => {
        const name = String(a.name || '').toLowerCase();
        return isWin ? name.endsWith('.exe') : name.endsWith('.appimage');
      });
      if (found && found.browser_download_url) {
        downloadUrl = String(found.browser_download_url);
        digest=String(found.digest||'')
        if(!/^sha256:[a-f0-9]{64}$/.test(digest))throw new Error('Falta la suma de verificación.')
      } else {
        return {
          started: false,
          error:
            'La nueva versión fue detectada en el repositorio; los paquetes binarios aún se están compilando en GitHub Releases.'
        };
      }
    } catch {
      return {
        started: false,
        error: 'No se pudo localizar el instalador binario en GitHub Releases.'
      };
    }
  }

  const ext = isWin ? '.exe' : '.AppImage';
  const targetFile = path.join(os.tmpdir(), `Tesela-Update-${Date.now()}${ext}`);

  try {
    await new Promise<void>((resolve, reject) => {
      const download = (url: string, redirects = 0) => {
        const req = https.get(url, { headers: { 'User-Agent': 'Pixsy-Updater' } }, res => {
          if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
            res.resume();
            if (redirects === 8) return reject(new Error('Demasiadas redirecciones.'));
            download(new URL(res.headers.location, url).href, redirects + 1);
            return;
          }
          if (res.statusCode !== 200) {
            res.resume();
            reject(new Error(`Error de descarga HTTP ${res.statusCode}`));
            return;
          }
          pipeline(res, fs.createWriteStream(targetFile)).then(resolve, reject);
        });
        req.setTimeout(30000, () => req.destroy(new Error('La descarga dejó de responder.')));
        req.on('error', reject);
      };
      download(downloadUrl);
    });
    const hash=createHash('sha256')
    for await(const chunk of fs.createReadStream(targetFile))hash.update(chunk)
    if('sha256:'+hash.digest('hex')!==digest)throw new Error('La descarga no coincide con la versión publicada.')
  } catch (error) {
    await fs.promises.rm(targetFile, { force: true });
    throw error;
  }

  if (isWin) {
    // NSIS owns the upgrade and restarts the installed app after the files are in place.
    const child = spawn(targetFile, ['/S', '--updated', '--force-run'], {
      detached: true, stdio: 'ignore', windowsHide: true
    });
    await new Promise<void>((resolve, reject) => {
      child.once('error', reject);
      child.once('spawn', resolve);
    });
    child.unref();
  } else {
    fs.chmodSync(targetFile, 0o755);
    const installDir = path.join(os.homedir(), '.local', 'share', 'Tesela');
    fs.mkdirSync(installDir, { recursive: true });
    const current = process.env.APPIMAGE;
    const installed = current && path.isAbsolute(current) && /[.]AppImage$/i.test(current)
      ? current : path.join(installDir,'Tesela.AppImage');
    const tmp = installed+'.new-'+process.pid;
    try {
      fs.copyFileSync(targetFile,tmp,fs.constants.COPYFILE_EXCL);
      fs.chmodSync(tmp,0o755);
      fs.renameSync(tmp,installed);
    } finally { fs.rmSync(tmp,{force:true}); }
    const child=spawn(installed, ['--class=Pixsy'], { detached:true,stdio:'ignore' });
    await new Promise<void>((resolve,reject)=>{child.once('error',reject);child.once('spawn',resolve)});
    child.unref();
  }
  return { started: true };
}
