import assert from 'assert';
import fs from 'fs';
import os from 'os';
import path from 'path';
import {
  applyHsbAdjustment,
  applyPixelOutline,
  base64ToBuffer,
  bufferToBase64,
  celKey,
  compositeFrame,
  createBlankProject,
  createEmptyBuffer,
  createStarterAnimatedKnightProject,
  extractPaletteFromProject,
  filterPixelPerfectPoints,
  floodFillBuffer,
  generateShadingRamp,
  getPixel,
  hexToRgba,
  setPixel
} from '../backend/rasterEngine';
import {
  decodePaletteText,
  decodePng,
  encodeAnimatedGif,
  encodeGplPalette,
  encodePng,
  exportProjectAnimatedGif,
  exportProjectSinglePng,
  generateSpritesheet
} from '../backend/codecs';
import { DataStore } from '../backend/datastore';
import { getAllSampleGalleryWorks } from '../backend/sampleWorks';
import { compareSemver } from '../backend/updater';

function runTests(): void {
  console.log('Iniciando suite de pruebas automatizadas de Tesela v0.1.5...');

  // 1. Hue-Shifted Shading Ramp Generator
  const ramp = generateShadingRamp('#F05B4F', 7, 18);
  assert.strictEqual(ramp.length, 7, 'La rampa de sombreado debe generar 7 escalones.');
  assert.ok(ramp.every((c) => /^#[0-9A-F]{6}$/.test(c)), 'Cada color de la rampa debe ser HEX válido.');

  // 2. Pixel-Perfect L-corner stroke filter
  const noisyStroke = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 2, y: 1 }
  ];
  const filtered = filterPixelPerfectPoints(noisyStroke);
  assert.strictEqual(filtered.length, 3, 'El filtro Pixel-Perfect debe eliminar la esquina en L intermedia.');
  assert.deepStrictEqual(filtered[1], { x: 1, y: 1 });

  // 3. Flood Fill (single layer + multi-layer sampleBuffer) & 1px Pixel Outline FX
  const buf = createEmptyBuffer(8, 8);
  setPixel(buf, 8, 8, 3, 3, { r: 255, g: 0, b: 0, a: 255 });
  const outlined = applyPixelOutline(buf, 8, 8, '#00FF00', false);
  assert.strictEqual(getPixel(outlined, 8, 8, 3, 2).g, 255, 'Debe pintar contorno arriba');
  assert.strictEqual(getPixel(outlined, 8, 8, 3, 4).g, 255, 'Debe pintar contorno abajo');
  assert.strictEqual(getPixel(outlined, 8, 8, 2, 3).g, 255, 'Debe pintar contorno a la izquierda');
  assert.strictEqual(getPixel(outlined, 8, 8, 4, 3).g, 255, 'Debe pintar contorno a la derecha');
  assert.strictEqual(getPixel(outlined, 8, 8, 2, 2).a, 0, 'Sin esquinas diagonales cuando includeCorners=false');

  const filled = floodFillBuffer(buf, 8, 8, 0, 0, { r: 10, g: 20, b: 30, a: 255 }, 0, true);
  assert.strictEqual(getPixel(filled, 8, 8, 0, 0).r, 10);
  assert.strictEqual(getPixel(filled, 8, 8, 3, 3).r, 255, 'El píxel central rojo no debe sobrescribirse');

  // Test multi-layer sampled flood fill (boundary on reference buffer stops fill on empty active layer)
  const emptyActiveLayer = createEmptyBuffer(8, 8);
  const sampleBoundaryBuf = createEmptyBuffer(8, 8);
  for (let y = 0; y < 8; y++) {
    setPixel(sampleBoundaryBuf, 8, 8, 4, y, { r: 255, g: 255, b: 255, a: 255 });
  }
  const multiFilled = floodFillBuffer(
    emptyActiveLayer,
    8,
    8,
    1,
    1,
    { r: 240, g: 91, b: 79, a: 255 },
    0,
    true,
    sampleBoundaryBuf
  );
  assert.strictEqual(getPixel(multiFilled, 8, 8, 2, 2).r, 240, 'Debe rellenar a la izquierda de la línea límite');
  assert.strictEqual(getPixel(multiFilled, 8, 8, 6, 2).a, 0, 'No debe cruzar la línea límite de la capa muestreada');

  // 4. HSB adjustment
  const hsbAdjusted = applyHsbAdjustment(buf, 120, 0, 0);
  const shiftedPx = getPixel(hsbAdjusted, 8, 8, 3, 3);
  assert.ok(shiftedPx.g > 200 && shiftedPx.r < 50, 'Un giro de +120° desde rojo puro debe virar a verde');

  // 5. PNG Encoder & Decoder binary roundtrip
  const sampleBuf = createEmptyBuffer(16, 16);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      setPixel(sampleBuf, 16, 16, x, y, {
        r: (x * 15) & 0xff,
        g: (y * 15) & 0xff,
        b: ((x + y) * 8) & 0xff,
        a: (x + y) % 2 === 0 ? 255 : 0
      });
    }
  }
  const pngBinary = encodePng(sampleBuf, 16, 16);
  assert.strictEqual(pngBinary[0], 137);
  assert.strictEqual(pngBinary.toString('ascii', 1, 4), 'PNG');

  const decodedPng = decodePng(pngBinary);
  assert.strictEqual(decodedPng.width, 16);
  assert.strictEqual(decodedPng.height, 16);
  assert.ok(decodedPng.rgba.equals(sampleBuf), 'El decodificador PNG debe reconstruir exactamente los bytes RGBA originales');

  // 6. Animated GIF89a LZW Encoder
  const knightProj = createStarterAnimatedKnightProject();
  const gifBuf = exportProjectAnimatedGif(knightProj, {
    scale: 2,
    loop: true,
    tagId: 'all',
    onlyVisibleLayers: true
  });
  assert.strictEqual(gifBuf.toString('ascii', 0, 6), 'GIF89a', 'El archivo debe iniciar con firma GIF89a');
  assert.strictEqual(gifBuf[gifBuf.length - 1], 0x3b, 'El archivo GIF89a debe finalizar con el byte trailer 0x3B');
  assert.ok(gifBuf.length > 500, 'El GIF89a animado de 6 fotogramas debe contener bloques LZW válidos');

  // 7. Spritesheet + Game Engine JSON Atlas Generator
  const sheet = generateSpritesheet(knightProj, {
    layout: 'horizontal',
    columns: 6,
    scale: 2,
    padding: 2,
    innerSpacing: 1,
    tagId: 'all',
    onlyVisibleLayers: true,
    includeJsonAtlas: true
  });
  assert.strictEqual(sheet.sheetWidth, 2 * 2 + 6 * (32 * 2) + 5 * 1);
  assert.strictEqual(sheet.sheetHeight, 2 * 2 + 32 * 2);
  const atlasObj = JSON.parse(sheet.atlasJson);
  assert.strictEqual(Object.keys(atlasObj.frames).length, 6);
  assert.strictEqual(atlasObj.meta.frameTags.length, 3);
  assert.strictEqual(atlasObj.meta.slices.length, 1);

  // 8. GPL & HEX Palette Codecs
  const gplText = encodeGplPalette('Mi Paleta', ['#112233', '#AABBCC']);
  const parsedGpl = decodePaletteText(gplText);
  assert.strictEqual(parsedGpl.name, 'Mi Paleta');
  assert.deepStrictEqual(parsedGpl.colors, ['#112233', '#AABBCC']);

  // 9. Multi-layer compositing & Linked Cels
  const compFrame0 = compositeFrame(knightProj, 0);
  const compFrame1 = compositeFrame(knightProj, 1);
  assert.strictEqual(compFrame0.length, 32 * 32 * 4);
  assert.ok(!compFrame0.equals(compFrame1), 'Los fotogramas 1 y 2 de animación deben diferir en su composición');

  const extractedColors = extractPaletteFromProject(knightProj);
  assert.ok(extractedColors.length >= 8, 'Debe extraer los colores únicos usados en los cels del proyecto');

  // 10. Atomic DataStore, 6 Sample Works Seeding & PNG Import (v0.1.5)
  const sampleWorks = getAllSampleGalleryWorks();
  assert.strictEqual(sampleWorks.length, 6, 'Debe generar las 6 obras complejas de la colección inicial');
  assert.ok(sampleWorks.some((w) => w.width === 128 && w.height === 80), 'Debe incluir el escenario panorámico 128x80');
  assert.ok(sampleWorks.some((w) => w.width === 64 && w.height === 64), 'Debe incluir obras 64x64 de múltiples capas');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tesela-test-'));
  try {
    const store = new DataStore(tmpDir);
    const ws = store.loadWorkspace();
    assert.ok(ws.recentProjects.length >= 6, 'El DataStore debe inicializar las 6 obras en la galería local');
    assert.strictEqual(ws.preferences.openHubOnStartup, true, 'Debe abrir en el Centro de Trabajos al inicio');
    assert.strictEqual(ws.preferences.autosaveEnabled, true, 'El autoguardado debe estar activo por defecto');

    const blank = createBlankProject('Prueba Guardado', 24, 24);
    const firstKey = celKey(blank.layers[0].id, blank.frames[0].id);
    const raw24 = base64ToBuffer(blank.cels[firstKey].pixelsBase64, 24, 24);
    setPixel(raw24, 24, 24, 5, 5, hexToRgba('#38BDF8'));
    blank.cels[firstKey].pixelsBase64 = bufferToBase64(raw24);

    const savedFile = path.join(tmpDir, 'prueba.tesela');
    store.saveProjectToFile(blank, savedFile);
    assert.ok(fs.existsSync(savedFile));

    const reloaded = store.loadProjectFromFile(savedFile);
    assert.strictEqual(reloaded.width, 24);
    assert.strictEqual(reloaded.name, 'Prueba Guardado');

    const exportedPngPath = path.join(tmpDir, 'frame.png');
    const singlePng = exportProjectSinglePng(reloaded, {
      scale: 1,
      frameIndex: 0,
      onlyVisibleLayers: true
    });
    fs.writeFileSync(exportedPngPath, singlePng);

    const importedProj = store.importPngAsProject(exportedPngPath);
    assert.strictEqual(importedProj.width, 24);
    assert.strictEqual(importedProj.height, 24);

    // 11. Gallery, Favorites & v0.2.0 Profile Decorations + Visibility Config
    const galRes = store.saveProjectToGallery(blank, false);
    assert.ok(galRes.recentProjects.some((r) => r.id === blank.id));
    const toggledFavs = store.toggleFavoriteProject(blank.id);
    const favItem = toggledFavs.find((r) => r.id === blank.id);
    assert.strictEqual(favItem?.favorite, true, 'Debe marcar el proyecto con corazón de favorito');

    if (ws.profile) {
      ws.profile.avatarFrameEffect = 'golden-crown';
      ws.profile.bannerParticleEffect = 'stars';
      ws.profile.badges = ['pixel-architect', 'palette-alchemist'];
    }
    ws.preferences.uiBorderDecoration = 'gold-trim';
    ws.preferences.uiBackdropPattern = 'nebula';
    ws.preferences.editorVisibility = {
      showTopQuickActions: true,
      showSubtoolbar: true,
      showLayerQuickJump: true,
      showBrushControls: true,
      showInkAndDither: false,
      showSymmetryControls: true,
      showGridAndTiledControls: true,
      showPixelRulers: true,
      showCompositionGuides: true,
      showReferenceWindow: false,
      showBottomActionDock: true,
      showTelemetryPod: true,
      showSelectionPod: true,
      showNudgePod: true,
      showZoomPod: true
    };
    const savedWs = store.saveWorkspace(ws);
    assert.strictEqual(savedWs.profile?.avatarFrameEffect, 'golden-crown');
    assert.strictEqual(savedWs.profile?.bannerParticleEffect, 'stars');
    assert.strictEqual(savedWs.preferences.uiBorderDecoration, 'gold-trim');
    assert.strictEqual(savedWs.preferences.editorVisibility?.showPixelRulers, true);

    assert.ok(compareSemver('0.2.0.1', '0.2.0') > 0, 'Debe detectar 0.2.0.1 como versión superior a 0.2.0');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  console.log('✔ Todas las pruebas del motor de píxeles, códecs binarios y persistencia de Tesela v0.2.0.1 pasaron con éxito.');
}

runTests();
