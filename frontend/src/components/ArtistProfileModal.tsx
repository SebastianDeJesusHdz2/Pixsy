import React, { useMemo, useState } from 'react';
import { api } from '../api';
import {
  ArtistProfile,
  AvatarCornerOrnament,
  AvatarFrameEffect,
  AvatarShape,
  BannerParticleEffect,
  RecentProjectItem,
  SpriteCollection,
  SpriteProject
} from '../types';
import { ImageCropperModal } from './ImageCropperModal';

export const AVATAR_SHAPE_OPTIONS: Array<{
  id: AvatarShape;
  label: string;
}> = [
  { id: 'circle', label: '● Círculo' },
  { id: 'rounded', label: '▢ Cuadrado Suave' },
  { id: 'diamond', label: '❖ Diamante' },
  { id: 'hexagon', label: '⬡ Hexágono' },
  { id: 'octagon', label: '⯃ Octágono' },
  { id: 'shield', label: '🛡 Escudo Real' },
  { id: 'pixel-box', label: '🕹 Marco Pixel' }
];

export const AVATAR_CORNER_ORNAMENTS: Array<{
  id: AvatarCornerOrnament;
  icon: string;
  label: string;
}> = [
  { id: 'none', icon: '—', label: 'Sin Adorno' },
  { id: 'crown', icon: '👑', label: 'Corona Real' },
  { id: 'star', icon: '⭐', label: 'Estrella Astral' },
  { id: 'bolt', icon: '⚡', label: 'Rayo Neón' },
  { id: 'gem', icon: '💎', label: 'Gema Cristal' },
  { id: 'flame', icon: '🔥', label: 'Llama Ígnea' },
  { id: 'sakura', icon: '🌸', label: 'Flor Sakura' },
  { id: 'wings', icon: '🪽', label: 'Alas Celestiales' },
  { id: 'sword', icon: '⚔', label: 'Espada Héroe' },
  { id: 'controller', icon: '🎮', label: 'Mando Retro' }
];

export const AVATAR_FRAME_EFFECTS: Array<{
  id: AvatarFrameEffect;
  label: string;
  desc: string;
}> = [
  { id: 'none', label: 'Clásico', desc: 'Marco limpio del color elegido' },
  { id: 'golden-crown', label: '👑 Corona Real', desc: 'Aro de oro real con destello' },
  { id: 'neon-pulse', label: '⚡ Halo Neón', desc: 'Resplandor cian y magenta eléctrico' },
  { id: 'cyber-circuit', label: '💠 Ciber-Anillo', desc: 'Borde holográfico futurista' },
  { id: 'sakura-bloom', label: '🌸 Aura Sakura', desc: 'Destello rosa cristalino' },
  { id: 'fire-ember', label: '🔥 Magma Ígneo', desc: 'Anillo ardiente de brasas' },
  { id: 'prismatic-rainbow', label: '🌈 Prismático RGB', desc: 'Gradiente cromático animado' },
  { id: 'emerald-jade', label: '🌿 Jade Esmeralda', desc: 'Aura verde mística de santuario' },
  { id: 'frost-crystal', label: '❄ Cristal Ártico', desc: 'Resplandor glaciar celeste' },
  { id: 'void-eclipse', label: '🌑 Eclipse Abisal', desc: 'Anillo púrpura de vacío astral' },
  { id: 'celestial-halo', label: '✨ Halo Celestial', desc: 'Doble aro radiante blanco y oro' },
  { id: 'arcade-gold', label: '🕹 Arcade Dorado', desc: 'Bisel doble de gabinete 16-bits' }
];

export const BANNER_PARTICLE_EFFECTS: Array<{
  id: BannerParticleEffect;
  label: string;
}> = [
  { id: 'none', label: 'Sin Efecto Ambiental' },
  { id: 'stars', label: '✨ Destellos Estelares' },
  { id: 'embers', label: '🔥 Brasas de Magma' },
  { id: 'sakura', label: '🌸 Pétalos Sakura' },
  { id: 'cyber-rain', label: '💧 Lluvia Digital Neón' },
  { id: 'pixel-dust', label: '❖ Polvo de Píxeles Dorados' }
];

