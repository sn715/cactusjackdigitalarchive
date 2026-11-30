import type { ArtNode } from '../types';

const initials = (t: string) =>
  t
    .replace(/\(.*?\)/g, '')
    .split(/[\s\-–]+/)
    .filter((w) => /^[A-Za-z0-9]/.test(w))
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');

/** A plain, swappable placeholder for nodes without an image: initials on light grey. */
export function placeholderImage(node: Pick<ArtNode, 'id' | 'title' | 'categories' | 'type'>): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
<rect width="400" height="400" fill="#ececec"/>
<text x="200" y="250" text-anchor="middle" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-weight="700" font-size="140" fill="#000">${initials(node.title)}</text>
<text x="200" y="370" text-anchor="middle" font-family="Helvetica Neue, Helvetica, Arial, sans-serif" font-size="20" letter-spacing="4" fill="#6b6b6b">${node.type.toUpperCase()}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export const nodeImage = (n: ArtNode) => n.image || placeholderImage(n);
export const nodeThumb = (n: ArtNode) => n.thumb || nodeImage(n);

/** Downscale an uploaded image; returns { full, thumb } data URLs (thumb is a centered square crop). */
export async function processUpload(file: File): Promise<{ full: string; thumb: string }> {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  await img.decode();
  const draw = (w: number, h: number, sx: number, sy: number, sw: number, sh: number) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    c.getContext('2d')!.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
    return c.toDataURL('image/jpeg', 0.82);
  };
  const max = 1000;
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const full = draw(Math.round(img.width * s), Math.round(img.height * s), 0, 0, img.width, img.height);
  const side = Math.min(img.width, img.height);
  const thumb = draw(256, 256, (img.width - side) / 2, (img.height - side) / 2, side, side);
  URL.revokeObjectURL(url);
  return { full, thumb };
}
