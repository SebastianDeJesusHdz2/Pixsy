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
  computeArtistXpInfo, requiredLevel, rewardGroups,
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
  currentSpriteDataUrl?: string;
  version: string;
  liveUpdateInfo?: UpdateStatus | null;
  onUpdateProfile: (next: ArtistProfile) => void;
  onUpdatePreferences: (next: WorkspacePreferences) => void;
  onOpenWork: (filePath: string) => void;
  onCreateQuickProject: (params: {
    name: string;
    width: number;
    height: number;
    paletteId: string;
    backgroundColor: string;
    template: 'blank' | 'guardian';
  }) => void;
  onOpenNewProjectModal: () => void;
  onOpenFileFromDisk: (recover?:boolean) => void;
  onImportPngFromDisk: () => void;
  onToggleFavorite: (idOrPath: string) => void;
  openLibrary:(page:string)=>void;
  onDeleteWork: (idOrPath: string) => void;
  onOpenPreferencesModal: () => void;
  onOpenGuideModal: () => void;
}

const specialtyCatalog = [
  "Pixel Art",
  "Animación 2D",
  "Sprites",
  "Game Dev",
  "Fantasía & Sci-Fi",
  "RPG",
  "JRPG",
  "Metroidvania",
  "Plataformas",
  "Aventura",
  "Roguelike",
  "Puzles",
  "Simulación",
  "Arcade",
  "Isométrico",
  "Top-down",
  "Vista lateral",
  "Perspectiva",
  "Tilesets",
  "Autotiles",
  "Mapas",
  "Terrenos",
  "Fondos",
  "Parallax",
  "Interiores",
  "Paisajes",
  "Arquitectura",
  "Naturaleza",
  "Bosques",
  "Océanos",
  "Desiertos",
  "Espacio",
  "Ciudades",
  "Ruinas",
  "Personajes",
  "Retratos",
  "Criaturas",
  "Monstruos",
  "Dragones",
  "Robots",
  "Animales",
  "Plantas",
  "Vehículos",
  "Objetos",
  "Armas",
  "Armaduras",
  "Inventarios",
  "Iconos",
  "Cursores",
  "Tipografía",
  "Interfaz",
  "HUD",
  "Emotes",
  "Avatares",
  "8-bit",
  "16-bit",
  "1-bit",
  "Game Boy",
  "NES",
  "SNES",
  "Paletas limitadas",
  "Monocromo",
  "Dithering",
  "Iluminación",
  "Sombras",
  "Contornos",
  "Texturas",
  "Efectos FX",
  "Partículas",
  "Agua",
  "Fuego",
  "Ciclos de caminar",
  "Ciclos de vuelo",
  "Ataques",
  "Idle",
  "Fantasía",
  "Ciencia ficción",
  "Cyberpunk",
  "Steampunk",
  "Terror"
];