export const COLLECTIBLE_PROFILE_BADGES: Array<{
  id: string;
  icon: string;
  title: string;
  color: string;
}> = [
  { id: 'first-light', icon: '🌅', title: 'Primera luz', color: '#f9bd73' },
  { id: 'cartographer', icon: '🧭', title: 'Cartógrafo', color: '#63d6ca' },
  { id: 'stargazer', icon: '🔭', title: 'Astrónomo', color: '#ba9aff' },
  { id: 'pixel-master', icon: '👑', title: 'Maestro del Píxel', color: '#F59E0B' },
  { id: 'sprite-forger', icon: '🔥', title: 'Forjador de Sprites', color: '#F43F5E' },
  { id: 'animator-2d', icon: '🎬', title: 'Animador 2D', color: '#38BDF8' },
  { id: 'rpg-architect', icon: '⚔', title: 'Arquitecto RPG', color: '#A855F7' },
  { id: 'world-builder', icon: '🌌', title: 'Creador de Mundos', color: '#10B981' },
  { id: 'crystal-palette', icon: '💎', title: 'Alquimista del Color', color: '#06B6D4' },
  { id: 'retro-legend', icon: '🕹', title: 'Leyenda 16-Bits', color: '#EAB308' },
  { id: 'speed-stroke', icon: '⚡', title: 'Trazo Pixel-Perfect', color: '#84CC16' },
  { id: 'dragon-tamer', icon: '🐉', title: 'Domador de Jefes', color: '#F97316' },
  { id: 'indie-vanguard', icon: '✨', title: 'Vanguardia Indie', color: '#EC4899' },
  { id: 'night-owl', icon: '🌙', title: 'Artista Nocturno', color: '#6366F1' },
  { id: 'tesela-founder', icon: '🏆', title: 'Coleccionista Pixsy', color: '#FBBF24' }
];

export const DEFAULT_SPRITE_COLLECTIONS: SpriteCollection[] = [
  {
    id: 'col-animation', name: 'Animaciones', icon: '🎞', color: '#ae97fd'
  },
  { id: 'col-tiles', name: 'Terrenos y mosaicos', icon: '🌿', color: '#83c775' },
  {
    id: 'col-heroes',
    name: 'Personajes y Héroes',
    icon: '⚔',
    color: '#38BDF8',
    description: 'Protagonistas, guerreros, magos y personajes jugables'
  },
  {
    id: 'col-bosses',
    name: 'Jefes y Criaturas',
    icon: '🐉',
    color: '#F43F5E',
    description: 'Dragones, mechas, bestias colosales y jefes finales'
  },
  {
    id: 'col-worlds',
    name: 'Escenarios y Mundos',
    icon: '🏯',
    color: '#10B981',
    description: 'Fondos panorámicos, paisajes pixel art y tilesets'
  },
  {
    id: 'col-props',
    name: 'Iconos, Armas y UI',
    icon: '💎',
    color: '#F59E0B',
    description: 'Objetos coleccionables, iconos e interfaz'
  }
];

export function getEffectiveCollections(profile: ArtistProfile): SpriteCollection[] {
  if (profile.collections && profile.collections.length > 0) {
    const extra = DEFAULT_SPRITE_COLLECTIONS.filter(c => ['col-animation','col-tiles'].includes(c.id) && !profile.collections!.some(saved => saved.id === c.id));
    return [...profile.collections,...extra];
  }
  return DEFAULT_SPRITE_COLLECTIONS;
}

export function getWorkCollectionIds(
  profile: ArtistProfile,
  work: RecentProjectItem
): string[] {
  const map = profile.projectCollectionsMap || {};
  const explicit = map[work.id] || map[work.filePath] || work.collectionIds;
  if (explicit) {
    return explicit;
  }
  const n = (work.name || '').toLowerCase();
  if (work.width >= 96 || n.includes('santuario') || n.includes('escena') || n.includes('catedral') || n.includes('ciudad')) {
    return ['col-worlds'];
  }
  if (n.includes('dragón') || n.includes('dragon') || n.includes('mecha') || n.includes('titán') || n.includes('leviatan') || n.includes('coloso') || n.includes('serafín') || n.includes('fenix') || n.includes('fénix')) {
    return ['col-bosses'];
  }
  if (work.width <= 24 && work.height <= 24) {
    return ['col-props'];
  }
  return ['col-heroes'];
}

export function toggleWorkInCollection(
  profile: ArtistProfile,
  work: RecentProjectItem,
  collectionId: string
): ArtistProfile {
  const curMap = { ...(profile.projectCollectionsMap || {}) };
  const currentIds = getWorkCollectionIds(profile, work);
  const exists = currentIds.includes(collectionId);
  const nextIds = exists
    ? currentIds.filter((id) => id !== collectionId)
    : [...currentIds, collectionId];
  curMap[work.id] = nextIds;
  if (work.filePath) {
    curMap[work.filePath] = nextIds;
  }
  return {
    ...profile,
    projectCollectionsMap: curMap
  };
}

export const STATUS_EMOJI_OPTIONS = ['🟢', '🔥', '🎨', '✨', '☕', '🎮', '🌙', '⚡', '🐉', '🌸'];

