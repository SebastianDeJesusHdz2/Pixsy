# Tesela · Versión 0.1.3

**Tesela** es un estudio nativo de escritorio para **Windows** y **Linux** dedicado a la creación de **sprites, pixel art, tilesets y animaciones cuadro a cuadro**, construido desde cero con una arquitectura estrictamente separada en `backend/` y `frontend/`, su propio motor de rasterizado y composición multicapa, línea de tiempo matricial y codificadores binarios sin depender de motores de imagen de terceros.

---

## Novedades de la versión 0.1.3

- **Secciones redimensionables y organizadas en pestañas sin barras de desplazamiento intrusivas**:
  - **Panel Izquierdo con Pestañas (`[🎨 Color]`, `[▦ Paleta]`, `[◐ Rampas]`, `[⊞ Todo]`)**: Guarda cada herramienta de color en su propia pestaña o pliega/despliega tarjetas individuales, arrastrando su borde derecho para agrandar o encoger el panel o colapsándolo por completo (`◀`) en una pestaña lateral.
  - **Panel Derecho con Pestañas (`[▶ Previa]`, `[🎬 Clips]`, `[⊞ Hitbox]`, `[♥ Galería]`)**: Cambia entre el reproductor animado, los clips de animación, los *hitboxes* o tu galería de trabajos recientes sin provocar barras de desplazamiento verticales, con borde izquierdo redimensionable y botón de plegado (`▶`).
  - **Panel Inferior con Pestañas (`[🎞 Línea de Tiempo]` y `[♥ Mis Trabajos]`) y Modo Minimizado**: Alterna entre la matriz de animación o la tira horizontal de trabajos guardados, redimensiona su altura arrastrando el borde superior o minimízalo (`▾ Minimizar`) en una sola barra de 32 px para dedicar toda la ventana al lienzo.
- **Perfil de Artista, Avatar y Galería de Favoritos (`♥`)**:
  - **Píldora de Perfil en la Barra Superior**: Muestra tu imagen de perfil, nombre artístico y contador de trabajos favoritos (`♥`).
  - **Estudio de Perfil y Portafolio (`ArtistProfileModal`)**: Personaliza tu nombre/alias, especialidad, biografía, color de insignia e **imagen de perfil** (elige entre 6 avatares pixel art integrados, sube una imagen desde tu equipo o **usa el sprite que estás dibujando actualmente como tu avatar en 1 clic**).
  - **Galería Persistente con Favoritos (`♥`)**: Guarda tus creaciones en la galería local con vista previa en miniatura PNG, márcalas con un corazón (`♥`) para filtrar tus favoritas y ábrelas en el lienzo con un clic.
- **Personalización Total de Colores de la Interfaz**:
  - Además de los **7 temas integrados**, incluye un editor para personalizar individualmente el **Fondo de Paneles**, **Fondo del Lienzo**, **Color de Acento Principal**, **Acento Secundario** y **Color de Texto**.
- **Soporte Multiplataforma Windows & Linux y Actualizador desde GitHub**:
  - Empaquetado nativo para **Windows x64 (`.exe`)** y **Linux x64 (`.AppImage` y `.tar.gz`)** con compilación y publicación automática en **GitHub Releases**.
  - **Actualizador integrado en la aplicación**: Comprueba automáticamente al iniciar (o desde `Temas → Buscar Actualizaciones`) si existe una versión nueva en el repositorio de GitHub (`Releases` y rama `main`), mostrando el botón **`⬆ Actualizar`** para descargar e instalar la nueva versión directamente desde la aplicación.

## Novedades de la versión 0.1.2

- **Navegación ágil para proyectos con muchas capas y animaciones**:
  - **Matriz de Línea de Tiempo sin huecos**: Las columnas de fotogramas (`#1, #2, #3...`) se sitúan inmediatamente pegadas al listado de capas para consultar y editar celdas de un vistazo.
  - **Pestañas de Animación Rápidas + Modo Enfocar Etiqueta**: Barra superior en la línea de tiempo con píldoras para cada animación (*Todas*, *Reposo*, *Paso*, *Corte Solar*, etc.) y opción **Enfocar solo esta animación** para mostrar en la matriz únicamente los fotogramas del tramo activo.
  - **Selector Rápido de Capa (`Alt + ↑ / ↓`), Buscador de Capas, Etiquetas de Color y Modo Solo (`S`)**: Filtra capas por nombre o color, salta a cualquier capa desde el selector superior y pulsa **`S`** en cualquier fila para aislarla visualmente en el lienzo.
  - **Altura de Línea de Tiempo Redimensionable**: Arrastra el borde superior de la línea de tiempo o usa los botones **`Compacto`**, **`Medio`** y **`Expandido (Muchas Capas)`**.
- **Interfaz más amigable y Guía Rápida de Uso integrada**:
  - **Barra de herramientas con Icono SVG + Nombre visible** (conmutable en un clic a modo compacto).
  - **Banner de ayuda contextual** encima del lienzo que explica cómo usar la herramienta activa (clic izquierdo, clic derecho y modificadores).
  - **Guía Rápida de Uso (`📖 Guía Rápida`)**: Manual interactivo por pestañas dentro de la aplicación.
