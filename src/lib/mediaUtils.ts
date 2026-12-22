import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import type { MediaAsset } from '@/domain/types';
import { db } from '@/database/db';

export async function readImageDimensions(file: File): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({ width: img.naturalWidth || 800, height: img.naturalHeight || 600 });
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      resolve({ width: 800, height: 600 });
      URL.revokeObjectURL(url);
    };
    img.src = url;
  });
}

export async function generateThumbnailBlob(file: File, maxSize = 480): Promise<Blob | undefined> {
  try {
    const url = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    const ratio = Math.min(maxSize / img.naturalWidth, maxSize / img.naturalHeight, 1);
    const w = Math.max(1, Math.round(img.naturalWidth * ratio));
    const h = Math.max(1, Math.round(img.naturalHeight * ratio));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      URL.revokeObjectURL(url);
      return undefined;
    }
    ctx.drawImage(img, 0, 0, w, h);
    URL.revokeObjectURL(url);
    return await new Promise<Blob | undefined>((resolve) => {
      canvas.toBlob((b) => resolve(b ?? undefined), 'image/jpeg', 0.82);
    });
  } catch {
    return undefined;
  }
}

export async function resolveMediaBlob(asset: MediaAsset): Promise<Blob | null> {
  if (asset.isLocalBlob && asset.blobId) {
    const rec = await db.mediaBlobs.get(asset.blobId);
    return rec?.blob ?? null;
  }
  if (asset.url) {
    if (asset.url.startsWith('data:image/svg+xml')) {
      const idx = asset.url.indexOf(',');
      const decoded = decodeURIComponent(asset.url.slice(idx + 1));
      return new Blob([decoded], { type: 'image/svg+xml;charset=utf-8' });
    }
    try {
      const res = await fetch(asset.url);
      if (res.ok) return await res.blob();
    } catch {
      return null;
    }
  }
  return null;
}

export async function downloadSingleAsset(asset: MediaAsset, watermarkText?: string): Promise<boolean> {
  const blob = await resolveMediaBlob(asset);
  if (!blob) return false;

  if (watermarkText && asset.mimeType.startsWith('image/') && asset.mimeType !== 'image/svg+xml') {
    try {
      const url = URL.createObjectURL(blob);
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const i = new Image();
        i.onload = () => resolve(i);
        i.onerror = reject;
        i.src = url;
      });
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        const fontSize = Math.max(18, Math.round(canvas.width * 0.025));
        ctx.font = `600 ${fontSize}px Inter, system-ui, sans-serif`;
        ctx.fillStyle = 'rgba(255,255,255,0.65)';
        ctx.textAlign = 'right';
        ctx.fillText(watermarkText, canvas.width - 28, canvas.height - 28);
        const wmBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
        URL.revokeObjectURL(url);
        if (wmBlob) {
          saveAs(wmBlob, `WATERMARKED_${asset.filename.replace(/\.[^.]+$/, '')}.jpg`);
          return true;
        }
      }
      URL.revokeObjectURL(url);
    } catch {
      // fallback to raw blob
    }
  }

  saveAs(blob, asset.filename);
  return true;
}

export async function downloadAssetsAsZip(
  assets: MediaAsset[],
  zipFilename: string,
  onProgress?: (pct: number) => void
): Promise<{ added: number; missing: number }> {
  const zip = new JSZip();
  let added = 0;
  let missing = 0;
  const manifest: string[] = [
    'LEO Photography Booking & Client Gallery Management System',
    'Local Demonstration ZIP Export',
    `Exported At: ${new Date().toISOString()}`,
    '------------------------------------------------------------',
  ];

  for (let i = 0; i < assets.length; i++) {
    const asset = assets[i];
    const blob = await resolveMediaBlob(asset);
    if (blob) {
      zip.file(asset.filename, blob);
      manifest.push(`[INCLUDED] ${asset.filename} (${asset.width}x${asset.height})`);
      added++;
    } else {
      manifest.push(`[MISSING]  ${asset.filename} (Local file unavailable in this browser)`);
      missing++;
    }
    onProgress?.(Math.round(((i + 1) / Math.max(1, assets.length)) * 80));
  }

  zip.file('README_DEMO_EXPORT.txt', manifest.join('\n'));
  const content = await zip.generateAsync({ type: 'blob' }, (meta) => {
    onProgress?.(80 + Math.round(meta.percent * 0.2));
  });
  saveAs(content, zipFilename.endsWith('.zip') ? zipFilename : `${zipFilename}.zip`);
  return { added, missing };
}
