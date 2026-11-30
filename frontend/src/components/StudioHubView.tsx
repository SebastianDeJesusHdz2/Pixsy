import React, { useMemo, useState } from 'react';
import { api } from '../api';
import {
  ArtistProfile,
  EditorVisibilityConfig,
  HubVisibleSections,
  PalettePreset,
  RecentProjectItem,
  SavedUserTheme,
  SpriteCollection,
  SpriteProject,
  StudioThemeId,
  UiBackdropPattern,
  UiBorderDecoration,
  UpdateStatus,
  WorkspacePreferences
} from '../types';
import {
  AVATAR_CORNER_ORNAMENTS,
  AVATAR_FRAME_EFFECTS,
  AVATAR_SHAPE_OPTIONS,
  BANNER_PARTICLE_EFFECTS,
  BannerAmbientParticles,
  COLLECTIBLE_PROFILE_BADGES,
  PIXEL_AVATAR_PRESETS,
  PixelAvatarBadge,
  STATUS_EMOJI_OPTIONS,
  computeArtistXpInfo,
  getEffectiveCollections,
  getWorkCollectionIds,
  toggleWorkInCollection
} from './ArtistProfileModal';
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
  { category: 'micro', label: '8×8', subtitle: 'Micro-Sprite / Fuente', w: 8, h: 8 },
  { category: 'micro', label: '12×12', subtitle: 'Cursor / Runa Mini', w: 12, h: 12 },
  { category: 'micro', label: '16×16', subtitle: 'Icono / Objeto Clásico', w: 16, h: 16 },
  { category: 'micro', label: '24×24', subtitle: 'Ítem RPG Detallado', w: 24, h: 24 },
  { category: 'sprite', label: '32×32', subtitle: 'Personaje Estándar', w: 32, h: 32 },
  { category: 'sprite', label: '32×48', subtitle: 'Personaje Alto RPG', w: 32, h: 48 },
  { category: 'sprite', label: '48×48', subtitle: 'Héroe / Acción 2D', w: 48, h: 48 },
  { category: 'sprite', label: '64×64', subtitle: 'Jefe / Mecha / Dragón', w: 64, h: 64 },
  { category: 'sprite', label: '80×80', subtitle: 'Retrato / Criatura Mayor', w: 80, h: 80 },
  { category: 'sprite', label: '96×96', subtitle: 'Coloso / Jefe Final', w: 96, h: 96 },
  { category: 'tile', label: '16×16 Tile', subtitle: 'Mosaico Base 2D', w: 16, h: 16 },
  { category: 'tile', label: '32×32 Tile', subtitle: 'Mosaico Detallado', w: 32, h: 32 },
  { category: 'tile', label: '64×32 Iso', subtitle: 'Loseta Isométrica 2:1', w: 64, h: 32 },
  { category: 'tile', label: '128×128 Atlas', subtitle: 'Atlas de Tiles 8×8', w: 128, h: 128 },
  { category: 'pixelart', label: '128×80', subtitle: 'Escena Panorámica', w: 128, h: 80 },
  { category: 'pixelart', label: '160×144', subtitle: 'Consola Portátil Clásica', w: 160, h: 144 },
  { category: 'pixelart', label: '240×160', subtitle: 'Consola Panorámica 3:2', w: 240, h: 160 },
  { category: 'pixelart', label: '256×144', subtitle: 'Ilustración 16:9 Pixel', w: 256, h: 144 },
  { category: 'pixelart', label: '256×224', subtitle: 'Escena Retro 16-Bit 4:3', w: 256, h: 224 },
  { category: 'pixelart', label: '320×180', subtitle: 'Escena HD-Pixel 16:9', w: 320, h: 180 },
  { category: 'pixelart', label: '256×256', subtitle: 'Lienzo Cuadrado Grande', w: 256, h: 256 },
  { category: 'pixelart', label: '512×512', subtitle: 'Mural Pixel Art Completo', w: 512, h: 512 }
];