const englishNames: Record<string,string> = {
  'col-heroes':'Characters and heroes','col-bosses':'Bosses and creatures','col-worlds':'Worlds and scenery',
  'col-props':'Items and icons','col-animation':'Animations','col-tiles':'Tiles and terrain',
  'first-light':'First light','rounded':'Rounded square','none':'Classic','clean':'Classic'
};
export const StudioHubView: React.FC<StudioHubViewProps> = ({
  profile,
  recentProjects,
  palettes,
  preferences,
  currentSpriteDataUrl,
  version,
  liveUpdateInfo,
  onUpdateProfile,
  onUpdatePreferences,
  onOpenWork,
  onCreateQuickProject,
  onOpenFileFromDisk,
  onImportPngFromDisk,
  onToggleFavorite,
  openLibrary,onDeleteWork,
  onOpenPreferencesModal
}) => {
  const [profileTab, setProfileTab] = useState(0);
  const [mini, setMini] = useState(false);
  const [hubTab, setHubTab] = useState<'gallery' | 'create' | 'artist' | 'system'>('gallery');
  const [systemSubTab, setSystemSubTab] = useState<'general' | 'accessibility' | 'visibility' | 'themes' | 'updates'>('general');

  const t = (es: string, en: string) => preferences.language === 'en' ? en : es;
  const tr = t;
  const localized = (id: string, spanish: string) => preferences.language === 'en'
    ? (englishNames[id] || (/^col-\d+$/.test(id) ? spanish : id.split('-').map(w => w.charAt(0).toUpperCase()+w.slice(1)).join(' '))) : spanish;
  const [list,setList]=useState(false)
  const [shelf,setShelf]=useState(false)
  const [galleryFilter, setGalleryFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'favorites' | 'recent' | 'name' | 'size'>('recent');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [tagFilter, setTagFilter] = useState('');
  const [newThemeName, setNewThemeName] = useState<string>(t('Mi tema','My theme'));
  const [openCardMenuId, setOpenCardMenuId] = useState<string | null>(null);

  const [showNewCollectionForm, setShowNewCollectionForm] = useState<boolean>(false);
  const [newColName, setNewColName] = useState<string>('');
  const [newColIcon, setNewColIcon] = useState<string>('⚔');
  const [newColColor, setNewColColor] = useState<string>('#A855F7');

  const [cropperModal, setCropperModal] = useState<{
    mode: 'avatar' | 'banner';
    sourceDataUrl: string;
  } | null>(null);

  const [sizeCategory, setSizeCategory] = useState<'all' | CanvasSizePreset['category']>('all');
  const [newName, setNewName] = useState<string>(t('Nuevo proyecto','New project'));
  const [newWidth, setNewWidth] = useState<number>(48);
  const [newHeight, setNewHeight] = useState<number>(48);
  const [newPaletteId, setNewPaletteId] = useState<string>(palettes[0]?.id || 'tesela-32');
  const [newBgType, setNewBgType] = useState<'transparent' | 'solid'>('transparent');
  const [newBgColor, setNewBgColor] = useState<string>('#181C26');

  const [localUpdateCheck, setLocalUpdateCheck] = useState<UpdateStatus | null>(null);
  const [installBusy, setInstallBusy] = useState(false);
  const [installError, setInstallError] = useState('');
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

  const xpInfo = useMemo(() => computeArtistXpInfo(profile), [profile]);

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
    const cur = profile.badges || [];
    const next = cur.includes(badgeId)
      ? cur.filter((b) => b !== badgeId)
      : [...cur, badgeId];
    onUpdateProfile({
      ...profile,
      badges: next
    });
  };

  const equippedBadgesList = useMemo(() => {
    const ids = profile.badges || [];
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
  const bannerHeightPx = Math.max(240, Math.min(500, profile.bannerHeightPx || 270));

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
      profile.bannerImageDataUrl || rawOriginal;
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
          className="hub-banner-sharp-image fit-cover"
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
      className={`studio-hub-v2 home-shell radius-${borderRadiusMode} ${
        preferences.hubAmbientGlow !== false ? 'with-ambient-glow' : ''
      }`}
      onClick={() => setOpenCardMenuId(null)}
    >
      <header className="home-bar">
        <button className="home-brand" onClick={()=>setHubTab('gallery')} aria-label={t('Inicio','Home')}>{hubTab !== 'gallery' ? '← ' : ''}{t('Inicio','Home')}</button>
        <div className="home-tools">
        <button data-settings onClick={()=>setHubTab('system')} aria-label={t('Configuración','Settings')}><ActionSvg name="settings" size={20}/></button>
        <button className="home-account" aria-expanded={mini} onClick={()=>setMini(!mini)}><PixelAvatarBadge profile={profile} size={30}/>{profile.displayName}</button>
        {mini && <div className={'home-mini mini-'+(profile.profileCardTheme || 'royal-gold')}><div className="mini-heading"><PixelAvatarBadge profile={profile} size={50}/><div><strong>{profile.displayName}</strong><span>{profile.title} · {t('Nivel','Level')} {xpInfo.level}</span></div></div><small>{xpInfo.xpInCurrentLevel} / 500 XP · {recentProjects.length} {t('obras','works')}</small>
          <div className="mini-specialties">{(profile.specialtyTags||[]).slice(0,4).map(tag=><span key={tag}>#{tag}</span>)}</div>
          {profile.motto && <em>{profile.motto}</em>}
          <progress aria-label={t('Progreso de nivel','Level progress')} value={xpInfo.xpInCurrentLevel} max={500}/><button onClick={()=>{setHubTab('artist');setMini(false)}}>{t('Ver perfil','View profile')} →</button></div>}</div>
      </header>
      <main key={hubTab} className={'hub-content-stage home-stage page-'+hubTab}>
        {hubTab === 'gallery' && (
          <>
              <nav className="rail5">
              <h3>{t('Biblioteca','Library')}</h3>
              {['all','favorites','animated','scenes'].map((key,i)=><button key={key} aria-current={key===galleryFilter} onClick={()=>setGalleryFilter(key)}>
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"><path d={['M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z','M12 21 4 13C-2 5 7 1 12 7c5-6 14-2 8 6z','M3 4h18v16H3zM10 9l5 3-5 3z','M3 4h18v16H3zM3 17l6-7 5 6 3-3 4 5'][i]}/></svg>
              {[t('Todas las obras','All artwork'),t('Favoritos','Favorites'),t('Animaciones','Animations'),t('Gran formato','Large canvas')][i]}</button>)}
              <button onClick={()=>openLibrary('Recursos')}>{t('Recursos','Resources')}</button>
              <button onClick={()=>openLibrary('Papelera')}>{t('Papelera','Trash')}</button>
              <h3>{t('Colecciones','Collections')}</h3>
              {collections.map(c=><button key={c.id} aria-current={galleryFilter===c.id} onClick={()=>setGalleryFilter(c.id)} onDragOver={e=>e.preventDefault()} onDrop={e=>{
                const item=recentProjects.find(w=>w.filePath===e.dataTransfer.getData('work'))
                if(item&&!getWorkCollectionIds(profile,item).includes(c.id))onUpdateProfile(toggleWorkInCollection(profile,item,c.id))
              }}><i/>{localized(c.id,c.name)}</button>)}
              <button onClick={()=>setShelf(!shelf)}>{shelf?'−':'＋'} {t('Gestionar','Manage')}</button>
              <button className="profile5" onClick={()=>setHubTab('artist')}>{t('Mi perfil','My profile')} ↗</button>
              </nav>
              <div className="home-library-heading"><h1>{t('Mi biblioteca','My library')}</h1><div>
                <button onClick={()=>onOpenFileFromDisk(true)}>{t('Recuperar','Recover')}</button>
                <button onClick={()=>onOpenFileFromDisk()}>{t('Abrir archivo','Open file')}</button>
                <button onClick={onImportPngFromDisk}>{t('Importar imagen','Import image')}</button>
                <button className="btn-primary" data-new-canvas onClick={()=>setHubTab('create')}>＋ {t('Nuevo lienzo','New canvas')}</button>
              </div></div>
              <section className="hub-hero-banner-v3" style={heroBannerStyle}>
                {renderBannerArtworkBackdrop()}
                <BannerAmbientParticles effect={profile.bannerParticleEffect} />

                {preferences.customGreeting && <span className="home-greeting">{preferences.customGreeting}</span>}
                <div className="home-banner-art" aria-hidden="true" hidden={hasCustomBannerImage} />
                <div className="hub-hero-bottom-scrim"><div className="hub-hero-identity"><PixelAvatarBadge profile={profile} size={76}/>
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
                          {tr("⭐ Nv.", "⭐ Lv.")} {xpInfo.level} · {xpInfo.totalXp} XP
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
                              {b.icon} <strong>{localized(b.id,b.title)}</strong>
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
            {shelf && (
              <section className="hub-collections-section" style={{order:0}}>
                <div className="hub-collections-header">
                  <div>
                    <strong>{t('Colecciones','Collections')}</strong>

                  </div>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    {showNewCollectionForm ? (
                      <div className="inline-new-collection-form">
                        <select
                          value={newColIcon}
                          onChange={(e) => setNewColIcon(e.target.value)}
                          className="subtool-select"
                        >
                          {['🎞','🌿','🧭','🔮','🪐','🧱','🌊','🐾','🛸','🏹','🦋','☄','⚔', '🐉', '🏯', '💎', '🚀', '🌸', '🔥', '👑', '🎮', '🧪'].map((ic) => (
                            <option key={ic} value={ic}>
                              {ic}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          placeholder={t('Nombre de colección…','Collection name…')}
                          maxLength={60} value={newColName}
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
                        <button type="button" className="btn-primary" disabled={!newColName.trim()} onClick={handleCreateCollection}>
                          {tr("Guardar", "Save")}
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
                        {t('＋ Nueva colección','＋ New collection')}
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
                        key={col.id} role="button" tabIndex={0} aria-pressed={isSelected} onKeyDown={e=>{if(e.target===e.currentTarget && (e.key==='Enter'||e.key===' ')){e.preventDefault();setGalleryFilter(isSelected ? 'all' : col.id)}}}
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
                            <strong>{localized(col.id,col.name)}</strong>
                            <small>{colWorks.length} {colWorks.length === 1 ? t('obra','work') : t('obras','works')}</small>
                          </div>
                          {collections.length > 1 && /^col-\d+$/.test(col.id) && (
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
                            <span className="collection-empty-tag">{tr("Sin sprites asignados", "No sprites assigned")}</span>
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
                  <strong>{tr("⭐ Vitrina de Obras Destacadas", "⭐ Featured artwork")}</strong>
                  <small>{tr("Fija hasta 3 obras estrella desde el menú ⋯ de cualquier tarjeta", "Pin up to three artworks from their card menus")}</small>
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
                          {fw.width}×{fw.height} px · {fw.frameCount}f · {fw.layerCount} {tr("capas", "layers")}
                        </small>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className="hub-gallery-showcase-section" style={{order:preferences.libraryFirst!==false?1:4}}><h2>{t('Mis obras','My artwork')}</h2>
              <div className="hub-gallery-toolbar-v2">
                <button className="view5" onClick={()=>setList(!list)}>{list?t("Cuadrícula","Grid"):t("Lista","List")}</button><div className="segmented-group">
                  <button
                    type="button"
                    className={galleryFilter === 'all' ? 'active' : ''}
                    onClick={() => setGalleryFilter('all')}
                  >
                    {tr("Todos (", "All (")}{recentProjects.length})
                  </button>
                  <button
                    type="button"
                    className={galleryFilter === 'favorites' ? 'active' : ''}
                    onClick={() => setGalleryFilter('favorites')}
                  >
                    {tr("♥ Favoritos (", "♥ Favorites (")}{favCount})
                  </button>
                  <button
                    type="button"
                    className={galleryFilter === 'animated' ? 'active' : ''}
                    onClick={() => setGalleryFilter('animated')}
                  >
                    {tr("🎬 Animados", "Animated")}
                  </button>
                  <button
                    type="button"
                    className={galleryFilter === 'scenes' ? 'active' : ''}
                    onClick={() => setGalleryFilter('scenes')}
                  >
                    {tr("🖼 Gran Formato", "Large canvas")}
                  </button>
                </div>

                <input
                  type="text"
                  className="gallery-search-input"
                  placeholder={t('Buscar una obra…','Search artwork…')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />

                <select
                  className="subtool-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                >
                  <option value="favorites">{tr("Favoritos Primero", "Favorites first")}</option>
                  <option value="recent">{tr("Más Recientes", "Most recent")}</option>
                  <option value="name">{tr("Nombre (A–Z)", "Name (A–Z)")}</option>
                  <option value="size">Mayor Resolución</option>
                </select>

              </div>

              {filteredWorks.length === 0 ? (
                <div className="empty-gallery-box">
                  <p>
                    {recentProjects.length === 0
                      ? t('Aquí aparecerán tus obras. Crea tu primer lienzo para empezar.','Your artwork will appear here. Create a canvas to get started.')
                      : t('No hay obras que coincidan.','No matching artwork.')}
                  </p>
                </div>
              ) : (
                <div className={`hub-works-grid-v2 ${list?'list5':''} cards-${cardSize}`}>
                  {filteredWorks.map((work) => {
                    const cardKey = work.id + work.filePath;
                    const isFeatured = (profile.featuredWorkIds || []).includes(work.id);
                    const isMenuOpen = openCardMenuId === cardKey;
                    const workCols = collections.filter((c) =>
                      getWorkCollectionIds(profile, work).includes(c.id)
                    );

                    return (
                      <div
                        key={cardKey} draggable onDragStart={e=>e.dataTransfer.setData('work',work.filePath)}
                        onContextMenu={e=>{e.preventDefault();setOpenCardMenuId(cardKey)}}
                        onDoubleClick={e=>{if(!(e.target as HTMLElement).closest('button,.hub-work-thumb-box'))onOpenWork(work.filePath)}}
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
                              {tr("Abrir en Editor", "Open in editor")}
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
                                    {tr("🗂 Asignar a Colección:", "Assign to collection")}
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
                                        {col.icon} {localized(col.id,col.name)}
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
                                        {tr("✂ Usar como Avatar...", "Use as avatar…")}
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
                                        {tr("🖼 Usar como Banner...", "Use as banner…")}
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
                                    {tr("🗑 Eliminar de Galería", "Remove from library")}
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
                <h2>{tr("✨ Crear Nuevo Sprite o Escena Pixel Art", "New canvas")}</h2>
                <small>
                  {tr("Elige entre", "Choose from")} {ALL_CANVAS_SIZE_PRESETS.length} {tr("formatos optimizados o define dimensiones personalizadas hasta 1024×1024 px.", "presets or set a custom size up to 1024×1024 px.")}
                </small>
              </div>
            </div>

            <div className="hub-create-split">
              <div className="hub-create-left">
                <div className="hub-cat-pills">
                  {(
                    [
                      ['all', t('Todos (22)','All (22)')],
                      ['micro', t('Micro / Iconos','Micro / Icons')],
                      ['sprite', t('Personajes','Characters')],
                      ['tile', 'Tilesets / Iso'],
                      ['pixelart', t('Escenas / Gran Formato','Scenes / Large canvas')]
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
                  <label>{tr("Nombre del Proyecto", "Project name")}</label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                  />
                </div>

                <div className="form-grid-2" style={{ alignItems: 'flex-end' }}>
                  <div className="form-row">
                    <label>{tr("Ancho (1–1024 px)", "Width (1–1024 px)")}</label>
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
                    <label>{tr("Alto (1–1024 px)", "Height (1–1024 px)")}</label>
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
                    <label>{tr("Paleta de Colores Inicial", "Starting palette")}</label>
                    <select
                      value={newPaletteId}
                      onChange={(e) => setNewPaletteId(e.target.value)}
                    >
                      {palettes.map((pal) => (
                        <option key={pal.id} value={pal.id}>
                          {pal.name} ({pal.colors.length} {tr("colores)", "colors)")}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-row">
                    <label>{tr("Fondo del Lienzo", "Canvas background")}</label>
                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                      <select
                        value={newBgType}
                        onChange={(e) => setNewBgType(e.target.value as 'transparent' | 'solid')}
                      >
                        <option value="transparent">{tr("Transparente (Ajedrez)", "Transparent")}</option>
                        <option value="solid">{tr("Color Sólido", "Solid color")}</option>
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
                  {tr("✨ Crear Lienzo (", "Create canvas (")}{newWidth}×{newHeight} px)
                </button>
              </div>
            </div>
          </section>
        )}

        {hubTab === 'artist' && (
          <section className="hub-panel-card">
            <h1>{t('Perfil del artista','Artist profile')}</h1>
            <nav className="home-tabs">{[t('Identidad','Identity'),t('Avatar y marco','Avatar and frame'),'Banner',t('Medallas','Badges'),t('Recompensas','Rewards')].map((label,i)=><button key={i} aria-pressed={profileTab===i} onClick={()=>setProfileTab(i)}>{label}</button>)}</nav>
            {profileTab===4 && <section className="home-rewards"><h2>{t('Progreso y recompensas','Progress and rewards')} · {xpInfo.totalXp} XP</h2><p>{t('125 XP por editar cada obra por primera vez. 50 XP por volver otro día. Cada 500 XP subes un nivel.','125 XP for the first edit of each work. 50 XP for returning on another day. Every 500 XP earns a level.')}</p>{Array.from({length:17},(_,i)=><p key={i}><b>{t('Nivel','Level')} {i+1}</b>　{rewardGroups.flatMap(group=>group.filter(item=>requiredLevel(item.id)===i+1).map(item=>localized(item.id,item.label))).join(' · ')}</p>)}</section>}
            {profileTab===0 && <label className="home-card-style">{t('Estilo del mini perfil','Mini profile style')} <select value={profile.profileCardTheme||'royal-gold'} onChange={e=>onUpdateProfile({...profile,profileCardTheme:e.target.value as ArtistProfile['profileCardTheme']})}>{rewardGroups[0].map(item=><option key={item.id} value={item.id} disabled={requiredLevel(item.id)>xpInfo.level}>{localized(item.id,item.label)} · Lv. {requiredLevel(item.id)}</option>)}</select></label>}
            <div className="hub-hero-banner-v3" style={{ ...heroBannerStyle, marginBottom: '12px' }}>
              {renderBannerArtworkBackdrop()}
              <BannerAmbientParticles effect={profile.bannerParticleEffect} />
              <div className="hub-hero-top-bar" style={{ position: 'relative', zIndex: 3 }}>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <span className="artist-xp-level-pill">
                    {tr("⭐ Nivel", "Level")} {xpInfo.level} ({xpInfo.autoRank}) · {xpInfo.totalXp} XP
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
                            {b.icon} <strong>{localized(b.id,b.title)}</strong>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <div hidden={profileTab!==1} className="fx-section">
                <h4>{tr("Marco de Avatar: 7 Formas, 12 Efectos, 10 Adornos y Calibre", "Avatar frame")}</h4>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={openAvatarCropperFromPc}
                  >
                    {tr("📁 Subir Foto y Escoger Recorte...", "Upload photo…")}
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
                      {tr("✂ Reencuadrar Avatar (Con Tope)", "Reframe avatar")}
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
                      {tr("✨ Usar Sprite Activo", "Use current sprite")}
                    </button>
                  )}
                </div>

                <div className="form-row">
                  <label>{tr("Forma Geométrica del Marco (7 Formas)", "Frame shape")}</label>
                  <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                    {AVATAR_SHAPE_OPTIONS.map((sh) => (
                      <button
                        key={sh.id} disabled={xpInfo.level < requiredLevel(sh.id)}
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
                        {localized(sh.id,sh.label)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-row" style={{ marginTop: '8px' }}>
                  <label>{tr("Efecto Especial Animado del Marco (12 Estilos)", "Animated frame effect")}</label>
                  <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                    {AVATAR_FRAME_EFFECTS.map((fx) => (
                      <button
                        key={fx.id} disabled={xpInfo.level < requiredLevel(fx.id)}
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
                        {localized(fx.id,fx.label)}{xpInfo.level < requiredLevel(fx.id) && ` · Lv. ${requiredLevel(fx.id)}`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-row" style={{ marginTop: '8px' }}>
                  <label>{tr("Adorno / Insignia Superior del Marco (10 Adornos)", "Frame ornament")}</label>
                  <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                    {AVATAR_CORNER_ORNAMENTS.map((orn) => (
                      <button
                        key={orn.id} disabled={xpInfo.level < requiredLevel(orn.id)}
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
                        {orn.icon} {localized(orn.id,orn.label)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="hub-editor-grid-3" style={{ marginTop: '10px' }}>
                  <div className="form-row">
                    <label>{tr("Grosor Borde (", "Border width (")}{profile.avatarBorderWidth ?? 3} px)</label>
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
                    <label>{tr("Intensidad Halo (", "Glow intensity (")}{profile.avatarGlowIntensity ?? 65}%)</label>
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
                  <label>{tr("Avatares Pixel Art Integrados", "Built-in avatars")}</label>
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
                        <span>{localized(av.id,av.label)}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div hidden={profileTab!==2} className="fx-section">
                <h4>{tr("Banner Vertical, Imagen Completa y Partículas", "Banner and particles")}</h4>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={openBannerCropperFromPc}
                  >
                    {tr("🖼 Subir Imagen de Banner...", "Upload banner…")}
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
                        {tr("✂ Encuadrar Banner", "Reframe banner")}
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
                        {tr("✕ Quitar", "Remove")}
                      </button>
                    </>
                  )}
                </div>

                <div className="form-row">
                  <label>
                    {tr("Altura Vertical del Banner (", "Banner height (")}{bannerHeightPx} {tr("px · Más alto para ilustraciones verticales)", "px)")}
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
                  <label>{tr("Efecto Ambiental de Partículas sobre el Banner", "Particle effect")}</label>
                  <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                    {BANNER_PARTICLE_EFFECTS.map((pe) => (
                      <button
                        key={pe.id} disabled={xpInfo.level < requiredLevel(pe.id)}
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
                        {localized(pe.id,pe.label)}{xpInfo.level < requiredLevel(pe.id) && ` · Lv. ${requiredLevel(pe.id)}`}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-row" style={{ marginTop: '8px' }}>
                  <label>
                    {tr("Contraste Inferior para Texto sobre el Banner (", "Banner shading (")}{profile.bannerOverlayDim ?? 24}%)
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
                    <label>{tr("Colores de Insignia y Borde", "Badge and border colors")}</label>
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
                    <label>{tr("Patrón Base (sin imagen)", "Background pattern")}</label>
                    <select
                      value={profile.bannerPattern || 'mosaic'}
                      onChange={(e) =>
                        onUpdateProfile({
                          ...profile,
                          bannerPattern: e.target.value as ArtistProfile['bannerPattern']
                        })
                      }
                    >
                      <option value="mosaic">{tr("Mosaico Pixelado", "Pixel mosaic")}</option>
                      <option value="grid">{tr("Retícula Técnica", "Technical grid")}</option>
                      <option value="waves">{tr("Ondas Diagonales", "Diagonal waves")}</option>
                      <option value="solid">{tr("Degradado Limpio", "Smooth gradient")}</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            <div hidden={profileTab!==3} className="fx-section" style={{ marginTop: '12px' }}>
              <h4>{tr("Vitrina de Medallas e Insignias Coleccionables (15 Medallas Equipables)", "Collectible badges")}</h4>
              <div className="collectible-medals-grid">
                {COLLECTIBLE_PROFILE_BADGES.map((badge) => {
                  const isEquipped = (
                    profile.badges || []
                  ).includes(badge.id);
                  return (
                    <button
                      key={badge.id} disabled={xpInfo.level < requiredLevel(badge.id)}
                      type="button"
                      className={`collectible-medal-card ${isEquipped ? 'equipped' : ''}`}
                      style={isEquipped ? { borderColor: badge.color } : undefined}
                      onClick={() => toggleEquipBadge(badge.id)}
                    >
                      <span className="medal-card-icon">{badge.icon}</span>
                      <span className="medal-card-label">{localized(badge.id,badge.title)}</span>
                      {isEquipped && <span className="medal-card-check">✓</span>}
                    </button>
                  );
                })}
              </div>
            </div>

            <div hidden={profileTab!==0} className="fx-section" style={{ marginTop: '12px' }}>
              <h4>{tr("Identidad Artística, Estado Creativo en Vivo y Ficha del Estudio", "Artist identity")}</h4>
              <div className="hub-editor-grid-3">
                <div className="form-row">
                  <label>{tr("Tu Nombre o Alias", "Display name")}</label>
                  <input
                    type="text"
                    value={profile.displayName}
                    onChange={(e) =>
                      onUpdateProfile({ ...profile, displayName: e.target.value })
                    }
                  />
                </div>
                <div className="form-row">
                  <label>{tr("Título / Rango Creativo", "Title")}</label>
                  <input
                    type="text"
                    value={profile.title}
                    onChange={(e) => onUpdateProfile({ ...profile, title: e.target.value })}
                  />
                </div>
                <div className="form-row">
                  <label>{tr("Estado Creativo en Vivo", "Current status")}</label>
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
                      placeholder={t('Diseñando personajes…','Designing characters…')}
                    />
                  </div>
                </div>
              </div>

              <div className="hub-editor-grid-3" style={{ marginTop: '8px' }}>
                <div className="form-row">
                  <label>{tr("Lema Creativo (Cita)", "Motto")}</label>
                  <input
                    type="text"
                    value={profile.motto || ''}
                    onChange={(e) => onUpdateProfile({ ...profile, motto: e.target.value })}
                  />
                </div>
                <div className="form-row">
                  <label>{tr("Meta o Proyecto Actual 🎯", "Current goal")}</label>
                  <input
                    type="text"
                    value={profile.currentGoal || ''}
                    onChange={(e) =>
                      onUpdateProfile({ ...profile, currentGoal: e.target.value })
                    }
                  />
                </div>
                <div className="form-row">
                  <label>{tr("Ubicación o Nombre de tu Estudio 📍", "Studio location")}</label>
                  <input
                    type="text"
                    value={profile.locationOrStudio || ''}
                    onChange={(e) =>
                      onUpdateProfile({ ...profile, locationOrStudio: e.target.value })
                    }
                    placeholder={t('Ej. Estudio Indie Pixel','e.g. Indie Pixel Studio')}
                  />
                </div>
              </div>

              <div className="form-row" style={{ marginTop: '8px' }}>
                <label>{tr("Biografía del Estudio", "Biography")}</label>
                <input
                  type="text"
                  value={profile.bio}
                  onChange={(e) => onUpdateProfile({ ...profile, bio: e.target.value })}
                />
              </div>

              <div className="form-row" style={{ marginTop: '8px' }}>
                <label>{tr("Etiquetas de Especialidad", "Specialties")}</label>
                <input type="search" aria-label={t('Filtrar etiquetas','Filter tags')} placeholder={t('Buscar especialidad…','Search specialties…')} value={tagFilter} onChange={e=>setTagFilter(e.target.value)}/>
                <div className="specialty-picker">
                  {Array.from(new Set([...(profile.specialtyTags || []), ...specialtyCatalog])).filter(tag=>tag.toLocaleLowerCase().includes(tagFilter.trim().toLocaleLowerCase())).map(tag=>{
                    const selected = profile.specialtyTags || [];
                    const active = selected.includes(tag);
                    return <button type="button" key={tag} aria-pressed={active} onClick={()=>onUpdateProfile({...profile,specialtyTags:active ? selected.filter(value=>value!==tag) : [...selected,tag]})}>{active && '✓ '}{tag}</button>;
                  })}
                </div>
              </div>
            </div>
          </section>
        )}

        {hubTab === 'system' && (
          <section className="hub-panel-card">
            <h1>{t('Configuración','Settings')}</h1>
            <nav className="home-tabs">{(['general','themes','visibility','accessibility','updates'] as const).map((id,i)=><button key={id} aria-pressed={systemSubTab===id} onClick={()=>setSystemSubTab(id)}>{['General',t('Apariencia','Appearance'),t('Visibilidad','Visibility'),t('Accesibilidad','Accessibility'),t('Sistema','System')][i]}</button>)}</nav>
            {systemSubTab==='accessibility' && <div className="home-general">
              {([['reduceMotion','Reducir animaciones','Reduce motion'],['strongFocus','Resaltar foco de teclado','Highlight keyboard focus'],['spaciousControls','Controles más amplios','Roomier controls']] as const).map(([key,es,en])=><label key={key}>{t(es,en)}<input type="checkbox" checked={Boolean(preferences[key])} onChange={e=>onUpdatePreferences({...preferences,[key]:e.target.checked})}/></label>)}
            </div>}
            {systemSubTab==='general' && <div className="home-general"><label>{t('Idioma del menú','Menu language')}<select value={preferences.language} onChange={e=>onUpdatePreferences({...preferences,language:e.target.value as 'es'|'en'})}><option value="es">Español</option><option value="en">English</option></select></label><label>{t('Autoguardado','Autosave')}<input type="checkbox" checked={preferences.autosaveEnabled!==false} onChange={e=>onUpdatePreferences({...preferences,autosaveEnabled:e.target.checked})}/></label><label>{t('Intervalo','Interval')}<select value={preferences.autosaveIntervalSec} onChange={e=>onUpdatePreferences({...preferences,autosaveIntervalSec:Number(e.target.value)})}>{[5,10,15,30,60].map(n=><option key={n} value={n}>{n} s</option>)}</select></label></div>}
            {systemSubTab === 'visibility' && (
              <div className="form-grid-2">
                <div className="fx-section">
                  <h4>{tr("1. ¿Qué Elementos Quieres Ver al Abrir un Lienzo?", "Editor visibility")}</h4>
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
                      {tr("✨ Interfaz Limpia (Recomendado)", "Essential controls")}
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
                      {tr("🧘 Modo Zen (Solo Lienzo)", "Canvas only")}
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
                      {tr("🎛 Mostrar Todos los Módulos", "All controls")}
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
                      {tr("Accesos rápidos en barra superior (Deshacer / Exportar)", "Toolbar shortcuts")}
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showSubtoolbar}
                        onChange={(e) => updateEditorVis({ showSubtoolbar: e.target.checked })}
                      />
                      {tr("Sub-barra contextual de herramienta activa", "Contextual tool options")}
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showLayerQuickJump}
                        onChange={(e) => updateEditorVis({ showLayerQuickJump: e.target.checked })}
                      />
                      {tr("Selector rápido de capa en sub-barra", "Quick layer selector")}
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showBrushControls}
                        onChange={(e) => updateEditorVis({ showBrushControls: e.target.checked })}
                      />
                      {tr("Selector de punta, grosor y Pixel-Perfect", "Brush shape and size")}
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showInkAndDither}
                        onChange={(e) => updateEditorVis({ showInkAndDither: e.target.checked })}
                      />
                      {tr("Selectores de Tinta y Matriz de Trama (Dither)", "Ink and dithering")}
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showSymmetryControls}
                        onChange={(e) =>
                          updateEditorVis({ showSymmetryControls: e.target.checked })
                        }
                      />
                      {tr("Botones de Simetría (H / V / Radial)", "Symmetry controls")}
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showGridAndTiledControls}
                        onChange={(e) =>
                          updateEditorVis({ showGridAndTiledControls: e.target.checked })
                        }
                      />
                      {tr("Controles de Cuadrícula, Mosaico y Papel Cebolla", "Grid, tiles and onion skin")}
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showPixelRulers}
                        onChange={(e) => updateEditorVis({ showPixelRulers: e.target.checked })}
                      />
                      <strong>{tr("Reglas Graduadas de Píxeles (X / Y)", "Pixel rulers")}</strong>
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showCompositionGuides}
                        onChange={(e) =>
                          updateEditorVis({ showCompositionGuides: e.target.checked })
                        }
                      />
                      <strong>{tr("Guías de Composición (Tercios y Centro)", "Composition guides")}</strong>
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showReferenceWindow}
                        onChange={(e) =>
                          updateEditorVis({ showReferenceWindow: e.target.checked })
                        }
                      />
                      <strong>{tr("Ventana Flotante de Imagen de Referencia", "Reference image")}</strong>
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
                      {tr("Nombres junto a los iconos de herramientas", "Tool labels")}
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
                      {tr("Banner de ayuda rápida sobre el lienzo", "Canvas hints")}
                    </label>
                  </div>
                </div>

                <div className="fx-section">
                  <h4>{tr("2. Barra Inferior del Lienzo y Bloques de la Portada", "Canvas footer")}</h4>
                  <div className="visibility-checkbox-grid">
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showBottomActionDock}
                        onChange={(e) =>
                          updateEditorVis({ showBottomActionDock: e.target.checked })
                        }
                      />
                      {tr("Barra inferior del lienzo completa", "Canvas toolbar")}
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showTelemetryPod}
                        onChange={(e) => updateEditorVis({ showTelemetryPod: e.target.checked })}
                      />
                      {tr("Pod de Coordenadas XY y color bajo el cursor", "Coordinates and sampled color")}
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showSelectionPod}
                        onChange={(e) => updateEditorVis({ showSelectionPod: e.target.checked })}
                      />
                      {tr("Pod de Selección y Portapapeles", "Selection and clipboard")}
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showNudgePod}
                        onChange={(e) => updateEditorVis({ showNudgePod: e.target.checked })}
                      />
                      {tr("Pod de Desplazamiento 1px", "Nudge controls")}
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={editorVis.showZoomPod}
                        onChange={(e) => updateEditorVis({ showZoomPod: e.target.checked })}
                      />
                      {tr("Pod de Control de Zoom", "Zoom controls")}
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
                      {tr("Cruz guía del cursor (Crosshair)", "Cursor crosshair")}
                    </label>
                  </div>

                  <h4 style={{ marginTop: '14px' }}>{tr("3. ¿Qué Ver en la Portada de Inicio?", "Library sections")}</h4>
                  <div className="visibility-checkbox-grid">
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={visibleSections.showCollectionsBar !== false}
                        onChange={(e) => updateHubVis({ showCollectionsBar: e.target.checked })}
                      />
                      {tr("Estantería de Colecciones de Sprites", "Sprite collections")}
                    </label>
                    <label className="checkbox-line">
                      <input
                        type="checkbox"
                        checked={visibleSections.showFeaturedVitrina !== false}
                        onChange={(e) => updateHubVis({ showFeaturedVitrina: e.target.checked })}
                      />
                      {tr("Vitrina de Obras Destacadas (⭐)", "Featured artwork")}
                    </label>
                  </div>
                </div>
              </div>
            )}

            {systemSubTab === 'themes' && (
              <div className="form-grid-2">
                <div className="fx-section">
                  <h4>{tr("1. Decoraciones Visuales de la Interfaz y Disposición", "Interface appearance")}</h4>
                  <div className="form-grid-2">
                    <div className="form-row">
                      <label>{tr("Decoración de Bordes y Paneles", "Borders and panels")}</label>
                      <select
                        value={preferences.uiBorderDecoration || 'clean'}
                        onChange={(e) =>
                          onUpdatePreferences({
                            ...preferences,
                            uiBorderDecoration: e.target.value as UiBorderDecoration
                          })
                        }
                      >
                        <option value="clean">{tr("Limpio de Estudio (Estándar)", "Classic")}</option>
                        <option disabled={xpInfo.level < requiredLevel('neon-glow')} value="neon-glow">{tr("⚡ Resplandor Neón de Acento", "Neon glow")}</option>
                        <option disabled={xpInfo.level < requiredLevel('gold-trim')} value="gold-trim">{tr("👑 Fileteado Real Dorado", "Golden trim")}</option>
                        <option disabled={xpInfo.level < requiredLevel('glass-crystal')} value="glass-crystal">{tr("💎 Cristal Esmerilado", "Frosted glass")}</option>
                        <option disabled={xpInfo.level < requiredLevel('pixel-corners')} value="pixel-corners">{tr("🕹 Biselado Arcade Retro", "Arcade bevel")}</option>
                      </select>
                    </div>

                    <div className="form-row">
                      <label>{tr("Textura Ambiental de Fondo", "Background texture")}</label>
                      <select
                        value={preferences.uiBackdropPattern || 'nebula'}
                        onChange={(e) =>
                          onUpdatePreferences({
                            ...preferences,
                            uiBackdropPattern: e.target.value as UiBackdropPattern
                          })
                        }
                      >
                        <option value="nebula">{tr("🌌 Brillo Nebulosa Suave", "Soft nebula")}</option>
                        <option disabled={xpInfo.level < requiredLevel('dots')} value="dots">{tr("⠿ Matriz de Micropuntos", "Microdots")}</option>
                        <option disabled={xpInfo.level < requiredLevel('grid')} value="grid">{tr("▦ Retícula Técnica Sutil", "Technical grid")}</option>
                        <option disabled={xpInfo.level < requiredLevel('scanlines')} value="scanlines">{tr("📺 Scanlines Retro CRT", "CRT scanlines")}</option>
                        <option disabled={xpInfo.level < requiredLevel('solid')} value="solid">{tr("⬛ Sólido Puro", "Solid")}</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-grid-2" style={{ marginTop: '10px' }}>
                    <label>{t('Orden del inicio','Home order')}<select value={preferences.libraryFirst!==false?'works':'collections'} onChange={e=>onUpdatePreferences({...preferences,libraryFirst:e.target.value==='works'})}><option value="collections">{t('Colecciones primero','Collections first')}</option><option value="works">{t('Obras primero','Artwork first')}</option></select></label>
                    <div className="form-row">
                      <label>{tr("Tamaño de Tarjetas de Obras", "Artwork card size")}</label>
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
                        <option value="medium">{tr("Mediano Equilibrado", "Medium")}</option>
                        <option value="compact">{tr("Compacto", "Compact")}</option>
                      </select>
                    </div>
                  </div>

                  <div className="form-row" style={{ marginTop: '10px' }}>
                    <label>{tr("Mensaje de Saludo en tu Portada", "Welcome message")}</label>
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
                  <h4>{tr("2. Temas del Estudio (10 Estilos) y Laboratorio de 8 Canales", "Themes and custom colors")}</h4>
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
                          <strong>{localized(t.id,t.name)}</strong>
                          <small>{preferences.language === 'es' ? t.desc : ''}</small>
                        </div>
                      </button>
                    ))}
                  </div>

                  <div className="form-row" style={{ marginTop: '10px' }}>
                    <label>{tr("Color de Acento Principal", "Accent color")}</label>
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
                      <strong>{tr("Editor Avanzado de 8 Canales de Color UI", "Custom interface colors")}</strong>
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
                            {tr("+ Guardar Tema", "Save theme")}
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
                <div className="pixsy-release-heading">
                  <h2>{t('Actualizaciones','Updates')}</h2>
                  {effectiveUpdate?.releaseUrl && <button className="btn-secondary" onClick={()=>api.openExternalUrl(effectiveUpdate.releaseUrl!)}>{t('Ver en GitHub','View on GitHub')} ↗</button>}
                </div>
                <div className="update-versions-row">
                  <div className="update-ver-box"><small>{t('Instalada','Installed')}</small><strong>v{version}</strong></div>
                  <div className="update-ver-box latest"><small>GitHub Releases</small><strong>{effectiveUpdate && !effectiveUpdate.checking && !effectiveUpdate.error ? 'v'+effectiveUpdate.latestVersion : '—'}</strong></div>
                </div>
                <p role="status" aria-live="polite">{installError || (installBusy
                  ? t('Descargando la actualización. El editor volverá a abrirse al terminar.','Downloading the update. The editor will reopen when finished.')
                  : effectiveUpdate?.checking ? t('Consultando GitHub…','Checking GitHub…')
                  : effectiveUpdate?.error ? t('No se pudo consultar GitHub. Vuelve a intentarlo.','GitHub could not be reached. Please try again.')
                  : effectiveUpdate?.available ? t('Hay una actualización disponible.','An update is available.')
                  : effectiveUpdate ? t('Tienes la versión más reciente.','You have the latest release.')
                  : t('Consulta si hay una versión nueva.','Check for a new release.'))}</p>
                <div className="pixsy-release-actions">
                  <button type="button" className="btn-secondary" disabled={installBusy || effectiveUpdate?.checking} onClick={async()=>{
                    setInstallError('');
                    setLocalUpdateCheck({ checking:true,available:false,currentVersion:version,latestVersion:version });
                    try { setLocalUpdateCheck(await api.checkUpdates()); }
                    catch { setLocalUpdateCheck({ checking:false,available:false,currentVersion:version,latestVersion:version,error:'offline' }); }
                  }}>{t('Buscar actualización','Check for updates')}</button>
                  {effectiveUpdate?.available && effectiveUpdate.downloadUrl && <button type="button" className="btn-primary" disabled={installBusy} onClick={async()=>{
                    setInstallBusy(true);
                    setInstallError('');
                    try {
                      const result=await api.installUpdate(effectiveUpdate.downloadUrl!);
                      if (!result.started) throw new Error(result.error || t('No se pudo iniciar la instalación.','Installation could not start.'));
                    } catch (error) {
                      setInstallBusy(false);
                      setInstallError(String(error));
                    }
                  }}>{installBusy ? t('Actualizando…','Updating…') : t('Actualizar a','Update to')+' v'+effectiveUpdate.latestVersion}</button>}
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      {cropperModal && (
        <ImageCropperModal language={preferences.language}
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
