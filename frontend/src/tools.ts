import type { ToolId } from './types';
export const TOOL_LIST: Array<{
  id: ToolId;
  shortName: string;
  label: string;
  key: string;
  tip: string;
}> = [
  {
    id: 'pencil',
    shortName: 'Lápiz',
    label: 'Lápiz Pixel Art',
    key: 'B',
    tip: 'Clic Izq: Pinta Color 1° · Clic Der: Pinta Color 2° · Alt+Clic: Captura color del lienzo.',
  },
  {
    id: 'eraser',
    shortName: 'Borrador',
    label: 'Borrador',
    key: 'E',
    tip: 'Arrastra sobre los píxeles de la capa activa para borrarlos a transparente.',
  },
  {
    id: 'eyedropper',
    shortName: 'Gotero',
    label: 'Cuentagotas',
    key: 'I',
    tip: 'Clic Izq: Captura Color 1° Primario · Clic Der: Captura Color 2° Secundario.',
  },
  {
    id: 'bucket',
    shortName: 'Cubeta',
    label: 'Cubeta de Relleno',
    key: 'G',
    tip: 'Clic Izq: Rellena con Color 1° · Clic Der: Color 2° · Respeta bordes de todas las capas visibles si "Muestrear Todas las Capas" está activo.',
  },
  {
    id: 'gradient',
    shortName: 'Degradado',
    label: 'Degradado con Trama',
    key: 'D',
    tip: 'Arrastra para crear una transición entre Color 1° y Color 2° con la matriz de Trama (Dither) elegida.',
  },
  {
    id: 'line',
    shortName: 'Línea',
    label: 'Línea Recta',
    key: 'L',
    tip: 'Haz clic y arrastra para trazar una línea recta pixelada perfecta entre dos puntos.',
  },
  {
    id: 'rect',
    shortName: 'Rectángulo',
    label: 'Rectángulo Contorno',
    key: 'U',
    tip: 'Arrastra para dibujar el borde de un rectángulo con el grosor del pincel actual.',
  },
  {
    id: 'filledRect',
    shortName: 'Rect. Relleno',
    label: 'Rectángulo Relleno',
    key: '⇧U',
    tip: 'Arrastra para dibujar una caja sólida rellena con Color 1° (Izq) o Color 2° (Der).',
  },
  {
    id: 'ellipse',
    shortName: 'Elipse',
    label: 'Elipse Contorno',
    key: 'O',
    tip: 'Arrastra para trazar el contorno de un círculo o elipse pixelada.',
  },
  {
    id: 'filledEllipse',
    shortName: 'Elipse Rell.',
    label: 'Elipse Rellena',
    key: '⇧O',
    tip: 'Arrastra para dibujar un círculo o elipse completamente rellena.',
  },
  {
    id: 'shading',
    shortName: 'Sombreado',
    label: 'Pincel de Sombreado',
    key: 'S',
    tip: 'Usa la Rampa Hue-Shift activa · Clic Izq sobre píxeles: Ilumina (+1 tono) · Clic Der: Oscurece (-1 tono).',
  },
  {
    id: 'jumble',
    shortName: 'Mezclar',
    label: 'Mezclador (Jumble)',
    key: 'J',
    tip: 'Arrastra sobre hojas, tierra o cabello para entremezclar orgánicamente los píxeles vecinos.',
  },
  {
    id: 'lasso',
    shortName: 'Lazo',
    label: 'Lazo libre',
    key: 'Q',
    tip: 'Dibuja un contorno y suelta para seleccionar.',
  },
  {
    id: 'selectRect',
    shortName: 'Selección',
    label: 'Selección Rectangular',
    key: 'M',
    tip: 'Arrastra para delimitar un área · Puedes Copiar (Ctrl+C), Cortar (Ctrl+X), Pegar (Ctrl+V), Rellenar (F) o Recortar.',
  },
  {
    id: 'magicWand',
    shortName: 'Varita',
    label: 'Varita Mágica',
    key: 'W',
    tip: 'Haz clic sobre cualquier región de color para seleccionarla automáticamente según la Tolerancia.',
  },
  {
    id: 'move',
    shortName: 'Mover',
    label: 'Mover Celda',
    key: 'V',
    tip: 'Arrastra en el lienzo para desplazar todos los píxeles de la celda activa.',
  },
  {
    id: 'slice',
    shortName: 'Hitbox',
    label: 'Definir Slice / Hitbox',
    key: 'K',
    tip: 'Arrastra para marcar una región con nombre (ej. hitbox, pivote) que se exportará en el Atlas JSON.',
  },
  {
    id: 'hand',
    shortName: 'Mano',
    label: 'Mano (Mover Vista)',
    key: 'H',
    tip: 'Arrastra para desplazar la cámara por el lienzo (también con el botón central de la rueda).',
  },
];
