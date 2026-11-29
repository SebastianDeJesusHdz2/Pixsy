import React, { useMemo, useState } from 'react';
import { api } from '../api';
import {
  ArtistProfile,
  PalettePreset,
  RecentProjectItem,
  SpriteProject,
  WorkspacePreferences
} from '../types';
import { PIXEL_AVATAR_PRESETS, PixelAvatarBadge } from './ArtistProfileModal';
import { ActionSvg } from './Icons';

export interface CanvasSizePreset {
  category: 'micro' | 'sprites' | 'tiles' | 'pixelart';
  label: string;
  desc: string;
  w: number;
  h: number;
}

export const ALL_CANVAS_SIZE_PRESETS: CanvasSizePreset[] = [
  // Micro & Iconos
  { category: 'micro', label: '8×8 px', desc: 'Micro-Sprite / Fuente', w: 8, h: 8 },
  { category: 'micro', label: '12×12 px', desc: 'Cursor / Runa Mini', w: 12, h: 12 },
  { category: 'micro', label: '16×16 px', desc: 'Icono / Objeto Clásico', w: 16, h: 16 },
  { category: 'micro', label: '24×24 px', desc: 'Ítem RPG Detallado', w: 24, h: 24 },
  // Sprites de Personajes
  { category: 'sprites', label: '32×32 px', desc: 'Personaje Estándar', w: 32, h: 32 },
  { category: 'sprites', label: '48×48 px', desc: 'Héroe / Acción 2D', w: 48, h: 48 },
  { category: 'sprites', label: '64×64 px', desc: 'Jefe / Mecha / Dragón', w: 64, h: 64 },
  { category: 'sprites', label: '80×80 px', desc: 'Retrato / Criatura Mayor', w: 80, h: 80 },
  { category: 'sprites', label: '96×96 px', desc: 'Coloso / Jefe Final', w: 96, h: 96 },
  // Tilesets & Isométrico
  { category: 'tiles', label: '16×16 Tile', desc: 'Mosaico Base 2D', w: 16, h: 16 },
  { category: 'tiles', label: '32×32 Tile', desc: 'Mosaico Detallado', w: 32, h: 32 },
  { category: 'tiles', label: '64×32 px', desc: 'Loseta Isométrica 2:1', w: 64, h: 32 },
  { category: 'tiles', label: '128×128 px', desc: 'Atlas de Tiles 8×8', w: 128, h: 128 },
  // Ilustración Pixel Art & Escenas Completas
  { category: 'pixelart', label: '128×80 px', desc: 'Escena Panorámica', w: 128, h: 80 },
  { category: 'pixelart', label: '160×144 px', desc: 'Consola Portátil Clásica', w: 160, h: 144 },
  { category: 'pixelart', label: '240×160 px', desc: 'Consola Panorámica 3:2', w: 240, h: 160 },
  { category: 'pixelart', label: '256×144 px', desc: 'Ilustración 16:9 Pixel', w: 256, h: 144 },
  { category: 'pixelart', label: '256×224 px', desc: 'Escena Retro 16-Bit 4:3', w: 256, h: 224 },
  { category: 'pixelart', label: '320×180 px', desc: 'Escena HD-Pixel 16:9', w: 320, h: 180 },
  { category: 'pixelart', label: '256×256 px', desc: 'Lienzo Cuadrado Grande', w: 256, h: 256 },
  { category: 'pixelart', label: '512×512 px', desc: 'Mural Pixel Art Completo', w: 512, h: 512 }
];

const SUGGESTED_SPECIALTIES = [
  'Pixel Art',
  'Animación 2D',
  'Sprites RPG',
  'Cyberpunk & Sci-Fi',
  'Fantasía',
  'Tilesets',
  'Isométrico',
  'Paisajes Retro',
  'Game Dev'
];

