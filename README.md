# Pixsy · Versión 5.1.0

**Pixsy** es un editor de pixel art y animación cuadro a cuadro para Windows y Linux. Permite dibujar sprites por capas, animarlos en una línea de tiempo y exportarlos como PNG, GIF o spritesheet con atlas JSON.

## Descargas para equipos x64

| Sistema | Archivo | Instalación |
| --- | --- | --- |
| Windows | [Instalador EXE](https://github.com/SebastianDeJesusHdz2/Pixsy/releases/download/v5.1.0/Pixsy.Setup.5.1.0.exe) | Abre el instalador. El ejecutable no tiene firma digital. |
| Linux | [AppImage](https://github.com/SebastianDeJesusHdz2/Pixsy/releases/download/v5.1.0/Pixsy-5.1.0.AppImage) | Dale permiso de ejecución y ábrela con doble clic. |
| Linux | [Instalador sin conexión](https://github.com/SebastianDeJesusHdz2/Pixsy/releases/download/v5.1.0/Pixsy-5.1.0-linux-x64.run) | Ejecuta `sh Pixsy-5.1.0-linux-x64.run` para añadir Pixsy al menú de aplicaciones. |
| Linux | [Archivo tar.gz](https://github.com/SebastianDeJesusHdz2/Pixsy/releases/download/v5.1.0/Pixsy-5.1.0.tar.gz) | Extrae el archivo y abre el ejecutable de la carpeta. |

Los paquetes incluyen el motor y la interfaz. Funcionan sin instalar Node.js, Electron o un navegador. Consulta las [notas de la versión](https://github.com/SebastianDeJesusHdz2/Pixsy/releases/tag/v5.1.0) y las [sumas SHA-256](https://github.com/SebastianDeJesusHdz2/Pixsy/releases/download/v5.1.0/SHA256SUMS).

## Versión 5.1.0 · Herramientas creativas

Abre **Pinceles** en la barra del editor para acceder a las seis secciones del panel creativo. También puedes buscarlas con **Ctrl + K**. Pulsa **Tab** sobre el lienzo para ocultar o recuperar los paneles.

![Editor de ilustración con miniaturas de capas](assets/showcase/illustration-5.1.0.png)

### Dibujo y selección

| Tecla inicial | Herramienta | Uso |
| --- | --- | --- |
| T | Texto | Haz clic en la capa, escribe y ajusta la posición en la vista previa. Al aplicar, el texto se rasteriza. |
| C | Curva Bézier | Marca inicio, final y dos puntos de control, en ese orden. Esc cancela. |
| A | Selección elíptica | Arrastra de una esquina a la opuesta. |
| P | Selección poligonal | Marca los vértices y pulsa Enter para cerrar. |
| M, Q, W | Rectángulo, lazo o varita | Elige Reemplazar, Sumar o Restar para combinar regiones. |

En **Atajos** puedes cambiar las teclas de las herramientas. Si eliges una tecla ocupada, ambas herramientas intercambian sus atajos.

### Pinceles y recursos

Dibuja una punta en la cuadrícula de 9 × 9 o selecciona una silueta de hasta 64 × 64 píxeles en el lienzo. Guarda el pincel y reutilízalo con el color activo. El estabilizador suaviza el movimiento. Con una tableta compatible, la presión controla el tamaño de la punta estándar. Las puntas personalizadas mantienen sus dimensiones.

![Diseñador de pinceles y controles de trazo](assets/showcase/brushes-5.1.0.png)

**Recursos** guarda pinceles y paletas en el equipo. **Papelera** conserva una copia de las obras retiradas de la biblioteca cuando el archivo está disponible. Restaurar crea un proyecto independiente. Eliminar la copia de la papelera conserva el archivo original.

![Biblioteca y accesos a recursos y papelera](assets/showcase/library-5.1.0.png)

### Color y variantes

Genera colores análogos, complementarios, tríadas o tétradas. Guarda la armonía o añádela a la paleta. Para explorar otra combinación, ajusta el tono y pulsa **Crear variante**. Se abrirá una copia con los fotogramas recoloreados. Las capas bloqueadas conservan sus píxeles.

![Armonías y vista previa de una variante](assets/showcase/colors-5.1.0.png)

### Capas y animación

- Pulsa las miniaturas para seleccionar varias capas. Puedes ajustar su visibilidad, agruparlas o aplicarles una máscara desde la selección. Quitar la máscara recupera las zonas ocultas.
- Usa una ruta como `Personaje/Cabeza` para anidar grupos. Las carpetas organizan las capas sin modificar el orden de composición.
- En la línea de tiempo, usa **Ctrl + clic** para marcar fotogramas o **Mayús + clic** para un intervalo. Ajusta la duración del fotograma activo y pulsa el botón de igualdad para aplicarla a los marcados.

![Línea de tiempo con miniaturas](assets/showcase/animation-5.1.0.png)

### Historial y timelapse

El historial visual permite recuperar un estado anterior de la sesión y deshacer esa recuperación. En **Timelapse**, pulsa **Grabar**, dibuja y vuelve al panel para pausar o exportar un GIF. La grabación recoge el fotograma visible después de cada edición, omite las pausas y espacia las capturas al alcanzar su límite de memoria. Expórtala antes de cerrar el proyecto o cambiar el tamaño del lienzo.

### Rendimiento y correcciones

- El dibujo procesa los segmentos nuevos y conserva el extremo del trazo para corregir las esquinas de Pixel Perfect.
- El editor reutiliza puntas, fondos de transparencia y fotogramas de referencia. Las miniaturas omiten los cambios de otras celdas.
- El zoom máximo se ajusta al tamaño del lienzo y al modo mosaico para limitar la memoria necesaria.
- Al borrar fotogramas se conservan los píxeles vinculados y se corrigen los intervalos de las etiquetas. La combinación de capas tiene en cuenta las máscaras.
- El actualizador verifica la suma SHA-256 publicada en GitHub. En Linux conserva la ruta de la AppImage en uso.

Los proyectos anteriores se pueden abrir en la versión nueva. Guarda una copia antes de editar con versiones antiguas, ya que no representan las máscaras de la 5.1.0.

## Historial de versiones

Las versiones más antiguas se publicaron con el nombre Tesela. Las capturas de cada sección muestran cómo era la interfaz en esa versión.

## Versión 5.0.0 · Renovación del editor

El editor adopta una interfaz oscura con acentos violetas. Las herramientas se reúnen en una columna, las opciones cambian según la herramienta activa y el banner del perfil conserva la personalización del artista.

La aplicación conserva las carpetas de datos anteriores. Haz una copia de los proyectos importantes antes de editarlos en una nueva versión.

### Biblioteca

Alterna entre lista y cuadrícula. Arrastra una obra a una colección o haz clic derecho para ver las acciones disponibles. El perfil conserva el banner personalizable.

![Biblioteca](assets/showcase/library-5.0.0.png)

### Ilustración

- Pulsa **Q** para dibujar un lazo, **W** para seleccionar por color o **M** para seleccionar un rectángulo. **Esc** quita la selección.
- **Ctrl+T** abre la transformación de los píxeles seleccionados en la capa activa. Sin selección transforma toda la celda. Arrastra el interior para desplazar, los vértices para escalar desde el centro y el punto superior para rotar. Al aplicar se recorta lo que quede fuera del lienzo.
- Usa **Mayús + clic derecho** sobre el lienzo para las acciones de selección. El clic derecho normal conserva la pintura con el segundo color.
- Arrastra los encabezados para separar los paneles. Las flechas permiten cambiar de lado o volver a acoplarlos.
- En **Capas**, selecciona una capa y pulsa **Grupo** para asignar un nombre. Arrastra otras capas al encabezado del grupo. La visibilidad y el plegado se controlan desde allí. Los grupos son organizativos y mantienen el orden de composición de las capas.

![Ilustración](assets/showcase/illustration-5.0.0.png)

### Animación

Arrastra los encabezados de los fotogramas para reordenarlos. Las etiquetas mantienen sus intervalos de tiempo. **Edición** muestra las acciones adicionales. La altura compacta omite las miniaturas para ahorrar espacio.

![Animación](assets/showcase/animation-5.0.0.png)

## Versión 4.0.0 · Edición y animación

La versión 4.0.0 incorporó la importación de animaciones, el buscador de comandos y la recuperación de proyectos.

- Biblioteca con las obras primero por defecto, cabecera compacta y editor sin la marca en pantalla.
- **Ctrl+K** busca herramientas y acciones. Prueba «Dividir hoja» para convertir una cuadrícula uniforme en una animación nueva, de izquierda a derecha y por filas.
- Importación de PNG, JPEG, WebP y GIF animado con duración por cuadro. Se admiten imágenes de hasta 1024 × 1024, 512 cuadros y 24 megapíxeles en total.
- Extracción de hasta 64 colores del cuadro, orden por luminosidad y reemplazo del color primario por el secundario en los cuadros de capas desbloqueadas.
- Proyectos comprimidos `.pixsy`, apertura de archivos clásicos `.tesela` y JSON. **Recuperar** abre una copia independiente del guardado anterior o de la sesión respaldada.
- Caché limitada de capas, reutilización de superficies de dibujo e historial que evita serializar los píxeles en cada trazo. El modo enfoque restaura los paneles anteriores.

![Biblioteca](assets/showcase/library-4.0.0.png)

![Ilustración](assets/showcase/illustration-4.0.0.png)

![Animación](assets/showcase/animation-4.0.0.png)


## Versión 0.3.2 · Vistas del editor

Ilustración abre el lienzo con herramientas y color. Animación reúne la vista previa y la línea de tiempo. Estudio completo recupera la distribución anterior. Cada vista recuerda sus paneles, y el botón **Opciones de herramienta** despliega los controles de dibujo y lienzo.

![Vista de ilustración](assets/showcase/illustration-0.3.2.png)

| Animación | Configuración | Perfil |
| --- | --- | --- |
| ![Editor de animación](assets/showcase/animation-0.3.2.png) | ![Ajustes generales](assets/showcase/settings-0.3.2.png) | ![Perfil del artista](assets/showcase/artist-0.3.2.png) |

Si tienes la 0.3.11 o la 0.3.11.1, instala esta transición desde [la descarga de 0.3.2](https://github.com/SebastianDeJesusHdz2/Pixsy/releases/tag/v0.3.2). Esas versiones comparan la numeración anterior como superior.

## Versión 0.3.11.1 · Estado de las actualizaciones

La pestaña **Sistema** muestra qué versión está instalada, si hay novedades y cuándo está descargando. Una actualización en curso comparte la misma descarga entre los controles del menú y del editor. Si se interrumpe la transferencia, Pixsy descarta ese archivo parcial y permite volver a intentarlo.

## Versión 0.3.11 · Actualización de Windows

Pixsy entrega el paquete descargado directamente al instalador de Windows. El instalador conserva los accesos y vuelve a abrir Pixsy al terminar. Se elimina la dependencia del proceso auxiliar de PowerShell usado en 0.3.0 y 0.3.0.1.

## Versión 0.3.0.1 · Pixsy

- Nuevo nombre y monograma pixelado para Windows. La actualización conserva el identificador de instalación, los proyectos `.tesela`, el perfil y las preferencias locales. Las tarjetas Atlas lunar y Prisma auroral se desbloquean en los niveles 16 y 17.
- En el editor, **Dibujo** reúne pincel, tinta y trama. **Lienzo** reúne capa, simetría y cuadrícula. Los paneles recuerdan su tamaño, pestaña y estado al volver a abrir la aplicación.
- **Configuración → Accesibilidad** incorpora movimiento reducido, foco de teclado destacado y controles amplios. El mini perfil muestra lema, especialidades, número de obras y progreso.
- En **Perfil → Identidad** puedes buscar y seleccionar entre 80 especialidades, además de conservar las etiquetas que ya tenías.

## Versión 0.3.0 · Biblioteca del artista

![Biblioteca de Tesela con banner, colecciones y acceso a Nuevo lienzo](assets/showcase/menu-0.3.png)

- El inicio reúne el banner del artista, las colecciones y las obras. **Nuevo lienzo** abre el selector de formatos. Al volver desde el editor, Tesela guarda los lienzos abiertos en la galería y cierra sus pestañas.
- El mini perfil da acceso a identidad, avatar, banner, medallas y recompensas. La progresión comienza en nivel 1, con 125 XP por la primera edición de cada obra y 50 XP al regresar otro día. Cada 500 XP desbloquean un nivel.
- En la rueda de configuración puedes elegir español o inglés para el menú, ajustar el guardado, cambiar la apariencia y ordenar la biblioteca.
- Se amplió la selección de colecciones e iconos y se ajustaron el recorte del banner y la visibilidad de sus partículas.

![Perfil y recompensas por nivel](assets/showcase/profile-0.3.png)

## Galería de Obras y Animaciones Creadas en Tesela

A continuación se muestran capturas y animaciones exportadas directamente por los codificadores nativos de **Tesela** (`GIF89a LZW` y `PNG Nearest-Neighbor`):

| Serafín Valkiria del Eclipse (`80×80 px` · 5 Capas · 8 Fotogramas) | Leviatán Abisal Bioluminiscente (`96×64 px` · 5 Capas · 8 Fotogramas) |
| :---: | :---: |
| ![Serafín Valkiria del Eclipse](assets/showcase/valkiria-serafin.gif) | ![Leviatán Abisal Bioluminiscente](assets/showcase/leviatan-abisal.gif) |
| **Serafín Valkiria del Eclipse** — Halo solar con runas orbitales (`Addition`), 6 alas articuladas, manto carmesí y lanza astral (`Screen`) | **Leviatán Abisal Bioluminiscente** — Fosa marina, cuerpo serpentino acorazado de 8 fases, órganos bioluminiscentes (`Addition`) y vórtice hidro-plasma |

| Spritesheet Horizontal de 8 Fotogramas (`Serafín Valkiria del Eclipse`) |
| :---: |
| ![Spritesheet Serafín Valkiria](assets/showcase/valkiria-spritesheet.png) |
| Exportado directamente con `generateSpritesheet` + Atlas `.json` |

| Escenario Panorámico Pixel Art (`128×80 px` · 5 Capas · 4 Fotogramas) |
| :---: |
| ![Santuario Flotante de Jade](assets/showcase/santuario-jade.gif) |
| **Santuario Flotante de Jade** — Cielo crepuscular con lunas gemelas, isla flotante, cascada animada y faroles espirituales en modo de fusión *Addition* |

| Dragón Carmesí de Magma (`64×64 px`) | Ciber-Samurái Neón 2099 (`48×48 px`) | Mecha Titán Aegis-04 (`64×64 px`) |
| :---: | :---: | :---: |
| ![Dragón Carmesí de Magma](assets/showcase/dragon-carmesi.gif) | ![Ciber-Samurái Neón 2099](assets/showcase/ciber-samurai.gif) | ![Mecha Titán Aegis-04](assets/showcase/mecha-titan.gif) |
| 4 capas · 6 fotogramas · Aliento ígneo (`Screen`) | 4 capas · 6 fotogramas · Katana plasma (`Addition`) | 4 capas · 5 fotogramas · Propulsores y cañón |

| Hechicera Astral del Eclipse (`48×48 px`) | Guardián Solar de Tesela (`32×32 px`) | Spritesheet Horizontal Generado (`6 Fotogramas`) |
| :---: | :---: | :---: |
| ![Hechicera Astral del Eclipse](assets/showcase/hechicera-astral.gif) | ![Guardián Solar de Tesela](assets/showcase/guardian-solar.gif) | ![Spritesheet Dragón Carmesí](assets/showcase/dragon-spritesheet.png) |
| 4 capas · 6 fotogramas · Orbe y runas orbitales | 3 capas · 6 fotogramas · Ciclo de ataque | Exportado con `generateSpritesheet` + Atlas `.json` |

---

## Novedades de la versión 0.2.1

- **Sistema de Colecciones de Sprites (`🗂 Colecciones de Sprites`)**:
  - Organiza tus obras en colecciones temáticas (*⚔ Personajes y Héroes*, *🐉 Jefes y Criaturas*, *🏯 Escenarios y Mundos*, *💎 Iconos, Armas y UI*) o crea tus propias colecciones con nombre, icono y color personalizados (`＋ Nueva Colección`).
  - Cada colección muestra una tarjeta con miniaturas de los sprites que contiene y permite filtrar la galería o asignar/quitar sprites desde el menú `⋯`.
- **Personalización Expandida del Marco de Avatar**:
  - **7 Formas Geométricas**: *● Círculo*, *▢ Cuadrado Suave*, *❖ Diamante*, *⬡ Hexágono*, *⯃ Octágono*, *🛡 Escudo Real* y *🕹 Marco Pixel*.
  - **12 Efectos Especiales Animados**: Incluye *🌿 Jade Esmeralda*, *❄ Cristal Ártico*, *🌑 Eclipse Abisal*, *✨ Halo Celestial* y *🕹 Arcade Dorado*, además de controles para ajustar el **grosor del borde (`1px–6px`)**, **intensidad de resplandor (`0%–100%`)**, **color del marco** y **10 adornos superiores** (*👑 Corona*, *⭐ Estrella*, *⚡ Rayo*, *💎 Gema*, *🔥 Llama*, *🌸 Sakura*, *🪽 Alas*, *⚔ Espada* y *🎮 Control*).
- **Banner Vertical de Gran Altura (`240px–480px`) y Ventana de Mini Perfil Rediseñada**:
  - El banner ocupa un mayor espacio vertical (`375px` por defecto, ajustable hasta `480px`) para lucir ilustraciones verticales completas con relleno ambiental desenfocado.
  - La **Ventana de Mini Perfil** cuenta con 3 vistas organizadas (*👤 Mi Tarjeta*, *🗂 Colecciones* y *👑 Marco y Banner*).
- **Icono Multi-Resolución en Barra de Tareas y Arranque Limpio para Nuevos Usuarios**:
  - Se genera un icono `.ico` multi-resolución (`16×16` a `256×256` en formato DIB/PNG) desempaquetado con `AppUserModelId` nativo para la barra de tareas de Windows.
  - Las nuevas instalaciones inician con la galería vacía (`0` proyectos precargados), manteniendo cualquier proyecto local fuera del repositorio.

## Correcciones y Mejoras de la versión 0.2.0.1

- **Corrección de Menús Desplegables (`Archivo ▾`, `Editar ▾`, `Lienzo ▾`, `Efectos ▾`, `Vista ▾` y `⋯`)**:
  - Se corrigió el recorte por `overflow` en `.topbar-actions` y en las tarjetas de galería (`.hub-work-card-v2`), permitiendo que todos los menús desplegables se abran con total fluidez por encima del espacio de trabajo.
  - Se simplificó la barra superior con etiquetas compactas y se integraron *Guía Rápida* y *Temas* dentro de **`Vista ▾`** para evitar que la píldora de perfil se recorte o salte de línea.
- **Tope Automático de Bordes en Imagen de Perfil (`ImageCropperModal`)**:
  - Al recortar tu **Imagen de Perfil (Avatar)**, el zoom tiene un tope mínimo del `100%` y el arrastre (`offsetX / offsetY`) cuenta con límites matemáticos dinámicos (`±maxOx / ±maxOy`) que impiden salirte de los bordes de la foto o dejar zonas vacías fuera de la imagen.
- **Modo de Visualización de Banner Completo (`🖼 Ver Imagen Completa 100%`)**:
  - El **Hero Banner** ahora muestra tu ilustración original **100% completa de arriba a abajo** (`background-size: contain`) sobre un fondo ambiental desenfocado de la misma imagen (`hub-banner-ambient-blur`), e incluye un botón de 1 clic en la portada (**`🖼 Viendo Imagen Completa`** ↔ **`↔ Viendo Recorte Panorámico`**) y el preset **`🖼 Ver Imagen Completa (100%)`** dentro del recortador de banner.

## Novedades Principales de la versión 0.2.0

- **Barra Superior Limpia con Menús Desplegables (`Archivo ▾`, `Editar ▾`, `Imagen y Lienzo ▾`, `Efectos FX ▾`, `Vista y Paneles ▾`)**:
  - Todas las opciones de archivo, edición, transformación de lienzo, filtros FX y paneles se agrupan en menús desplegables ordenados con atajos de teclado visibles, eliminando la saturación de botones sueltos y garantizando que la píldora de perfil siempre sea visible sin recortes.
- **Configurador de Visibilidad de Módulos (`👁 Qué Ver` / `InterfaceVisibilityModal`)**:
  - Permite decidir qué herramientas, barras, pods e indicadores se muestran en el editor y en la pantalla de inicio, con 3 modos instantáneos (`✨ Interfaz Limpia Recomendada`, `🧘 Modo Zen / Solo Lienzo` y `🎛 Mostrar Todos los Módulos`).
- **Banner Hero v3 Despejado + Relleno Ambiental Desenfocado (*Ambient Blur Fill*)**:
  - El recortador de Banner rellena automáticamente los bordes laterales con una versión desenfocada y oscurecida de la propia imagen cuando encuadras ilustraciones verticales o haces zoom hacia atrás, evitando barras vacías oscuras.
  - Se eliminaron las cajas grandes sobre el banner para que tu imagen de portada luzca limpia; la franja de **"Continuar Lienzo Activo"** y las estadísticas se sitúan debajo del banner.
- **Colección de Decoraciones para el Perfil del Artista y Vitrina de Obras Destacadas**:
  - **7 Marcos Decorativos de Avatar**: *Clásico*, *👑 Corona Real*, *⚡ Halo Neón*, *💠 Ciber-Anillo*, *🌸 Aura Sakura*, *🔥 Magma Ígneo* y *🌈 Prismático RGB*.
  - **6 Efectos Ambientales Animados para el Banner**: *Sin Efecto*, *✨ Destellos Estelares*, *🔥 Brasas de Magma*, *🌸 Pétalos Sakura*, *💧 Lluvia Digital Neón* y *❖ Polvo de Píxeles Dorados*.
  - **12 Medallas Coleccionables Equipables**, **Nivel y Barra de Experiencia Creativa (`XP`)**, **Estado Creativo en Vivo (`Emoji + Estado`)**, **Ubicación del Estudio** y **Vitrina de Obras Destacadas (`⭐`)** con menú limpio `⋯` en cada tarjeta de la galería.
- **Decoraciones Visuales de la Interfaz (`uiBorderDecoration` y `uiBackdropPattern`)**:
  - Personaliza el acabado de los paneles (*Limpio*, *⚡ Resplandor Neón*, *👑 Fileteado Real Dorado*, *💎 Cristal Esmerilado*, *🕹 Biselado Arcade Retro*) y la textura de fondo (*Nebulosa*, *Micropuntos*, *Retícula*, *Scanlines CRT*, *Sólido*).
- **Nuevas Herramientas de Lienzo y Estudio FX Expandido**:
  - **Auto-Trim (`✂ Recortar Bordes Transparentes`)**, rotación **`90° CCW`** y **`180°`**, **Reemplazo Global de Color con Tolerancia**, **Cuantización a la Paleta Activa**, **Posterizado Retro (`2` a `8` niveles)**, **Brillo / Contraste** y **Ruido / Grano Pixelado**.
  - **Reglas Graduadas X/Y en Píxeles**, **Guías de Composición (Regla de Tercios y Cruz Central)** y **Ventana Flotante de Imagen de Referencia** con control de opacidad.

## Novedades de la versión 0.1.6

- **Nuevo Menú de Inicio Rediseñado y 100% Personalizable (`StudioHubView v2`)**:
  - Navegación moderna por secciones (`🏠 Inicio y Mis Obras`, `✨ Crear Nuevo Lienzo`, `👤 Avatar, Banner y Perfil`, `🎨 Personalizar Menú y Temas` y `⬆ Actualizaciones y Sistema`).
  - Permite cambiar la disposición del menú entre **Barra Lateral Moderna (*Sidebar*)**, **Cubierta Superior (*Top Deck*)** o **Modo Minimalista**, elegir el tamaño de las tarjetas de obras (*Vitrina Grande*, *Mediano* o *Compacto*), la geometría de bordes (*Suave Redondeado*, *Estudio Técnico* o *Pixel Retro*), personalizar el saludo de bienvenida y activar o desactivar cada bloque de la portada.
- **Recortador Interactivo para Imagen de Perfil (`ImageCropperModal`)**:
  - Al subir una imagen desde tu PC o elegir cualquiera de tus sprites, se abre un **lienzo de recorte interactivo** donde puedes **arrastrar la imagen con el ratón y hacer zoom (`0.4x` a `8.0x`)** para escoger exactamente qué parte quieres mostrar como tu **Imagen de Perfil**, además de girarla, voltearla en espejo, elegir filtro *Pixel Art Nítido* o *Foto Suave* y seleccionar la forma del marco (*● Círculo*, *▢ Cuadrado Suave* o *❖ Diamante*).
- **Banner de Portada con Imagen Personalizada y Encuadre Panorámico**:
  - Permite colocar **cualquier imagen o ilustración pixel art como Banner de Portada** de tu estudio, recortar y encuadrar qué franja horizontal mostrar y ajustar el nivel de contraste/oscurecimiento (`0%` a `85%`) para que tus textos e insignias luzcan siempre nítidos.
- **Instalador One-Click para Auto-Actualización Fluida desde GitHub Releases**:
  - Al pulsar **`⬆ Actualizar`** desde la aplicación, descarga el paquete más reciente de GitHub Releases, actualiza la instalación local automáticamente y reinicia en la nueva versión.

## Novedades de la versión 0.1.5

- **Centro de Trabajos al Iniciar la Aplicación (`StudioHubView`)**:
  - Al abrir **Tesela**, la aplicación te recibe siempre en el **Centro de Trabajos y Estudio del Artista** en lugar de abrir directamente un lienzo vacío, mostrándote tu colección de proyectos creados, favoritos (`♥`), filtros por categoría (*Todos*, *Favoritos*, *Animados*, *Escenas / Pixel Art Grande*) y un lanzador rápido para decidir si abrir un trabajo existente o crear uno nuevo.
  - Puedes alternar en cualquier momento entre el **Centro de Trabajos (`🏠 Mis Trabajos`)** y el **Editor de Píxeles (`🎨 Ir al Editor`)** desde la barra superior.
- **Guardado Automático Inteligente en Segundo Plano (`Autosave`)**:
  - Guarda automáticamente tus avances en la galería local mientras dibujas (configurable cada `5 s`, `10 s`, `15 s`, `30 s` o `60 s`) y al cambiar de pestaña o volver al Centro de Trabajos, mostrando en vivo la insignia **`✓ Autoguardado`** en la barra superior.
  - Incluye la opción en *Preferencias* (y en el propio Centro de Trabajos) para desactivar el autoguardado si prefieres guardar únicamente de forma manual.
- **Pestañas Colapsables Blindadas en Paneles Redimensionables**:
  - Los botones para colapsar el **Panel Izquierdo (`◀`)**, el **Panel Derecho (`▶`)** y el **Panel Inferior (`▾`)** están fijados con prioridad (`flex-shrink: 0`) en la esquina de cada cabecera **y además cuentan con una píldora flotante permanente sobre el propio borde divisor**, garantizando que aunque encogas cualquier sección a su tamaño mínimo nunca se oculte ni quede inaccesible el botón para colapsarla.
- **10 Temas de Estudio + Laboratorio de 8 Canales de Color UI + Mis Temas Guardados**:
  - **10 temas integrados**: *Obsidiana Studio*, *Grafito Técnico*, *Medianoche Cobalto*, *Bosque Jade*, *Nebulosa Violeta*, *Luna Carmesí*, *Océano Abisal*, *Espresso Cálido*, *Marfil Claro (Modo Día)* y *Ámbar Retro CRT*.
  - **10 colores de acento rápidos** + selector libre + **Editor Avanzado de 8 Canales de Color de la Interfaz** (*Fondo Base*, *Paneles*, *Cabeceras*, *Lienzo*, *Bordes*, *Acento 1°*, *Acento 2°* y *Texto Principal*) con opción para **guardar tus propias combinaciones en "Mis Temas"** y personalizar el color de la cuadrícula de píxeles.
- **Estudio del Artista Altamente Personalizable**:
  - Personaliza tu **Nombre o Alias**, **Título / Rango**, **Lema Creativo (cita personal)**, **Biografía**, **Meta o Proyecto Actual (`🎯`)**, **Etiquetas de Especialidad (`#Pixel Art`, `#Sprites RPG`, `#Animación 2D`, etc.)**, **Colores Primario y Secundario de Portada**, **Patrón Visual del Banner** (*Mosaico*, *Retícula*, *Ondas* o *Degradado*) y tu **Imagen de Perfil** (avatares pixel art, imagen de tu PC o cualquier sprite que hayas creado en 1 clic).
- **Catálogo Expandido de 21+ Tamaños para Sprites y Escenas Pixel Art**:
  - Presets organizados en 4 categorías: **Micro / Iconos** (`8×8` a `24×24`), **Sprites de Personajes** (`32×32`, `32×48`, `48×48`, `64×64`, `80×80`, `96×96`), **Tilesets e Isométrico** (`16×16` a `128×128`, `64×32` diamante isométrico) y **Escenas e Ilustraciones Pixel Art** (`128×80`, `160×144 GameBoy`, `240×160 GBA`, `256×144 16:9`, `256×224 SNES/NES`, `320×180 Pixel Art HD 16:9`, `256×256`, `512×512`), además de dimensiones libres hasta **`1024×1024 px`** con botón de inversión **`Horizontal ↔ Vertical`**.
- **Privacidad Total y `.gitignore` Blindado**:
  - Todos tus archivos `.tesela`, proyectos personales, galería local, autoguardados y configuración privada se almacenan exclusivamente en la carpeta local del sistema (`%LOCALAPPDATA%\Tesela` en Windows y `~/.local/share/Tesela` en Linux) y están bloqueados en `.gitignore` para no subirse nunca al repositorio.

---

## Capacidades Principales del Motor

1. **Lienzo Interactivo Pixel-Perfect a 60 FPS**:
   - **17 herramientas especializadas**: Lápiz Pixel Art (`B`) con filtro anti-esquinas en L (*Pixel-Perfect*), Borrador (`E`), Cuentagotas (`I` / `Alt`), Cubeta de Relleno (`G`) con muestreo multicapa, Degradado lineal y radial con matrices de entramado (`D`), Línea Bresenham (`L`), Rectángulo contorno y relleno (`U` / `Shift+U`), Elipse contorno y rellena (`O` / `Shift+O`), Pincel de Sombreado por Rampa (`S`), Mezclador Orgánico / *Jumble* (`J`), Selección Rectangular (`M`), Varita Mágica (`W`), Mover Celda (`V`), Definición de *Slices / Hitboxes* (`K`) y Mano de desplazamiento (`H`).
   - **5 modos de tinta**: Tinta Normal, Bloqueo Alfa (*Lock Alpha*), Sombreado por Rampa (*Shading Ink*), Reemplazar Color Secundario y Mezclador (*Jumble*).
   - **8 matrices de entramado (*Dithering*)**: Relleno sólido, Bayer 2×2, Bayer 4×4, Ajedrez 50%, Scanlines Horizontales, Scanlines Verticales, Diagonal 25% y Diagonal 75%.
   - **Simetría en tiempo real**: Horizontal, Vertical y Radial Cuádruple.
   - **Modo Mosaico (*Tiled Mode* 3×3, X o Y)**: Dibuja atravesando los bordes del lienzo para diseñar *tilesets* repetibles sin costuras.

2. **Matriz de Línea de Tiempo 2D (`Capas × Fotogramas`)**:
   - Capas con visibilidad, modo Solo (`S`), filtro por nombre y etiqueta de color, bloqueo, continuidad automática, opacidad (`0..255`) y **9 modos de fusión (*Blend Modes*)**: `Normal`, `Multiply`, `Screen`, `Overlay`, `Darken`, `Lighten`, `Addition`, `Subtract` y `Difference`.
   - **Celdas Vinculadas (*Linked Cels*)**, **Etiquetas de Animación (*Animation Tags*)** con dirección (`Forward`, `Reverse`, `Ping-Pong`) y **Papel Cebolla (*Onion Skinning*)** entintado.

3. **Laboratorio de Efectos (FX) y Codificadores Binarios Propios**:
   - **Contorno Automático de 1 Píxel (*Outline*)**, **Sombra Paralela (*Drop Shadow*)**, **Ajuste HSB**, inversión cromática y escala de grises.
   - **Codificador y decodificador PNG propio** con escalado entero *Nearest-Neighbor* (`1x` a `16x`).
   - **Codificador GIF89a Animado propio** con cuantización a 256 colores, transparencia, bucle *Netscape 2.0* y compresor **LZW** de ancho de bits variable.
   - **Generador de Spritesheet + Atlas JSON**: Exporta la hoja `.png` junto con su archivo `.json` de metadatos (fotogramas, duraciones, etiquetas, capas y *slices/hitboxes*).

---

## Arquitectura del Proyecto

```text
Tesela/
├── backend/                  # Proceso principal Electron, motor de píxeles y códecs binarios propios
│   ├── types.ts              # Contratos de dominio (SpriteProject, Capas, Fotogramas, Cels, Tags, Perfil, Temas)
│   ├── rasterEngine.ts       # Composición multicapa, filtros Pixel-Perfect, Outline, HSB y rampas Hue-Shift
│   ├── sampleWorks.ts        # Generador procedimental de obras complejas multicapa y multifotograma
│   ├── codecs.ts             # Codificadores propios desde cero: PNG, GIF89a Animado (LZW), Spritesheet+JSON y GPL/HEX
│   ├── datastore.ts          # Persistencia atómica (.tesela), galería local, autoguardado y preferencias
│   ├── updater.ts            # Cliente de actualización multiplataforma conectado a GitHub Releases
│   ├── preload.ts            # Puente IPC seguro con contextIsolation
│   └── main.ts               # Ventana nativa de escritorio, diálogos del sistema y verificación UI
├── frontend/                 # Estudio interactivo en React + TypeScript + HTML5 Canvas
│   ├── index.html            # Punto de entrada visual
│   └── src/
│       ├── types.ts          # Tipos compartidos de herramientas, temas y preferencias
│       ├── pixelCore.ts      # Motor en tiempo real a 60 FPS para pinceles, cubeta multicapa, simetría y sombreado
│       ├── api.ts            # Conector tipado hacia el puente IPC del backend
│       ├── styles.css        # Sistema visual con 10 temas, paneles redimensionables y Centro de Trabajos
│       ├── App.tsx           # Conmutador Centro de Trabajos / Editor, autoguardado en vivo y línea de tiempo
│       └── components/
│           ├── StudioHubView.tsx      # Centro de Trabajos al inicio, Estudio del Artista y lanzador de 21+ tamaños
│           ├── ColorStudio.tsx        # Selector 2D SV, espectro Hue, RGB/HSV/HEX, rampas y paleta en pestañas
│           ├── ArtistProfileModal.tsx # Portafolio modal, selector de avatares pixel art y galería de favoritos
│           ├── QuickGuideModal.tsx    # Guía rápida interactiva de uso y atajos de teclado
│           ├── Icons.tsx              # Biblioteca de iconos vectoriales SVG para herramientas y acciones
│           └── Modals.tsx             # Diálogos de Nuevo Lienzo, Redimensionar, Exportación, FX y Opciones/Temas
├── assets/
│   └── showcase/             # Capturas PNG y animaciones GIF89a de demostración para el repositorio
├── packaging/                # Generadores e instaladores para Windows y Linux
│   ├── generate-icons.js     # Genera assets/icon.svg, assets/icon.png y assets/icon.ico
│   ├── generate-showcase.js  # Exporta capturas de demostración y sincroniza la galería de ejemplos locales
│   ├── instalar-windows.ps1  # Instalador nativo por usuario para Windows
│   ├── actualizar-windows.ps1# Actualizador desde GitHub Releases para Windows
│   ├── instalar-linux.sh     # Instalador por usuario para Linux (AppImage + entrada .desktop)
│   └── actualizar-linux.sh   # Actualizador desde GitHub Releases para Linux
├── tests/
│   └── backend.test.ts       # Suite automatizada de pruebas del motor raster, códecs PNG/GIF89a/Atlas y persistencia
└── .github/workflows/
    └── release.yml           # Compilación y publicación automática para Windows x64 (.exe) y Linux x64 (.AppImage / .tar.gz)
```

---

## Compilación, Pruebas e Instalación (Windows y Linux)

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

Genera el instalador `release/Pixsy Setup 5.1.0.exe` y el ejecutable `release/win-unpacked/Tesela.exe`, instalándolo en el directorio local de programas del usuario (`%LOCALAPPDATA%\Programs\Tesela`) con accesos directos en el Escritorio y el Menú Inicio.

### Empaquetado e instalación en Linux

```bash
npm run pack:linux
sh release/Pixsy-5.1.0-linux-x64.run
```

---

## Privacidad y Almacenamiento Local

Todos los proyectos (`.pixsy` y `.tesela`), trabajos personales, autoguardados, paletas personalizadas y preferencias se almacenan de forma 100% local en el equipo del usuario y están excluidos del control de versiones mediante `.gitignore`:

- **Windows**: `%LOCALAPPDATA%\Tesela`
- **Linux**: `~/.local/share/Tesela`

---

## Licencia

Distribuido bajo la licencia [MIT](LICENSE).