export const DEFAULT_EDITOR_VISIBILITY: EditorVisibilityConfig = {
  showTopQuickActions: true,
  showSubtoolbar: true,
  showLayerQuickJump: true,
  showBrushControls: true,
  showInkAndDither: true,
  showSymmetryControls: false,
  showGridAndTiledControls: true,
  showPixelRulers: true,
  showCompositionGuides: false,
  showFloatingNavigator: false,
  showReferenceWindow: false,
  showBottomActionDock: true,
  showTelemetryPod: true,
  showSelectionPod: true,
  showNudgePod: false,
  showZoomPod: true
};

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
  onTriggerSelfUpdate
}) => {
  const [hubTab, setHubTab] = useState<'gallery' | 'create' | 'artist' | 'system'>('gallery');
  const [systemSubTab, setSystemSubTab] = useState<'visibility' | 'themes' | 'updates'>('visibility');

  const [galleryFilter, setGalleryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'favorites' | 'recent' | 'name' | 'size'>('favorites');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [newTagInput, setNewTagInput] = useState<string>('');
  const [newThemeName, setNewThemeName] = useState<string>('Mi Tema Personal');
  const [openCardMenuId, setOpenCardMenuId] = useState<string | null>(null);

  const [showNewCollectionForm, setShowNewCollectionForm] = useState<boolean>(false);
  const [newColName, setNewColName] = useState<string>('');
  const [newColIcon, setNewColIcon] = useState<string>('🗡');
  const [newColColor, setNewColColor] = useState<string>('#A855F7');

  const [cropperModal, setCropperModal] = useState<{
    mode: 'avatar' | 'banner';
    sourceDataUrl: string;
  } | null>(null);

  const [sizeCategory, setSizeCategory] = useState<'all' | CanvasSizePreset['category']>('all');
  const [newName, setNewName] = useState<string>('Nuevo Proyecto Pixel Art');
  const [newWidth, setNewWidth] = useState<number>(48);
  const [newHeight, setNewHeight] = useState<number>(48);
  const [newPaletteId, setNewPaletteId] = useState<string>(palettes[0]?.id || 'tesela-32');
  const [newBgType, setNewBgType] = useState<'transparent' | 'solid'>('transparent');
  const [newBgColor, setNewBgColor] = useState<string>('#181C26');

  const [localUpdateCheck, setLocalUpdateCheck] = useState<UpdateStatus | null>(null);
  const effectiveUpdate = localUpdateCheck || liveUpdateInfo;

  const visibleSections: HubVisibleSections = {
    showHeroBanner: true,
    showContinueCard: true,
    showStatsRow: true,
    showQuickFormatStrip: false,
    showFeaturedVitrina: true,
    showCollectionsBar: true,
    ...(preferences.hubVisibleSections || {})
  };

  const editorVis: EditorVisibilityConfig = {
    ...DEFAULT_EDITOR_VISIBILITY,
    ...(preferences.editorVisibility || {})
  };

  const updateEditorVis = (patch: Partial<EditorVisibilityConfig>) => {
    onUpdatePreferences({
      ...preferences,
      editorVisibility: {
        ...editorVis,
        ...patch
      }
    });
  };

  const updateHubVis = (patch: Partial<HubVisibleSections>) => {
    onUpdatePreferences({
      ...preferences,
      hubVisibleSections: {
        ...visibleSections,
        ...patch
      }
    });
  };

  const layoutStyle = preferences.hubLayoutStyle || 'sidebar';
  const cardSize = preferences.hubCardSize || 'medium';
  const borderRadiusMode = preferences.menuBorderRadius || 'soft';

  const collections = useMemo(() => getEffectiveCollections(profile), [profile]);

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

  const xpInfo = useMemo(() => computeArtistXpInfo(recentProjects), [recentProjects]);

  const featuredWorks = useMemo(() => {
    const ids = profile.featuredWorkIds || [];
    if (ids.length === 0) return [];
    return recentProjects.filter((w) => ids.includes(w.id));
  }, [recentProjects, profile.featuredWorkIds]);

  const toggleFeaturedWork = (workId: string) => {
    const cur = profile.featuredWorkIds || [];
    const next = cur.includes(workId)
      ? cur.filter((id) => id !== workId)
      : [...cur.slice(-2), workId];
    onUpdateProfile({
      ...profile,
      featuredWorkIds: next
    });
  };

  const handleCreateCollection = () => {
    if (!newColName.trim()) return;
    const created: SpriteCollection = {
      id: `col-${Date.now()}`,
      name: newColName.trim(),
      icon: newColIcon || '📁',
      color: newColColor || '#A855F7'
    };
    onUpdateProfile({
      ...profile,
      collections: [...collections, created]
    });
    setNewColName('');
    setShowNewCollectionForm(false);
    setGalleryFilter(created.id);
  };

  const handleDeleteCollection = (colId: string) => {
    const nextCols = collections.filter((c) => c.id !== colId);
    onUpdateProfile({
      ...profile,
      collections: nextCols
    });
    if (galleryFilter === colId) {
      setGalleryFilter('all');
    }
  };

  const toggleEquipBadge = (badgeId: string) => {
    const cur = profile.badges || ['pixel-master', 'animator-2d'];
    const next = cur.includes(badgeId)
      ? cur.filter((b) => b !== badgeId)
      : [...cur, badgeId];
    onUpdateProfile({
      ...profile,
      badges: next
    });
  };

  const equippedBadgesList = useMemo(() => {
    const ids = profile.badges || ['pixel-master', 'animator-2d', 'sprite-forger'];
    return COLLECTIBLE_PROFILE_BADGES.filter((b) => ids.includes(b.id));
  }, [profile.badges]);

  const filteredWorks = useMemo(() => {
    const list = recentProjects.filter((item) => {
      if (galleryFilter === 'favorites' && !item.favorite) return false;
      if (galleryFilter === 'animated' && (item.frameCount || 1) < 2) return false;
      if (galleryFilter === 'scenes' && item.width < 64 && item.height < 64) return false;
      if (
        galleryFilter !== 'all' &&
        galleryFilter !== 'favorites' &&
        galleryFilter !== 'animated' &&
        galleryFilter !== 'scenes'
      ) {
        const wCols = getWorkCollectionIds(profile, item);
        if (!wCols.includes(galleryFilter)) return false;
      }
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
  }, [recentProjects, galleryFilter, searchQuery, sortBy, profile]);

  const visibleSizePresets = useMemo(() => {
    if (sizeCategory === 'all') return ALL_CANVAS_SIZE_PRESETS;
    return ALL_CANVAS_SIZE_PRESETS.filter((p) => p.category === sizeCategory);
  }, [sizeCategory]);

  const selectedPaletteObj = useMemo(
    () => palettes.find((p) => p.id === newPaletteId) || palettes[0],
    [palettes, newPaletteId]
  );

  const hasCustomBannerImage = Boolean(
    profile.bannerSourceDataUrl || profile.bannerImageDataUrl
  );
  const activeBannerFitMode = profile.bannerFitMode || 'full';
  const bannerHeightPx = Math.max(240, Math.min(500, profile.bannerHeightPx || 375));

  const heroBannerStyle = useMemo<React.CSSProperties>(() => {
    const c1 = profile.bannerColor || '#F59E0B';
    const c2 = profile.bannerSecondaryColor || '#38BDF8';

    if (hasCustomBannerImage) {
      return {
        borderColor: c1,
        minHeight: `${bannerHeightPx}px`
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
      minHeight: `${bannerHeightPx}px`,
      backgroundImage: bgImage,
      backgroundSize: bgSize
    };
  }, [profile, hasCustomBannerImage, bannerHeightPx]);

  const renderBannerArtworkBackdrop = () => {
    if (!hasCustomBannerImage) return null;
    const rawOriginal = profile.bannerSourceDataUrl || profile.bannerImageDataUrl || '';
    const croppedOrRaw =
      activeBannerFitMode === 'full'
        ? rawOriginal
        : profile.bannerImageDataUrl || rawOriginal;
    const dim = (profile.bannerOverlayDim ?? 24) / 100;
    const topAlpha = Math.max(0.02, Number((dim * 0.2).toFixed(2)));
    const midAlpha = Math.max(0.12, Number((dim * 0.45).toFixed(2)));
    const botAlpha = Math.min(0.88, Number((dim + 0.3).toFixed(2)));

    return (
      <div className="hub-banner-artwork-backdrop">
        <div
          className="hub-banner-ambient-blur"
          style={{ backgroundImage: `url(${rawOriginal})` }}
        />
        <div
          className={`hub-banner-sharp-image ${
            activeBannerFitMode === 'full' ? 'fit-full' : 'fit-cover'
          }`}
          style={{ backgroundImage: `url(${croppedOrRaw})` }}
        />
        <div
          className="hub-banner-dim-overlay"
          style={{
            backgroundImage: `linear-gradient(180deg, rgba(8, 10, 16, ${topAlpha}) 0%, rgba(8, 10, 16, ${midAlpha}) 62%, rgba(8, 10, 16, ${botAlpha}) 100%)`
          }}
        />
      </div>
    );
  };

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
      onClick={() => setOpenCardMenuId(null)}
    >
      <aside className="hub-nav-menu">
        <div
          className="hub-nav-profile-card"
          onClick={() => setHubTab('artist')}
          style={{ cursor: 'pointer' }}
          title="Ir a Mi Perfil y Decoraciones"
        >
          <div className="hub-nav-avatar-click">
            <PixelAvatarBadge profile={profile} size={46} />
          </div>
          <div className="hub-nav-profile-meta">
            <strong>{profile.displayName || 'Artista Pixel'}</strong>
            <small>
              Nv. {xpInfo.level} · {profile.title || xpInfo.autoRank}
            </small>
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
              <strong>Inicio y Colecciones</strong>
              <small>
                {recentProjects.length} proyectos · {collections.length} colecciones
              </small>
            </div>
          </button>

          <button
            type="button"
            className={`hub-nav-btn ${hubTab === 'create' ? 'active' : ''}`}
            onClick={() => setHubTab('create')}
          >
            <span className="hub-nav-icon">✨</span>
            <div className="hub-nav-text">
              <strong>Nuevo Lienzo</strong>
              <small>{ALL_CANVAS_SIZE_PRESETS.length} formatos Sprites y Pixel Art</small>
            </div>
          </button>

          <button
            type="button"
            className={`hub-nav-btn ${hubTab === 'artist' ? 'active' : ''}`}
            onClick={() => setHubTab('artist')}
          >
            <span className="hub-nav-icon">👑</span>
            <div className="hub-nav-text">
              <strong>Perfil y Decoraciones</strong>
              <small>Marcos, banner vertical, adornos y medallas</small>
            </div>
          </button>

          <button
            type="button"
            className={`hub-nav-btn ${hubTab === 'system' ? 'active' : ''} ${
              effectiveUpdate?.available ? 'has-update-glow' : ''
            }`}
            onClick={() => setHubTab('system')}
          >
            <span className="hub-nav-icon">🎨</span>
            <div className="hub-nav-text">
              <strong>
                {effectiveUpdate?.available
                  ? `Interfaz y Update (v${effectiveUpdate.latestVersion})`
                  : 'Interfaz y Sistema'}
              </strong>
              <small>Qué Ver, 10 Temas y Actualizador v{version}</small>
            </div>
          </button>
        </nav>

        <div className="hub-nav-footer">
          <button
            type="button"
            className="btn-primary hub-resume-main-btn"
            onClick={onResumeActiveProject}
            title={`Abrir el editor con "${activeProject.name}"`}
          >
            🎨 Ir al Lienzo ({activeProject.width}×{activeProject.height})
          </button>

          <div className="hub-nav-quick-io">
            <button type="button" className="btn-secondary" onClick={onOpenFileFromDisk}>
              <ActionSvg name="open" size={13} /> Abrir
            </button>
            <button type="button" className="btn-secondary" onClick={onImportPngFromDisk}>
              <ActionSvg name="importImg" size={13} /> PNG
            </button>
          </div>
        </div>
      </aside>

      <div className="hub-content-stage">
        {hubTab === 'gallery' && (
          <>
            {visibleSections.showHeroBanner && (
              <section className="hub-hero-banner-v3" style={heroBannerStyle}>
                {renderBannerArtworkBackdrop()}
                <BannerAmbientParticles effect={profile.bannerParticleEffect} />

                <div className="hub-hero-top-bar" style={{ position: 'relative', zIndex: 3 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span className="hub-greeting-pill">
                      ✨ {preferences.customGreeting || 'Bienvenido a tu Estudio Creativo de Pixel Art'}
                    </span>
                    {profile.statusText && (
                      <span className="profile-status-pill">
                        {profile.statusEmoji || '🟢'} {profile.statusText}
                      </span>
                    )}
                  </div>

                  <div className="hub-hero-customize-pills">
                    {hasCustomBannerImage && (
                      <>
                        <button
                          type="button"
                          className="hero-glass-btn"
                          onClick={() =>
                            onUpdateProfile({
                              ...profile,
                              bannerFitMode: activeBannerFitMode === 'full' ? 'cover' : 'full'
                            })
                          }
                          title="Alternar entre ver tu imagen de banner 100% completa de arriba a abajo o en modo cubierta"
                        >
                          {activeBannerFitMode === 'full'
                            ? '🖼 Imagen Completa'
                            : '↔ Cubierta'}
                        </button>
                        <button
                          type="button"
                          className="hero-glass-btn"
                          onClick={() => {
                            const nextH =
                              bannerHeightPx < 340 ? 375 : bannerHeightPx < 420 ? 440 : 280;
                            onUpdateProfile({
                              ...profile,
                              bannerHeightPx: nextH
                            });
                          }}
                          title="Cambiar la altura vertical del banner (Compacto / Vertical Alto / Mural)"
                        >
                          ↕ Alto: {bannerHeightPx}px
                        </button>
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
                        >
                          ✂ Encuadrar
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      className="hero-glass-btn"
                      onClick={() => setHubTab('artist')}
                    >
                      👑 Decorar Perfil
                    </button>
                  </div>
                </div>

                <div className="hub-hero-bottom-scrim">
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
                      title="Clic para recortar o cambiar tu Imagen de Perfil"
                    >
                      <PixelAvatarBadge profile={profile} size={92} />
                      <span className="hero-avatar-hover-pill">✂ Encuadrar</span>
                    </div>

                    <div className="hub-hero-info">
                      <div className="hub-artist-title-row">
                        <h1 className="hero-shadow-title">
                          {profile.displayName || 'Artista Pixel'}
                        </h1>
                        <span
                          className="hub-artist-rank-badge"
                          style={{ backgroundColor: profile.bannerColor || 'var(--accent)' }}
                        >
                          {profile.title || xpInfo.autoRank}
                        </span>
                        <span className="artist-xp-level-pill">
                          ⭐ Nv. {xpInfo.level} · {xpInfo.totalXp} XP
                        </span>
                      </div>

                      {profile.motto && (
                        <p className="hub-motto-quote hero-shadow-text">
                          &ldquo;{profile.motto}&rdquo;
                        </p>
                      )}
                      <p className="hub-bio-line hero-shadow-text">{profile.bio}</p>

                      {equippedBadgesList.length > 0 && (
                        <div className="profile-equipped-badges-row">
                          {equippedBadgesList.map((b) => (
                            <span
                              key={b.id}
                              className="equipped-medal-pill"
                              style={{ borderColor: b.color }}
                            >
                              {b.icon} <strong>{b.title}</strong>
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="hub-meta-badges-row">
                        {profile.currentGoal && (
                          <span className="hub-goal-pill">
                            🎯 <strong>Meta:</strong> {profile.currentGoal}
                          </span>
                        )}
                        {profile.locationOrStudio && (
                          <span className="hub-goal-pill">📍 {profile.locationOrStudio}</span>
                        )}
                        {(profile.specialtyTags || []).map((tag) => (
                          <span key={tag} className="hub-spec-tag">
                            #{tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {(visibleSections.showContinueCard || visibleSections.showStatsRow) && (
              <div className="hub-subbanner-bar">
                {visibleSections.showContinueCard && (
                  <div className="hub-continue-compact-strip" onClick={onResumeActiveProject}>
                    <div className="continue-thumb-mini">
                      {currentSpriteDataUrl ? (
                        <img src={currentSpriteDataUrl} alt={activeProject.name} />
                      ) : (
                        <span>❖</span>
                      )}
                    </div>
                    <div className="continue-compact-meta">
                      <span className="continue-eyebrow">EN LIENZO ACTIVO</span>
                      <strong>
                        {activeProject.name} ({activeProject.width}×{activeProject.height} px)
                      </strong>
                    </div>
                    <button type="button" className="btn-primary">
                      🎨 Continuar Editando »
                    </button>
                  </div>
                )}

                {visibleSections.showStatsRow && (
                  <div className="hub-stats-inline-pills">
                    <span className="stat-inline-pill">
                      🎨 <strong>{recentProjects.length}</strong> Obras
                    </span>
                    <span className="stat-inline-pill fav">
                      ♥ <strong>{favCount}</strong> Favoritos
                    </span>
                    <span className="stat-inline-pill">
                      🗂 <strong>{collections.length}</strong> Colecciones
                    </span>
                    <span className="stat-inline-pill">
                      🎞 <strong>{totalFrames}</strong> Frames
                    </span>
                  </div>
                )}
              </div>
            )}

            {visibleSections.showCollectionsBar !== false && (
              <section className="hub-collections-section">
                <div className="hub-collections-header">
                  <div>
                    <strong>🗂 Colecciones de Sprites</strong>
                    <small>Organiza tus personajes, jefes, escenarios e iconos por carpetas temáticas</small>
                  </div>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    {showNewCollectionForm ? (
                      <div className="inline-new-collection-form">
                        <select
                          value={newColIcon}
                          onChange={(e) => setNewColIcon(e.target.value)}
                          className="subtool-select"
                        >
                          {['⚔', '🐉', '🏯', '💎', '🚀', '🌸', '🔥', '👑', '🎮', '🧪'].map((ic) => (
                            <option key={ic} value={ic}>
                              {ic}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          placeholder="Nombre de colección..."
                          value={newColName}
                          onChange={(e) => setNewColName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleCreateCollection();
                          }}
                        />
                        <input
                          type="color"
                          value={newColColor}
                          onChange={(e) => setNewColColor(e.target.value)}
                        />
                        <button type="button" className="btn-primary" onClick={handleCreateCollection}>
                          Guardar
                        </button>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => setShowNewCollectionForm(false)}
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => setShowNewCollectionForm(true)}
                      >
                        ＋ Nueva Colección
                      </button>
                    )}
                  </div>
                </div>

                <div className="collections-shelf-grid">
                  {collections.map((col) => {
                    const colWorks = recentProjects.filter((w) =>
                      getWorkCollectionIds(profile, w).includes(col.id)
                    );
                    const isSelected = galleryFilter === col.id;
                    return (
                      <div
                        key={col.id}
                        className={`collection-shelf-card ${isSelected ? 'active' : ''}`}
                        style={{
                          borderColor: isSelected ? col.color : `${col.color}55`
                        }}
                        onClick={() =>
                          setGalleryFilter(isSelected ? 'all' : col.id)
                        }
                      >
                        <div className="collection-shelf-header">
                          <span
                            className="collection-shelf-icon"
                            style={{ backgroundColor: `${col.color}22`, color: col.color }}
                          >
                            {col.icon}
                          </span>
                          <div className="collection-shelf-meta">
                            <strong>{col.name}</strong>
                            <small>{colWorks.length} {colWorks.length === 1 ? 'obra' : 'obras'}</small>
                          </div>
                          {collections.length > 1 && !col.id.startsWith('col-') && (
                            <button
                              type="button"
                              className="btn-icon-tiny"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteCollection(col.id);
                              }}
                              title="Eliminar colección"
                            >
                              ✕
                            </button>
                          )}
                        </div>
                        <div className="collection-shelf-mini-thumbs">
                          {colWorks.slice(0, 4).map((cw) =>
                            cw.previewPngBase64 ? (
                              <img
                                key={cw.id}
                                src={`data:image/png;base64,${cw.previewPngBase64}`}
                                alt={cw.name}
                                title={cw.name}
                              />
                            ) : null
                          )}
                          {colWorks.length === 0 && (
                            <span className="collection-empty-tag">Sin sprites asignados</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {visibleSections.showFeaturedVitrina !== false && featuredWorks.length > 0 && (
              <section className="hub-featured-vitrina">
                <div className="vitrina-header">
                  <strong>⭐ Vitrina de Obras Destacadas</strong>
                  <small>Fija hasta 3 obras estrella desde el menú ⋯ de cualquier tarjeta</small>
                </div>
                <div className="vitrina-grid">
                  {featuredWorks.map((fw) => (
                    <div
                      key={fw.id}
                      className="vitrina-star-card"
                      onClick={() => onOpenWork(fw.filePath)}
                    >
                      <div className="vitrina-star-thumb">
                        {fw.previewPngBase64 ? (
                          <img
                            src={`data:image/png;base64,${fw.previewPngBase64}`}
                            alt={fw.name}
                          />
                        ) : (
                          <span>❖</span>
                        )}
                        <span className="vitrina-star-badge">⭐</span>
                      </div>
                      <div className="vitrina-star-meta">
                        <strong>{fw.name}</strong>
                        <small>
                          {fw.width}×{fw.height} px · {fw.frameCount}f · {fw.layerCount} capas
                        </small>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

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
                    { label: '64×64 Jefe', w: 64, h: 64 },
                    { label: '128×80 Escena', w: 128, h: 80 },
                    { label: '320×180 HD', w: 320, h: 180 }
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
                </div>
              </div>
            )}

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
                    🖼 Gran Formato
                  </button>
                </div>

                <input
                  type="text"
                  className="gallery-search-input"
                  placeholder="🔍 Buscar sprite u obra..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />

                <select
                  className="subtool-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                >
                  <option value="favorites">Favoritos Primero</option>
                  <option value="recent">Más Recientes</option>
                  <option value="name">Nombre (A–Z)</option>
                  <option value="size">Mayor Resolución</option>
                </select>

                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setHubTab('create')}
                >
                  ＋ Nuevo Lienzo
                </button>
              </div>

              {filteredWorks.length === 0 ? (
                <div className="empty-gallery-box">
                  <p>
                    {recentProjects.length === 0
                      ? 'Tu estudio está limpio y listo para crear. Pulsa "＋ Nuevo Lienzo" para comenzar tu primer sprite o escena pixel art.'
                      : 'No hay obras en esta colección o filtro. Elige "Todos" o añade un sprite a esta colección desde su menú ⋯.'}
                  </p>
                </div>
              ) : (
                <div className={`hub-works-grid-v2 cards-${cardSize}`}>
                  {filteredWorks.map((work) => {
                    const cardKey = work.id + work.filePath;
                    const isFeatured = (profile.featuredWorkIds || []).includes(work.id);
                    const isMenuOpen = openCardMenuId === cardKey;
                    const workCols = collections.filter((c) =>
                      getWorkCollectionIds(profile, work).includes(c.id)
                    );

                    return (
                      <div
                        key={cardKey}
                        className={`hub-work-card-v2 ${work.favorite ? 'is-fav' : ''} ${
                          isFeatured ? 'is-featured-star' : ''
                        }`}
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
                          >
                            {work.favorite ? '♥' : '♡'}
                          </button>

                          <span className="work-dim-badge">
                            {work.width}×{work.height} px
                          </span>

                          {(work.frameCount || 1) > 1 && (
                            <span className="hub-anim-pill">🎬 {work.frameCount}f</span>
                          )}
                        </div>

                        <div className="hub-work-body">
                          <div className="hub-work-title-line">
                            <strong
                              onClick={() => onOpenWork(work.filePath)}
                              title={work.name}
                            >
                              {isFeatured ? '⭐ ' : ''}
                              {work.name}
                            </strong>
                          </div>

                          <div className="card-collections-badges-row">
                            {workCols.map((wc) => (
                              <span
                                key={wc.id}
                                className="card-col-tag"
                                style={{ borderColor: `${wc.color}66`, color: wc.color }}
                                onClick={() => setGalleryFilter(wc.id)}
                              >
                                {wc.icon} {wc.name}
                              </span>
                            ))}
                            <small className="hub-work-submeta">
                              {work.layerCount || 1}c · {work.frameCount || 1}f
                            </small>
                          </div>

                          <div className="hub-work-actions-clean">
                            <button
                              type="button"
                              className="btn-primary work-open-btn"
                              style={{ flex: 1 }}
                              onClick={() => onOpenWork(work.filePath)}
                            >
                              Abrir en Editor
                            </button>

                            <div className="card-more-menu-wrap">
                              <button
                                type="button"
                                className="card-more-menu-btn"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setOpenCardMenuId(isMenuOpen ? null : cardKey);
                                }}
                                title="Colecciones y opciones de esta obra"
                              >
                                ⋯
                              </button>

                              {isMenuOpen && (
                                <div
                                  className="card-floating-dropdown"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  <small className="dropdown-section-label">
                                    🗂 Asignar a Colección:
                                  </small>
                                  {collections.map((col) => {
                                    const inCol = getWorkCollectionIds(profile, work).includes(
                                      col.id
                                    );
                                    return (
                                      <button
                                        key={col.id}
                                        type="button"
                                        onClick={() =>
                                          onUpdateProfile(
                                            toggleWorkInCollection(profile, work, col.id)
                                          )
                                        }
                                      >
                                        {inCol ? '✓ ' : '   '}
                                        {col.icon} {col.name}
                                      </button>
                                    );
                                  })}
                                  <div className="dropdown-sep" />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      toggleFeaturedWork(work.id);
                                      setOpenCardMenuId(null);
                                    }}
                                  >
                                    ⭐ {isFeatured ? 'Quitar de Vitrina' : 'Fijar en Vitrina'}
                                  </button>
                                  {work.previewPngBase64 && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setCropperModal({
                                            mode: 'avatar',
                                            sourceDataUrl: `data:image/png;base64,${work.previewPngBase64}`
                                          });
                                          setOpenCardMenuId(null);
                                        }}
                                      >
                                        ✂ Usar como Avatar...
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setCropperModal({
                                            mode: 'banner',
                                            sourceDataUrl: `data:image/png;base64,${work.previewPngBase64}`
                                          });
                                          setOpenCardMenuId(null);
                                        }}
                                      >
                                        🖼 Usar como Banner...
                                      </button>
                                    </>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onToggleFavorite(work.id || work.filePath);
                                      setOpenCardMenuId(null);
                                    }}
                                  >
                                    ♥ {work.favorite ? 'Quitar Favorito' : 'Marcar Favorito'}
                                  </button>
                                  <button
                                    type="button"
                                    className="danger-item"
                                    onClick={() => {
                                      onDeleteWork(work.id || work.filePath);
                                      setOpenCardMenuId(null);
                                    }}
                                  >
                                    🗑 Eliminar de Galería
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}

        {hubTab === 'create' && (
          <section className="hub-panel-card">
            <div className="hub-section-header">
              <div>
                <h2>✨ Crear Nuevo Sprite o Escena Pixel Art</h2>
                <small>
                  Elige entre {ALL_CANVAS_SIZE_PRESETS.length} formatos optimizados o define dimensiones personalizadas hasta 1024×1024 px.
                </small>
              </div>
              <div className="hub-header-btns">
                <button type="button" className="btn-secondary" onClick={onOpenFileFromDisk}>
                  <ActionSvg name="open" size={13} /> Abrir .tesela
                </button>
                <button type="button" className="btn-secondary" onClick={onImportPngFromDisk}>
                  <ActionSvg name="importImg" size={13} /> Importar PNG
                </button>
              </div>
            </div>

            <div className="hub-create-split">
              <div className="hub-create-left">
                <div className="hub-cat-pills">
                  {(
                    [
                      ['all', 'Todos (22)'],
                      ['micro', 'Micro / Iconos'],
                      ['sprite', 'Sprites Personajes'],
                      ['tile', 'Tilesets / Iso'],
                      ['pixelart', 'Escenas / Gran Formato']
                    ] as const
                  ).map(([catId, label]) => (
                    <button
                      key={catId}
                      type="button"
                      className={`hub-cat-pill ${sizeCategory === catId ? 'active' : ''}`}
                      onClick={() => setSizeCategory(catId)}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <div className="hub-size-presets-grid-large">
                  {visibleSizePresets.map((preset) => {
                    const isSelected = newWidth === preset.w && newHeight === preset.h;
                    return (
                      <button
                        key={`${preset.category}-${preset.label}`}
                        type="button"
                        className={`hub-size-chip ${isSelected ? 'active' : ''}`}
                        onClick={() => {
                          setNewWidth(preset.w);
                          setNewHeight(preset.h);
                        }}
                        onDoubleClick={() =>
                          onCreateQuickProject({
                            name: newName.trim() || `Lienzo ${preset.w}x${preset.h}`,
                            width: preset.w,
                            height: preset.h,
                            paletteId: newPaletteId,
                            backgroundColor: newBgType === 'transparent' ? 'transparent' : newBgColor,
                            template: 'blank'
                          })
                        }
                      >
                        <strong>{preset.label}</strong>
                        <small>{preset.subtitle}</small>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="hub-create-right">
                <div className="aspect-ratio-preview-card">
                  <div
                    className="aspect-ratio-box"
                    style={{
                      width: `${Math.max(38, Math.min(130, Math.round((newWidth / Math.max(newWidth, newHeight)) * 124)))}px`,
                      height: `${Math.max(38, Math.min(130, Math.round((newHeight / Math.max(newWidth, newHeight)) * 124)))}px`
                    }}
                  >
                    <strong>
                      {newWidth}×{newHeight}
                    </strong>
                    <small>px</small>
                  </div>
                </div>

                <div className="form-row">
                  <label>Nombre del Proyecto</label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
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
                        title="Invertir Horizontal ↔ Vertical"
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
                      <span key={`${hex}-${i}`} style={{ backgroundColor: hex }} title={hex} />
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

        {hubTab === 'artist' && (
          <section className="hub-panel-card">
            <div className="hub-section-header">
              <div>
                <h2>👑 Estudio de Perfil, Marcos Personalizables, Banner Vertical y Medallas</h2>
                <small>
                  Personaliza las 7 formas geométricas del marco, 12 efectos animados, 10 adornos superiores, grosor, resplandor, altura vertical del banner y 12 medallas.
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

            <div className="hub-hero-banner-v3" style={{ ...heroBannerStyle, marginBottom: '12px' }}>
              {renderBannerArtworkBackdrop()}
              <BannerAmbientParticles effect={profile.bannerParticleEffect} />
              <div className="hub-hero-top-bar" style={{ position: 'relative', zIndex: 3 }}>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <span className="artist-xp-level-pill">
                    ⭐ Nivel {xpInfo.level} ({xpInfo.autoRank}) · {xpInfo.totalXp} XP
                  </span>
                  {profile.statusText && (
                    <span className="profile-status-pill">
                      {profile.statusEmoji || '🟢'} {profile.statusText}
                    </span>
                  )}
                </div>
                <div className="xp-progress-bar-mini">
                  <div
                    className="xp-progress-fill"
                    style={{ width: `${xpInfo.progressPct}%` }}
                  />
                </div>
              </div>

              <div className="hub-hero-bottom-scrim">
                <div className="hub-hero-identity">
                  <PixelAvatarBadge profile={profile} size={92} />
                  <div className="hub-hero-info">
                    <div className="hub-artist-title-row">
                      <h1 className="hero-shadow-title">{profile.displayName || 'Artista Pixel'}</h1>
                      <span
                        className="hub-artist-rank-badge"
                        style={{ backgroundColor: profile.bannerColor || 'var(--accent)' }}
                      >
                        {profile.title || xpInfo.autoRank}
                      </span>
                    </div>
                    {profile.motto && (
                      <p className="hub-motto-quote hero-shadow-text">&ldquo;{profile.motto}&rdquo;</p>
                    )}
                    <p className="hub-bio-line hero-shadow-text">{profile.bio}</p>

                    {equippedBadgesList.length > 0 && (
                      <div className="profile-equipped-badges-row">
                        {equippedBadgesList.map((b) => (
                          <span
                            key={b.id}
                            className="equipped-medal-pill"
                            style={{ borderColor: b.color }}
                          >
                            {b.icon} <strong>{b.title}</strong>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="fx-section">
                <h4>1. Marco de Avatar: 7 Formas, 12 Efectos, 10 Adornos y Calibre</h4>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={openAvatarCropperFromPc}
                  >
                    📁 Subir Foto y Escoger Recorte...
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
                      ✂ Reencuadrar Avatar (Con Tope)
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
                      ✨ Usar Sprite Activo
                    </button>
                  )}
                </div>

                <div className="form-row">
                  <label>Forma Geométrica del Marco (7 Formas)</label>
                  <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                    {AVATAR_SHAPE_OPTIONS.map((sh) => (
                      <button
                        key={sh.id}
                        type="button"
                        className={`subtool-chip ${
                          (profile.avatarShape || 'circle') === sh.id ? 'active' : ''
                        }`}
                        onClick={() =>
                          onUpdateProfile({
                            ...profile,
                            avatarShape: sh.id
                          })
                        }
                      >
                        {sh.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-row" style={{ marginTop: '8px' }}>
                  <label>Efecto Especial Animado del Marco (12 Estilos)</label>
                  <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                    {AVATAR_FRAME_EFFECTS.map((fx) => (
                      <button
                        key={fx.id}
                        type="button"
                        className={`subtool-chip ${
                          (profile.avatarFrameEffect || 'none') === fx.id ? 'active' : ''
                        }`}
                        onClick={() =>
                          onUpdateProfile({
                            ...profile,
                            avatarFrameEffect: fx.id
                          })
                        }
                        title={fx.desc}
                      >
                        {fx.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-row" style={{ marginTop: '8px' }}>
                  <label>Adorno / Insignia Superior del Marco (10 Adornos)</label>
                  <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                    {AVATAR_CORNER_ORNAMENTS.map((orn) => (
                      <button
                        key={orn.id}
                        type="button"
                        className={`subtool-chip ${
                          (profile.avatarCornerOrnament || 'none') === orn.id ? 'active' : ''
                        }`}
                        onClick={() =>
                          onUpdateProfile({
                            ...profile,
                            avatarCornerOrnament: orn.id
                          })
                        }
                      >
                        {orn.icon} {orn.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="hub-editor-grid-3" style={{ marginTop: '10px' }}>
                  <div className="form-row">
                    <label>Grosor Borde ({profile.avatarBorderWidth ?? 3} px)</label>
                    <input
                      type="range"
                      min={1}
                      max={6}
                      value={profile.avatarBorderWidth ?? 3}
                      onChange={(e) =>
                        onUpdateProfile({
                          ...profile,
                          avatarBorderWidth: Number(e.target.value)
                        })
                      }
                    />
                  </div>
                  <div className="form-row">
                    <label>Intensidad Halo ({profile.avatarGlowIntensity ?? 65}%)</label>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={profile.avatarGlowIntensity ?? 65}
                      onChange={(e) =>
                        onUpdateProfile({
                          ...profile,
                          avatarGlowIntensity: Number(e.target.value)
                        })
                      }
                    />
                  </div>
                  <div className="form-row">
                    <label>Color del Marco</label>
                    <input
                      type="color"
                      value={profile.avatarFrameColor || profile.bannerColor || '#F59E0B'}
                      onChange={(e) =>
                        onUpdateProfile({
                          ...profile,
                          avatarFrameColor: e.target.value
                        })
                      }
                    />
                  </div>
                </div>

                <div className="form-row" style={{ marginTop: '8px' }}>
                  <label>Avatares Pixel Art Integrados</label>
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
                          size={26}
                        />
                        <span>{av.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="fx-section">
                <h4>2. Banner Vertical, Imagen Completa y Partículas</h4>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={openBannerCropperFromPc}
                  >
                    🖼 Subir Imagen de Banner...
                  </button>

                  {hasCustomBannerImage && (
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
                        ✂ Encuadrar Banner
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() =>
                          onUpdateProfile({
                            ...profile,
                            bannerFitMode: activeBannerFitMode === 'full' ? 'cover' : 'full'
                          })
                        }
                      >
                        {activeBannerFitMode === 'full'
                          ? '🖼 Modo: Imagen Completa'
                          : '↔ Modo: Cubierta'}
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
                        ✕ Quitar
                      </button>
                    </>
                  )}
                </div>

                <div className="form-row">
                  <label>
                    Altura Vertical del Banner ({bannerHeightPx} px · Más alto para ilustraciones verticales)
                  </label>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                    <input
                      type="range"
                      min={240}
                      max={480}
                      step={10}
                      value={bannerHeightPx}
                      style={{ flex: 1 }}
                      onChange={(e) =>
                        onUpdateProfile({
                          ...profile,
                          bannerHeightPx: Number(e.target.value)
                        })
                      }
                    />
                    <button
                      type="button"
                      className="subtool-chip"
                      onClick={() => onUpdateProfile({ ...profile, bannerHeightPx: 270 })}
                    >
                      270px
                    </button>
                    <button
                      type="button"
                      className="subtool-chip"
                      onClick={() => onUpdateProfile({ ...profile, bannerHeightPx: 375 })}
                    >
                      375px
                    </button>
                    <button
                      type="button"
                      className="subtool-chip"
                      onClick={() => onUpdateProfile({ ...profile, bannerHeightPx: 450 })}
                    >
                      450px
                    </button>
                  </div>
                </div>

                <div className="form-row" style={{ marginTop: '8px' }}>
                  <label>Efecto Ambiental de Partículas sobre el Banner</label>
                  <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                    {BANNER_PARTICLE_EFFECTS.map((pe) => (
                      <button
                        key={pe.id}
                        type="button"
                        className={`subtool-chip ${
                          (profile.bannerParticleEffect || 'none') === pe.id ? 'active' : ''
                        }`}
                        onClick={() =>
                          onUpdateProfile({
                            ...profile,
                            bannerParticleEffect: pe.id
                          })
                        }
                      >
                        {pe.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-row" style={{ marginTop: '8px' }}>
                  <label>
                    Contraste Inferior para Texto sobre el Banner ({profile.bannerOverlayDim ?? 24}%)
                  </label>
                  <input
                    type="range"
                    min={0}
                    max={85}
                    value={profile.bannerOverlayDim ?? 24}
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
                    <label>Patrón Base (sin imagen)</label>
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

            <div className="fx-section" style={{ marginTop: '12px' }}>
              <h4>3. Vitrina de Medallas e Insignias Coleccionables (12 Medallas Equipables)</h4>
              <div className="collectible-medals-grid">
                {COLLECTIBLE_PROFILE_BADGES.map((badge) => {
                  const isEquipped = (
                    profile.badges || ['pixel-master', 'animator-2d', 'sprite-forger']
                  ).includes(badge.id);
                  return (
                    <button
                      key={badge.id}
                      type="button"
                      className={`collectible-medal-card ${isEquipped ? 'equipped' : ''}`}
                      style={isEquipped ? { borderColor: badge.color } : undefined}
                      onClick={() => toggleEquipBadge(badge.id)}
                    >
                      <span className="medal-card-icon">{badge.icon}</span>
                      <span className="medal-card-label">{badge.title}</span>
                      {isEquipped && <span className="medal-card-check">✓</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="fx-section" style={{ marginTop: '12px' }}>
              <h4>4. Identidad Artística, Estado Creativo en Vivo y Ficha del Estudio</h4>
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
                  <label>Estado Creativo en Vivo</label>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <select
                      value={profile.statusEmoji || '🟢'}
                      onChange={(e) =>
                        onUpdateProfile({ ...profile, statusEmoji: e.target.value })
                      }
                      style={{ width: '58px' }}
                    >
                      {STATUS_EMOJI_OPTIONS.map((em) => (
                        <option key={em} value={em}>
                          {em}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      style={{ flex: 1 }}
                      value={profile.statusText || ''}
                      onChange={(e) =>
                        onUpdateProfile({ ...profile, statusText: e.target.value })
                      }
                      placeholder="Ej. Diseñando nuevos personajes..."
                    />
                  </div>
                </div>
              </div>

              <div className="hub-editor-grid-3" style={{ marginTop: '8px' }}>
                <div className="form-row">
                  <label>Lema Creativo (Cita)</label>
                  <input
                    type="text"
                    value={profile.motto || ''}
                    onChange={(e) => onUpdateProfile({ ...profile, motto: e.target.value })}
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
                <div className="form-row">
                  <label>Ubicación o Nombre de tu Estudio 📍</label>
                  <input
                    type="text"
                    value={profile.locationOrStudio || ''}
                    onChange={(e) =>
                      onUpdateProfile({ ...profile, locationOrStudio: e.target.value })
                    }
                    placeholder="Ej. Estudio Indie Pixel"
                  />
                </div>
              </div>

              <div className="form-row" style={{ marginTop: '8px' }}>
                <label>Biografía del Estudio</label>
                <input
                  type="text"
                  value={profile.bio}
                  onChange={(e) => onUpdateProfile({ ...profile, bio: e.target.value })}
                />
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

        {hubTab === 'system' && (
          <section className="hub-panel-card">
            <div className="hub-section-header">
              <div>
                <h2>🎨 Interfaz, Visibilidad (Qué Ver), Temas y Actualizador</h2>
                <small>
                  Todo organizado en sub-pestañas limpias para configurar qué módulos ver, cambiar el tema o actualizar Tesela.
                </small>
              </div>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <div className="segmented-group">
                  <button
                    type="button"
                    className={systemSubTab === 'visibility' ? 'active' : ''}
                    onClick={() => setSystemSubTab('visibility')}
                  >
                    👁 Qué Ver en Pantalla
                  </button>
                  <button
                    type="button"
                    className={systemSubTab === 'themes' ? 'active' : ''}
                    onClick={() => setSystemSubTab('themes')}
                  >
                    🎨 10 Temas y Decoraciones UI
                  </button>
                  <button
                    type="button"
                    className={systemSubTab === 'updates' ? 'active' : ''}
                    onClick={() => setSystemSubTab('updates')}
                  >
                    ⬆ Actualizaciones (v{version})
                  </button>
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={onOpenPreferencesModal}
                >
                  ⚙ Tablero y Autoguardado
                </button>
              </div>
            </div>

            {systemSubTab === 'visibility' && (
              <div className="form-grid-2">
                <div className="fx-section">
                  <h4>1. ¿Qué Elementos Quieres Ver al Abrir un Lienzo?</h4>
                  <div style={{ display: 'flex', gap: '6px', marginBottom: '10px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="subtool-chip active"
                      onClick={() =>
                        onUpdatePreferences({
                          ...preferences,
                          bottomDockCollapsed: false,
                          editorVisibility: {
                            showTopQuickActions: true,
                            showSubtoolbar: true,
                            showLayerQuickJump: true,
                            showBrushControls: true,
                            showInkAndDither: true,
                            showSymmetryControls: false,
                            showGridAndTiledControls: true,
                            showPixelRulers: true,
                            showCompositionGuides: false,
                            showFloatingNavigator: false,
                            showReferenceWindow: false,
                            showBottomActionDock: true,
                            showTelemetryPod: true,
                            showSelectionPod: true,
                            showNudgePod: false,
                            showZoomPod: true
                          }
                        })
                      }
                    >
                      ✨ Interfaz Limpia (Recomendado)
                    </button>
                    <button
                      type="button"
                      className="subtool-chip"
                      onClick={() =>
                        onUpdatePreferences({
                          ...preferences,
                          bottomDockCollapsed: true,
                          editorVisibility: {
                            ...editorVis,
                            showTopQuickActions: false,
                            showSubtoolbar: false,
                            showPixelRulers: false,
                            showCompositionGuides: false,
                            showFloatingNavigator: false,
                            showReferenceWindow: false,
                            showBottomActionDock: false
                          }
                        })
                      }
                    >
                      🧘 Modo Zen (Solo Lienzo)
                    </button>
                    <button
                      type="button"
                      className="subtool-chip"
                      onClick={() =>
                        onUpdatePreferences({
                          ...preferences,
                          bottomDockCollapsed: false,
                          editorVisibility: {
                            showTopQuickActions: true,
                            showSubtoolbar: true,
                            showLayerQuickJump: true,
                            showBrushControls: true,
                            showInkAndDither: true,
                            showSymmetryControls: true,
                            showGridAndTiledControls: true,
                            showPixelRulers: true,
                            showCompositionGuides: true,
                            showFloatingNavigator: true,
                            showReferenceWindow: true,
                            showBottomActionDock: true,
                            showTelemetryPod: true,
                            showSelectionPod: true,
                            showNudgePod: true,
                            showZoomPod: true
                          }
                        })
                      }
                    >
                      🎛 Mostrar Todos los Módulos
                    </button>
                  </div>

                  <div className="visibility-checkbox-grid">
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showTopQuickActions}
                        onChange={(e) =>
                          updateEditorVis({ showTopQuickActions: e.target.checked })
                        }
                      />
                      Accesos rápidos en barra superior (Deshacer / Exportar)
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showSubtoolbar}
                        onChange={(e) => updateEditorVis({ showSubtoolbar: e.target.checked })}
                      />
                      Sub-barra contextual de herramienta activa
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showLayerQuickJump}
                        onChange={(e) => updateEditorVis({ showLayerQuickJump: e.target.checked })}
                      />
                      Selector rápido de capa en sub-barra
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showBrushControls}
                        onChange={(e) => updateEditorVis({ showBrushControls: e.target.checked })}
                      />
                      Selector de punta, grosor y Pixel-Perfect
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showInkAndDither}
                        onChange={(e) => updateEditorVis({ showInkAndDither: e.target.checked })}
                      />
                      Selectores de Tinta y Matriz de Trama (Dither)
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showSymmetryControls}
                        onChange={(e) =>
                          updateEditorVis({ showSymmetryControls: e.target.checked })
                        }
                      />
                      Botones de Simetría (H / V / Radial)
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showGridAndTiledControls}
                        onChange={(e) =>
                          updateEditorVis({ showGridAndTiledControls: e.target.checked })
                        }
                      />
                      Controles de Cuadrícula, Mosaico y Papel Cebolla
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showPixelRulers}
                        onChange={(e) => updateEditorVis({ showPixelRulers: e.target.checked })}
                      />
                      <strong>Reglas Graduadas de Píxeles (X / Y)</strong>
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showCompositionGuides}
                        onChange={(e) =>
                          updateEditorVis({ showCompositionGuides: e.target.checked })
                        }
                      />
                      <strong>Guías de Composición (Tercios y Centro)</strong>
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showReferenceWindow}
                        onChange={(e) =>
                          updateEditorVis({ showReferenceWindow: e.target.checked })
                        }
                      />
                      <strong>Ventana Flotante de Imagen de Referencia</strong>
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={preferences.showToolLabels !== false}
                        onChange={(e) =>
                          onUpdatePreferences({
                            ...preferences,
                            showToolLabels: e.target.checked
                          })
                        }
                      />
                      Nombres junto a los iconos de herramientas
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={preferences.showContextualTips !== false}
                        onChange={(e) =>
                          onUpdatePreferences({
                            ...preferences,
                            showContextualTips: e.target.checked
                          })
                        }
                      />
                      Banner de ayuda rápida sobre el lienzo
                    </label>
                  </div>
                </div>

                <div className="fx-section">
                  <h4>2. Barra Inferior del Lienzo y Bloques de la Portada</h4>
                  <div className="visibility-checkbox-grid">
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showBottomActionDock}
                        onChange={(e) =>
                          updateEditorVis({ showBottomActionDock: e.target.checked })
                        }
                      />
                      Barra inferior del lienzo completa
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showTelemetryPod}
                        onChange={(e) => updateEditorVis({ showTelemetryPod: e.target.checked })}
                      />
                      Pod de Coordenadas XY y color bajo el cursor
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showSelectionPod}
                        onChange={(e) => updateEditorVis({ showSelectionPod: e.target.checked })}
                      />
                      Pod de Selección y Portapapeles
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showNudgePod}
                        onChange={(e) => updateEditorVis({ showNudgePod: e.target.checked })}
                      />
                      Pod de Desplazamiento 1px
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showZoomPod}
                        onChange={(e) => updateEditorVis({ showZoomPod: e.target.checked })}
                      />
                      Pod de Control de Zoom
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={Boolean(preferences.showCrosshair)}
                        onChange={(e) =>
                          onUpdatePreferences({
                            ...preferences,
                            showCrosshair: e.target.checked
                          })
                        }
                      />
                      Cruz guía del cursor (Crosshair)
                    </label>
                  </div>

                  <h4 style={{ marginTop: '14px' }}>3. ¿Qué Ver en la Portada de Inicio?</h4>
                  <div className="visibility-checkbox-grid">
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={visibleSections.showHeroBanner}
                        onChange={(e) => updateHubVis({ showHeroBanner: e.target.checked })}
                      />
                      Portada Hero con Banner e Imagen de Perfil
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={visibleSections.showContinueCard}
                        onChange={(e) => updateHubVis({ showContinueCard: e.target.checked })}
                      />
                      Barra de &ldquo;Continuar Lienzo Activo&rdquo;
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={visibleSections.showCollectionsBar !== false}
                        onChange={(e) => updateHubVis({ showCollectionsBar: e.target.checked })}
                      />
                      Estantería de Colecciones de Sprites
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={visibleSections.showFeaturedVitrina !== false}
                        onChange={(e) => updateHubVis({ showFeaturedVitrina: e.target.checked })}
                      />
                      Vitrina de Obras Destacadas (⭐)
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={visibleSections.showStatsRow}
                        onChange={(e) => updateHubVis({ showStatsRow: e.target.checked })}
                      />
                      Píldoras de estadísticas
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={visibleSections.showQuickFormatStrip}
                        onChange={(e) => updateHubVis({ showQuickFormatStrip: e.target.checked })}
                      />
                      Tira de tamaños rápidos sobre la galería
                    </label>
                  </div>
                </div>
              </div>
            )}

            {systemSubTab === 'themes' && (
              <div className="form-grid-2">
                <div className="fx-section">
                  <h4>1. Decoraciones Visuales de la Interfaz y Disposición</h4>
                  <div className="form-grid-2">
                    <div className="form-row">
                      <label>Decoración de Bordes y Paneles</label>
                      <select
                        value={preferences.uiBorderDecoration || 'clean'}
                        onChange={(e) =>
                          onUpdatePreferences({
                            ...preferences,
                            uiBorderDecoration: e.target.value as UiBorderDecoration
                          })
                        }
                      >
                        <option value="clean">Limpio de Estudio (Estándar)</option>
                        <option value="neon-glow">⚡ Resplandor Neón de Acento</option>
                        <option value="gold-trim">👑 Fileteado Real Dorado</option>
                        <option value="glass-crystal">💎 Cristal Esmerilado</option>
                        <option value="pixel-corners">🕹 Biselado Arcade Retro</option>
                      </select>
                    </div>

                    <div className="form-row">
                      <label>Textura Ambiental de Fondo</label>
                      <select
                        value={preferences.uiBackdropPattern || 'nebula'}
                        onChange={(e) =>
                          onUpdatePreferences({
                            ...preferences,
                            uiBackdropPattern: e.target.value as UiBackdropPattern
                          })
                        }
                      >
                        <option value="nebula">🌌 Brillo Nebulosa Suave</option>
                        <option value="dots">⠿ Matriz de Micropuntos</option>
                        <option value="grid">▦ Retícula Técnica Sutil</option>
                        <option value="scanlines">📺 Scanlines Retro CRT</option>
                        <option value="solid">⬛ Sólido Puro</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-grid-2" style={{ marginTop: '10px' }}>
                    <div className="form-row">
                      <label>Disposición del Menú Inicial</label>
                      <select
                        value={layoutStyle}
                        onChange={(e) =>
                          onUpdatePreferences({
                            ...preferences,
                            hubLayoutStyle: e.target.value as WorkspacePreferences['hubLayoutStyle']
                          })
                        }
                      >
                        <option value="sidebar">Barra Lateral Moderna</option>
                        <option value="topdeck">Cubierta Superior</option>
                        <option value="minimal">Lateral Compacto</option>
                      </select>
                    </div>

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
                        <option value="large">Vitrina Grande</option>
                        <option value="medium">Mediano Equilibrado</option>
                        <option value="compact">Compacto</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-row" style={{ marginTop: '10px' }}>
                    <label>Mensaje de Saludo en tu Portada</label>
                    <input
                      type="text"
                      value={preferences.customGreeting || ''}
                      placeholder="Bienvenido a tu Estudio Creativo de Pixel Art"
                      onChange={(e) =>
                        onUpdatePreferences({
                          ...preferences,
                          customGreeting: e.target.value
                        })
                      }
                    />
                  </div>
                </div>

                <div className="fx-section">
                  <h4>2. Temas del Estudio (10 Estilos) y Laboratorio de 8 Canales</h4>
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
                      <strong>Editor Avanzado de 8 Canales de Color UI</strong>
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
                            placeholder="Nombre de tu tema..."
                            style={{ flex: 1 }}
                          />
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => {
                              const nextSaved: SavedUserTheme = {
                                id: `ut-${Date.now()}`,
                                name: newThemeName.trim() || 'Mi Tema',
                                colors: { ...currentCustomColors, enabled: true }
                              };
                              onUpdatePreferences({
                                ...preferences,
                                savedUserThemes: [...(preferences.savedUserThemes || []), nextSaved]
                              });
                            }}
                          >
                            + Guardar Tema
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            {systemSubTab === 'updates' && (
              <div className="hub-update-status-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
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
            )}
          </section>
        )}
      </div>

      {cropperModal && (
        <ImageCropperModal
          mode={cropperModal.mode}
          initialSourceDataUrl={cropperModal.sourceDataUrl}
          initialCrop={
            cropperModal.mode === 'avatar' ? profile.avatarCrop : profile.bannerCrop
          }
          initialAvatarShape={profile.avatarShape || 'circle'}
          initialBannerOverlayDim={profile.bannerOverlayDim ?? 24}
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
                bannerFitMode: res.bannerFitMode || 'full',
                bannerOverlayDim: res.bannerOverlayDim ?? profile.bannerOverlayDim ?? 24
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