export const PIXEL_AVATAR_PRESETS: Array<{
  id: string;
  label: string;
  bg: string;
  fg: string;
  accent: string;
  pixels: string[];
}> = [
  {
    id: 'knight',
    label: 'Caballero Solar',
    bg: '#181C26',
    fg: '#92A3C4',
    accent: '#F59E0B',
    pixels: [
      '..AAAA..',
      '.FFFFFF.',
      '.FEEEEF.',
      '.FFFFFF.',
      '..FFFF..',
      '.AAAAAA.',
      'AFFFFFFA',
      'AF.AA.FA'
    ]
  },
  {
    id: 'mage',
    label: 'Mago Astral',
    bg: '#14182E',
    fg: '#38BDF8',
    accent: '#F43F5E',
    pixels: [
      '...AA...',
      '..AAAA..',
      '.FFFFFF.',
      'FFFFFFFF',
      '..E..E..',
      '..FFFF..',
      '.FFFFFF.',
      'FFFFFFFF'
    ]
  },
  {
    id: 'neko',
    label: 'Gato Pixel',
    bg: '#1F1624',
    fg: '#F7C179',
    accent: '#F43F5E',
    pixels: [
      'F......F',
      'FF.FF.FF',
      'FFFFFFFF',
      'FE.FF.EF',
      'FFFAAFFF',
      '.FFFFFF.',
      '..FFFF..',
      '.FF..FF.'
    ]
  },
  {
    id: 'cyber',
    label: 'Androide Neón',
    bg: '#091921',
    fg: '#10B981',
    accent: '#00F0FF',
    pixels: [
      '.FFFFFF.',
      'FFFFFFFF',
      'FEEEEEEF',
      'FFFFFFFF',
      '.FFAAFF.',
      '..FFFF..',
      '.FFFFFF.',
      'FF.FF.FF'
    ]
  },
  {
    id: 'slime',
    label: 'Slime Jade',
    bg: '#11221C',
    fg: '#34D399',
    accent: '#FFF0A8',
    pixels: [
      '........',
      '..FFFF..',
      '.FFAAFF.',
      'FFFFFFFF',
      'FE.FF.EF',
      'FFFFFFFF',
      '.FFFFFF.',
      '........'
    ]
  },
  {
    id: 'blade',
    label: 'Hoja Dorada',
    bg: '#211510',
    fg: '#F5F8FF',
    accent: '#F59E0B',
    pixels: [
      '......FF',
      '.....FFF',
      '....FFF.',
      '...FFF..',
      '.A.FF...',
      '..AA....',
      '.A..A...',
      'A.......'
    ]
  }
];

export const PixelAvatarBadge: React.FC<{
  profile: ArtistProfile;
  size?: number;
}> = ({ profile, size = 36 }) => {
  const shapeClass = `avatar-shape-${profile.avatarShape || 'circle'}`;
  const fxClass = `avatar-fx-${profile.avatarFrameEffect || 'none'}`;
  const borderWidth =
    size < 34 ? 2 : Math.max(1, Math.min(6, profile.avatarBorderWidth ?? 3));
  const frameColor = profile.avatarFrameColor || profile.bannerColor || '#F59E0B';
  const glowPct = (profile.avatarGlowIntensity ?? 65) / 100;

  const ornamentId: AvatarCornerOrnament =
    profile.avatarCornerOrnament ||
    (profile.avatarFrameEffect === 'golden-crown' ? 'crown' : 'none');
  const ornamentObj = AVATAR_CORNER_ORNAMENTS.find((o) => o.id === ornamentId);
  const showOrnament = ornamentObj && ornamentObj.id !== 'none' && size >= 34;

  const customGlowStyle: React.CSSProperties =
    glowPct > 0 && fxClass === 'avatar-fx-none'
      ? {
          boxShadow: `0 0 ${Math.round(14 * glowPct)}px ${frameColor}88`
        }
      : {};

  if (profile.avatarDataUrl) {
    return (
      <div
        className={`artist-avatar-frame ${shapeClass} ${fxClass}`}
        style={{
          width: size,
          height: size,
          borderWidth: `${borderWidth}px`,
          borderColor: frameColor,
          ...customGlowStyle
        }}
      >
        {showOrnament && (
          <span className="avatar-crown-ornament">{ornamentObj.icon}</span>
        )}
        <img
          src={profile.avatarDataUrl}
          alt={profile.displayName}
          className="artist-avatar-img"
        />
      </div>
    );
  }

  const preset =
    PIXEL_AVATAR_PRESETS.find((p) => p.id === profile.avatarPresetId) ||
    PIXEL_AVATAR_PRESETS[0];

  return (
    <div
      className={`artist-avatar-frame ${shapeClass} ${fxClass}`}
      style={{
        width: size,
        height: size,
        borderWidth: `${borderWidth}px`,
        backgroundColor: preset.bg,
        borderColor: frameColor || preset.accent,
        ...customGlowStyle
      }}
    >
      {showOrnament && (
        <span className="avatar-crown-ornament">{ornamentObj.icon}</span>
      )}
      <svg
        width={size - 4}
        height={size - 4}
        viewBox="0 0 8 8"
        shapeRendering="crispEdges"
      >
        {preset.pixels.map((row, y) =>
          row.split('').map((ch, x) => {
            if (ch === '.') return null;
            const fill =
              ch === 'A'
                ? preset.accent
                : ch === 'E'
                ? '#0B0D13'
                : preset.fg;
            return <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />;
          })
        )}
      </svg>
    </div>
  );
};