interface StudioHubViewProps {
  profile: ArtistProfile;
  preferences: WorkspacePreferences;
  recentProjects: RecentProjectItem[];
  palettes: PalettePreset[];
  activeProject: SpriteProject;
  hasOpenEditorSession: boolean;
  currentSpriteDataUrl?: string;
  onUpdateProfile: (next: ArtistProfile) => void;
  onUpdatePreferences: (next: WorkspacePreferences) => void;
  onOpenWork: (filePath: string) => void;
  onToggleFavorite: (idOrPath: string) => void;
  onDeleteWork: (idOrPath: string) => void;
  onCreateNewProject: (params: {
    name: string;
    width: number;
    height: number;
    paletteId: string;
    backgroundColor: string;
    template: 'blank' | 'guardian';
  }) => void;
  onOpenExternalProjectDialog: () => void;
  onImportPngDialog: () => void;
  onResumeActiveCanvas: () => void;
  onOpenQuickGuide: () => void;
  onOpenSettingsModal: () => void;
}

export const StudioHubView: React.FC<StudioHubViewProps> = ({
  profile,
  preferences,
  recentProjects,
  palettes,
  activeProject,
  hasOpenEditorSession,
  currentSpriteDataUrl,
  onUpdateProfile,
  onUpdatePreferences,
  onOpenWork,
  onToggleFavorite,
  onDeleteWork,
  onCreateNewProject,
  onOpenExternalProjectDialog,
  onImportPngDialog,
  onResumeActiveCanvas,
  onOpenQuickGuide,
  onOpenSettingsModal
}) => {
  const [galleryFilter, setGalleryFilter] = useState<'all' | 'favorites' | 'animated' | 'scenes'>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'favorites' | 'name' | 'size'>('favorites');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [editingArtist, setEditingArtist] = useState<boolean>(false);
  const [newTagInput, setNewTagInput] = useState<string>('');

  // Quick New Project Creator right inside the Hub
  const [sizeCategory, setSizeCategory] = useState<'all' | 'micro' | 'sprites' | 'tiles' | 'pixelart'>('all');
  const [newName, setNewName] = useState<string>('Nueva Creación');
  const [newWidth, setNewWidth] = useState<number>(48);
  const [newHeight, setNewHeight] = useState<number>(48);
  const [newPaletteId, setNewPaletteId] = useState<string>(palettes[0]?.id || 'tesela-32');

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

  const bannerStyle = useMemo(() => {
    const c1 = profile.bannerColor || '#F59E0B';
    const c2 = profile.bannerSecondaryColor || '#38BDF8';
    const pat = profile.bannerPattern || 'mosaic';
    let bgImage = `linear-gradient(135deg, ${c1}26 0%, ${c2}1F 100%)`;
    if (pat === 'mosaic') {
      bgImage = `radial-gradient(${c1}28 2px, transparent 2px), linear-gradient(135deg, ${c1}24 0%, ${c2}1C 100%)`;
    } else if (pat === 'grid') {
      bgImage = `linear-gradient(to right, ${c1}18 1px, transparent 1px), linear-gradient(to bottom, ${c2}18 1px, transparent 1px), linear-gradient(135deg, ${c1}22, ${c2}18)`;
    } else if (pat === 'waves') {
      bgImage = `repeating-linear-gradient(45deg, ${c1}16 0px, ${c1}16 8px, transparent 8px, transparent 16px), linear-gradient(135deg, ${c1}25, ${c2}22)`;
    }
    return {
      borderColor: c1,
      backgroundImage: bgImage,
      backgroundSize: pat === 'mosaic' || pat === 'grid' ? '16px 16px, 100% 100%' : 'auto'
    } as React.CSSProperties;
  }, [profile.bannerColor, profile.bannerSecondaryColor, profile.bannerPattern]);

  const specialtyTags = profile.specialtyTags || ['Pixel Art', 'Animación 2D', 'Game Dev'];

  const toggleSpecialtyTag = (tag: string) => {
    const exists = specialtyTags.includes(tag);
    const next = exists
      ? specialtyTags.filter((t) => t !== tag)
      : [...specialtyTags, tag];
    onUpdateProfile({ ...profile, specialtyTags: next });
  };

  return (
    <div className="studio-hub-wrapper">
      <div className="studio-hub-container">
        {/* 1. PERSONALIZABLE ARTIST STUDIO BANNER */}
        <section className="hub-artist-hero" style={bannerStyle}>
          <div className="hub-artist-main-row">
            <div className="hub-avatar-col">
              <PixelAvatarBadge profile={profile} size={78} />
              <button
                type="button"
                className="hub-avatar-edit-pill"
                onClick={() => setEditingArtist((e) => !e)}
              >
                ✎ Personalizar Perfil
              </button>
            </div>

            <div className="hub-identity-col">
              <div className="hub-title-line">
                <h1>{profile.displayName || 'Artista Pixel'}</h1>
                <span
                  className="hub-rank-badge"
                  style={{ backgroundColor: profile.bannerColor || 'var(--accent)' }}
                >
                  {profile.title || 'Maestro de Sprites & Pixel Art'}
                </span>
                {preferences.autosaveEnabled !== false && (
                  <span className="hub-autosave-pill" title="Tus cambios se guardan automáticamente mientras dibujas">
                    ● Autoguardado Activo ({preferences.autosaveIntervalSec || 15}s)
                  </span>
                )}
              </div>

              {profile.motto && (
                <div className="hub-motto-quote">&ldquo;{profile.motto}&rdquo;</div>
              )}

              <p className="hub-bio-paragraph">
                {profile.bio || 'Bienvenido a tu estudio personal de creación de sprites y pixel art.'}
              </p>

              <div className="hub-tags-and-stats">
                <div className="hub-specialty-tags">
                  {specialtyTags.map((tag) => (
                    <span key={tag} className="hub-specialty-chip">
                      #{tag}
                    </span>
                  ))}
                  {profile.currentGoal && (
                    <span className="hub-goal-chip">
                      🎯 Meta: <strong>{profile.currentGoal}</strong>
                    </span>
                  )}
                </div>

                <div className="hub-stats-row">
                  <div className="hub-stat-box">
                    <strong>{recentProjects.length}</strong>
                    <span>Trabajos</span>
                  </div>
                  <div className="hub-stat-box fav">
                    <strong>♥ {favCount}</strong>
                    <span>Favoritos</span>
                  </div>
                  <div className="hub-stat-box">
                    <strong>{totalFrames}</strong>
                    <span>Frames Animados</span>
                  </div>
                  <div className="hub-stat-box">
                    <strong>{totalLayers}</strong>
                    <span>Capas Creadas</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="hub-hero-actions">
              {hasOpenEditorSession && (
                <button
                  type="button"
                  className="btn-primary hub-resume-btn"
                  onClick={onResumeActiveCanvas}
                >
                  🎨 Continuar &ldquo;{activeProject.name}&rdquo; ({activeProject.width}×{activeProject.height})
                </button>
              )}
              <button
                type="button"
                className="btn-secondary"
                onClick={onOpenExternalProjectDialog}
              >
                <ActionSvg name="open" size={14} />
                <span>Abrir Archivo .tesela...</span>
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={onImportPngDialog}
              >
                <ActionSvg name="importImg" size={14} />
                <span>Importar Imagen PNG...</span>
              </button>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ flex: 1 }}
                  onClick={onOpenQuickGuide}
                >
                  📖 Guía
                </button>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ flex: 1 }}
                  onClick={onOpenSettingsModal}
                >
                  ⚙ Temas
                </button>
              </div>
            </div>
          </div>

          {/* EXPANDABLE ARTIST CUSTOMIZATION STUDIO */}
          {editingArtist && (
            <div className="hub-artist-customizer">
              <div className="customizer-header">
                <h4>🎨 Personaliza Tu Rincón de Artista</h4>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => setEditingArtist(false)}
                >
                  ✓ Listo
                </button>
              </div>

              <div className="form-grid-3">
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
                  <label>Título / Rango Artístico</label>
                  <input
                    type="text"
                    value={profile.title}
                    onChange={(e) =>
                      onUpdateProfile({ ...profile, title: e.target.value })
                    }
                  />
                </div>
                <div className="form-row">
                  <label>Lema o Frase Personal</label>
                  <input
                    type="text"
                    value={profile.motto || ''}
                    placeholder="Ej. Cada píxel cuenta una historia."
                    onChange={(e) =>
                      onUpdateProfile({ ...profile, motto: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="form-grid-3" style={{ marginTop: '8px' }}>
                <div className="form-row">
                  <label>Biografía / Descripción de tu Estudio</label>
                  <input
                    type="text"
                    value={profile.bio}
                    onChange={(e) =>
                      onUpdateProfile({ ...profile, bio: e.target.value })
                    }
                  />
                </div>
                <div className="form-row">
                  <label>Meta o Proyecto Actual (🎯)</label>
                  <input
                    type="text"
                    value={profile.currentGoal || ''}
                    placeholder="Ej. Creando sprites para mi juego RPG"
                    onChange={(e) =>
                      onUpdateProfile({ ...profile, currentGoal: e.target.value })
                    }
                  />
                </div>
                <div className="form-row">
                  <label>Diseño y Colores de tu Portada</label>
                  <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                    <input
                      type="color"
                      value={profile.bannerColor || '#F59E0B'}
                      onChange={(e) =>
                        onUpdateProfile({
                          ...profile,
                          bannerColor: e.target.value.toUpperCase()
                        })
                      }
                      title="Color Principal de Portada"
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
                      style={{ flex: 1 }}
                    >
                      <option value="mosaic">Trama Mosaico Pixel</option>
                      <option value="grid">Rejilla Técnica</option>
                      <option value="waves">Ondas Diagonales</option>
                      <option value="solid">Degradado Limpio</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="form-row" style={{ marginTop: '10px' }}>
                <label>Tus Etiquetas de Estilo (Haz clic para activar/desactivar o añade la tuya)</label>
                <div className="specialty-picker-bar">
                  {SUGGESTED_SPECIALTIES.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      className={`subtool-chip ${specialtyTags.includes(tag) ? 'active' : ''}`}
                      onClick={() => toggleSpecialtyTag(tag)}
                    >
                      #{tag}
                    </button>
                  ))}
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <input
                      type="text"
                      placeholder="Nueva etiqueta..."
                      value={newTagInput}
                      onChange={(e) => setNewTagInput(e.target.value)}
                      style={{ width: '125px', padding: '2px 6px' }}
                    />
                    <button
                      type="button"
                      className="btn-mini"
                      onClick={() => {
                        if (newTagInput.trim()) {
                          toggleSpecialtyTag(newTagInput.trim());
                          setNewTagInput('');
                        }
                      }}
                    >
                      ＋
                    </button>
                  </div>
                </div>
              </div>

              <div className="form-row" style={{ marginTop: '10px' }}>
                <label>Tu Imagen de Perfil (Elige un Avatar Pixel Art, sube una foto o usa cualquiera de tus trabajos)</label>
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
                        size={30}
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
                        onUpdateProfile({
                          ...profile,
                          avatarDataUrl: res.dataUrl
                        });
                      }
                    }}
                  >
                    📁 Subir Foto desde mi PC...
                  </button>

                  {currentSpriteDataUrl && (
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() =>
                        onUpdateProfile({
                          ...profile,
                          avatarDataUrl: currentSpriteDataUrl
                        })
                      }
                    >
                      ✨ Usar Sprite Activo
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 2. MAIN TWO-COLUMN HUB: LEFT = MY WORKS GALLERY, RIGHT = NEW CREATION LAUNCHPAD */}
        <div className="hub-main-columns">
          {/* LEFT COLUMN: MIS TRABAJOS Y FAVORITOS */}
          <section className="hub-works-section">
            <div className="hub-section-header">
              <div>
                <h2>🗂 Mis Trabajos y Proyectos Guardados</h2>
                <small>
                  Haz clic en cualquier trabajo para abrirlo en el estudio, o márcalo con un corazón (♥) entre tus favoritos.
                </small>
              </div>

              <div className="hub-autosave-toggle-box">
                <label className="checkbox-line" title="Si se te olvida guardar manualmente, Tesela guardará automáticamente tus avances">
                  <input
                    type="checkbox"
                    checked={preferences.autosaveEnabled !== false}
                    onChange={(e) =>
                      onUpdatePreferences({
                        ...preferences,
                        autosaveEnabled: e.target.checked
                      })
                    }
                  />
                  <span>Guardado Automático</span>
                </label>
              </div>
            </div>

            <div className="hub-gallery-controls">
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
                  🖼 Grandes / Escenas
                </button>
              </div>

              <input
                type="text"
                className="gallery-search-input"
                placeholder="🔍 Buscar trabajo por nombre..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />

              <select
                className="subtool-select"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as 'recent' | 'favorites' | 'name' | 'size')
                }
              >
                <option value="favorites">Ordenar: ♥ Favoritos primero</option>
                <option value="recent">Ordenar: Más recientes</option>
                <option value="size">Ordenar: Mayor resolución</option>
                <option value="name">Ordenar: Nombre (A–Z)</option>
              </select>
            </div>

            <div className="hub-works-grid">
              {filteredWorks.map((work) => (
                <div
                  key={work.id + work.filePath}
                  className={`hub-work-card ${work.favorite ? 'is-favorite' : ''}`}
                >
                  <div
                    className="hub-work-preview-stage"
                    onClick={() => onOpenWork(work.filePath)}
                    title={`Clic para abrir "${work.name}" en el lienzo`}
                  >
                    {work.previewPngBase64 ? (
                      <img
                        src={`data:image/png;base64,${work.previewPngBase64}`}
                        alt={work.name}
                        className="hub-work-img"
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
                      title={
                        work.favorite
                          ? 'Quitar de favoritos'
                          : 'Dar corazón (Añadir a favoritos)'
                      }
                    >
                      {work.favorite ? '♥' : '♡'}
                    </button>

                    <span className="work-dim-badge">
                      {work.width}×{work.height} px
                    </span>
                    {work.frameCount > 1 && (
                      <span className="work-anim-badge">
                        🎬 {work.frameCount} frames
                      </span>
                    )}
                  </div>

                  <div className="hub-work-card-info">
                    <div className="hub-work-title-line">
                      <strong onClick={() => onOpenWork(work.filePath)}>
                        {work.name}
                      </strong>
                    </div>
                    <small className="hub-work-submeta">
                      {work.layerCount} {work.layerCount === 1 ? 'capa' : 'capas'} ·{' '}
                      {work.frameCount} {work.frameCount === 1 ? 'fotograma' : 'fotogramas'}
                    </small>

                    <div className="hub-work-actions">
                      <button
                        type="button"
                        className="btn-primary hub-open-work-btn"
                        onClick={() => onOpenWork(work.filePath)}
                      >
                        ▶ Abrir en Estudio
                      </button>
                      {work.previewPngBase64 && (
                        <button
                          type="button"
                          className="btn-mini"
                          onClick={() =>
                            onUpdateProfile({
                              ...profile,
                              avatarDataUrl: `data:image/png;base64,${work.previewPngBase64}`
                            })
                          }
                          title="Ponerse este trabajo como Imagen de Perfil"
                        >
                          👤 Avatar
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn-mini"
                        onClick={() => onDeleteWork(work.id || work.filePath)}
                        title="Quitar de la lista"
                      >
                        🗑
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* RIGHT COLUMN: CREAR NUEVO SPRITE O LIENZO PIXEL ART (TODOS LOS TAMAÑOS) */}
          <aside className="hub-create-launchpad">
            <div className="hub-launchpad-header">
              <h2>✨ Crear Nuevo Sprite o Lienzo Pixel Art</h2>
              <small>
                Elige entre formatos de micro-iconos, personajes, tilesets o lienzos panorámicos de ilustración pixel art.
              </small>
            </div>

            <div className="form-row">
              <label>Nombre del Nuevo Proyecto</label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Ej. Guerrero_Espacial o Paisaje_Nocturno"
              />
            </div>

            <div className="form-grid-3" style={{ marginTop: '8px' }}>
              <div className="form-row">
                <label>Ancho (px)</label>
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
                <label>Alto (px)</label>
                <input
                  type="number"
                  min={1}
                  max={1024}
                  value={newHeight}
                  onChange={(e) =>
                    setNewHeight(Math.max(1, Math.min(1024, Number(e.target.value) || 1)))
                  }
                />
              </div>
              <div className="form-row">
                <label>Orientación</label>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ height: '31px' }}
                  onClick={() => {
                    const tmp = newWidth;
                    setNewWidth(newHeight);
                    setNewHeight(tmp);
                  }}
                  title="Invertir Ancho y Alto (Horizontal ↔ Vertical)"
                >
                  ⇄ {newWidth}×{newHeight}
                </button>
              </div>
            </div>

            <div className="form-row" style={{ marginTop: '8px' }}>
              <label>Paleta de Color Inicial</label>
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

            <button
              type="button"
              className="btn-primary hub-big-create-btn"
              onClick={() =>
                onCreateNewProject({
                  name: newName.trim() || 'Nuevo Sprite',
                  width: newWidth,
                  height: newHeight,
                  paletteId: newPaletteId,
                  backgroundColor: 'transparent',
                  template: 'blank'
                })
              }
            >
              🚀 Empezar Lienzo de {newWidth} × {newHeight} px
            </button>

            <div className="launchpad-presets-section">
              <div className="dock-title-row" style={{ marginBottom: '6px' }}>
                <span>Catálogo de Tamaños de Pixel Art ({ALL_CANVAS_SIZE_PRESETS.length})</span>
              </div>

              <div className="segmented-group" style={{ marginBottom: '8px' }}>
                <button
                  type="button"
                  className={sizeCategory === 'all' ? 'active' : ''}
                  onClick={() => setSizeCategory('all')}
                >
                  Todos
                </button>
                <button
                  type="button"
                  className={sizeCategory === 'micro' ? 'active' : ''}
                  onClick={() => setSizeCategory('micro')}
                >
                  Micro
                </button>
                <button
                  type="button"
                  className={sizeCategory === 'sprites' ? 'active' : ''}
                  onClick={() => setSizeCategory('sprites')}
                >
                  Sprites
                </button>
                <button
                  type="button"
                  className={sizeCategory === 'tiles' ? 'active' : ''}
                  onClick={() => setSizeCategory('tiles')}
                >
                  Tiles
                </button>
                <button
                  type="button"
                  className={sizeCategory === 'pixelart' ? 'active' : ''}
                  onClick={() => setSizeCategory('pixelart')}
                >
                  Escenas
                </button>
              </div>

              <div className="hub-size-presets-grid">
                {visibleSizePresets.map((p) => {
                  const isSel = newWidth === p.w && newHeight === p.h;
                  return (
                    <button
                      key={`${p.category}-${p.label}`}
                      type="button"
                      className={`hub-size-card ${isSel ? 'active' : ''}`}
                      onClick={() => {
                        setNewWidth(p.w);
                        setNewHeight(p.h);
                      }}
                      onDoubleClick={() =>
                        onCreateNewProject({
                          name: newName.trim() || p.desc,
                          width: p.w,
                          height: p.h,
                          paletteId: newPaletteId,
                          backgroundColor: 'transparent',
                          template: 'blank'
                        })
                      }
                      title="Un clic para elegir dimensiones · Doble clic para abrir de inmediato"
                    >
                      <strong>{p.label}</strong>
                      <small>{p.desc}</small>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
