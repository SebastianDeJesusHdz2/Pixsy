const fs = require('fs');
const path = require('path');

const { getAllSampleGalleryWorks } = require('../dist-backend/backend/sampleWorks');
const {
  exportProjectAnimatedGif,
  exportProjectSinglePng,
  generateSpritesheet
} = require('../dist-backend/backend/codecs');
const { DataStore } = require('../dist-backend/backend/datastore');

function main() {
  const projectRoot = path.resolve(__dirname, '..');
  const showcaseDir = path.join(projectRoot, 'assets', 'showcase');
  fs.mkdirSync(showcaseDir, { recursive: true });

  // 1. Seed all 6 complex multi-layer works into the user's local PC gallery (%LOCALAPPDATA%\Tesela)
  // These .tesela files live strictly in the user's local AppData and are NEVER tracked by git.
  const store = new DataStore();
  const ws = store.loadWorkspace();
  // Ensure openHubOnStartup and autosaveEnabled are active
  ws.preferences.openHubOnStartup = true;
  ws.preferences.autosaveEnabled = true;
  ws.preferences.autosaveOnCloseOrSwitch = true;
  if (!ws.preferences.autosaveIntervalSec) {
    ws.preferences.autosaveIntervalSec = 15;
  }
  const finalWs = store.saveWorkspace(ws);
  const works = getAllSampleGalleryWorks();
  console.log(
    `[Tesela v0.1.5] Galeria local en PC sincronizada (${finalWs.recentProjects.length} trabajos en ${store.dataDirectory})`
  );

  // 2. Export visual showcase captures (GIF89a & PNG) into assets/showcase/ for the GitHub README
  const slugMap = {
    'sample-crimson-dragon': { slug: 'dragon-carmesi', scale: 3 },
    'sample-cyber-samurai': { slug: 'ciber-samurai', scale: 4 },
    'sample-jade-sanctuary': { slug: 'santuario-jade', scale: 3 },
    'sample-mecha-titan': { slug: 'mecha-titan', scale: 3 },
    'sample-astral-sorceress': { slug: 'hechicera-astral', scale: 4 },
    'starter-knight-tesela': { slug: 'guardian-solar', scale: 5 }
  };

  for (const work of works) {
    const cfg = slugMap[work.id] || { slug: work.id, scale: 3 };
    const gifBuf = exportProjectAnimatedGif(work, {
      scale: cfg.scale,
      loop: true,
      onlyVisibleLayers: true,
      tagId: 'all'
    });
    const gifPath = path.join(showcaseDir, `${cfg.slug}.gif`);
    fs.writeFileSync(gifPath, gifBuf);

    const pngBuf = exportProjectSinglePng(work, {
      scale: cfg.scale,
      frameIndex: 0,
      onlyVisibleLayers: true
    });
    const pngPath = path.join(showcaseDir, `${cfg.slug}.png`);
    fs.writeFileSync(pngPath, pngBuf);
  }

  // Also export a full 6-frame horizontal Spritesheet showcase of the Crimson Dragon
  const dragon = works.find((w) => w.id === 'sample-crimson-dragon') || works[0];
  if (dragon) {
    const sheet = generateSpritesheet(dragon, {
      layout: 'horizontal',
      columns: 6,
      scale: 2,
      padding: 4,
      innerSpacing: 4,
      tagId: 'all',
      onlyVisibleLayers: true,
      includeJsonAtlas: false
    });
    fs.writeFileSync(path.join(showcaseDir, 'dragon-spritesheet.png'), sheet.pngBuffer);
  }

  console.log(`[Tesela v0.1.5] Capturas de demostracion exportadas en: ${showcaseDir}`);
}

main();