export function computeArtistXpInfo(profile: ArtistProfile) {
  const totalXp = profile.progress?.xp ?? 0;
  const level = Math.max(1, Math.floor(totalXp / 500) + 1);
  const xpInCurrentLevel = totalXp % 500;
  const progressPct = Math.min(100, Math.round((xpInCurrentLevel / 500) * 100));
  const rankNames = [
    'Aprendiz del Píxel',
    'Artesano 8-Bits',
    'Forjador de Sprites',
    'Animador 16-Bits',
    'Maestro del Mosaico',
    'Arquitecto de Mundos',
    'Gran Maestro Pixsy'
  ];
  const autoRank = rankNames[Math.min(rankNames.length - 1, Math.floor((level - 1) / 2))];
  return {
    totalXp,
    level,
    xpInCurrentLevel,
    progressPct,
    autoRank
  };
}

export const rewardGroups = [
  [{id:'royal-gold',label:'Oro real'},{id:'cyber-neon',label:'Neón'},{id:'sakura-dream',label:'Sakura'},{id:'crimson-abyss',label:'Carmesí'},{id:'emerald-sanctuary',label:'Esmeralda'},{id:'lunar-atlas',label:'Atlas lunar'},{id:'aurora-prism',label:'Prisma auroral'}],
  AVATAR_SHAPE_OPTIONS, AVATAR_FRAME_EFFECTS, AVATAR_CORNER_ORNAMENTS, BANNER_PARTICLE_EFFECTS,
  COLLECTIBLE_PROFILE_BADGES.map(b => ({id: b.id, label: b.title})),
  ['clean','neon-glow','gold-trim','glass-crystal','pixel-corners'].map(id => ({id,label:id})),
  ['nebula','dots','grid','scanlines','solid'].map(id => ({id,label:id}))
];
export function requiredLevel(id: string) {
  if (id === 'lunar-atlas') return 16;
  if (id === 'aurora-prism') return 17;
  const group = rewardGroups.find(items => items.some(item => item.id === id));
  return group ? group.findIndex(item => item.id === id) + 1 : 1;
}
export function allowedProfile(profile: ArtistProfile): ArtistProfile {
  const level = computeArtistXpInfo(profile).level;
  const permitted = (id?: string) => !id || requiredLevel(id) <= level;
  return {...profile,
    profileCardTheme: permitted(profile.profileCardTheme) ? profile.profileCardTheme : 'royal-gold',
    avatarFrameEffect: permitted(profile.avatarFrameEffect) ? profile.avatarFrameEffect : 'none',
    avatarShape: permitted(profile.avatarShape) ? profile.avatarShape : 'circle',
    avatarCornerOrnament: permitted(profile.avatarCornerOrnament) ? profile.avatarCornerOrnament : 'none',
    bannerParticleEffect: permitted(profile.bannerParticleEffect) ? profile.bannerParticleEffect : 'none',
    badges: (profile.badges || []).filter(permitted)
  };
}

export const BannerAmbientParticles: React.FC<{
  effect?: BannerParticleEffect;
}> = ({ effect = 'none' }) => {
  if (!effect || effect === 'none') return null;

  const symbols: Record<Exclude<BannerParticleEffect, 'none'>, string[]> = {
    stars: ['✦', '✧', '⋆', '✦', '✧', '⋆', '✦', '✧'],
    embers: ['•', '▴', '•', '♦', '•', '▴', '•', '♦'],
    sakura: ['❀', '✿', '🌸', '❀', '✿', '❀', '✿', '🌸'],
    'cyber-rain': ['│', '┃', '┆', '│', '┃', '┆', '│', '┃'],
    'pixel-dust': ['▪', '❖', '▪', '▫', '❖', '▪', '▫', '❖']
  };

  const list = symbols[effect] || symbols.stars;

  return (
    <div className={`banner-particles-layer fx-${effect} particles-${effect}`} aria-hidden="true">
      {list.map((sym, idx) => (
        <span
          key={idx}
          className="banner-particle-node"
          style={{
            left: `${8 + idx * 12}%`,
            top: `${14 + ((idx * 23) % 68)}%`,
            animationDelay: `-${(idx * 0.65).toFixed(2)}s`,
            animationDuration: `${3.8 + (idx % 3) * 1.1}s`
          }}
        >
          {sym}
        </span>
      ))}
    </div>
  );
};

interface ArtistProfileModalProps {
  profile: ArtistProfile;
  recentProjects: RecentProjectItem[];
  activeProject: SpriteProject;
  currentSpriteDataUrl?: string;
  onUpdateProfile: (next: ArtistProfile) => void;
  onSaveCurrentToGallery: (favorite?: boolean) => void;
  onToggleFavorite: (idOrPath: string) => void;
  onDeleteWork: (idOrPath: string) => void;
  onOpenWork: (filePath: string) => void;
  onClose: () => void;
}

