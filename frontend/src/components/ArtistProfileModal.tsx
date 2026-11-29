import React, { useMemo, useState } from 'react';
import { api } from '../api';
import {
  ArtistProfile,
  AvatarFrameEffect,
  BannerParticleEffect,
  RecentProjectItem,
  SpriteProject
} from '../types';
import { ImageCropperModal } from './ImageCropperModal';

export const AVATAR_FRAME_EFFECTS: Array<{
  id: AvatarFrameEffect;
  label: string;
  desc: string;
}> = [
  { id: 'none', label: 'Clásico', desc: 'Marco limpio del color del banner' },
  { id: 'golden-crown', label: '👑 Corona Real', desc: 'Aro de oro real con insignia de corona' },
  { id: 'neon-pulse', label: '⚡ Halo Neón', desc: 'Resplandor cian y magenta eléctrico' },
  { id: 'cyber-circuit', label: '💠 Ciber-Anillo', desc: 'Borde holográfico futurista' },
  { id: 'sakura-bloom', label: '🌸 Aura Sakura', desc: 'Destello rosa cristalino' },
  { id: 'fire-ember', label: '🔥 Magma Ígneo', desc: 'Anillo ardiente de brasas' },
  { id: 'prismatic-rainbow', label: '🌈 Prismático RGB', desc: 'Gradiente cromático multicolor' }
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
  { id: 'tesela-founder', icon: '🏆', title: 'Coleccionista Tesela', color: '#FBBF24' }
];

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
  const showCrown = profile.avatarFrameEffect === 'golden-crown' && size >= 34;

  if (profile.avatarDataUrl) {
    return (
      <div
        className={`artist-avatar-frame ${shapeClass} ${fxClass}`}
        style={{
          width: size,
          height: size,
          borderColor: profile.bannerColor || 'var(--accent)'
        }}
      >
        {showCrown && <span className="avatar-crown-ornament">👑</span>}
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
        backgroundColor: preset.bg,
        borderColor: profile.bannerColor || preset.accent
      }}
    >
      {showCrown && <span className="avatar-crown-ornament">👑</span>}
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

