import { spawn } from 'child_process';
import fs from 'fs';
import https from 'https';
import os from 'os';
import path from 'path';
import { UpdateStatus } from './types';

const GITHUB_OWNER = 'SebastianDeJesusHdz2';
const GITHUB_REPO = 'Tesela';

function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < 3; i++) {
    const diff = (pa[i] || 0) - (pb[i] || 0);
    if (diff !== 0) return diff;
  }
  return 0;
}

function fetchJson(url: string): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      {
        headers: {
          'User-Agent': 'Tesela-Desktop-Updater/0.1.0',
          Accept: 'application/vnd.github+json'
        },
        timeout: 6500
      },
      (res) => {
        if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
          fetchJson(res.headers.location).then(resolve).catch(reject);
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
            resolve(JSON.parse(body));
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
  try {
    const releaseUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}/releases/latest`;
    const release = await fetchJson(releaseUrl);
    const tagName = String(release.tag_name || currentVersion).replace(/^v/i, '');
    const assets = Array.isArray(release.assets) ? (release.assets as Array<Record<string, unknown>>) : [];

    const isWin = process.platform === 'win32';
    const matchingAsset = assets.find((a) => {
      const name = String(a.name || '').toLowerCase();
      return isWin ? name.endsWith('.exe') : name.endsWith('.appimage');
    });

    const available = compareSemver(tagName, currentVersion) > 0;
    return {
      checking: false,
      available,
      currentVersion,
      latestVersion: tagName,
      downloadUrl: matchingAsset ? String(matchingAsset.browser_download_url || '') : undefined,
      releaseUrl: String(release.html_url || `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases`),
      notes: String(release.body || 'Versión publicada en GitHub Releases.')
    };
  } catch {
    try {
      const pkgUrl = `https://raw.githubusercontent.com/${GITHUB_OWNER}/${GITHUB_REPO}/main/package.json`;
      const pkg = await fetchJson(pkgUrl);
      const remoteVer = String(pkg.version || currentVersion);
      const available = compareSemver(remoteVer, currentVersion) > 0;
      return {
        checking: false,
        available,
        currentVersion,
        latestVersion: remoteVer,
        releaseUrl: `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}`,
        notes: available
          ? `Nueva versión ${remoteVer} detectada en la rama main de GitHub.`
          : 'Ya cuentas con la versión más reciente de Tesela.'
      };
    } catch {
      return {
        checking: false,
        available: false,
        currentVersion,
        latestVersion: currentVersion,
        releaseUrl: `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}`,
        notes: 'Modo local activo (el repositorio remoto aún no tiene releases publicados).'
      };
    }
  }
}

export async function downloadAndInstallUpdate(downloadUrl: string): Promise<{ started: boolean; error?: string }> {
  if (!downloadUrl) {
    return { started: false, error: 'No hay un paquete instalador adjunto en el release.' };
  }
  const ext = process.platform === 'win32' ? '.exe' : '.AppImage';
  const targetFile = path.join(os.tmpdir(), `Tesela-Update-${Date.now()}${ext}`);

  await new Promise<void>((resolve, reject) => {
    const download = (url: string) => {
      https
        .get(url, { headers: { 'User-Agent': 'Tesela-Desktop-Updater/0.1.0' } }, (res) => {
          if (res.statusCode && res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
            download(res.headers.location);
            return;
          }
          if (res.statusCode !== 200) {
            reject(new Error(`Error de descarga HTTP ${res.statusCode}`));
            return;
          }
          const out = fs.createWriteStream(targetFile);
          res.pipe(out);
          out.on('finish', () => {
            out.close();
            resolve();
          });
        })
        .on('error', reject);
    };
    download(downloadUrl);
  });

  if (process.platform === 'win32') {
    const child = spawn(targetFile, [], { detached: true, stdio: 'ignore' });
    child.unref();
  } else {
    fs.chmodSync(targetFile, 0o755);
    const child = spawn(targetFile, [], { detached: true, stdio: 'ignore' });
    child.unref();
  }
  return { started: true };
}
