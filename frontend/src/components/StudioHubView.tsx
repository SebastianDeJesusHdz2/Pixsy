import React, { useMemo, useState } from 'react';
import { api } from '../api';
import {
  ArtistProfile,
  HubVisibleSections,
  PalettePreset,
  RecentProjectItem,
  SavedUserTheme,
  SpriteProject,
  StudioThemeId,
  UpdateStatus,
  WorkspacePreferences
} from '../types';
import { PIXEL_AVATAR_PRESETS, PixelAvatarBadge } from './ArtistProfileModal';
import { ActionSvg } from './Icons';
import { ImageCropperModal } from './ImageCropperModal';

export interface CanvasSizePreset {
  category: 'micro' | 'sprite' | 'tile' | 'pixelart';
  label: string;
  subtitle: string;
  w: number;
  h: number;
}

export const ALL_CANVAS_SIZE_PRESETS: CanvasSizePreset[] = [
  // Micro & Iconos
  { category: 'micro', label: '8×8', subtitle: 'Micro-Sprite / Fuente', w: 8, h: 8 },
  { category: 'micro', label: '12×12', subtitle: 'Cursor / Runa Mini', w: 12, h: 12 },
  { category: 'micro', label: '16×16', subtitle: 'Icono / Objeto Clásico', w: 16, h: 16 },
  { category: 'micro', label: '24×24', subtitle: 'Ítem RPG Detallado', w: 24, h: 24 },
  // Sprites de Personajes
  { category: 'sprite', label: '32×32', subtitle: 'Personaje Estándar', w: 32, h: 32 },
  { category: 'sprite', label: '32×48', subtitle: 'Personaje Alto RPG', w: 32, h: 48 },
  { category: 'sprite', label: '48×48', subtitle: 'Héroe / Acción 2D', w: 48, h: 48 },
  { category: 'sprite', label: '64×64', subtitle: 'Jefe / Mecha / Dragón', w: 64, h: 64 },
  { category: 'sprite', label: '80×80', subtitle: 'Retrato / Criatura Mayor', w: 80, h: 80 },
  { category: 'sprite', label: '96×96', subtitle: 'Coloso / Jefe Final', w: 96, h: 96 },
  // Tilesets & Isométrico
  { category: 'tile', label: '16×16 Tile', subtitle: 'Mosaico Base 2D', w: 16, h: 16 },
  { category: 'tile', label: '32×32 Tile', subtitle: 'Mosaico Detallado', w: 32, h: 32 },
  { category: 'tile', label: '64×32 Iso', subtitle: 'Loseta Isométrica 2:1', w: 64, h: 32 },
  { category: 'tile', label: '128×128 Atlas', subtitle: 'Atlas de Tiles 8×8', w: 128, h: 128 },
  // Ilustración Pixel Art & Escenas Completas
  { category: 'pixelart', label: '128×80', subtitle: 'Escena Panorámica', w: 128, h: 80 },
  { category: 'pixelart', label: '160×144', subtitle: 'Consola Portátil Clásica', w: 160, h: 144 },
  { category: 'pixelart', label: '240×160', subtitle: 'Consola Panorámica 3:2', w: 240, h: 160 },
  { category: 'pixelart', label: '256×144', subtitle: 'Ilustración 16:9 Pixel', w: 256, h: 144 },
  { category: 'pixelart', label: '256×224', subtitle: 'Escena Retro 16-Bit 4:3', w: 256, h: 224 },
  { category: 'pixelart', label: '320×180', subtitle: 'Escena HD-Pixel 16:9', w: 320, h: 180 },
  { category: 'pixelart', label: '256×256', subtitle: 'Lienzo Cuadrado Grande', w: 256, h: 256 },
  { category: 'pixelart', label: '512×512', subtitle: 'Mural Pixel Art Completo', w: 512, h: 512 }
];

const STUDIO_THEME_CARDS: Array<{
  id: StudioThemeId;
  name: string;
  desc: string;
  bg: string;
  panel: string;
  accent: string;
}> = [
  { id: 'obsidian', name: 'Obsidiana Studio', desc: 'Oscuro cálido profesional', bg: '#0E1017', panel: '#181C26', accent: '#F59E0B' },
  { id: 'graphite', name: 'Grafito Técnico', desc: 'Gris neutro equilibrado', bg: '#16171A', panel: '#212328', accent: '#38BDF8' },
  { id: 'midnight', name: 'Medianoche Cobalto', desc: 'Azul profundo nocturno', bg: '#090D18', panel: '#101729', accent: '#38BDF8' },
  { id: 'jade-forest', name: 'Bosque Jade', desc: 'Esmeralda orgánico', bg: '#071310', panel: '#0D211B', accent: '#10B981' },
  { id: 'nebula-violet', name: 'Nebulosa Violeta', desc: 'Synthwave indie', bg: '#110A1C', panel: '#1C112E', accent: '#A855F7' },
  { id: 'crimson-moon', name: 'Luna Carmesí', desc: 'Rojo gótico rubí', bg: '#11080C', panel: '#25131C', accent: '#F43F5E' },
  { id: 'abyssal-ocean', name: 'Océano Abisal', desc: 'Turquesa marino', bg: '#061017', panel: '#102432', accent: '#06B6D4' },
  { id: 'espresso-warm', name: 'Espresso Cálido', desc: 'Sepia y café tostado', bg: '#14100D', panel: '#2A211B', accent: '#F59E0B' },
  { id: 'daylight-ivory', name: 'Marfil Claro', desc: 'Modo día luminoso', bg: '#EAE6DF', panel: '#F7F4EF', accent: '#D97706' },
  { id: 'amber-crt', name: 'Ámbar Retro CRT', desc: 'Monitor fósforo clásico', bg: '#120E06', panel: '#1E170A', accent: '#FFB000' }
];

const ACCENT_SWATCHES = [
  '#F59E0B',
  '#38BDF8',
  '#10B981',
  '#F43F5E',
  '#A855F7',
  '#EC4899',
  '#EAB308',
  '#84CC16',
  '#06B6D4',
  '#F97316'
];

export interface StudioHubViewProps {
  profile: ArtistProfile;
  recentProjects: RecentProjectItem[];
  palettes: PalettePreset[];
  preferences: WorkspacePreferences;
  activeProject: SpriteProject;
  currentSpriteDataUrl?: string;
  version: string;
  liveUpdateInfo?: UpdateStatus | null;
  onUpdateProfile: (next: ArtistProfile) => void;
  onUpdatePreferences: (next: WorkspacePreferences) => void;
  onOpenWork: (filePath: string) => void;
  onResumeActiveProject: () => void;
  onCreateQuickProject: (params: {
    name: string;
    width: number;
    height: number;
    paletteId: string;
    backgroundColor: string;
    template: 'blank' | 'guardian';
  }) => void;
  onOpenNewProjectModal: () => void;
  onOpenFileFromDisk: () => void;
  onImportPngFromDisk: () => void;
  onToggleFavorite: (idOrPath: string) => void;
  onDeleteWork: (idOrPath: string) => void;
  onOpenPreferencesModal: () => void;
  onOpenGuideModal: () => void;
  onTriggerSelfUpdate?: () => void;
}

