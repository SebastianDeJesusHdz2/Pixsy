import React, { useState } from 'react';

interface QuickGuideModalProps {
  onClose: () => void;
  onOpenCustomization: () => void;
}

export const QuickGuideModal: React.FC<QuickGuideModalProps> = ({
  onClose,
  onOpenCustomization
}) => {
  const [tab, setTab] = useState<'basics' | 'layers' | 'color' | 'export' | 'shortcuts'>('basics');

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span className="guide-badge-icon">📖</span>
            <h3>Guía Rápida de Uso · Domina Tesela en 2 Minutos</h3>
          </div>
          <button className="btn-icon" onClick={onClose} title="Cerrar guía">✕</button>
        </div>

        <div className="modal-body">
          <div className="segmented-group" style={{ marginBottom: '12px' }}>
            <button
              type="button"
              className={tab === 'basics' ? 'active' : ''}
              onClick={() => setTab('basics')}
            >
              1. Lienzo y Dibujo
            </button>
            <button
              type="button"
              className={tab === 'layers' ? 'active' : ''}
              onClick={() => setTab('layers')}
            >
              2. Muchas Capas y Animaciones
            </button>
            <button
              type="button"
              className={tab === 'color' ? 'active' : ''}
              onClick={() => setTab('color')}
            >
              3. Cubeta, Color y Sombreado
            </button>
            <button
              type="button"
              className={tab === 'export' ? 'active' : ''}
              onClick={() => setTab('export')}
            >
              4. Efectos FX y Exportación
            </button>
            <button
              type="button"
              className={tab === 'shortcuts' ? 'active' : ''}
              onClick={() => setTab('shortcuts')}
            >
              5. Atajos Rápidos
            </button>
          </div>

          {tab === 'basics' && (
            <div className="guide-grid">
              <div className="guide-card">
                <h4>🎨 Dibujar con Color Primario (1°) y Secundario (2°)</h4>
                <p>
                  En cualquier herramienta de dibujo (Lápiz <kbd>B</kbd>, Línea <kbd>L</kbd>, Rectángulo <kbd>U</kbd>,
                  Elipse <kbd>O</kbd> o Cubeta <kbd>G</kbd>):
                </p>
                <ul>
                  <li><strong>Clic Izquierdo</strong>: Pinta con tu <strong>Color 1° Primario</strong>.</li>
                  <li><strong>Clic Derecho</strong>: Pinta con tu <strong>Color 2° Secundario</strong>.</li>
                  <li><strong>Tecla <kbd>X</kbd></strong>: Intercambia al instante el Color 1° y el Color 2°.</li>
                  <li><strong><kbd>Alt</kbd> + Clic</strong>: Captura cualquier color directamente del lienzo (Cuentagotas rápido).</li>
                </ul>
              </div>

              <div className="guide-card">
                <h4>🔍 Navegación por el Lienzo y Pixel-Perfect</h4>
                <ul>
                  <li><strong>Rueda del Ratón</strong>: Acerca o aleja el zoom sobre el lienzo (`100%` hasta `4800%`).</li>
                  <li><strong>Clic Central (Rueda) o Herramienta Mano (<kbd>H</kbd>)</strong>: Arrastra para mover la vista del lienzo.</li>
                  <li><strong>Botón Ajustar</strong> (abajo a la derecha): Centra y escala el sprite automáticamente a tu ventana.</li>
                  <li><strong>Modo Pixel-Perfect</strong>: Actívalo en la barra superior cuando dibujes a 1px para que Tesela elimine automáticamente los escalones dobles en forma de &ldquo;L&rdquo;.</li>
                </ul>
              </div>

              <div className="guide-card guide-card-full">
                <h4>🧩 Modo Mosaico 3×3 (Tiled Mode) y Simetría en Vivo</h4>
                <p>
                  En la segunda barra superior encontrarás <strong>Simetría H / V / Radial</strong> (dibuja espejado en tiempo real para armaduras, rostros o escudos) y el selector <strong>Mosaico 3×3</strong>: al activarlo, tu sprite se repite en 9 bloques y puedes dibujar atravesando los bordes para crear pisos, pasto o muros de videojuegos sin costuras.
                </p>
              </div>
            </div>
          )}

          {tab === 'layers' && (
            <div className="guide-grid">
              <div className="guide-card">
                <h4>⚡ Cambiar Rápido cuando tienes Muchas Capas</h4>
                <ul>
                  <li><strong>Selector Rápido de Capa</strong>: Usa el selector desplegable de capa activa o presiona <kbd>Alt + ↑</kbd> y <kbd>Alt + ↓</kbd> para subir o bajar de capa sin buscarla con el ratón.</li>
                  <li><strong>Modo Solo (<kbd>S</kbd> en la fila de capa)</strong>: Pulsa el botón <strong>S</strong> de cualquier capa para ocultar temporalmente todas las demás y trabajar sin distracciones. Vuelve a pulsarlo para restaurar la vista.</li>
                  <li><strong>Filtro y Etiquetas de Color</strong>: Asigna un color distintivo a cada capa (punto de color a la izquierda del nombre) y usa el buscador de capas para filtrar por nombre o color.</li>
                </ul>
              </div>

              <div className="guide-card">
                <h4>🎬 Dominar Muchas Animaciones y Fotogramas</h4>
                <ul>
                  <li><strong>Pestañas de Animación (Encima de la Línea de Tiempo)</strong>: Haz clic en cualquiera de las pestañas de etiqueta (ej. <em>Reposo</em>, <em>Paso</em>, <em>Corte Solar</em>) y activa <strong>&ldquo;Enfocar Etiqueta&rdquo;</strong> para que la línea de tiempo muestre <strong>únicamente los fotogramas de esa animación</strong>.</li>
                  <li><strong>Altura Ajustable</strong>: Arrastra el borde superior de la línea de tiempo hacia arriba o usa los botones <strong>Compacto / Medio / Alto</strong> para ver hasta 12 capas simultáneamente.</li>
                  <li><strong>Celdas Vinculadas (`●━━━●`)</strong>: Si un fondo o sombra no cambia entre varios fotogramas, haz doble clic en su celda o pulsa <strong>Vincular Celda</strong>: editarlo en un frame lo actualizará en todos los vinculados.</li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'color' && (
            <div className="guide-grid">
              <div className="guide-card">
                <h4>🪣 Cubeta de Relleno Multicapa (<kbd>G</kbd>)</h4>
                <ul>
                  <li><strong>Muestrear Todas las Capas</strong> (activado por defecto): La cubeta respeta las líneas y contornos que hayas dibujado en cualquier capa visible, aunque pintes en una capa nueva debajo.</li>
                  <li><strong>Solo Capa Activa</strong>: Rellena considerando únicamente los píxeles de la capa actual.</li>
                  <li><strong>Área Contigua vs Color Global</strong>: Cambia a <em>Color Global</em> para reemplazar todas las zonas de un mismo color en todo el sprite con un solo clic.</li>
                </ul>
              </div>

              <div className="guide-card">
                <h4>🌗 Pincel de Sombreado (<kbd>S</kbd>) y Rampas Hue-Shift</h4>
                <ul>
                  <li>Cada vez que eliges un color, Tesela genera una <strong>Rampa Hue-Shift de 7 tonos</strong> (las sombras viran hacia azul/índigo frío y las luces hacia dorado cálido).</li>
                  <li>Selecciona la herramienta <strong>Pincel de Sombreado (<kbd>S</kbd>)</strong>:
                    <ul>
                      <li><strong>Clic Izquierdo sobre tu dibujo</strong>: Ilumina los píxeles subiendo un escalón en la rampa.</li>
                      <li><strong>Clic Derecho sobre tu dibujo</strong>: Sombrea los píxeles bajando un escalón en la rampa.</li>
                    </ul>
                  </li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'export' && (
            <div className="guide-grid">
              <div className="guide-card">
                <h4>✨ Laboratorio de Efectos FX</h4>
                <p>Abre <strong>Efectos FX</strong> en la barra superior para aplicar en 1 clic:</p>
                <ul>
                  <li><strong>Contorno Automático 1px (Outline)</strong>: Rodea tu personaje con un borde limpio de 1 píxel (en 4 u 8 direcciones) en el fotograma actual o en toda la animación.</li>
                  <li><strong>Sombra Paralela (Drop Shadow)</strong>: Genera una sombra desplazada en X/Y con opacidad ajustable.</li>
                  <li><strong>Ajuste HSB</strong>: Cambia el matiz, saturación o brillo, o convierte a escala de grises.</li>
                </ul>
              </div>

              <div className="guide-card">
                <h4>🚀 Exportar para Motores de Videojuegos (<kbd>Ctrl+E</kbd>)</h4>
                <ul>
                  <li><strong>Spritesheet + Atlas JSON</strong>: Empaqueta tus fotogramas en tira horizontal, vertical, cuadrícula o una fila por cada etiqueta de animación, con vista previa en vivo y archivo `.json` con coordenadas y *hitboxes*.</li>
                  <li><strong>GIF89a Animado</strong>: Exporta un `.gif` animado con transparencia y bucle infinito escalado hasta `16x` sin perder nitidez.</li>
                  <li><strong>Fotograma PNG</strong>: Exporta cualquier frame o capa individual escalada con filtro *Nearest-Neighbor*.</li>
                </ul>
              </div>
            </div>
          )}

          {tab === 'shortcuts' && (
            <div className="fx-section">
              <h4>Mapa Completo de Atajos de Teclado</h4>
              <div className="shortcuts-list">
                <div><kbd>B</kbd> Lápiz Pixel Art</div>
                <div><kbd>E</kbd> Borrador</div>
                <div><kbd>I</kbd> o <kbd>Alt+Clic</kbd> Cuentagotas</div>
                <div><kbd>G</kbd> Cubeta de Relleno</div>
                <div><kbd>D</kbd> Degradado con Trama (Dither)</div>
                <div><kbd>L</kbd> Línea Recta Bresenham</div>
                <div><kbd>U</kbd> / <kbd>Shift+U</kbd> Rectángulo / Relleno</div>
                <div><kbd>O</kbd> / <kbd>Shift+O</kbd> Elipse / Rellena</div>
                <div><kbd>S</kbd> Pincel de Sombreado por Rampa</div>
                <div><kbd>J</kbd> Mezclador Orgánico (Jumble)</div>
                <div><kbd>M</kbd> Selección Rectangular</div>
                <div><kbd>W</kbd> Varita Mágica</div>
                <div><kbd>V</kbd> Mover Píxeles de Celda</div>
                <div><kbd>K</kbd> Definir Slice / Hitbox</div>
                <div><kbd>H</kbd> Mano (Desplazar Vista)</div>
                <div><kbd>X</kbd> Intercambiar Color 1° y 2°</div>
                <div><kbd>F</kbd> Rellenar Selección con Color 1°</div>
                <div><kbd>Alt+↑</kbd> / <kbd>Alt+↓</kbd> Capa Superior / Inferior</div>
                <div><kbd>,</kbd> / <kbd>.</kbd> Fotograma Anterior / Siguiente</div>
                <div><kbd>Enter</kbd> o <kbd>Espacio</kbd> Play / Pausar Animación</div>
                <div><kbd>Alt+N</kbd> Clonar Fotograma Actual</div>
                <div><kbd>Ctrl+C</kbd> / <kbd>Ctrl+X</kbd> / <kbd>Ctrl+V</kbd> Copiar / Cortar / Pegar</div>
                <div><kbd>Ctrl+Z</kbd> / <kbd>Ctrl+Y</kbd> Deshacer / Rehacer</div>
                <div><kbd>Ctrl+S</kbd> / <kbd>Ctrl+E</kbd> Guardar / Exportar</div>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={() => {
              onClose();
              onOpenCustomization();
            }}
          >
            🎨 Personalizar Tema, Colores e Interfaz...
          </button>
          <button type="button" className="btn-primary" onClick={onClose}>
            ¡Entendido, a crear sprites!
          </button>
        </div>
      </div>
    </div>
  );
};
