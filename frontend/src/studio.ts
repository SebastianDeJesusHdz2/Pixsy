import {base64ToBytes, bytesToBase64, celKey, createBlankProjectClient, hexToRgba} from './pixelCore';
import type {SpriteProject} from './types';

export function paletteFromPixels(bytes: Uint8ClampedArray) {
  const counts = new Map<number,number>();
  for (let i=0; i<bytes.length; i+=4) {
    if (!bytes[i+3]) continue;
    const color = bytes[i]*65536 + bytes[i+1]*256 + bytes[i+2];
    counts.set(color, (counts.get(color) || 0)+1);
  }
  return [...counts].sort((a,b)=>b[1]-a[1]).slice(0,64)
    .map(([color])=>'#'+color.toString(16).padStart(6,'0').toUpperCase());
}

export function recolor(project: SpriteProject, from: string, to: string) {
  const a = hexToRgba(from), b = hexToRgba(to);
  const editable = new Set(project.layers.filter(layer=>!layer.locked).map(layer=>layer.id));
  const cels = {...project.cels};
  for (const [key, cel] of Object.entries(cels)) {
    if (!editable.has(cel.layerId) || cel.linkedFrameId) continue;
    const pixels = base64ToBytes(cel.pixelsBase64, project.width, project.height);
    let changed = false;
    for (let i=0; i<pixels.length; i+=4) {
      if (pixels[i+3] && pixels[i]===a.r && pixels[i+1]===a.g && pixels[i+2]===a.b) {
        pixels[i]=b.r; pixels[i+1]=b.g; pixels[i+2]=b.b;
        changed = true;
      }
    }
    if (changed) cels[key] = {...cel, pixelsBase64:bytesToBase64(pixels)};
  }
  return {...project, cels};
}

function checkSize(width:number, height:number, count:number) {
  if (!width || !height || width>1024 || height>1024 || !count || count>512 || width*height*count>24*1024*1024)
    throw Error('Usa hasta 1024 × 1024 px, 512 cuadros y 24 megapíxeles en total.');
}

function addFrame(p:SpriteProject, index:number, pixels:Uint8ClampedArray, durationMs:number) {
  const layerId = p.layers[0].id;
  const frame = index ? {id:'frame-'+index, durationMs} : p.frames[0];
  frame.durationMs = durationMs;
  if (index) p.frames.push(frame);
  p.tags[0].toFrame = index;
  p.cels[celKey(layerId,frame.id)] = {
    ...p.cels[celKey(layerId,p.frames[0].id)], id:'cel-'+index, frameId:frame.id,
    pixelsBase64:bytesToBase64(pixels)
  };
}

export function splitSheet(source:SpriteProject, pixels:Uint8ClampedArray, w:number,h:number) {
  if (!Number.isInteger(w) || !Number.isInteger(h) || w<1 || h<1 || source.width%w || source.height%h)
    throw Error('El tamaño de cuadro debe dividir la hoja sin dejar bordes.');
  checkSize(w,h,source.width*source.height/(w*h));
  const p = createBlankProjectClient(source.name+' · Animación', w,h);
  p.palette = [...source.palette];
  const tile = new Uint8ClampedArray(w*h*4);
  let index = 0;
  for (let y=0; y<source.height; y+=h) for (let x=0; x<source.width; x+=w) {
    for (let row=0; row<h; row++) {
      const offset = ((y+row)*source.width+x)*4;
      tile.set(pixels.subarray(offset, offset+w*4),row*w*4);
    }
    addFrame(p,index++,tile,100);
  }
  return p;
}

// Chromium supplies ImageDecoder locally, including composited GIF frames.
type Decoder = {
  tracks:{ready:Promise<void>, selectedTrack:{frameCount:number}};
  decode(options:{frameIndex:number}):Promise<{image:VideoFrame}>;
  close():void;
};
export async function importArtwork(file:File) {
  const ImageReader = (window as unknown as {ImageDecoder:new (options:object)=>Decoder}).ImageDecoder;
  const decoder = new ImageReader({data:await file.arrayBuffer(),type:file.type,preferAnimation:true});
  try {
    await decoder.tracks.ready;
    const count = decoder.tracks.selectedTrack.frameCount;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d',{willReadFrequently:true})!;
    let project: SpriteProject | undefined;
    for (let i=0;i<count;i++) {
      const {image} = await decoder.decode({frameIndex:i});
      try {
        if (!project) {
          checkSize(image.displayWidth,image.displayHeight,count);
          canvas.width = image.displayWidth;
          canvas.height = image.displayHeight;
          project = createBlankProjectClient(file.name.replace(/\.[^.]+$/,''),canvas.width,canvas.height);
        }
        ctx.clearRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(image,0,0);
        const pixels = ctx.getImageData(0,0,canvas.width,canvas.height).data;
        addFrame(project,i,pixels,Math.max(10,Math.round((image.duration || 100000)/1000)));
        if (!i) {
          const colors = paletteFromPixels(pixels);
          if (colors.length) project.palette = colors;
        }
      } finally { image.close(); }
    }
    if (!project) throw Error('La imagen no tiene cuadros.');
    return project;
  } finally {decoder.close();}
}