export function computeArtistXpInfo(recentProjects: RecentProjectItem[]) {
  const worksCount = recentProjects.length;
  const favsCount = recentProjects.filter((w) => w.favorite).length;
  const totalFrames = recentProjects.reduce((acc, w) => acc + (w.frameCount || 1), 0);
  const totalLayers = recentProjects.reduce((acc, w) => acc + (w.layerCount || 1), 0);
  const totalXp = worksCount * 150 + totalFrames * 35 + totalLayers * 40 + favsCount * 90;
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
    'Gran Maestro Tesela'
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
    <div className={`banner-particles-layer fx-${effect}`} aria-hidden="true">
      {list.map((sym, idx) => (
        <span
          key={idx}
          className="banner-particle-node"
          style={{
            left: `${8 + idx * 12}%`,
            animationDelay: `${(idx * 0.65).toFixed(2)}s`,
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
  const [filterMode, setFilterMode] = useState<'all' | 'favorites' | 'animated'>('all');
  const [search, setSearch] = useState<string>('');
  const [editingProfile, setEditingProfile] = useState<boolean>(false);
  const [cropperState, setCropperState] = useState<{
    mode: 'avatar' | 'banner';
    sourceDataUrl: string;
  } | null>(null);

  const favCount = useMemo(
    () => recentProjects.filter((r) => r.favorite).length,
    [recentProjects]
  );

  const totalFramesCount = useMemo(
    () => recentProjects.reduce((acc, r) => acc + (r.frameCount || 1), 0),
    [recentProjects]
  );

  const filteredWorks = useMemo(() => {
    return recentProjects.filter((item) => {
      if (filterMode === 'favorites' && !item.favorite) return false;
      if (filterMode === 'animated' && (item.frameCount || 1) < 2) return false;
      if (
        search.trim() &&
        !item.name.toLowerCase().includes(search.trim().toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [recentProjects, filterMode, search]);

  const hasCustomBanner = Boolean(profile.bannerSourceDataUrl || profile.bannerImageDataUrl);
  const activeBannerFitMode = profile.bannerFitMode || 'full';
  const dimPct = (profile.bannerOverlayDim ?? 28) / 100;
  const bannerInlineStyle: React.CSSProperties = {
    borderColor: profile.bannerColor || 'var(--accent)'
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-wide profile-studio-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>👤</span>
            <h3>Perfil de Artista, Avatar con Recorte, Banner y Galería de Mis Trabajos</h3>
          </div>
          <button className="btn-icon" onClick={onClose} title="Cerrar">
            ✕
          </button>
        </div>

        <div className="modal-body">
          {/* ARTIST HEADER BANNER */}
          <div className="artist-banner-card" style={{ ...bannerInlineStyle, position: 'relative', overflow: 'hidden', minHeight: '148px' }}>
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
                    backgroundImage: `linear-gradient(135deg, rgba(11, 13, 19, ${Math.min(
                      0.88,
                      dimPct + 0.12
                    )}), rgba(11, 13, 19, ${dimPct}))`
                  }}
                />
              </div>
            )}
            <BannerAmbientParticles effect={profile.bannerParticleEffect} />
            <div className="artist-banner-top" style={{ position: 'relative', zIndex: 3 }}>
              <div style={{ position: 'relative' }}>
                <PixelAvatarBadge profile={profile} size={68} />
                {(profile.avatarSourceDataUrl || profile.avatarDataUrl) && (
                  <button
                    type="button"
                    className="hub-avatar-edit-pill"
                    onClick={() =>
                      setCropperState({
                        mode: 'avatar',
                        sourceDataUrl:
                          profile.avatarSourceDataUrl || profile.avatarDataUrl || ''
                      })
                    }
                    title="Elegir qué parte de tu imagen mostrar como Imagen de Perfil"
                  >
                    ✂ Recortar
                  </button>
                )}
              </div>

              <div className="artist-identity-col">
                <div className="artist-name-line">
                  <h2>{profile.displayName || 'Artista Pixel'}</h2>
                  <span
                    className="artist-role-badge"
                    style={{ backgroundColor: profile.bannerColor || 'var(--accent)' }}
                  >
                    {profile.title || 'Creador de Sprites'}
                  </span>
                  {profile.statusText && (
                    <span className="profile-status-pill">
                      {profile.statusEmoji || '🟢'} {profile.statusText}
                    </span>
                  )}
                </div>
                <p className="artist-bio-text">
                  {profile.bio || 'Mi galería personal de pixel art y animaciones.'}
                </p>

                {profile.badges && profile.badges.length > 0 && (
                  <div className="profile-equipped-badges-row" style={{ marginBottom: '6px' }}>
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

                <div className="artist-stats-pills">
                  <span className="stat-chip">
                    🎨 <strong>{recentProjects.length}</strong> Trabajos
                  </span>
                  <span className="stat-chip fav-stat">
                    ♥ <strong>{favCount}</strong> Favoritos
                  </span>
                  <span className="stat-chip">
                    🎞 <strong>{totalFramesCount}</strong> Fotogramas Totales
                  </span>
                </div>
              </div>

              <div className="artist-quick-btns">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setEditingProfile((e) => !e)}
                >
                  {editingProfile ? '✓ Ocultar Edición' : '✎ Editar Perfil / Avatar'}
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => onSaveCurrentToGallery(true)}
                  title="Guarda el sprite actual en tu galería local y le pone corazón de favorito"
                >
                  ♥ Guardar Sprite Actual en Favoritos
                </button>
              </div>
            </div>

            {/* COLLAPSIBLE PROFILE & AVATAR EDITOR */}
            {editingProfile && (
              <div className="artist-editor-drawer">
                <div className="form-grid-2">
                  <div className="form-row">
                    <label>Tu Nombre o Alias de Artista</label>
                    <input
                      type="text"
                      value={profile.displayName}
                      onChange={(e) =>
                        onUpdateProfile({ ...profile, displayName: e.target.value })
                      }
                      placeholder="Ej. Sebas PixelStudio"
                    />
                  </div>
                  <div className="form-row">
                    <label>Título / Especialidad</label>
                    <input
                      type="text"
                      value={profile.title}
                      onChange={(e) =>
                        onUpdateProfile({ ...profile, title: e.target.value })
                      }
                      placeholder="Ej. Animador 2D & Creador de Sprites"
                    />
                  </div>
                </div>

                <div className="form-grid-2" style={{ marginTop: '8px' }}>
                  <div className="form-row">
                    <label>Lema Creativo (Cita Personal)</label>
                    <input
                      type="text"
                      value={profile.motto || ''}
                      onChange={(e) =>
                        onUpdateProfile({ ...profile, motto: e.target.value })
                      }
                      placeholder="Ej. «Cada píxel cuenta una historia.»"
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
                      placeholder="Ej. Creando personajes y escenarios"
                    />
                  </div>
                </div>

                <div className="form-grid-2" style={{ marginTop: '8px' }}>
                  <div className="form-row">
                    <label>Biografía o Nota Personal</label>
                    <input
                      type="text"
                      value={profile.bio}
                      onChange={(e) =>
                        onUpdateProfile({ ...profile, bio: e.target.value })
                      }
                    />
                  </div>
                  <div className="form-row">
                    <label>Colores y Patrón de Portada</label>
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
                        title="Color Primario de Portada"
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
                        title="Color Secundario de Portada"
                      />
                      <select
                        value={profile.bannerPattern || 'mosaic'}
                        onChange={(e) =>
                          onUpdateProfile({
                            ...profile,
                            bannerPattern: e.target.value as ArtistProfile['bannerPattern']
                          })
                        }
                      >
                        <option value="mosaic">Mosaico</option>
                        <option value="grid">Retícula</option>
                        <option value="waves">Ondas</option>
                        <option value="solid">Degradado</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* CUSTOM BANNER IMAGE WITH INTERACTIVE CROP */}
                <div className="form-row" style={{ marginTop: '10px' }}>
                  <label>Imagen Personalizada para el Banner de Portada (Sube cualquier imagen y ajusta qué parte mostrar)</label>
                  <div className="avatar-picker-row">
                    <button
                      type="button"
                      className="btn-secondary"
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
                      🖼 Elegir Imagen de Banner de mi PC...
                    </button>

                    {(profile.bannerSourceDataUrl || profile.bannerImageDataUrl) && (
                      <>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() =>
                            setCropperState({
                              mode: 'banner',
                              sourceDataUrl:
                                profile.bannerSourceDataUrl ||
                                profile.bannerImageDataUrl ||
                                ''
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

                    {currentSpriteDataUrl && (
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() =>
                          setCropperState({
                            mode: 'banner',
                            sourceDataUrl: currentSpriteDataUrl
                          })
                        }
                      >
                        ✨ Usar Obra Actual como Banner
                      </button>
                    )}
                  </div>
                </div>

                <div className="form-row" style={{ marginTop: '10px' }}>
                  <label>Imagen de Perfil (Elige un Avatar Pixel Art, sube una foto y recorta la parte que quieras mostrar, o usa un Sprite)</label>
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
                          size={32}
                        />
                        <span>{av.label}</span>
                      </button>
                    ))}

                    <button
                      type="button"
                      className="btn-secondary"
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
                      📁 Subir Imagen y Escoger Recorte...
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
                        ✂ Recortar / Ajustar Avatar Actual
                      </button>
                    )}

                    {currentSpriteDataUrl && (
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() =>
                          setCropperState({
                            mode: 'avatar',
                            sourceDataUrl: currentSpriteDataUrl
                          })
                        }
                      >
                        ✨ Recortar Sprite Actual ({activeProject.name})
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* GALLERY TOOLBAR: FILTERS & SEARCH */}
          <div className="gallery-filter-bar">
            <div className="segmented-group" style={{ minWidth: '340px' }}>
              <button
                type="button"
                className={filterMode === 'all' ? 'active' : ''}
                onClick={() => setFilterMode('all')}
              >
                Todos ({recentProjects.length})
              </button>
              <button
                type="button"
                className={filterMode === 'favorites' ? 'active' : ''}
                onClick={() => setFilterMode('favorites')}
              >
                ♥ Favoritos ({favCount})
              </button>
              <button
                type="button"
                className={filterMode === 'animated' ? 'active' : ''}
                onClick={() => setFilterMode('animated')}
              >
                🎬 Animados
              </button>
            </div>

            <input
              type="text"
              className="gallery-search-input"
              placeholder="🔍 Buscar en mis trabajos anteriores..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />

            <button
              type="button"
              className="btn-secondary"
              onClick={() => onSaveCurrentToGallery(false)}
              title="Guardar una copia del sprite actual en la galería"
            >
              ＋ Guardar Trabajo Actual
            </button>
          </div>

          {/* WORKS GALLERY GRID */}
          {filteredWorks.length === 0 ? (
            <div className="empty-gallery-box">
              <p>
                No hay trabajos en esta vista todavía. Pulsa{' '}
                <strong>&ldquo;＋ Guardar Trabajo Actual&rdquo;</strong> o{' '}
                <strong>&ldquo;♥ Guardar Sprite Actual en Favoritos&rdquo;</strong> para añadir el sprite que estás editando a tu colección.
              </p>
            </div>
          ) : (
            <div className="works-gallery-grid">
              {filteredWorks.map((work) => (
                <div
                  key={work.id + work.filePath}
                  className={`work-card ${work.favorite ? 'is-favorite' : ''}`}
                >
                  <div className="work-thumb-stage">
                    {work.previewPngBase64 ? (
                      <img
                        src={`data:image/png;base64,${work.previewPngBase64}`}
                        alt={work.name}
                        className="work-thumb-img"
                      />
                    ) : (
                      <span className="work-no-thumb">❖</span>
                    )}

                    <button
                      type="button"
                      className={`work-heart-btn ${work.favorite ? 'liked' : ''}`}
                      onClick={() => onToggleFavorite(work.id || work.filePath)}
                      title={
                        work.favorite
                          ? 'Quitar de mis favoritos'
                          : 'Dar corazón (Añadir a mis favoritos)'
                      }
                    >
                      {work.favorite ? '♥' : '♡'}
                    </button>

                    <span className="work-dim-badge">
                      {work.width}×{work.height}px
                    </span>
                  </div>

                  <div className="work-card-body">
                    <div className="work-title-row">
                      <strong title={work.name}>{work.name}</strong>
                    </div>
                    <small className="work-meta-line">
                      {work.frameCount} {work.frameCount === 1 ? 'frame' : 'frames'} ·{' '}
                      {work.layerCount} {work.layerCount === 1 ? 'capa' : 'capas'}
                    </small>

                    <div className="work-card-actions">
                      <button
                        type="button"
                        className="btn-primary work-open-btn"
                        onClick={() => {
                          onOpenWork(work.filePath);
                          onClose();
                        }}
                      >
                        Abrir
                      </button>
                      {work.previewPngBase64 && (
                        <>
                          <button
                            type="button"
                            className="btn-mini"
                            onClick={() =>
                              setCropperState({
                                mode: 'avatar',
                                sourceDataUrl: `data:image/png;base64,${work.previewPngBase64}`
                              })
                            }
                            title="Recortar y usar como Imagen de Perfil"
                          >
                            ✂ Avatar
                          </button>
                          <button
                            type="button"
                            className="btn-mini"
                            onClick={() =>
                              setCropperState({
                                mode: 'banner',
                                sourceDataUrl: `data:image/png;base64,${work.previewPngBase64}`
                              })
                            }
                            title="Recortar y usar como Banner de Portada"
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
        </div>

        <div className="modal-footer">
          <button type="button" className="btn-primary" onClick={onClose}>
            Cerrar Galería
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
            initialBannerOverlayDim={profile.bannerOverlayDim ?? 42}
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
                  bannerFitMode: res.bannerFitMode || 'cover',
                  bannerOverlayDim: res.bannerOverlayDim ?? profile.bannerOverlayDim ?? 28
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
