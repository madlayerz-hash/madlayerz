/**
 * Utilidades para los modelos 3D de los productos (enlaces y archivos).
 * Sin dependencias de servidor: se usan también en el navegador.
 */

export const MODEL_BUCKET = 'product-models';

/** Extensiones aceptadas al subir un archivo de modelo. */
export const MODEL_EXTENSIONS = ['3mf', 'stl', 'step', 'stp', 'obj'] as const;

export interface ProductModel {
  modelUrl: string | null;
  fileName: string | null;
  hasFile: boolean;
}

export function fileExtension(name: string): string {
  const match = /\.([a-z0-9]+)$/i.exec(name);
  return match ? match[1].toLowerCase() : '';
}

export function isAllowedModelFile(name: string): boolean {
  return (MODEL_EXTENSIONS as readonly string[]).includes(fileExtension(name));
}

/** Nombre seguro para guardar en el bucket: sin acentos, espacios ni rutas. */
export function safeFileName(name: string): string {
  const ext = fileExtension(name);
  const base = name
    .replace(/\.[^.]+$/, '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60);
  return `${base || 'modelo'}.${ext}`;
}

/** Sitio de un enlace de modelo, para rotular el botón. */
export function modelSite(url: string): 'makerworld' | 'cults3d' | 'printables' | 'thingiverse' | 'otro' {
  let host = '';
  try {
    host = new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'otro';
  }
  if (host.endsWith('makerworld.com')) return 'makerworld';
  if (host.endsWith('cults3d.com')) return 'cults3d';
  if (host.endsWith('printables.com')) return 'printables';
  if (host.endsWith('thingiverse.com')) return 'thingiverse';
  return 'otro';
}

export const SITE_LABELS: Record<ReturnType<typeof modelSite>, string> = {
  makerworld: 'MakerWorld',
  cults3d: 'Cults3D',
  printables: 'Printables',
  thingiverse: 'Thingiverse',
  otro: 'el enlace',
};

export function isValidModelUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/** Búsquedas del producto en los sitios de modelos. */
export function modelSearchLinks(productName: string): { label: string; url: string }[] {
  const q = encodeURIComponent(productName.trim());
  return [
    { label: 'MakerWorld', url: `https://makerworld.com/en/search/models?keyword=${q}` },
    { label: 'Cults3D', url: `https://cults3d.com/en/search?q=${q}` },
    { label: 'Printables', url: `https://www.printables.com/search/models?q=${q}` },
  ];
}

/**
 * Enlace que abre un archivo directo en Bambu Studio (PC). Bambu Studio sólo
 * abre .3mf desde un enlace; para .stl u otros hay que descargar el archivo.
 */
export function bambuStudioLink(fileUrl: string): string {
  return `bambustudio://open?file=${encodeURIComponent(fileUrl)}`;
}
