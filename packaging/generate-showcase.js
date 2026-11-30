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

  const store = new DataStore();
  const seededWs = store.seedLocalShowcaseWorks();
  seededWs.preferences.openHubOnStartup = true;
  seededWs.preferences.autosaveEnabled = true;
  seededWs.preferences.autosaveOnCloseOrSwitch = true;
  if (!seededWs.preferences.autosaveIntervalSec) {
    seededWs.preferences.autosaveIntervalSec = 15;
  }
  const finalWs = store.saveWorkspace(seededWs);
  const works = getAllSampleGalleryWorks();
  console.log(
    `[Tesela v0.2.1] Galeria local en PC sincronizada (${finalWs.recentProjects.length} trabajos en ${store.dataDirectory})`
  );

  const slugMap = {
    'proj-valkyrie-seraph': { slug: 'valkiria-serafin', scale: 3 },
    'proj-abyssal-leviathan': { slug: 'leviatan-abisal', scale: 3 },
    'proj-crimson-dragon': { slug: 'dragon-carmesi', scale: 3 },
    'proj-cyber-samurai': { slug: 'ciber-samurai', scale: 4 },
    'proj-jade-sanctuary': { slug: 'santuario-jade', scale: 3 },
    'proj-mecha-titan': { slug: 'mecha-titan', scale: 3 },
    'proj-astral-sorceress': { slug: 'hechicera-astral', scale: 4 },
    'proj-guardian-tesela': { slug: 'guardian-solar', scale: 5 }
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

  const valkyrie = works.find((w) => w.id === 'proj-valkyrie-seraph') || works[0];
  if (valkyrie) {
    const sheet = generateSpritesheet(valkyrie, {
      layout: 'horizontal',
      columns: 8,
      scale: 2,
      padding: 4,
      innerSpacing: 4,
      tagId: 'all',
      onlyVisibleLayers: true,
      includeJsonAtlas: false
    });
    fs.writeFileSync(path.join(showcaseDir, 'valkiria-spritesheet.png'), sheet.pngBuffer);
  }

  const dragon = works.find((w) => w.id === 'proj-crimson-dragon') || works[0];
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

  console.log(`[Tesela v0.2.1] Capturas de demostracion exportadas en: ${showcaseDir}`);
}

main();