export const ArtistProfileModal: React.FC<ArtistProfileModalProps> = ({
  profile,
  recentProjects,
  activeProject,
  currentSpriteDataUrl,
  onUpdateProfile,
  onSaveCurrentToGallery,
  onToggleFavorite,
  onDeleteWork,
  onOpenWork,
  onClose
}) => {
  const [miniTab, setMiniTab] = useState<'card' | 'collections' | 'customize'>('card');
  const [activeCollectionFilter, setActiveCollectionFilter] = useState<string>('all');
  const [search, setSearch] = useState<string>('');
  const [newColName, setNewColName] = useState<string>('');
  const [newColIcon, setNewColIcon] = useState<string>('🗡');
  const [newColColor, setNewColColor] = useState<string>('#A855F7');
  const [cropperState, setCropperState] = useState<{
    mode: 'avatar' | 'banner';
    sourceDataUrl: string;
  } | null>(null);

  const collections = useMemo(() => getEffectiveCollections(profile), [profile]);
  const xpInfo = useMemo(() => computeArtistXpInfo(profile), [profile]);

  const favCount = useMemo(
    () => recentProjects.filter((r) => r.favorite).length,
    [recentProjects]
  );

  const totalFramesCount = useMemo(
    () => recentProjects.reduce((acc, r) => acc + (r.frameCount || 1), 0),
    [recentProjects]
  );

  const featuredWorks = useMemo(() => {
    const ids = profile.featuredWorkIds || [];
    if (ids.length === 0) return recentProjects.filter((w) => w.favorite).slice(0, 3);
    return recentProjects.filter((w) => ids.includes(w.id));
  }, [recentProjects, profile.featuredWorkIds]);

  const filteredWorks = useMemo(() => {
    return recentProjects.filter((item) => {
      if (activeCollectionFilter === 'favorites' && !item.favorite) return false;
      if (
        activeCollectionFilter !== 'all' &&
        activeCollectionFilter !== 'favorites' &&
        !getWorkCollectionIds(profile, item).includes(activeCollectionFilter)
      ) {
        return false;
      }
      if (
        search.trim() &&
        !item.name.toLowerCase().includes(search.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [recentProjects, activeCollectionFilter, search, profile]);

  const hasCustomBanner = Boolean(profile.bannerSourceDataUrl || profile.bannerImageDataUrl);
  const activeBannerFitMode = profile.bannerFitMode || 'full';
  const dimPct = (profile.bannerOverlayDim ?? 24) / 100;
  const bannerHeight = Math.max(220, Math.min(440, (profile.bannerHeightPx || 360) - 90));

  const handleAddCollection = () => {
    if (!newColName.trim()) return;
    const nextCol: SpriteCollection = {
      id: `col-${Date.now()}`,
      name: newColName.trim(),
      icon: newColIcon || '📁',
      color: newColColor || '#38BDF8'
    };
    onUpdateProfile({
      ...profile,
      collections: [...collections, nextCol]
    });
    setNewColName('');
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-wide mini-profile-window"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <PixelAvatarBadge profile={profile} size={32} />
            <div>
              <h3 style={{ margin: 0 }}>{profile.displayName || 'Artista Pixel'} · Mini Perfil</h3>
              <small style={{ color: 'var(--text-muted)', fontSize: '10.5px' }}>
                Nv. {xpInfo.level} ({profile.title || xpInfo.autoRank}) · {recentProjects.length} Obras · {collections.length} Colecciones
              </small>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <div className="segmented-group">
              <button
                type="button"
                className={miniTab === 'card' ? 'active' : ''}
                onClick={() => setMiniTab('card')}
              >
                👤 Mi Tarjeta
              </button>
              <button
                type="button"
                className={miniTab === 'collections' ? 'active' : ''}
                onClick={() => setMiniTab('collections')}
              >
                🗂 Colecciones ({collections.length})
              </button>
              <button
                type="button"
                className={miniTab === 'customize' ? 'active' : ''}
                onClick={() => setMiniTab('customize')}
              >
                👑 Marco y Banner
              </button>
            </div>
            <button className="btn-icon" onClick={onClose} title="Cerrar">
              ✕
            </button>
          </div>
        </div>

        <div className="modal-body">
          <div
            className="hub-hero-banner-v3 mini-profile-hero"
            style={{
              minHeight: `${bannerHeight}px`,
              borderColor: profile.bannerColor || 'var(--accent)'
            }}
          >
            {hasCustomBanner && (
              <div className="hub-banner-artwork-backdrop">
                <div
                  className="hub-banner-ambient-blur"
                  style={{
                    backgroundImage: `url(${
                      profile.bannerSourceDataUrl || profile.bannerImageDataUrl
                    })`
                  }}
                />
                <div
                  className={`hub-banner-sharp-image ${
                    activeBannerFitMode === 'full' ? 'fit-full' : 'fit-cover'
                  }`}
                  style={{
                    backgroundImage: `url(${
                      activeBannerFitMode === 'full'
                        ? profile.bannerSourceDataUrl || profile.bannerImageDataUrl
                        : profile.bannerImageDataUrl || profile.bannerSourceDataUrl
                    })`
                  }}
                />
                <div
                  className="hub-banner-dim-overlay"
                  style={{
                    backgroundImage: `linear-gradient(180deg, rgba(8, 10, 16, ${Math.max(
                      0.04,
                      Number((dimPct * 0.2).toFixed(2))
                    )}) 0%, rgba(8, 10, 16, ${Math.max(
                      0.18,
                      Number((dimPct * 0.5).toFixed(2))
                    )}) 55%, rgba(8, 10, 16, ${Math.min(0.9, Number((dimPct + 0.3).toFixed(2)))}) 100%)`
                  }}
                />
              </div>
            )}
            <BannerAmbientParticles effect={profile.bannerParticleEffect} />

            <div className="hub-hero-top-bar" style={{ position: 'relative', zIndex: 3 }}>
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' }}>
                <span className="artist-xp-level-pill">
                  ⭐ Nivel {xpInfo.level} · {xpInfo.totalXp} XP
                </span>
                {profile.statusText && (
                  <span className="profile-status-pill">
                    {profile.statusEmoji || '🟢'} {profile.statusText}
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', gap: '6px' }}>
                {hasCustomBanner && (
                  <button
                    type="button"
                    className="hero-glass-btn"
                    onClick={() =>
                      onUpdateProfile({
                        ...profile,
                        bannerFitMode: activeBannerFitMode === 'full' ? 'cover' : 'full'
                      })
                    }
                  >
                    {activeBannerFitMode === 'full' ? '🖼 Imagen Completa' : '↔ Modo Cubierta'}
                  </button>
                )}
                <button
                  type="button"
                  className="hero-glass-btn"
                  onClick={() => setMiniTab(miniTab === 'customize' ? 'card' : 'customize')}
                >
                  {miniTab === 'customize' ? '✓ Ver Tarjeta' : '👑 Editar Marco y Banner'}
                </button>
              </div>
            </div>

            <div className="hub-hero-bottom-scrim">
              <div className="hub-hero-identity">
                <div
                  className="hub-hero-avatar-box"
                  onClick={() => {
                    if (profile.avatarSourceDataUrl || profile.avatarDataUrl) {
                      setCropperState({
                        mode: 'avatar',
                        sourceDataUrl:
                          profile.avatarSourceDataUrl || profile.avatarDataUrl || ''
                      });
                    }
                  }}
                  title="Haz clic para ajustar el encuadre de tu Imagen de Perfil"
                >
                  <PixelAvatarBadge profile={profile} size={86} />
                  {(profile.avatarSourceDataUrl || profile.avatarDataUrl) && (
                    <span className="hero-avatar-hover-pill">✂ Encuadrar</span>
                  )}
                </div>

                <div className="hub-hero-info">
                  <div className="hub-hero-name-row">
                    <h2 className="hero-shadow-title">{profile.displayName || 'Artista Pixel'}</h2>
                    <span
                      className="artist-role-badge"
                      style={{ backgroundColor: profile.bannerColor || 'var(--accent)' }}
                    >
                      {profile.title || xpInfo.autoRank}
                    </span>
                  </div>
                  {profile.motto && (
                    <p className="hub-motto-quote hero-shadow-text" style={{ margin: '2px 0' }}>
                      &ldquo;{profile.motto}&rdquo;
                    </p>
                  )}
                  <p className="artist-bio-text hero-shadow-text" style={{ margin: '2px 0 6px 0' }}>
                    {profile.bio}
                  </p>

                  {profile.badges && profile.badges.length > 0 && (
                    <div className="hub-equipped-medals-row">
                      {profile.badges.map((bid) => {
                        const b = COLLECTIBLE_PROFILE_BADGES.find((x) => x.id === bid);
                        if (!b) return null;
                        return (
                          <span
                            key={b.id}
                            className="equipped-medal-pill"
                            style={{ borderColor: b.color }}
                          >
                            {b.icon} <strong>{b.title}</strong>
                          </span>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {miniTab === 'card' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '12px' }}>
              <div className="hub-subbanner-bar">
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
                    🎞 <strong>{totalFramesCount}</strong> Frames
                  </span>
                </div>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => onSaveCurrentToGallery(true)}
                >
                  ♥ Guardar &ldquo;{activeProject.name}&rdquo; en Favoritos
                </button>
              </div>

              {featuredWorks.length > 0 && (
                <div className="hub-featured-vitrina">
                  <div className="vitrina-header">
                    <strong>⭐ Vitrina de Obras Destacadas</strong>
                    <small>Haz clic en cualquier obra para abrirla en el editor</small>
                  </div>
                  <div className="vitrina-grid">
                    {featuredWorks.map((fw) => (
                      <div
                        key={fw.id}
                        className="vitrina-star-card"
                        onClick={() => {
                          onOpenWork(fw.filePath);
                          onClose();
                        }}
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
                </div>
              )}

              <div className="fx-section">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <h4 style={{ margin: 0 }}>🗂 Tus Colecciones de Sprites</h4>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setMiniTab('collections')}
                  >
                    Gestionar Colecciones »
                  </button>
                </div>
                <div className="collections-shelf-grid">
                  {collections.map((col) => {
                    const colWorks = recentProjects.filter((w) =>
                      getWorkCollectionIds(profile, w).includes(col.id)
                    );
                    return (
                      <div
                        key={col.id}
                        className="collection-shelf-card"
                        style={{ borderColor: `${col.color}66` }}
                        onClick={() => {
                          setActiveCollectionFilter(col.id);
                          setMiniTab('collections');
                        }}
                      >
                        <div className="collection-shelf-header">
                          <span className="collection-shelf-icon" style={{ backgroundColor: `${col.color}22`, color: col.color }}>
                            {col.icon}
                          </span>
                          <div>
                            <strong>{col.name}</strong>
                            <small>{colWorks.length} sprites</small>
                          </div>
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
                            <span style={{ fontSize: '10.5px', color: 'var(--text-muted)' }}>
                              Vacía
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {miniTab === 'collections' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '12px' }}>
              <div className="fx-section">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className={`subtool-chip ${activeCollectionFilter === 'all' ? 'active' : ''}`}
                      onClick={() => setActiveCollectionFilter('all')}
                    >
                      Todas ({recentProjects.length})
                    </button>
                    <button
                      type="button"
                      className={`subtool-chip ${activeCollectionFilter === 'favorites' ? 'active' : ''}`}
                      onClick={() => setActiveCollectionFilter('favorites')}
                    >
                      ♥ Favoritos ({favCount})
                    </button>
                    {collections.map((col) => (
                      <button
                        key={col.id}
                        type="button"
                        className={`subtool-chip ${activeCollectionFilter === col.id ? 'active' : ''}`}
                        onClick={() => setActiveCollectionFilter(col.id)}
                      >
                        {col.icon} {col.name}
                      </button>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: '5px', alignItems: 'center' }}>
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
                      placeholder="Nueva colección..."
                      value={newColName}
                      onChange={(e) => setNewColName(e.target.value)}
                      style={{ width: '140px' }}
                    />
                    <input
                      type="color"
                      value={newColColor}
                      onChange={(e) => setNewColColor(e.target.value)}
                    />
                    <button type="button" className="btn-secondary" onClick={handleAddCollection}>
                      + Crear
                    </button>
                  </div>
                </div>
              </div>

              <div className="works-gallery-grid">
                {filteredWorks.map((work) => {
                  const assignedIds = getWorkCollectionIds(profile, work);
                  return (
                    <div
                      key={work.id + work.filePath}
                      className={`work-gallery-card ${work.favorite ? 'is-favorite' : ''}`}
                    >
                      <div
                        className="work-thumb-stage"
                        onClick={() => {
                          onOpenWork(work.filePath);
                          onClose();
                        }}
                      >
                        {work.previewPngBase64 ? (
                          <img
                            src={`data:image/png;base64,${work.previewPngBase64}`}
                            alt={work.name}
                            className="work-thumb-img"
                          />
                        ) : (
                          <div className="work-no-thumb">❖</div>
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
                          {work.width}×{work.height}
                        </span>
                      </div>

                      <div className="work-meta-footer">
                        <strong
                          onClick={() => {
                            onOpenWork(work.filePath);
                            onClose();
                          }}
                        >
                          {work.name}
                        </strong>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '3px', margin: '4px 0' }}>
                          {collections.map((col) => {
                            const inCol = assignedIds.includes(col.id);
                            return (
                              <button
                                key={col.id}
                                type="button"
                                className={`subtool-chip ${inCol ? 'active' : ''}`}
                                style={{ fontSize: '9.5px', padding: '1px 5px' }}
                                onClick={() =>
                                  onUpdateProfile(toggleWorkInCollection(profile, work, col.id))
                                }
                                title={`Incluir/quitar de la colección "${col.name}"`}
                              >
                                {col.icon} {col.name}
                              </button>
                            );
                          })}
                        </div>
                        <div className="work-card-actions">
                          <button
                            type="button"
                            className="btn-mini"
                            onClick={() => {
                              onOpenWork(work.filePath);
                              onClose();
                            }}
                          >
                            Abrir
                          </button>
                          <button
                            type="button"
                            className="btn-icon-tiny"
                            onClick={() => onDeleteWork(work.id || work.filePath)}
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {miniTab === 'customize' && (
            <div className="form-grid-2" style={{ marginTop: '12px' }}>
              <div className="fx-section">
                <h4>1. Personalización Avanzada del Marco de Avatar</h4>
                <div className="form-row">
                  <label>Forma Geométrica del Marco (7 Estilos)</label>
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
                        {sh.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-row" style={{ marginTop: '8px' }}>
                  <label>Efecto Especial del Marco (12 Efectos)</label>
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
                        {fx.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-row" style={{ marginTop: '8px' }}>
                  <label>Insignia / Adorno Superior del Marco (10 Adornos)</label>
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
                        {orn.icon} {orn.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-grid-3" style={{ marginTop: '8px' }}>
                  <div className="form-row">
                    <label>Grosor ({profile.avatarBorderWidth ?? 3} px)</label>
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
                    <label>Resplandor ({profile.avatarGlowIntensity ?? 65}%)</label>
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

                <div style={{ display: 'flex', gap: '6px', marginTop: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={async () => {
                      const res = await api.pickAvatarImageDialog();
                      if (res.picked && res.dataUrl) {
                        setCropperState({
                          mode: 'avatar',
                          sourceDataUrl: res.dataUrl
                        });
                      }
                    }}
                  >
                    📁 Subir Foto de Perfil...
                  </button>
                  {(profile.avatarSourceDataUrl || profile.avatarDataUrl) && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() =>
                        setCropperState({
                          mode: 'avatar',
                          sourceDataUrl:
                            profile.avatarSourceDataUrl || profile.avatarDataUrl || ''
                        })
                      }
                    >
                      ✂ Reencuadrar Avatar
                    </button>
                  )}
                </div>
              </div>

              <div className="fx-section">
                <h4>2. Altura Vertical del Banner, Partículas e Identidad</h4>
                <div className="form-grid-2">
                  <div className="form-row">
                    <label>Nombre / Alias</label>
                    <input
                      type="text"
                      value={profile.displayName}
                      onChange={(e) =>
                        onUpdateProfile({ ...profile, displayName: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-row">
                    <label>Título / Rango</label>
                    <input
                      type="text"
                      value={profile.title}
                      onChange={(e) =>
                        onUpdateProfile({ ...profile, title: e.target.value })
                      }
                    />
                  </div>
                </div>

                <div className="form-row" style={{ marginTop: '8px' }}>
                  <label>
                    Altura Vertical del Banner en Portada ({profile.bannerHeightPx || 370} px)
                  </label>
                  <input
                    type="range"
                    min={240}
                    max={480}
                    step={10}
                    value={profile.bannerHeightPx || 370}
                    onChange={(e) =>
                      onUpdateProfile({
                        ...profile,
                        bannerHeightPx: Number(e.target.value)
                      })
                    }
                  />
                </div>

                <div className="form-row" style={{ marginTop: '8px' }}>
                  <label>Partículas Ambientales sobre el Banner</label>
                  <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                    {BANNER_PARTICLE_EFFECTS.map((bp) => (
                      <button
                        key={bp.id} disabled={xpInfo.level < requiredLevel(bp.id)}
                        type="button"
                        className={`subtool-chip ${
                          (profile.bannerParticleEffect || 'none') === bp.id ? 'active' : ''
                        }`}
                        onClick={() =>
                          onUpdateProfile({
                            ...profile,
                            bannerParticleEffect: bp.id
                          })
                        }
                      >
                        {bp.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '6px', marginTop: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={async () => {
                      const res = await api.pickAvatarImageDialog();
                      if (res.picked && res.dataUrl) {
                        setCropperState({
                          mode: 'banner',
                          sourceDataUrl: res.dataUrl
                        });
                      }
                    }}
                  >
                    🖼 Elegir Imagen de Banner...
                  </button>
                  {hasCustomBanner && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() =>
                        setCropperState({
                          mode: 'banner',
                          sourceDataUrl:
                            profile.bannerSourceDataUrl || profile.bannerImageDataUrl || ''
                        })
                      }
                    >
                      ✂ Encuadrar Banner
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button type="button" className="btn-primary" onClick={onClose}>
            ✓ Cerrar Mini Perfil
          </button>
        </div>

        {cropperState && (
          <ImageCropperModal
            mode={cropperState.mode}
            initialSourceDataUrl={cropperState.sourceDataUrl}
            initialCrop={
              cropperState.mode === 'avatar' ? profile.avatarCrop : profile.bannerCrop
            }
            initialAvatarShape={profile.avatarShape || 'circle'}
            initialBannerOverlayDim={profile.bannerOverlayDim ?? 24}
            recentProjects={recentProjects}
            onApply={(res) => {
              if (cropperState.mode === 'avatar') {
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
              setCropperState(null);
            }}
            onClose={() => setCropperState(null)}
          />
        )}
      </div>
    </div>
  );
};