export const StudioHubView: React.FC<StudioHubViewProps> = ({
  profile,
  recentProjects,
  palettes,
  preferences,
  activeProject,
  currentSpriteDataUrl,
  version,
  liveUpdateInfo,
  onUpdateProfile,
  onUpdatePreferences,
  onOpenWork,
  onResumeActiveProject,
  onCreateQuickProject,
  onOpenFileFromDisk,
  onImportPngFromDisk,
  onToggleFavorite,
  onDeleteWork,
  onOpenPreferencesModal,
  onOpenGuideModal,
  onTriggerSelfUpdate
}) => {
  const [hubTab, setHubTab] = useState<
    'gallery' | 'create' | 'artist' | 'customize' | 'updates'
  >('gallery');

  const [galleryFilter, setGalleryFilter] = useState<'all' | 'favorites' | 'animated' | 'scenes'>('all');
  const [sortBy, setSortBy] = useState<'favorites' | 'recent' | 'name' | 'size'>('favorites');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [newTagInput, setNewTagInput] = useState<string>('');
  const [newThemeName, setNewThemeName] = useState<string>('Mi Tema Personal');

  // Interactive Image Cropper modal state ('avatar' or 'banner')
  const [cropperModal, setCropperModal] = useState<{
    mode: 'avatar' | 'banner';
    sourceDataUrl: string;
  } | null>(null);

  // New Project Studio state
  const [sizeCategory, setSizeCategory] = useState<'all' | CanvasSizePreset['category']>('all');
  const [newName, setNewName] = useState<string>('Nuevo Proyecto Pixel Art');
  const [newWidth, setNewWidth] = useState<number>(48);
  const [newHeight, setNewHeight] = useState<number>(48);
  const [newPaletteId, setNewPaletteId] = useState<string>(palettes[0]?.id || 'tesela-32');
  const [newBgType, setNewBgType] = useState<'transparent' | 'solid'>('transparent');
  const [newBgColor, setNewBgColor] = useState<string>('#181C26');

  // Local update checker state inside the Updates tab
  const [localUpdateCheck, setLocalUpdateCheck] = useState<UpdateStatus | null>(null);
  const effectiveUpdate = localUpdateCheck || liveUpdateInfo;

  const visibleSections: HubVisibleSections = {
    showHeroBanner: true,
    showContinueCard: true,
    showStatsRow: true,
    showQuickFormatStrip: true,
    ...(preferences.hubVisibleSections || {})
  };

  const layoutStyle = preferences.hubLayoutStyle || 'sidebar';
  const cardSize = preferences.hubCardSize || 'medium';
  const borderRadiusMode = preferences.menuBorderRadius || 'soft';

  const favCount = useMemo(
    () => recentProjects.filter((r) => r.favorite).length,
    [recentProjects]
  );

  const totalFrames = useMemo(
    () => recentProjects.reduce((acc, r) => acc + (r.frameCount || 1), 0),
    [recentProjects]
  );

  const totalLayers = useMemo(
    () => recentProjects.reduce((acc, r) => acc + (r.layerCount || 1), 0),
    [recentProjects]
  );

  const filteredWorks = useMemo(() => {
    const list = recentProjects.filter((item) => {
      if (galleryFilter === 'favorites' && !item.favorite) return false;
      if (galleryFilter === 'animated' && (item.frameCount || 1) < 2) return false;
      if (galleryFilter === 'scenes' && item.width < 64 && item.height < 64) return false;
      if (
        searchQuery.trim() &&
        !item.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      if (sortBy === 'favorites') {
        if (Boolean(a.favorite) !== Boolean(b.favorite)) {
          return a.favorite ? -1 : 1;
        }
      }
      if (sortBy === 'name') {
        return a.name.localeCompare(b.name);
      }
      if (sortBy === 'size') {
        return b.width * b.height - a.width * a.height;
      }
      return (b.updatedAt || '').localeCompare(a.updatedAt || '');
    });
  }, [recentProjects, galleryFilter, searchQuery, sortBy]);

  const visibleSizePresets = useMemo(() => {
    if (sizeCategory === 'all') return ALL_CANVAS_SIZE_PRESETS;
    return ALL_CANVAS_SIZE_PRESETS.filter((p) => p.category === sizeCategory);
  }, [sizeCategory]);

  const selectedPaletteObj = useMemo(
    () => palettes.find((p) => p.id === newPaletteId) || palettes[0],
    [palettes, newPaletteId]
  );

  // Build Hero Banner background style (supports custom banner image with dimming OR procedural patterns)
  const heroBannerStyle = useMemo<React.CSSProperties>(() => {
    const c1 = profile.bannerColor || '#F59E0B';
    const c2 = profile.bannerSecondaryColor || '#38BDF8';
    const dim = (profile.bannerOverlayDim ?? 42) / 100;

    if (profile.bannerImageDataUrl) {
      return {
        borderColor: c1,
        backgroundImage: `linear-gradient(135deg, rgba(11, 13, 19, ${Math.min(
          0.92,
          dim + 0.16
        )}) 0%, rgba(11, 13, 19, ${dim}) 100%), url(${profile.bannerImageDataUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center'
      };
    }

    const pat = profile.bannerPattern || 'mosaic';
    let bgImage = `linear-gradient(135deg, ${c1}2A 0%, ${c2}22 100%)`;
    let bgSize: string | undefined;

    if (pat === 'mosaic') {
      bgImage = `radial-gradient(${c1}33 2px, transparent 2px), linear-gradient(135deg, ${c1}28 0%, ${c2}20 100%)`;
      bgSize = '18px 18px, 100% 100%';
    } else if (pat === 'grid') {
      bgImage = `linear-gradient(to right, ${c1}1F 1px, transparent 1px), linear-gradient(to bottom, ${c2}1F 1px, transparent 1px), linear-gradient(135deg, ${c1}25, ${c2}1A)`;
      bgSize = '22px 22px, 22px 22px, 100% 100%';
    } else if (pat === 'waves') {
      bgImage = `repeating-linear-gradient(-45deg, ${c1}18, ${c1}18 10px, ${c2}14 10px, ${c2}14 20px)`;
    }

    return {
      borderColor: c1,
      backgroundImage: bgImage,
      backgroundSize: bgSize
    };
  }, [profile]);

  const currentCustomColors = {
    enabled: Boolean(preferences.customThemeColors?.enabled),
    accent: preferences.customThemeColors?.accent || preferences.accentColor || '#F59E0B',
    accentSecondary: preferences.customThemeColors?.accentSecondary || '#38BDF8',
    bgDeep: preferences.customThemeColors?.bgDeep || '#0B0D13',
    bgPanel: preferences.customThemeColors?.bgPanel || '#131722',
    bgPanelAlt: preferences.customThemeColors?.bgPanelAlt || '#191E2B',
    bgCanvas: preferences.customThemeColors?.bgCanvas || '#0E1017',
    borderStrong: preferences.customThemeColors?.borderStrong || '#36405A',
    textMain: preferences.customThemeColors?.textMain || '#EDF2FF'
  };

  const openAvatarCropperFromPc = async () => {
    const res = await api.pickAvatarImageDialog();
    if (res.picked && res.dataUrl) {
      setCropperModal({
        mode: 'avatar',
        sourceDataUrl: res.dataUrl
      });
    }
  };

  const openBannerCropperFromPc = async () => {
    const res = await api.pickAvatarImageDialog();
    if (res.picked && res.dataUrl) {
      setCropperModal({
        mode: 'banner',
        sourceDataUrl: res.dataUrl
      });
    }
  };

  return (
    <div
      className={`studio-hub-v2 layout-${layoutStyle} radius-${borderRadiusMode} ${
        preferences.hubAmbientGlow !== false ? 'with-ambient-glow' : ''
      }`}
    >
      {/* MODERN STUDIO NAVIGATION MENU (SIDEBAR OR TOP DECK) */}
      <aside className="hub-nav-menu">
        <div className="hub-nav-profile-card">
          <div
            className="hub-nav-avatar-click"
            onClick={() => {
              if (profile.avatarSourceDataUrl || profile.avatarDataUrl) {
                setCropperModal({
                  mode: 'avatar',
                  sourceDataUrl:
                    profile.avatarSourceDataUrl || profile.avatarDataUrl || ''
                });
              } else {
                setHubTab('artist');
              }
            }}
            title="Haz clic para ajustar o recortar tu Imagen de Perfil"
          >
            <PixelAvatarBadge profile={profile} size={46} />
            <span className="nav-avatar-crop-badge">✂</span>
          </div>
          <div className="hub-nav-profile-meta">
            <strong>{profile.displayName || 'Artista Pixel'}</strong>
            <small>{profile.title || 'Estudio Creativo'}</small>
          </div>
        </div>

        <nav className="hub-nav-links">
          <button
            type="button"
            className={`hub-nav-btn ${hubTab === 'gallery' ? 'active' : ''}`}
            onClick={() => setHubTab('gallery')}
          >
            <span className="hub-nav-icon">🏠</span>
            <div className="hub-nav-text">
              <strong>Inicio y Mis Obras</strong>
              <small>{recentProjects.length} proyectos · {favCount} ♥</small>
            </div>
          </button>

          <button
            type="button"
            className={`hub-nav-btn ${hubTab === 'create' ? 'active' : ''}`}
            onClick={() => setHubTab('create')}
          >
            <span className="hub-nav-icon">✨</span>
            <div className="hub-nav-text">
              <strong>Crear Nuevo Lienzo</strong>
              <small>{ALL_CANVAS_SIZE_PRESETS.length} formatos Sprites y Pixel Art</small>
            </div>
          </button>

          <button
            type="button"
            className={`hub-nav-btn ${hubTab === 'artist' ? 'active' : ''}`}
            onClick={() => setHubTab('artist')}
          >
            <span className="hub-nav-icon">👤</span>
            <div className="hub-nav-text">
              <strong>Avatar, Banner y Perfil</strong>
              <small>Recortar imagen de perfil y portada</small>
            </div>
          </button>

          <button
            type="button"
            className={`hub-nav-btn ${hubTab === 'customize' ? 'active' : ''}`}
            onClick={() => setHubTab('customize')}
          >
            <span className="hub-nav-icon">🎨</span>
            <div className="hub-nav-text">
              <strong>Personalizar Menú y Temas</strong>
              <small>Diseño del menú, 10 temas y 8 canales</small>
            </div>
          </button>

          <button
            type="button"
            className={`hub-nav-btn ${hubTab === 'updates' ? 'active' : ''} ${
              effectiveUpdate?.available ? 'has-update-glow' : ''
            }`}
            onClick={() => setHubTab('updates')}
          >
            <span className="hub-nav-icon">⬆</span>
            <div className="hub-nav-text">
              <strong>
                {effectiveUpdate?.available
                  ? `¡Actualizar a v${effectiveUpdate.latestVersion}!`
                  : 'Actualizaciones y Sistema'}
              </strong>
              <small>Versión actual v{version} · GitHub Releases</small>
            </div>
          </button>
        </nav>

        <div className="hub-nav-footer">
          <button
            type="button"
            className="btn-primary hub-resume-main-btn"
            onClick={onResumeActiveProject}
            title={`Volver al editor con "${activeProject.name}"`}
          >
            🎨 Ir al Lienzo Activo ({activeProject.width}×{activeProject.height})
          </button>

          <div className="hub-nav-quick-io">
            <button type="button" className="btn-secondary" onClick={onOpenFileFromDisk}>
              <ActionSvg name="open" size={13} /> Abrir .tesela
            </button>
            <button type="button" className="btn-secondary" onClick={onImportPngFromDisk}>
              <ActionSvg name="importImg" size={13} /> Importar PNG
            </button>
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT AREA OF THE STUDIO HUB */}
      <div className="hub-content-stage">
        {/* ====================================================================
            TAB 1: HOME & WORKS GALLERY (INICIO Y MIS OBRAS)
            ==================================================================== */}
        {hubTab === 'gallery' && (
          <>
            {/* HERO BANNER WITH CUSTOM IMAGE & AVATAR CROP SHORTCUTS */}
            {visibleSections.showHeroBanner && (
              <section className="hub-hero-banner-v2" style={heroBannerStyle}>
                <div className="hub-hero-top-bar">
                  <span className="hub-greeting-pill">
                    ✨ {preferences.customGreeting || 'Bienvenido a tu Estudio Creativo de Pixel Art'}
                  </span>
                  <div className="hub-hero-customize-pills">
                    <button
                      type="button"
                      className="hero-glass-btn"
                      onClick={() => {
                        if (profile.avatarSourceDataUrl || profile.avatarDataUrl) {
                          setCropperModal({
                            mode: 'avatar',
                            sourceDataUrl:
                              profile.avatarSourceDataUrl || profile.avatarDataUrl || ''
                          });
                        } else {
                          openAvatarCropperFromPc();
                        }
                      }}
                      title="Subir o recortar qué parte de tu imagen se muestra como foto de perfil"
                    >
                      ✂ Recortar Foto de Perfil
                    </button>

                    <button
                      type="button"
                      className="hero-glass-btn"
                      onClick={openBannerCropperFromPc}
                      title="Poner una imagen personalizada en este banner y elegir su encuadre"
                    >
                      🖼 Poner Imagen de Banner
                    </button>

                    {(profile.bannerSourceDataUrl || profile.bannerImageDataUrl) && (
                      <button
                        type="button"
                        className="hero-glass-btn"
                        onClick={() =>
                          setCropperModal({
                            mode: 'banner',
                            sourceDataUrl:
                              profile.bannerSourceDataUrl || profile.bannerImageDataUrl || ''
                          })
                        }
                        title="Reajustar qué parte de la imagen del banner se muestra"
                      >
                        ✂ Encuadrar Banner
                      </button>
                    )}

                    <button
                      type="button"
                      className="hero-glass-btn"
                      onClick={() => setHubTab('customize')}
                      title="Personalizar el diseño del menú, tarjetas y colores"
                    >
                      ⚙ Personalizar Menú
                    </button>
                  </div>
                </div>

                <div className="hub-hero-main-row">
                  <div className="hub-hero-identity">
                    <div
                      className="hub-hero-avatar-box"
                      onClick={() => {
                        if (profile.avatarSourceDataUrl || profile.avatarDataUrl) {
                          setCropperModal({
                            mode: 'avatar',
                            sourceDataUrl:
                              profile.avatarSourceDataUrl || profile.avatarDataUrl || ''
                          });
                        } else {
                          openAvatarCropperFromPc();
                        }
                      }}
                      title="Clic para elegir o recortar qué sección de tu imagen mostrar como Avatar"
                    >
                      <PixelAvatarBadge profile={profile} size={86} />
                      <span className="hero-avatar-hover-pill">✂ Elegir Recorte</span>
                    </div>

                    <div className="hub-hero-info">
                      <div className="hub-artist-title-row">
                        <h1>{profile.displayName || 'Artista Pixel'}</h1>
                        <span
                          className="hub-artist-rank-badge"
                          style={{ backgroundColor: profile.bannerColor || 'var(--accent)' }}
                        >
                          {profile.title || 'Creador de Sprites & Animación 2D'}
                        </span>
                      </div>

                      {profile.motto && (
                        <p className="hub-motto-quote">&ldquo;{profile.motto}&rdquo;</p>
                      )}
                      <p className="hub-bio-line">{profile.bio}</p>

                      <div className="hub-meta-badges-row">
                        {profile.currentGoal && (
                          <span className="hub-goal-pill">
                            🎯 <strong>Meta actual:</strong> {profile.currentGoal}
                          </span>
                        )}
                        {(profile.specialtyTags || []).map((tag) => (
                          <span key={tag} className="hub-spec-tag">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* ACTIVE SESSION RESUME GLASS CARD */}
                  {visibleSections.showContinueCard && (
                    <div className="hub-continue-glass-card">
                      <div className="continue-thumb-wrap" onClick={onResumeActiveProject}>
                        {currentSpriteDataUrl ? (
                          <img src={currentSpriteDataUrl} alt={activeProject.name} />
                        ) : (
                          <span>❖</span>
                        )}
                      </div>
                      <div className="continue-meta">
                        <span className="continue-eyebrow">EN LIENZO ACTIVO</span>
                        <strong>{activeProject.name}</strong>
                        <small>
                          {activeProject.width}×{activeProject.height} px ·{' '}
                          {activeProject.frames.length} frames · {activeProject.layers.length} capas
                        </small>
                        <button
                          type="button"
                          className="btn-primary"
                          style={{ marginTop: '6px', width: '100%' }}
                          onClick={onResumeActiveProject}
                        >
                          🎨 Continuar Editando »
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* STATS & QUICK LAUNCH BAR */}
                {visibleSections.showStatsRow && (
                  <div className="hub-hero-stats-strip">
                    <div className="hero-stat-pill">
                      <span>🎨 Obras en Galería:</span>
                      <strong>{recentProjects.length}</strong>
                    </div>
                    <div className="hero-stat-pill fav">
                      <span>♥ Favoritos:</span>
                      <strong>{favCount}</strong>
                    </div>
                    <div className="hero-stat-pill">
                      <span>🎞 Fotogramas Totales:</span>
                      <strong>{totalFrames}</strong>
                    </div>
                    <div className="hero-stat-pill">
                      <span>🗂 Capas Creadas:</span>
                      <strong>{totalLayers}</strong>
                    </div>
                    <div className="hero-stat-pill">
                      <span>💾 Autoguardado:</span>
                      <strong>
                        {preferences.autosaveEnabled !== false
                          ? `Activo (${preferences.autosaveIntervalSec || 15}s)`
                          : 'Manual'}
                      </strong>
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* QUICK FORMAT LAUNCH STRIP */}
            {visibleSections.showQuickFormatStrip && (
              <div className="hub-quick-format-strip">
                <div className="quick-strip-title">
                  <span>⚡ Crear Lienzo Rápido:</span>
                </div>
                <div className="quick-strip-chips">
                  {[
                    { label: '16×16 Icono', w: 16, h: 16 },
                    { label: '32×32 Sprite', w: 32, h: 32 },
                    { label: '48×48 Héroe', w: 48, h: 48 },
                    { label: '64×64 Jefe/Dragón', w: 64, h: 64 },
                    { label: '64×32 Isométrico', w: 64, h: 32 },
                    { label: '128×80 Escena', w: 128, h: 80 },
                    { label: '256×144 Pixel 16:9', w: 256, h: 144 },
                    { label: '320×180 Escena HD', w: 320, h: 180 }
                  ].map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      className="quick-format-pill"
                      onClick={() =>
                        onCreateQuickProject({
                          name: `Lienzo ${preset.w}x${preset.h}`,
                          width: preset.w,
                          height: preset.h,
                          paletteId: palettes[0]?.id || 'tesela-32',
                          backgroundColor: 'transparent',
                          template: 'blank'
                        })
                      }
                    >
                      ＋ <strong>{preset.label}</strong>
                    </button>
                  ))}
                  <button
                    type="button"
                    className="quick-format-pill more-formats"
                    onClick={() => setHubTab('create')}
                  >
                    Ver los {ALL_CANVAS_SIZE_PRESETS.length} tamaños »
                  </button>
                </div>
              </div>
            )}

            {/* WORKS GALLERY CONTROLS & GRID */}
            <section className="hub-gallery-showcase-section">
              <div className="hub-gallery-toolbar-v2">
                <div className="segmented-group">
                  <button
                    type="button"
                    className={galleryFilter === 'all' ? 'active' : ''}
                    onClick={() => setGalleryFilter('all')}
                  >
                    Todos ({recentProjects.length})
                  </button>
                  <button
                    type="button"
                    className={galleryFilter === 'favorites' ? 'active' : ''}
                    onClick={() => setGalleryFilter('favorites')}
                  >
                    ♥ Favoritos ({favCount})
                  </button>
                  <button
                    type="button"
                    className={galleryFilter === 'animated' ? 'active' : ''}
                    onClick={() => setGalleryFilter('animated')}
                  >
                    🎬 Animados
                  </button>
                  <button
                    type="button"
                    className={galleryFilter === 'scenes' ? 'active' : ''}
                    onClick={() => setGalleryFilter('scenes')}
                  >
                    🖼 Escenas / Gran Formato
                  </button>
                </div>

                <input
                  type="text"
                  className="gallery-search-input"
                  placeholder="🔍 Buscar obra por nombre..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />

                <select
                  className="subtool-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  title="Ordenar galería"
                >
                  <option value="favorites">Ordenar: Favoritos Primero</option>
                  <option value="recent">Ordenar: Más Recientes</option>
                  <option value="name">Ordenar: Nombre (A–Z)</option>
                  <option value="size">Ordenar: Mayor Tamaño</option>
                </select>

                <div className="segmented-group" style={{ flexShrink: 0 }}>
                  <button
                    type="button"
                    className={cardSize === 'large' ? 'active' : ''}
                    onClick={() =>
                      onUpdatePreferences({ ...preferences, hubCardSize: 'large' })
                    }
                    title="Tarjetas Grandes (Vitrina)"
                  >
                    Vitrina
                  </button>
                  <button
                    type="button"
                    className={cardSize === 'medium' ? 'active' : ''}
                    onClick={() =>
                      onUpdatePreferences({ ...preferences, hubCardSize: 'medium' })
                    }
                    title="Tarjetas Medianas"
                  >
                    Medio
                  </button>
                  <button
                    type="button"
                    className={cardSize === 'compact' ? 'active' : ''}
                    onClick={() =>
                      onUpdatePreferences({ ...preferences, hubCardSize: 'compact' })
                    }
                    title="Tarjetas Compactas"
                  >
                    Compacto
                  </button>
                </div>
              </div>

              {filteredWorks.length === 0 ? (
                <div className="empty-gallery-box">
                  <p>
                    No se encontraron obras con este filtro. Pulsa{' '}
                    <strong>&ldquo;✨ Crear Nuevo Lienzo&rdquo;</strong> en el menú para empezar un nuevo proyecto.
                  </p>
                </div>
              ) : (
                <div className={`hub-works-grid-v2 cards-${cardSize}`}>
                  {filteredWorks.map((work) => (
                    <div
                      key={work.id + work.filePath}
                      className={`hub-work-card-v2 ${work.favorite ? 'is-fav' : ''}`}
                    >
                      <div
                        className="hub-work-thumb-box"
                        onClick={() => onOpenWork(work.filePath)}
                        title={`Haz clic para abrir "${work.name}" en el editor`}
                      >
                        {work.previewPngBase64 ? (
                          <img
                            src={`data:image/png;base64,${work.previewPngBase64}`}
                            alt={work.name}
                            className="hub-work-thumb-img"
                          />
                        ) : (
                          <span className="work-no-thumb">❖</span>
                        )}

                        <button
                          type="button"
                          className={`work-heart-btn ${work.favorite ? 'liked' : ''}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFavorite(work.id || work.filePath);
                          }}
                          title={work.favorite ? 'Quitar de Favoritos' : 'Añadir a Favoritos (♥)'}
                        >
                          {work.favorite ? '♥' : '♡'}
                        </button>

                        <span className="work-dim-badge">
                          {work.width}×{work.height} px
                        </span>

                        {(work.frameCount || 1) > 1 && (
                          <span className="hub-anim-pill">🎬 {work.frameCount} frames</span>
                        )}
                      </div>

                      <div className="hub-work-body">
                        <div className="hub-work-title-line">
                          <strong
                            onClick={() => onOpenWork(work.filePath)}
                            title={work.name}
                          >
                            {work.name}
                          </strong>
                        </div>
                        <small className="hub-work-submeta">
                          {work.layerCount || 1} {(work.layerCount || 1) === 1 ? 'capa' : 'capas'} ·{' '}
                          {work.frameCount || 1}{' '}
                          {(work.frameCount || 1) === 1 ? 'fotograma' : 'fotogramas'}
                        </small>

                        <div className="hub-work-actions">
                          <button
                            type="button"
                            className="btn-primary work-open-btn"
                            onClick={() => onOpenWork(work.filePath)}
                          >
                            Abrir Obra
                          </button>

                          {work.previewPngBase64 && (
                            <>
                              <button
                                type="button"
                                className="btn-mini"
                                onClick={() =>
                                  setCropperModal({
                                    mode: 'avatar',
                                    sourceDataUrl: `data:image/png;base64,${work.previewPngBase64}`
                                  })
                                }
                                title="Elegir qué parte de esta obra mostrar como tu Imagen de Perfil"
                              >
                                ✂ Avatar
                              </button>
                              <button
                                type="button"
                                className="btn-mini"
                                onClick={() =>
                                  setCropperModal({
                                    mode: 'banner',
                                    sourceDataUrl: `data:image/png;base64,${work.previewPngBase64}`
                                  })
                                }
                                title="Encuadrar esta obra como Imagen de Banner de tu Estudio"
                              >
                                🖼 Banner
                              </button>
                            </>
                          )}

                          <button
                            type="button"
                            className="btn-mini"
                            onClick={() => onDeleteWork(work.id || work.filePath)}
                            title="Quitar de la galería"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {/* ====================================================================
            TAB 2: CREATE NEW CANVAS STUDIO (CREAR NUEVO LIENZO)
            ==================================================================== */}
        {hubTab === 'create' && (
          <section className="hub-panel-card">
            <div className="hub-section-header">
              <div>
                <h2>✨ Estudio de Formatos: Crear Nuevo Sprite o Escena Pixel Art</h2>
                <small>
                  Elige entre {ALL_CANVAS_SIZE_PRESETS.length} formatos optimizados o define dimensiones personalizadas hasta 1024×1024 px.
                </small>
              </div>
              <button
                type="button"
                className="btn-primary"
                onClick={() =>
                  onCreateQuickProject({
                    name: newName.trim() || 'Nuevo Proyecto',
                    width: newWidth,
                    height: newHeight,
                    paletteId: newPaletteId,
                    backgroundColor: newBgType === 'transparent' ? 'transparent' : newBgColor,
                    template: 'blank'
                  })
                }
              >
                🚀 Crear y Abrir en el Editor ({newWidth}×{newHeight} px)
              </button>
            </div>

            <div className="hub-create-split">
              <div className="hub-create-left">
                <div className="hub-cat-pills" style={{ marginBottom: '10px' }}>
                  <button
                    type="button"
                    className={`hub-cat-pill ${sizeCategory === 'all' ? 'active' : ''}`}
                    onClick={() => setSizeCategory('all')}
                  >
                    Todos ({ALL_CANVAS_SIZE_PRESETS.length})
                  </button>
                  <button
                    type="button"
                    className={`hub-cat-pill ${sizeCategory === 'micro' ? 'active' : ''}`}
                    onClick={() => setSizeCategory('micro')}
                  >
                    Micro / Iconos
                  </button>
                  <button
                    type="button"
                    className={`hub-cat-pill ${sizeCategory === 'sprite' ? 'active' : ''}`}
                    onClick={() => setSizeCategory('sprite')}
                  >
                    Sprites Personajes
                  </button>
                  <button
                    type="button"
                    className={`hub-cat-pill ${sizeCategory === 'tile' ? 'active' : ''}`}
                    onClick={() => setSizeCategory('tile')}
                  >
                    Tiles & Isométrico
                  </button>
                  <button
                    type="button"
                    className={`hub-cat-pill ${sizeCategory === 'pixelart' ? 'active' : ''}`}
                    onClick={() => setSizeCategory('pixelart')}
                  >
                    Escenas & Pixel Art HD
                  </button>
                </div>

                <div className="hub-size-presets-grid-large">
                  {visibleSizePresets.map((p) => (
                    <button
                      key={`${p.label}-${p.w}x${p.h}`}
                      type="button"
                      className={`hub-size-chip ${
                        newWidth === p.w && newHeight === p.h ? 'active' : ''
                      }`}
                      onClick={() => {
                        setNewWidth(p.w);
                        setNewHeight(p.h);
                      }}
                    >
                      <strong>{p.label}</strong>
                      <small>{p.subtitle}</small>
                    </button>
                  ))}
                </div>
              </div>

              <div className="hub-create-right">
                <div className="aspect-ratio-preview-card">
                  <div
                    className="aspect-ratio-box"
                    style={{
                      width: `${Math.max(
                        38,
                        Math.min(180, Math.round((newWidth / Math.max(newWidth, newHeight)) * 165))
                      )}px`,
                      height: `${Math.max(
                        38,
                        Math.min(140, Math.round((newHeight / Math.max(newWidth, newHeight)) * 135))
                      )}px`
                    }}
                  >
                    <strong>
                      {newWidth} × {newHeight}
                    </strong>
                    <small>{(newWidth * newHeight).toLocaleString()} px</small>
                  </div>
                </div>

                <div className="form-row">
                  <label>Nombre del Proyecto</label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Ej. Heroe_Cyberpunk o Escenario_Bosque"
                  />
                </div>

                <div className="form-grid-2" style={{ alignItems: 'flex-end' }}>
                  <div className="form-row">
                    <label>Ancho (1–1024 px)</label>
                    <input
                      type="number"
                      min={1}
                      max={1024}
                      value={newWidth}
                      onChange={(e) =>
                        setNewWidth(Math.max(1, Math.min(1024, Number(e.target.value) || 1)))
                      }
                    />
                  </div>
                  <div className="form-row">
                    <label>Alto (1–1024 px)</label>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <input
                        type="number"
                        min={1}
                        max={1024}
                        value={newHeight}
                        style={{ flex: 1 }}
                        onChange={(e) =>
                          setNewHeight(Math.max(1, Math.min(1024, Number(e.target.value) || 1)))
                        }
                      />
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => {
                          setNewWidth(newHeight);
                          setNewHeight(newWidth);
                        }}
                        title="Intercambiar orientación Horizontal ↔ Vertical"
                      >
                        ⇄
                      </button>
                    </div>
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-row">
                    <label>Paleta de Colores Inicial</label>
                    <select
                      value={newPaletteId}
                      onChange={(e) => setNewPaletteId(e.target.value)}
                    >
                      {palettes.map((pal) => (
                        <option key={pal.id} value={pal.id}>
                          {pal.name} ({pal.colors.length} colores)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-row">
                    <label>Fondo del Lienzo</label>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <select
                        value={newBgType}
                        onChange={(e) => setNewBgType(e.target.value as 'transparent' | 'solid')}
                      >
                        <option value="transparent">Transparente (Ajedrez)</option>
                        <option value="solid">Color Sólido</option>
                      </select>
                      {newBgType === 'solid' && (
                        <input
                          type="color"
                          value={newBgColor}
                          onChange={(e) => setNewBgColor(e.target.value)}
                        />
                      )}
                    </div>
                  </div>
                </div>

                {selectedPaletteObj && (
                  <div className="hub-palette-preview-strip">
                    {selectedPaletteObj.colors.slice(0, 24).map((hex, i) => (
                      <span
                        key={`${hex}-${i}`}
                        style={{ backgroundColor: hex }}
                        title={hex}
                      />
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  className="btn-primary hub-create-launch-btn"
                  onClick={() =>
                    onCreateQuickProject({
                      name: newName.trim() || 'Nuevo Proyecto',
                      width: newWidth,
                      height: newHeight,
                      paletteId: newPaletteId,
                      backgroundColor: newBgType === 'transparent' ? 'transparent' : newBgColor,
                      template: 'blank'
                    })
                  }
                >
                  ✨ Crear Lienzo ({newWidth}×{newHeight} px)
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ====================================================================
            TAB 3: ARTIST PROFILE, AVATAR CROPPER & CUSTOM BANNER STUDIO
            ==================================================================== */}
        {hubTab === 'artist' && (
          <section className="hub-panel-card">
            <div className="hub-section-header">
              <div>
                <h2>👤 Mi Estudio de Artista: Imagen de Perfil con Recorte y Banner Personalizado</h2>
                <small>
                  Escoge qué parte exacta de tu imagen se muestra en tu perfil y personaliza el banner con la imagen que tú quieras.
                </small>
              </div>
              <button
                type="button"
                className="btn-primary"
                onClick={() => setHubTab('gallery')}
              >
                ✓ Ver Mi Portada en Inicio
              </button>
            </div>

            {/* LIVE PREVIEW OF THE BANNER & AVATAR */}
            <div className="hub-hero-banner-v2" style={{ ...heroBannerStyle, marginBottom: '14px' }}>
              <div className="hub-hero-main-row">
                <div className="hub-hero-identity">
                  <PixelAvatarBadge profile={profile} size={84} />
                  <div className="hub-hero-info">
                    <div className="hub-artist-title-row">
                      <h1>{profile.displayName || 'Artista Pixel'}</h1>
                      <span
                        className="hub-artist-rank-badge"
                        style={{ backgroundColor: profile.bannerColor || 'var(--accent)' }}
                      >
                        {profile.title || 'Creador de Sprites'}
                      </span>
                    </div>
                    {profile.motto && <p className="hub-motto-quote">&ldquo;{profile.motto}&rdquo;</p>}
                    <p className="hub-bio-line">{profile.bio}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="form-grid-2">
              {/* LEFT CARD: AVATAR & INTERACTIVE REGION CROPPER */}
              <div className="fx-section">
                <h4>1. Imagen de Perfil y Recorte de Región Visible</h4>
                <p style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: 0 }}>
                  Sube cualquier imagen o elige una obra tuya y usa el recortador interactivo para acercar y arrastrar exactamente la parte que quieres mostrar:
                </p>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={openAvatarCropperFromPc}
                  >
                    📁 Subir Imagen y Escoger Qué Parte Mostrar...
                  </button>

                  {(profile.avatarSourceDataUrl || profile.avatarDataUrl) && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() =>
                        setCropperModal({
                          mode: 'avatar',
                          sourceDataUrl:
                            profile.avatarSourceDataUrl || profile.avatarDataUrl || ''
                        })
                      }
                    >
                      ✂ Reajustar Recorte de mi Avatar Actual
                    </button>
                  )}

                  {currentSpriteDataUrl && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() =>
                        setCropperModal({
                          mode: 'avatar',
                          sourceDataUrl: currentSpriteDataUrl
                        })
                      }
                    >
                      ✨ Recortar Obra Activa ({activeProject.name})
                    </button>
                  )}
                </div>

                <div className="form-row">
                  <label>Forma del Marco de tu Imagen de Perfil</label>
                  <div className="segmented-group">
                    <button
                      type="button"
                      className={(profile.avatarShape || 'circle') === 'circle' ? 'active' : ''}
                      onClick={() => onUpdateProfile({ ...profile, avatarShape: 'circle' })}
                    >
                      ● Círculo
                    </button>
                    <button
                      type="button"
                      className={profile.avatarShape === 'rounded' ? 'active' : ''}
                      onClick={() => onUpdateProfile({ ...profile, avatarShape: 'rounded' })}
                    >
                      ▢ Cuadrado Suave
                    </button>
                    <button
                      type="button"
                      className={profile.avatarShape === 'diamond' ? 'active' : ''}
                      onClick={() => onUpdateProfile({ ...profile, avatarShape: 'diamond' })}
                    >
                      ❖ Diamante
                    </button>
                  </div>
                </div>

                <div className="form-row" style={{ marginTop: '10px' }}>
                  <label>O elige un Avatar Pixel Art Integrado:</label>
                  <div className="avatar-picker-row">
                    {PIXEL_AVATAR_PRESETS.map((av) => (
                      <button
                        key={av.id}
                        type="button"
                        className={`avatar-preset-btn ${
                          !profile.avatarDataUrl && profile.avatarPresetId === av.id
                            ? 'active'
                            : ''
                        }`}
                        onClick={() =>
                          onUpdateProfile({
                            ...profile,
                            avatarDataUrl: undefined,
                            avatarSourceDataUrl: undefined,
                            avatarPresetId: av.id
                          })
                        }
                      >
                        <PixelAvatarBadge
                          profile={{
                            ...profile,
                            avatarDataUrl: undefined,
                            avatarPresetId: av.id
                          }}
                          size={28}
                        />
                        <span>{av.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* RIGHT CARD: CUSTOM BANNER IMAGE & FRAMING */}
              <div className="fx-section">
                <h4>2. Imagen de Banner Personalizada para tu Estudio</h4>
                <p style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: 0 }}>
                  Coloca cualquier ilustración, paisaje pixel art o foto como banner de tu estudio y ajusta su encuadre panorámico:
                </p>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={openBannerCropperFromPc}
                  >
                    🖼 Elegir Imagen de Banner de mi PC y Encuadrar...
                  </button>

                  {(profile.bannerSourceDataUrl || profile.bannerImageDataUrl) && (
                    <>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() =>
                          setCropperModal({
                            mode: 'banner',
                            sourceDataUrl:
                              profile.bannerSourceDataUrl || profile.bannerImageDataUrl || ''
                          })
                        }
                      >
                        ✂ Ajustar Encuadre del Banner
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() =>
                          onUpdateProfile({
                            ...profile,
                            bannerImageDataUrl: undefined,
                            bannerSourceDataUrl: undefined
                          })
                        }
                      >
                        ✕ Quitar Imagen de Banner
                      </button>
                    </>
                  )}
                </div>

                <div className="form-row">
                  <label>
                    Contraste / Velo de Lectura sobre el Banner ({profile.bannerOverlayDim ?? 42}%)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={85}
                    value={profile.bannerOverlayDim ?? 42}
                    onChange={(e) =>
                      onUpdateProfile({
                        ...profile,
                        bannerOverlayDim: Number(e.target.value)
                      })
                    }
                  />
                </div>

                <div className="form-grid-2" style={{ marginTop: '8px' }}>
                  <div className="form-row">
                    <label>Colores de Insignia y Borde</label>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <input
                        type="color"
                        value={profile.bannerColor || '#F59E0B'}
                        onChange={(e) =>
                          onUpdateProfile({
                            ...profile,
                            bannerColor: e.target.value.toUpperCase()
                          })
                        }
                      />
                      <input
                        type="color"
                        value={profile.bannerSecondaryColor || '#38BDF8'}
                        onChange={(e) =>
                          onUpdateProfile({
                            ...profile,
                            bannerSecondaryColor: e.target.value.toUpperCase()
                          })
                        }
                      />
                    </div>
                  </div>

                  <div className="form-row">
                    <label>Patrón (cuando no hay imagen)</label>
                    <select
                      value={profile.bannerPattern || 'mosaic'}
                      onChange={(e) =>
                        onUpdateProfile({
                          ...profile,
                          bannerPattern: e.target.value as ArtistProfile['bannerPattern']
                        })
                      }
                    >
                      <option value="mosaic">Mosaico Pixelado</option>
                      <option value="grid">Retícula Técnica</option>
                      <option value="waves">Ondas Diagonales</option>
                      <option value="solid">Degradado Limpio</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* ARTIST IDENTITY TEXT FIELDS */}
            <div className="fx-section" style={{ marginTop: '12px' }}>
              <h4>3. Identidad Artística, Lema y Etiquetas de Estilo</h4>
              <div className="hub-editor-grid-3">
                <div className="form-row">
                  <label>Tu Nombre o Alias</label>
                  <input
                    type="text"
                    value={profile.displayName}
                    onChange={(e) =>
                      onUpdateProfile({ ...profile, displayName: e.target.value })
                    }
                  />
                </div>
                <div className="form-row">
                  <label>Título / Rango Creativo</label>
                  <input
                    type="text"
                    value={profile.title}
                    onChange={(e) => onUpdateProfile({ ...profile, title: e.target.value })}
                  />
                </div>
                <div className="form-row">
                  <label>Lema Creativo (Cita)</label>
                  <input
                    type="text"
                    value={profile.motto || ''}
                    onChange={(e) => onUpdateProfile({ ...profile, motto: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-grid-2" style={{ marginTop: '8px' }}>
                <div className="form-row">
                  <label>Biografía del Estudio</label>
                  <input
                    type="text"
                    value={profile.bio}
                    onChange={(e) => onUpdateProfile({ ...profile, bio: e.target.value })}
                  />
                </div>
                <div className="form-row">
                  <label>Meta o Proyecto Actual 🎯</label>
                  <input
                    type="text"
                    value={profile.currentGoal || ''}
                    onChange={(e) =>
                      onUpdateProfile({ ...profile, currentGoal: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="form-row" style={{ marginTop: '8px' }}>
                <label>Etiquetas de Especialidad</label>
                <div className="hub-tags-editor-wrap">
                  {(profile.specialtyTags || []).map((tag) => (
                    <span key={tag} className="hub-editable-tag">
                      #{tag}
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateProfile({
                            ...profile,
                            specialtyTags: (profile.specialtyTags || []).filter((t) => t !== tag)
                          })
                        }
                      >
                        ✕
                      </button>
                    </span>
                  ))}
                  <div className="hub-tag-add-inline">
                    <input
                      type="text"
                      value={newTagInput}
                      placeholder="Añadir etiqueta..."
                      onChange={(e) => setNewTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newTagInput.trim()) {
                          e.preventDefault();
                          const clean = newTagInput.trim();
                          if (!(profile.specialtyTags || []).includes(clean)) {
                            onUpdateProfile({
                              ...profile,
                              specialtyTags: [...(profile.specialtyTags || []), clean]
                            });
                          }
                          setNewTagInput('');
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="btn-mini"
                      onClick={() => {
                        const clean = newTagInput.trim();
                        if (!clean) return;
                        if (!(profile.specialtyTags || []).includes(clean)) {
                          onUpdateProfile({
                            ...profile,
                            specialtyTags: [...(profile.specialtyTags || []), clean]
                          });
                        }
                        setNewTagInput('');
                      }}
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ====================================================================
            TAB 4: CUSTOMIZE MENU LAYOUT, WIDGETS & STUDIO THEMES
            ==================================================================== */}
        {hubTab === 'customize' && (
          <section className="hub-panel-card">
            <div className="hub-section-header">
              <div>
                <h2>🎨 Personalización Total del Menú, Diseño y Colores del Estudio</h2>
                <small>
                  Adapta la disposición del menú de inicio, qué bloques quieres ver, la forma de los botones y los colores de toda la aplicación.
                </small>
              </div>
              <button
                type="button"
                className="btn-secondary"
                onClick={onOpenPreferencesModal}
              >
                ⚙ Abrir Opciones Avanzadas del Lienzo
              </button>
            </div>

            <div className="form-grid-2">
              {/* LEFT: MENU LAYOUT, DENSITY & VISIBLE WIDGETS */}
              <div className="fx-section">
                <h4>1. Disposición y Estilo del Menú de Inicio</h4>

                <div className="form-row">
                  <label>Disposición de Navegación del Menú</label>
                  <div className="segmented-group">
                    <button
                      type="button"
                      className={layoutStyle === 'sidebar' ? 'active' : ''}
                      onClick={() =>
                        onUpdatePreferences({ ...preferences, hubLayoutStyle: 'sidebar' })
                      }
                    >
                      Barra Lateral Moderna
                    </button>
                    <button
                      type="button"
                      className={layoutStyle === 'topdeck' ? 'active' : ''}
                      onClick={() =>
                        onUpdatePreferences({ ...preferences, hubLayoutStyle: 'topdeck' })
                      }
                    >
                      Cubierta Superior
                    </button>
                    <button
                      type="button"
                      className={layoutStyle === 'minimal' ? 'active' : ''}
                      onClick={() =>
                        onUpdatePreferences({ ...preferences, hubLayoutStyle: 'minimal' })
                      }
                    >
                      Minimalista
                    </button>
                  </div>
                </div>

                <div className="form-grid-2" style={{ marginTop: '8px' }}>
                  <div className="form-row">
                    <label>Tamaño de Tarjetas de Obras</label>
                    <select
                      value={cardSize}
                      onChange={(e) =>
                        onUpdatePreferences({
                          ...preferences,
                          hubCardSize: e.target.value as WorkspacePreferences['hubCardSize']
                        })
                      }
                    >
                      <option value="large">Vitrina Grande (Destacada)</option>
                      <option value="medium">Mediano Equilibrado</option>
                      <option value="compact">Compacto (Muchas Obras)</option>
                    </select>
                  </div>

                  <div className="form-row">
                    <label>Geometría de Bordes del Menú</label>
                    <select
                      value={borderRadiusMode}
                      onChange={(e) =>
                        onUpdatePreferences({
                          ...preferences,
                          menuBorderRadius: e.target.value as WorkspacePreferences['menuBorderRadius']
                        })
                      }
                    >
                      <option value="soft">Suave Redondeado (Moderno)</option>
                      <option value="studio">Estudio Técnico</option>
                      <option value="pixel">Pixel Retro (Esquinas Rectas)</option>
                    </select>
                  </div>
                </div>

                <div className="form-row" style={{ marginTop: '8px' }}>
                  <label>Saludo Personalizado en la Portada</label>
                  <input
                    type="text"
                    value={
                      preferences.customGreeting ??
                      'Bienvenido a tu Estudio Creativo de Pixel Art'
                    }
                    onChange={(e) =>
                      onUpdatePreferences({
                        ...preferences,
                        customGreeting: e.target.value
                      })
                    }
                  />
                </div>

                <h4 style={{ marginTop: '14px' }}>2. Secciones Visibles en el Menú de Inicio</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                  <label className="checkbox-line">
                    <input
                      type="checkbox"
                      checked={visibleSections.showHeroBanner}
                      onChange={(e) =>
                        onUpdatePreferences({
                          ...preferences,
                          hubVisibleSections: {
                            ...visibleSections,
                            showHeroBanner: e.target.checked
                          }
                        })
                      }
                    />
                    Mostrar Portada Hero con mi Banner e Imagen de Perfil
                  </label>

                  <label className="checkbox-line">
                    <input
                      type="checkbox"
                      checked={visibleSections.showContinueCard}
                      onChange={(e) =>
                        onUpdatePreferences({
                          ...preferences,
                          hubVisibleSections: {
                            ...visibleSections,
                            showContinueCard: e.target.checked
                          }
                        })
                      }
                    />
                    Mostrar tarjeta rápida &ldquo;Continuar Editando Lienzo Activo&rdquo;
                  </label>

                  <label className="checkbox-line">
                    <input
                      type="checkbox"
                      checked={visibleSections.showStatsRow}
                      onChange={(e) =>
                        onUpdatePreferences({
                          ...preferences,
                          hubVisibleSections: {
                            ...visibleSections,
                            showStatsRow: e.target.checked
                          }
                        })
                      }
                    />
                    Mostrar barra de estadísticas (Obras, Favoritos, Fotogramas y Autoguardado)
                  </label>

                  <label className="checkbox-line">
                    <input
                      type="checkbox"
                      checked={visibleSections.showQuickFormatStrip}
                      onChange={(e) =>
                        onUpdatePreferences({
                          ...preferences,
                          hubVisibleSections: {
                            ...visibleSections,
                            showQuickFormatStrip: e.target.checked
                          }
                        })
                      }
                    />
                    Mostrar tira de acceso rápido para crear lienzos en 1 clic
                  </label>

                  <label className="checkbox-line">
                    <input
                      type="checkbox"
                      checked={preferences.hubAmbientGlow !== false}
                      onChange={(e) =>
                        onUpdatePreferences({
                          ...preferences,
                          hubAmbientGlow: e.target.checked
                        })
                      }
                    />
                    Activar iluminación ambiental suave en el menú
                  </label>
                </div>
              </div>

              {/* RIGHT: 10 VISUAL THEME CARDS & 8-CHANNEL UI COLOR LAB */}
              <div className="fx-section">
                <h4>3. Temas Visuales del Estudio (10 Estilos)</h4>
                <div className="hub-theme-cards-grid">
                  {STUDIO_THEME_CARDS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`hub-theme-card ${preferences.theme === t.id ? 'active' : ''}`}
                      onClick={() =>
                        onUpdatePreferences({
                          ...preferences,
                          theme: t.id
                        })
                      }
                    >
                      <div className="theme-card-swatches">
                        <span style={{ backgroundColor: t.bg }} />
                        <span style={{ backgroundColor: t.panel }} />
                        <span style={{ backgroundColor: t.accent }} />
                      </div>
                      <div className="theme-card-meta">
                        <strong>{t.name}</strong>
                        <small>{t.desc}</small>
                      </div>
                    </button>
                  ))}
                </div>

                <div className="form-row" style={{ marginTop: '10px' }}>
                  <label>Color de Acento Principal</label>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', alignItems: 'center' }}>
                    {ACCENT_SWATCHES.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        className={`accent-swatch-btn ${
                          (preferences.accentColor || '#F59E0B').toUpperCase() === hex
                            ? 'active'
                            : ''
                        }`}
                        style={{ backgroundColor: hex }}
                        onClick={() =>
                          onUpdatePreferences({
                            ...preferences,
                            accentColor: hex,
                            customThemeColors: preferences.customThemeColors
                              ? { ...preferences.customThemeColors, accent: hex }
                              : undefined
                          })
                        }
                      />
                    ))}
                    <input
                      type="color"
                      value={preferences.accentColor || '#F59E0B'}
                      onChange={(e) =>
                        onUpdatePreferences({
                          ...preferences,
                          accentColor: e.target.value.toUpperCase()
                        })
                      }
                    />
                  </div>
                </div>

                <div className="form-row" style={{ marginTop: '10px' }}>
                  <label className="checkbox-line">
                    <input
                      type="checkbox"
                      checked={Boolean(preferences.customThemeColors?.enabled)}
                      onChange={(e) =>
                        onUpdatePreferences({
                          ...preferences,
                          customThemeColors: {
                            ...currentCustomColors,
                            enabled: e.target.checked
                          }
                        })
                      }
                    />
                    <strong>Personalizar los 8 Canales de Color del Menú e Interfaz</strong>
                  </label>

                  {preferences.customThemeColors?.enabled && (
                    <>
                      <div className="custom-ui-colors-grid eight-channels">
                        {(
                          [
                            ['bgDeep', 'Fondo Base'],
                            ['bgPanel', 'Paneles'],
                            ['bgPanelAlt', 'Cabeceras'],
                            ['bgCanvas', 'Lienzo'],
                            ['borderStrong', 'Bordes'],
                            ['accent', 'Acento 1°'],
                            ['accentSecondary', 'Acento 2°'],
                            ['textMain', 'Texto']
                          ] as const
                        ).map(([key, label]) => (
                          <div key={key}>
                            <small>{label}</small>
                            <input
                              type="color"
                              value={currentCustomColors[key]}
                              onChange={(e) =>
                                onUpdatePreferences({
                                  ...preferences,
                                  customThemeColors: {
                                    ...currentCustomColors,
                                    [key]: e.target.value
                                  }
                                })
                              }
                            />
                          </div>
                        ))}
                      </div>

                      <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
                        <input
                          type="text"
                          value={newThemeName}
                          onChange={(e) => setNewThemeName(e.target.value)}
                          placeholder="Nombre para guardar tu tema..."
                          style={{ flex: 1 }}
                        />
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => {
                            const entry: SavedUserTheme = {
                              id: `ut-${Date.now()}`,
                              name: newThemeName.trim() || 'Mi Tema',
                              colors: { ...currentCustomColors, enabled: true }
                            };
                            onUpdatePreferences({
                              ...preferences,
                              savedUserThemes: [...(preferences.savedUserThemes || []), entry]
                            });
                          }}
                        >
                          + Guardar en Mis Temas
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ====================================================================
            TAB 5: AUTO-UPDATER & SYSTEM CENTER (ACTUALIZACIONES Y SISTEMA)
            ==================================================================== */}
        {hubTab === 'updates' && (
          <section className="hub-panel-card">
            <div className="hub-section-header">
              <div>
                <h2>⬆ Centro de Auto-Actualización Conectado a GitHub Releases</h2>
                <small>
                  Tesela verifica y descarga automáticamente cada versión nueva publicada en el repositorio oficial para Windows y Linux.
                </small>
              </div>
              <button
                type="button"
                className="btn-primary"
                onClick={async () => {
                  setLocalUpdateCheck({
                    checking: true,
                    available: false,
                    currentVersion: version,
                    latestVersion: version
                  });
                  const res = await api.checkUpdates();
                  setLocalUpdateCheck(res);
                }}
              >
                🔄 Buscar Nueva Versión Ahora
              </button>
            </div>

            <div className="hub-update-status-card">
              <div className="update-versions-row">
                <div className="update-ver-box">
                  <small>VERSIÓN INSTALADA</small>
                  <strong>v{version}</strong>
                </div>
                <span className="update-arrow">➔</span>
                <div className="update-ver-box latest">
                  <small>ÚLTIMA VERSIÓN EN GITHUB</small>
                  <strong>v{effectiveUpdate?.latestVersion || version}</strong>
                </div>
              </div>

              {effectiveUpdate?.available ? (
                <div className="update-available-banner">
                  <div>
                    <h3>🎉 ¡Nueva versión v{effectiveUpdate.latestVersion} disponible para instalar!</h3>
                    <p>{effectiveUpdate.notes}</p>
                  </div>
                  <button
                    type="button"
                    className="btn-accent"
                    onClick={async () => {
                      if (onTriggerSelfUpdate) {
                        onTriggerSelfUpdate();
                      } else if (effectiveUpdate.downloadUrl) {
                        await api.installUpdate(effectiveUpdate.downloadUrl);
                      }
                    }}
                  >
                    ⬇ Descargar e Instalar v{effectiveUpdate.latestVersion} Automáticamente
                  </button>
                </div>
              ) : (
                <p style={{ color: 'var(--text-muted)', margin: 0 }}>
                  {effectiveUpdate?.notes ||
                    `Estás ejecutando Tesela v${version}. Pulsa "Buscar Nueva Versión Ahora" para consultar GitHub Releases.`}
                </p>
              )}
            </div>
          </section>
        )}
      </div>

      {/* INTERACTIVE IMAGE CROPPER MODAL FOR AVATAR OR BANNER */}
      {cropperModal && (
        <ImageCropperModal
          mode={cropperModal.mode}
          initialSourceDataUrl={cropperModal.sourceDataUrl}
          initialCrop={
            cropperModal.mode === 'avatar' ? profile.avatarCrop : profile.bannerCrop
          }
          initialAvatarShape={profile.avatarShape || 'circle'}
          initialBannerOverlayDim={profile.bannerOverlayDim ?? 42}
          recentProjects={recentProjects}
          onApply={(res) => {
            if (cropperModal.mode === 'avatar') {
              onUpdateProfile({
                ...profile,
                avatarDataUrl: res.croppedDataUrl,
                avatarSourceDataUrl: res.sourceDataUrl,
                avatarCrop: res.crop,
                avatarShape: res.avatarShape || profile.avatarShape || 'circle'
              });
            } else {
              onUpdateProfile({
                ...profile,
                bannerImageDataUrl: res.croppedDataUrl,
                bannerSourceDataUrl: res.sourceDataUrl,
                bannerCrop: res.crop,
                bannerOverlayDim: res.bannerOverlayDim ?? profile.bannerOverlayDim ?? 42
              });
            }
            setCropperModal(null);
          }}
          onClose={() => setCropperModal(null)}
        />
      )}
    </div>
  );
};