- **Mayor personalización del estudio**:
  - **7 Temas Visuales**: *Obsidiana Studio*, *Grafito Técnico*, *Medianoche Cobalto*, *Bosque Jade*, *Nebulosa Violeta*, *Marfil Claro (Modo Día)* y *Ámbar Retro CRT*.
  - **Color de Acento Personalizado**: Elige entre 6 acentos predefinidos o cualquier color libre.
  - **Tablero de transparencia configurable** (tamaño de cuadro de `1px` a `16px` y colores A/B personalizados), cruz guía (*Crosshair*) opcional y paneles laterales colapsables (`🎨` / `🎬`).

## Novedades de la versión 0.1.1

- **Cubeta de relleno (*Flood Fill*) corregida y mejorada**:
  - Relleno sólido por defecto con opción de entramado (*dithering*) configurable.
  - **Muestreo multicapa (*Sample All Layers*)** activado por defecto para respetar los contornos dibujados en cualquier capa visible, conmutable a **Solo Capa Activa**.
  - Conectividad conmutable entre **4 direcciones (ortogonal)** y **8 direcciones (diagonal)**, respeto estricto a límites de selección activa y soporte para simetría en vivo.
  - Selección inteligente de la capa principal de dibujo al abrir o crear proyectos.
- **Iconografía vectorial SVG completa**:
  - Todas las herramientas, formas de pincel, ejes de simetría, acciones de selección/portapapeles, controles de capa y transporte de animación usan iconos vectoriales SVG nítidos y de alto contraste.
- **Nuevo Estudio de Color (`ColorStudio`)**:
  - Lienzo interactivo 2D de Saturación y Brillo (SV) a 60 FPS + barra de espectro cromático (*Hue*) + control de opacidad Alfa.
  - Preservación de matiz (*Hue*) incluso cuando la saturación o el brillo llegan a `0%`.
  - Conmutador directo de edición entre **Color 1° Primario** y **Color 2° Secundario**, entrada HEX validada sin parpadeos durante la escritura, campos numéricos **RGB / HSV** e historial de colores recientes.
  - Gestión completa de paleta: añadir, reemplazar casilla activa, eliminar, ordenar por matiz o luminosidad, extraer colores del sprite e importar/exportar `.gpl` y `.hex`.
- **Interfaz inferior de acciones y línea de tiempo rediseñada**:
  - **Barra inferior de acciones del lienzo** organizada en 4 módulos: telemetría con muestra en vivo del color bajo el cursor, selección y portapapeles (`Todo`, `Copiar`, `Cortar`, `Pegar`, `Rellenar`, `Recortar`, `Limpiar`), transformación rápida 1-clic (`Mover 1px ← ↑ ↓ →`, `Centrar contenido`) y zoom de precisión con ajuste automático a ventana.
  - **Estudio de Línea de Tiempo y Capas 2D**: cabecera dual sincronizada con acciones de capa (`+ Capa`, `Duplicar`, `Combinar Hacia Abajo / Merge Down`, `Aplanar`, reordenar, eliminar), inspector limpio de modo de fusión y opacidad, control de velocidad de reproducción (`0.5x` a `2x`), aplicación de duración en `ms` a todos los fotogramas y representación visual de celdas vinculadas mediante puentes continuos (`●━━━━●`).

---

## Capacidades principales

1. **Lienzo interactivo Pixel-Perfect a 60 FPS**:
   - **17 herramientas especializadas**: Lápiz Pixel Art (`B`) con filtro anti-esquinas en L (*Pixel-Perfect*), Borrador (`E`), Cuentagotas (`I` / `Alt`), Cubeta de Relleno (`G`), Degradado lineal y radial con matrices de entramado (`D`), Línea Bresenham (`L`), Rectángulo contorno y relleno (`U` / `Shift+U`), Elipse contorno y rellena (`O` / `Shift+O`), Pincel de Sombreado por Rampa (`S`), Mezclador Orgánico / *Jumble* (`J`), Selección Rectangular (`M`), Varita Mágica (`W`), Mover Celda (`V`), Definición de *Slices / Hitboxes* (`K`) y Mano de desplazamiento (`H`).
   - **5 modos de tinta**: Tinta Normal, Bloqueo Alfa (*Lock Alpha*), Sombreado por Rampa (*Shading Ink*), Reemplazar Color Secundario y Mezclador (*Jumble*).
   - **8 matrices de entramado (*Dithering*)**: Relleno sólido, Bayer 2×2, Bayer 4×4, Ajedrez 50%, Scanlines Horizontales, Scanlines Verticales, Diagonal 25% y Diagonal 75%.
   - **Simetría en tiempo real**: Horizontal, Vertical y Radial Cuádruple.
   - **Modo Mosaico (*Tiled Mode* 3×3, X o Y)**: Dibuja atravesando los bordes del lienzo para diseñar *tilesets* repetibles sin costuras.

