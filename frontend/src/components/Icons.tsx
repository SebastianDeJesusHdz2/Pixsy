import React from 'react';
import { BrushShape, ToolId } from '../types';

interface IconProps {
  size?: number;
  className?: string;
}

export const ToolSvgIcon: React.FC<{ tool: ToolId; size?: number }> = ({ tool, size = 18 }) => {
  const s = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none' };
  switch (tool) {
    case 'pencil':
      return (
        <svg {...s} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
          <path d="m15 5 4 4" />
        </svg>
      );
    case 'eraser':
      return (
        <svg {...s} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21" />
          <path d="M22 21H7" />
          <path d="m5 11 9 9" />
        </svg>
      );
    case 'eyedropper':
      return (
        <svg {...s} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m2 22 1-1h3l9-9" />
          <path d="M3 21v-3l9-9" />
          <path d="m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z" />
        </svg>
      );
    case 'bucket':
      return (
        <svg {...s} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m19 11-8-8-8.6 8.6a2 2 0 0 0 0 2.8l5.2 5.2c.8.8 2 .8 2.8 0L19 11Z" />
          <path d="m5 2 5 5" />
          <path d="M2 13h15" />
          <path d="M22 20a2 2 0 1 1-4 0c0-1.6 1.7-2.4 2-4 .3 1.6 2 2.4 2 4Z" fill="currentColor" />
        </svg>
      );
    case 'gradient':
      return (
        <svg {...s} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M7 3v18M11 3v18M15 3v18" strokeDasharray="2 2" />
          <rect x="3" y="3" width="4" height="18" fill="currentColor" fillOpacity="0.45" stroke="none" />
        </svg>
      );
    case 'line':
      return (
        <svg {...s} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <line x1="4" y1="20" x2="20" y2="4" />
          <rect x="2.5" y="18.5" width="3" height="3" fill="currentColor" stroke="none" />
          <rect x="18.5" y="2.5" width="3" height="3" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'rect':
      return (
        <svg {...s} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          <rect x="3" y="5" width="18" height="14" rx="1" />
        </svg>
      );
    case 'filledRect':
      return (
        <svg {...s} stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          <rect x="3" y="5" width="18" height="14" rx="1" fill="currentColor" fillOpacity="0.7" />
        </svg>
      );
    case 'ellipse':
      return (
        <svg {...s} stroke="currentColor" strokeWidth="2">
          <ellipse cx="12" cy="12" rx="9" ry="7" />
        </svg>
      );
    case 'filledEllipse':
      return (
        <svg {...s} stroke="currentColor" strokeWidth="2">
          <ellipse cx="12" cy="12" rx="9" ry="7" fill="currentColor" fillOpacity="0.7" />
        </svg>
      );
    case 'shading':
      return (
        <svg {...s} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor" fillOpacity="0.65" stroke="none" />
        </svg>
      );
    case 'jumble':
      return (
        <svg {...s} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <rect x="4" y="4" width="4" height="4" fill="currentColor" />
          <rect x="14" y="5" width="4" height="4" fill="currentColor" fillOpacity="0.5" />
          <rect x="9" y="10" width="4" height="4" fill="currentColor" />
          <rect x="4" y="15" width="4" height="4" fill="currentColor" fillOpacity="0.5" />
          <rect x="15" y="15" width="4" height="4" fill="currentColor" />
        </svg>
      );
    case 'text':return <svg {...s} stroke="currentColor" strokeWidth={2}><path d="M4 8V4H20V8M12 4V20M8 20H16"/></svg>
    case 'curve':return <svg {...s} stroke="currentColor" strokeWidth={2}><path d="M3 19C4 5 20 19 21 5M2 16v5h5M17 3h5v5"/></svg>
    case 'ovalSelect':return <svg {...s} stroke="currentColor" strokeWidth={2} strokeDasharray="3 2"><ellipse cx="12" cy="12" rx="10" ry="7"/></svg>
    case 'polygonSelect':return <svg {...s} stroke="currentColor" strokeWidth={2} strokeDasharray="3 2"><path d="M3 4L20 8L16 21L4 17Z"/></svg>
    case 'lasso': return <svg {...s} fill="none" stroke="currentColor" strokeWidth="1.7"><ellipse cx="12" cy="10" rx="9" ry="6"/><circle cx="7" cy="16" r="2"/><path d="M8 18q3 5 6 1"/></svg>;
    case 'selectRect':
      return (
        <svg {...s} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="3 3">
          <rect x="3" y="4" width="18" height="16" rx="1" />
        </svg>
      );
    case 'magicWand':
      return (
        <svg {...s} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="m15 4-1 3-3 1 3 1 1 3 1-3 3-1-3-1-1-3Z" fill="currentColor" />
          <path d="m3 21 10-10" />
          <path d="m7 4-.5 1.5L5 6l1.5.5L7 8l.5-1.5L9 6l-1.5-.5L7 4Z" />
          <path d="m19 14-.5 1.5-1.5.5 1.5.5.5 1.5.5-1.5 1.5-.5-1.5-.5-.5-1.5Z" />
        </svg>
      );
    case 'move':
      return (
        <svg {...s} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 9l-3 3 3 3" />
          <path d="M9 5l3-3 3 3" />
          <path d="M15 19l-3 3-3-3" />
          <path d="M19 9l3 3-3 3" />
          <line x1="2" y1="12" x2="22" y2="12" />
          <line x1="12" y1="2" x2="12" y2="22" />
        </svg>
      );
    case 'slice':
      return (
        <svg {...s} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="3" y="3" width="18" height="18" rx="1" />
          <circle cx="12" cy="12" r="2.5" fill="currentColor" />
          <line x1="12" y1="3" x2="12" y2="8" />
          <line x1="12" y1="16" x2="12" y2="21" />
          <line x1="3" y1="12" x2="8" y2="12" />
          <line x1="16" y1="12" x2="21" y2="12" />
        </svg>
      );
    case 'hand':
      return (
        <svg {...s} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M18 11V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2" />
          <path d="M14 10V4a2 2 0 0 0-2-2 2 2 0 0 0-2 2v6" />
          <path d="M10 10.5V6a2 2 0 0 0-2-2 2 2 0 0 0-2 2v8" />
          <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.8-5.9-2.3L3.3 16.6a1.9 1.9 0 0 1 2.7-2.7L8 15" />
        </svg>
      );
  }
};

export const BrushShapeSvg: React.FC<{ shape: BrushShape; size?: number }> = ({ shape, size = 14 }) => {
  const s = { width: size, height: size, viewBox: '0 0 16 16', fill: 'currentColor' };
  switch (shape) {
    case 'square':
      return (
        <svg {...s}>
          <rect x="3" y="3" width="10" height="10" rx="1" />
        </svg>
      );
    case 'circle':
      return (
        <svg {...s}>
          <circle cx="8" cy="8" r="5.5" />
        </svg>
      );
    case 'diamond':
      return (
        <svg {...s}>
          <polygon points="8,2 14,8 8,14 2,8" />
        </svg>
      );
    case 'cross':
      return (
        <svg {...s}>
          <path d="M6.5 2h3v4.5H14v3H9.5V14h-3V9.5H2v-3h4.5Z" />
        </svg>
      );
  }
};

export const ActionSvg: React.FC<{
  name:
    | 'newFile'
    | 'open'
    | 'importImg'
    | 'save'
    | 'export'
    | 'undo'
    | 'redo'
    | 'flipH'
    | 'flipV'
    | 'rotateCW'
    | 'rotateCCW'
    | 'canvas'
    | 'fx'
    | 'settings'
    | 'symH'
    | 'symV'
    | 'symRadial'
    | 'gridPixel'
    | 'gridTile'
    | 'onion'
    | 'play'
    | 'pause'
    | 'first'
    | 'prev'
    | 'next'
    | 'last'
    | 'eyeOpen'
    | 'eyeClosed'
    | 'lock'
    | 'unlock'
    | 'link'
    | 'unlink'
    | 'plus'
    | 'copy'
    | 'cut'
    | 'paste'
    | 'trash'
    | 'mergeDown'
    | 'flatten'
    | 'up'
    | 'down'
    | 'left'
    | 'right'
    | 'center'
    | 'crop'
    | 'swap'
    | 'selectAll'
    | 'deselect'
    | 'layers';
  size?: number;
  className?: string;
}> = ({ name, size = 15, className }) => {
  const s = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className
  };

  switch (name) {
    case 'newFile':
      return (
        <svg {...s}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
          <path d="M14 2v6h6" />
          <line x1="12" y1="18" x2="12" y2="12" />
          <line x1="9" y1="15" x2="15" y2="15" />
        </svg>
      );
    case 'open':
      return (
        <svg {...s}>
          <path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2" />
        </svg>
      );
    case 'importImg':
      return (
        <svg {...s}>
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <circle cx="9" cy="9" r="2" />
          <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
        </svg>
      );
    case 'save':
      return (
        <svg {...s}>
          <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z" />
          <polyline points="17 21 17 13 7 13 7 21" />
          <polyline points="7 3 7 8 15 8" />
        </svg>
      );
    case 'export':
      return (
        <svg {...s}>
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
      );
    case 'undo':
      return (
        <svg {...s}>
          <path d="M3 7v6h6" />
          <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
        </svg>
      );
    case 'redo':
      return (
        <svg {...s}>
          <path d="M21 7v6h-6" />
          <path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7" />
        </svg>
      );
    case 'flipH':
      return (
        <svg {...s}>
          <path d="m3 7 5 5-5 5V7Z" />
          <path d="m21 7-5 5 5 5V7Z" />
          <line x1="12" y1="3" x2="12" y2="21" strokeDasharray="2 2" />
        </svg>
      );
    case 'flipV':
      return (
        <svg {...s}>
          <path d="m7 3 5 5 5-5H7Z" />
          <path d="m7 21 5-5 5 5H7Z" />
          <line x1="3" y1="12" x2="21" y2="12" strokeDasharray="2 2" />
        </svg>
      );
    case 'rotateCW':
      return (
        <svg {...s}>
          <path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8" />
          <path d="M21 3v5h-5" />
        </svg>
      );
    case 'rotateCCW':
      return (
        <svg {...s}>
          <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
          <path d="M3 3v5h5" />
        </svg>
      );
    case 'canvas':
      return (
        <svg {...s}>
          <path d="M21 3H3v18h18V3Z" />
          <path d="M9 3v18" />
          <path d="M3 9h18" />
        </svg>
      );
    case 'fx':
      return (
        <svg {...s}>
          <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3L12 3Z" />
        </svg>
      );
    case 'settings':
      return (
        <svg {...s}>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z" />
        </svg>
      );
    case 'symH':
      return (
        <svg {...s}>
          <line x1="12" y1="2" x2="12" y2="22" />
          <polyline points="7 8 3 12 7 16" />
          <polyline points="17 8 21 12 17 16" />
        </svg>
      );
    case 'symV':
      return (
        <svg {...s}>
          <line x1="2" y1="12" x2="22" y2="12" />
          <polyline points="8 7 12 3 16 7" />
          <polyline points="8 17 12 21 16 17" />
        </svg>
      );
    case 'symRadial':
      return (
        <svg {...s}>
          <line x1="12" y1="2" x2="12" y2="22" />
          <line x1="2" y1="12" x2="22" y2="12" />
          <circle cx="12" cy="12" r="5" />
        </svg>
      );
    case 'gridPixel':
      return (
        <svg {...s}>
          <rect x="3" y="3" width="18" height="18" rx="1" />
          <line x1="9" y1="3" x2="9" y2="21" />
          <line x1="15" y1="3" x2="15" y2="21" />
          <line x1="3" y1="9" x2="21" y2="9" />
          <line x1="3" y1="15" x2="21" y2="15" />
        </svg>
      );
    case 'gridTile':
      return (
        <svg {...s}>
          <rect x="3" y="3" width="8" height="8" />
          <rect x="13" y="3" width="8" height="8" />
          <rect x="3" y="13" width="8" height="8" />
          <rect x="13" y="13" width="8" height="8" />
        </svg>
      );
    case 'onion':
      return (
        <svg {...s}>
          <circle cx="9" cy="12" r="6" strokeOpacity="0.55" />
          <circle cx="15" cy="12" r="6" />
        </svg>
      );
    case 'play':
      return (
        <svg {...s} fill="currentColor">
          <polygon points="6 4 20 12 6 20 6 4" />
        </svg>
      );
    case 'pause':
      return (
        <svg {...s} fill="currentColor">
          <rect x="6" y="4" width="4" height="16" />
          <rect x="14" y="4" width="4" height="16" />
        </svg>
      );
    case 'first':
      return (
        <svg {...s}>
          <polygon points="19 20 9 12 19 4 19 20" />
          <line x1="5" y1="19" x2="5" y2="5" />
        </svg>
      );
    case 'prev':
      return (
        <svg {...s}>
          <polyline points="15 18 9 12 15 6" />
        </svg>
      );
    case 'next':
      return (
        <svg {...s}>
          <polyline points="9 18 15 12 9 6" />
        </svg>
      );
    case 'last':
      return (
        <svg {...s}>
          <polygon points="5 4 15 12 5 20 5 4" />
          <line x1="19" y1="5" x2="19" y2="19" />
        </svg>
      );
    case 'eyeOpen':
      return (
        <svg {...s}>
          <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case 'eyeClosed':
      return (
        <svg {...s}>
          <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
          <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
          <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
          <line x1="2" y1="2" x2="22" y2="22" />
        </svg>
      );
    case 'lock':
      return (
        <svg {...s}>
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      );
    case 'unlock':
      return (
        <svg {...s}>
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 9.9-1" />
        </svg>
      );
    case 'link':
      return (
        <svg {...s}>
          <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
          <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
        </svg>
      );
    case 'unlink':
      return (
        <svg {...s}>
          <path d="m18.84 12.25 1.72-1.71h-.02a5.004 5.004 0 0 0-.12-7.07 5.006 5.006 0 0 0-6.95 0l-1.72 1.71" />
          <path d="m5.17 11.75-1.71 1.71a5.004 5.004 0 0 0 .12 7.07 5.006 5.006 0 0 0 6.95 0l1.71-1.71" />
          <line x1="2" y1="2" x2="22" y2="22" />
        </svg>
      );
    case 'plus':
      return (
        <svg {...s}>
          <line x1="12" y1="5" x2="12" y2="19" />
          <line x1="5" y1="12" x2="19" y2="12" />
        </svg>
      );
    case 'copy':
      return (
        <svg {...s}>
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
        </svg>
      );
    case 'cut':
      return (
        <svg {...s}>
          <circle cx="6" cy="6" r="3" />
          <circle cx="6" cy="18" r="3" />
          <line x1="20" y1="4" x2="8.12" y2="15.88" />
          <line x1="14.47" y1="14.48" x2="20" y2="20" />
          <line x1="8.12" y1="8.12" x2="12" y2="12" />
        </svg>
      );
    case 'paste':
      return (
        <svg {...s}>
          <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
          <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
        </svg>
      );
    case 'trash':
      return (
        <svg {...s}>
          <polyline points="3 6 5 6 21 6" />
          <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
        </svg>
      );
    case 'mergeDown':
      return (
        <svg {...s}>
          <path d="M12 3v12" />
          <polyline points="8 11 12 15 16 11" />
          <line x1="4" y1="19" x2="20" y2="19" />
          <line x1="4" y1="22" x2="20" y2="22" />
        </svg>
      );
    case 'flatten':
      return (
        <svg {...s}>
          <polygon points="12 2 2 7 12 12 22 7 12 2" />
          <polyline points="2 17 12 22 22 17" />
          <polyline points="2 12 12 17 22 12" />
        </svg>
      );
    case 'up':
      return (
        <svg {...s}>
          <line x1="12" y1="19" x2="12" y2="5" />
          <polyline points="5 12 12 5 19 12" />
        </svg>
      );
    case 'down':
      return (
        <svg {...s}>
          <line x1="12" y1="5" x2="12" y2="19" />
          <polyline points="19 12 12 19 5 12" />
        </svg>
      );
    case 'left':
      return (
        <svg {...s}>
          <line x1="19" y1="12" x2="5" y2="12" />
          <polyline points="12 19 5 12 12 5" />
        </svg>
      );
    case 'right':
      return (
        <svg {...s}>
          <line x1="5" y1="12" x2="19" y2="12" />
          <polyline points="12 5 19 12 12 19" />
        </svg>
      );
    case 'center':
      return (
        <svg {...s}>
          <circle cx="12" cy="12" r="3" />
          <path d="M3 7V3h4M17 3h4v4M21 17v4h-4M7 21H3v-4" />
        </svg>
      );
    case 'crop':
      return (
        <svg {...s}>
          <path d="M6 2v14a2 2 0 0 0 2 2h14" />
          <path d="M18 22V8a2 2 0 0 0-2-2H2" />
        </svg>
      );
    case 'swap':
      return (
        <svg {...s}>
          <polyline points="17 1 21 5 17 9" />
          <path d="M3 11V9a4 4 0 0 1 4-4h14" />
          <polyline points="7 23 3 19 7 15" />
          <path d="M21 13v2a4 4 0 0 1-4 4H3" />
        </svg>
      );
    case 'selectAll':
      return (
        <svg {...s}>
          <rect x="3" y="3" width="18" height="18" rx="2" strokeDasharray="3 3" />
          <rect x="7" y="7" width="10" height="10" fill="currentColor" fillOpacity="0.3" stroke="none" />
        </svg>
      );
    case 'deselect':
      return (
        <svg {...s}>
          <rect x="3" y="3" width="18" height="18" rx="2" strokeDasharray="3 3" />
          <line x1="9" y1="9" x2="15" y2="15" />
          <line x1="15" y1="9" x2="9" y2="15" />
        </svg>
      );
    case 'layers':
      return (
        <svg {...s}>
          <polygon points="12 2 2 7 12 12 22 7 12 2" />
          <polyline points="2 12 12 17 22 12" />
          <polyline points="2 17 12 22 22 17" />
        </svg>
      );
  }
};