2. **Matriz de Línea de Tiempo 2D (`Capas × Fotogramas`)**:
   - Capas con visibilidad, bloqueo, continuidad automática, opacidad (`0..255`) y **9 modos de fusión (*Blend Modes*)**: `Normal`, `Multiply`, `Screen`, `Overlay`, `Darken`, `Lighten`, `Addition`, `Subtract` y `Difference`.
   - **Celdas Vinculadas (*Linked Cels*)**, **Etiquetas de Animación (*Animation Tags*)** con dirección (`Forward`, `Reverse`, `Ping-Pong`) y **Papel Cebolla (*Onion Skinning*)** entintado.

3. **Laboratorio de Efectos (FX) y Codificadores Binarios Propios**:
   - **Contorno Automático de 1 Píxel (*Outline*)**, **Sombra Paralela (*Drop Shadow*)**, **Ajuste HSB**, inversión cromática y escala de grises.
   - **Codificador y decodificador PNG propio** con escalado entero *Nearest-Neighbor* (`1x` a `16x`).
   - **Codificador GIF89a Animado propio** con cuantización a 256 colores, transparencia, bucle *Netscape 2.0* y compresor **LZW** de ancho de bits variable.
   - **Generador de Spritesheet + Atlas JSON**: Exporta la hoja `.png` junto con su archivo `.json` de metadatos (fotogramas, duraciones, etiquetas, capas y *slices/hitboxes*).

---

## Arquitectura del proyecto

```text
Tesela/
├── backend/                  # Proceso principal Electron, motor de píxeles y códecs binarios propios
│   ├── types.ts              # Contratos de dominio (SpriteProject, Capas, Fotogramas, Cels, Tags, Slices)
│   ├── rasterEngine.ts       # Composición multicapa, filtros Pixel-Perfect, Outline, HSB y rampas Hue-Shift
│   ├── codecs.ts             # Codificadores propios desde cero: PNG, GIF89a Animado (LZW), Spritesheet+JSON y GPL/HEX
│   ├── datastore.ts          # Persistencia atómica (.tesela), importador PNG, autosave y preferencias locales
│   ├── updater.ts            # Cliente de actualización conectado a GitHub Releases
│   ├── preload.ts            # Puente IPC seguro con contextIsolation
│   └── main.ts               # Ventana nativa de escritorio, diálogos del sistema y verificación UI
├── frontend/                 # Estudio interactivo en React + TypeScript + HTML5 Canvas
│   ├── index.html            # Punto de entrada visual
│   └── src/
│       ├── types.ts          # Tipos compartidos de herramientas y estado visual
│       ├── pixelCore.ts      # Motor en tiempo real a 60 FPS para pinceles, cubeta multicapa, simetría y sombreado
│       ├── api.ts            # Conector tipado hacia el puente IPC del backend
│       ├── styles.css        # Diseño visual oscuro para estudio de pixel art (4 temas)
│       ├── App.tsx           # Espacio de trabajo multipestaña, lienzo, barra inferior de acciones y línea de tiempo
│       └── components/
│           ├── Icons.tsx     # Biblioteca de iconos vectoriales SVG para herramientas y acciones
│           ├── ColorStudio.tsx # Selector 2D SV, espectro Hue, RGB/HSV/HEX, rampas y gestión de paleta
│           └── Modals.tsx    # Diálogos de Nuevo Sprite, Lienzo, Centro de Exportación, FX y Preferencias
├── packaging/                # Generador determinista de iconos e instaladores para Windows y Linux
│   ├── generate-icons.js     # Genera assets/icon.svg, assets/icon.png y assets/icon.ico
│   ├── instalar-windows.ps1  # Instalador nativo por usuario para Windows
│   ├── actualizar-windows.ps1# Actualizador desde GitHub Releases para Windows
│   └── instalar-linux.sh     # Instalador por usuario para Linux (AppImage + entrada .desktop)
├── tests/
│   └── backend.test.ts       # Suite automatizada de pruebas del motor raster, códecs PNG/GIF89a/Atlas y persistencia
└── .github/workflows/
    └── release.yml           # Compilación y publicación automática para Windows x64 y Linux x64
```

---

## Compilación, pruebas e instalación

### Requisitos

- **Node.js 20+** y **npm**.

```bash
npm install
npm test
npm run build
npm start
```

### Empaquetado e instalación en Windows

```powershell
npm run pack:win
npm run install:win
```

Genera el instalador `release/Tesela Setup 0.1.1.exe` y el ejecutable `release/win-unpacked/Tesela.exe`, instalándolo en el directorio local de programas del usuario (`%LOCALAPPDATA%\Programs\Tesela`) con accesos directos en el Escritorio y el Menú Inicio.

### Empaquetado e instalación en Linux

```bash
npm run pack:linux
sh packaging/instalar-linux.sh ./release/Tesela-0.1.1.AppImage
```

---

## Privacidad y almacenamiento local

Todos los proyectos, autoguardados, paletas personalizadas y preferencias se almacenan de forma 100% local en el equipo del usuario y nunca se incluyen en el repositorio:

- **Windows**: `%LOCALAPPDATA%\Tesela`
- **Linux**: `~/.local/share/Tesela`

---

## Licencia

Distribuido bajo la licencia [MIT](LICENSE).
