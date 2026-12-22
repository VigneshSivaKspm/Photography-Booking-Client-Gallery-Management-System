import { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import {
  Upload,
  Search,
  Heart,
  Download,
  Grid,
  List,
  Trash2,
  FolderArchive,
  Check,
  HardDrive,
} from 'lucide-react';
import { db, logActivity } from '@/database/db';
import { validateMediaFile } from '@/domain/calculations';
import { generateThumbnailBlob, readImageDimensions, downloadAssetsAsZip } from '@/lib/mediaUtils';
import type { MediaAsset } from '@/domain/types';
import { formatBytes, formatDate, uid } from '@/lib/utils';
import { Button, Card, Input, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';

function LocalBlobImage({ asset, className }: { asset: MediaAsset; className?: string }) {
  const [src, setSrc] = useState<string>(asset.thumbnailUrl || asset.url || '');

  useEffect(() => {
    let active = true;
    let objUrl: string | null = null;
    if (asset.isLocalBlob && asset.blobId) {
      db.mediaBlobs.get(asset.blobId).then((rec) => {
        if (!active || !rec) return;
        objUrl = URL.createObjectURL(rec.thumbnailBlob || rec.blob);
        setSrc(objUrl);
      });
    } else {
      setSrc(asset.thumbnailUrl || asset.url || '');
    }
    return () => {
      active = false;
      if (objUrl) URL.revokeObjectURL(objUrl);
    };
  }, [asset.id, asset.isLocalBlob, asset.blobId, asset.thumbnailUrl, asset.url]);

  if (!src) {
    return <div className={`flex items-center justify-center bg-surface-2 text-[11px] text-ink-muted ${className}`}>Missing preview</div>;
  }
  return <img src={src} alt={asset.filename} loading="lazy" className={className} />;
}

export function MediaLibraryPage() {
  const assets = useLiveQuery(() => db.mediaAssets.toArray(), [], []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), [], []) ?? [];
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [search, setSearch] = useState('');
  const [projectFilter, setProjectFilter] = useState('ALL');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [zipPct, setZipPct] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((a) => {
      if (a.archived) return false;
      if (projectFilter !== 'ALL' && a.projectId !== projectFilter) return false;
      if (q && !a.filename.toLowerCase().includes(q) && !a.tags.some((t) => t.toLowerCase().includes(q)) && !a.projectTitle.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [assets, search, projectFilter]);

  const totalBytes = useMemo(() => assets.reduce((s, a) => s + a.sizeBytes, 0), [assets]);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const targetProject = projects.find((p) => p.id === projectFilter) || projects[0];
    if (!targetProject) {
      toast.error('Create a photography project first.');
      return;
    }
    setImporting(true);
    setProgress(0);
    let importedCount = 0;

    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const check = validateMediaFile(f, 15);
      if (!check.valid) {
        toast.error(check.reason || 'Invalid file.');
        continue;
      }
      try {
        const dims = await readImageDimensions(f);
        const thumb = await generateThumbnailBlob(f, 480);
        const blobId = uid('blob');
        await db.mediaBlobs.put({
          id: blobId,
          blob: f,
          thumbnailBlob: thumb,
          mimeType: f.type,
          filename: f.name,
          createdAt: new Date().toISOString(),
        });
        await db.mediaAssets.add({
          id: uid('med'),
          assetId: `AST-${Date.now().toString().slice(-5)}-${i}`,
          projectId: targetProject.id,
          projectTitle: targetProject.title,
          collectionId: `mcol-local`,
          collectionName: 'Local Imports',
          filename: f.name,
          mimeType: f.type,
          width: dims.width,
          height: dims.height,
          sizeBytes: f.size,
          isLocalBlob: true,
          blobId,
          tags: ['Local Import', targetProject.category],
          rating: 0,
          favorite: false,
          editingStage: 'Imported',
          sourceRights: 'User-imported local demonstration media (browser-only)',
          category: targetProject.category,
          archived: false,
          importedAt: new Date().toISOString().slice(0, 10),
        });
        importedCount++;
      } catch {
        toast.error(`Storage quota exceeded or failed importing "${f.name}".`);
      }
      setProgress(Math.round(((i + 1) / files.length) * 100));
    }

    if (importedCount > 0) {
      await logActivity({
        module: 'Media Library',
        branchId: targetProject.branchId,
        action: 'Media Imported',
        reference: `${importedCount} files`,
        user: 'Demo Admin',
        description: `Imported ${importedCount} local demonstration images into IndexedDB Blob storage.`,
      });
      toast.success(`Imported ${importedCount} image(s) with local Canvas thumbnails.`);
    }
    setImporting(false);
    if (fileRef.current) fileRef.current.value = '';
  };

  const toggleFav = async (a: MediaAsset) => {
    await db.mediaAssets.update(a.id, { favorite: !a.favorite });
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleZipDownload = async () => {
    const targets = assets.filter((a) => selectedIds.includes(a.id));
    if (targets.length === 0) {
      toast.info('Select one or more images to download as ZIP.');
      return;
    }
    setZipPct(0);
    const res = await downloadAssetsAsZip(targets, 'LEO_Demo_Media_Selection.zip', setZipPct);
    setZipPct(null);
    toast.success(`ZIP downloaded (${res.added} included${res.missing ? `, ${res.missing} missing` : ''}).`);
  };

  const deleteLocalAsset = async (a: MediaAsset) => {
    if (a.isLocalBlob && a.blobId) {
      await db.mediaBlobs.delete(a.blobId);
    }
    await db.mediaAssets.update(a.id, { archived: true });
    toast.success(`${a.filename} archived.`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Digital Media Library"
        description="Local IndexedDB demonstration asset manager with Canvas thumbnailing, tagging, favorites, and ZIP exports."
        actions={
          <>
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => handleFiles(e.target.files)} />
            {selectedIds.length > 0 && (
              <Button variant="outline" size="sm" onClick={handleZipDownload} disabled={zipPct !== null}>
                <Download className="h-4 w-4" />
                {zipPct !== null ? `Packing ${zipPct}%` : `ZIP (${selectedIds.length})`}
              </Button>
            )}
            <Button size="sm" onClick={() => fileRef.current?.click()} disabled={importing}>
              <Upload className="h-4 w-4" />
              {importing ? `Importing ${progress}%` : 'Import Demo Images'}
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface p-3 text-xs">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search filename, tag, project..." className="h-8 pl-8 text-xs" />
          </div>
          <Select value={projectFilter} onChange={(e) => setProjectFilter(e.target.value)} className="h-8 w-56 text-xs">
            <option value="ALL">All Projects ({assets.filter((a) => !a.archived).length})</option>
            {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
          </Select>
        </div>
        <div className="flex items-center gap-3">
          <span className="hidden items-center gap-1.5 text-ink-muted md:flex">
            <HardDrive className="h-3.5 w-3.5" /> Stored in browser · Est. {formatBytes(totalBytes)}
          </span>
          <div className="inline-flex rounded-lg border border-line p-0.5">
            <button type="button" onClick={() => setViewMode('grid')} className={`cursor-pointer rounded p-1 ${viewMode === 'grid' ? 'bg-primary text-white' : 'text-ink-2'}`} aria-label="Grid view"><Grid className="h-3.5 w-3.5" /></button>
            <button type="button" onClick={() => setViewMode('list')} className={`cursor-pointer rounded p-1 ${viewMode === 'list' ? 'bg-primary text-white' : 'text-ink-2'}`} aria-label="List view"><List className="h-3.5 w-3.5" /></button>
          </div>
        </div>
      </div>

      {/* Dropzone notice */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFiles(e.dataTransfer.files);
        }}
        className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-bronze/50 bg-bronze/6 px-4 py-2.5 text-xs text-ink-2"
      >
        <span className="flex items-center gap-2">
          <FolderArchive className="h-4 w-4 text-bronze" />
          Drag & drop JPEG, PNG, or WebP demo images here. All files remain strictly inside your browser (no server upload, max 15 MB/file).
        </span>
      </div>

      {viewMode === 'grid' ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
          {filtered.slice(0, 60).map((asset) => {
            const isSel = selectedIds.includes(asset.id);
            return (
              <div key={asset.id} className={`card-surface group overflow-hidden transition-all ${isSel ? 'ring-2 ring-primary' : ''}`}>
                <div className="relative aspect-[4/3] overflow-hidden bg-surface-2">
                  <LocalBlobImage asset={asset} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                  <button
                    type="button"
                    onClick={() => toggleSelect(asset.id)}
                    aria-label="Select image"
                    className={`absolute top-2 left-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border transition-colors ${isSel ? 'border-primary bg-primary text-white' : 'border-white/70 bg-black/40 text-transparent hover:bg-black/60'}`}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFav(asset)}
                    aria-label="Favorite image"
                    className="absolute top-2 right-2 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-black/45 text-white hover:bg-black/70"
                  >
                    <Heart className={`h-3.5 w-3.5 ${asset.favorite ? 'fill-danger text-danger' : ''}`} />
                  </button>
                </div>
                <div className="p-2.5 text-xs">
                  <div className="truncate font-medium text-ink">{asset.filename}</div>
                  <div className="mt-0.5 flex items-center justify-between text-[10px] text-ink-muted">
                    <span>{asset.width}×{asset.height}</span>
                    <span>{formatBytes(asset.sizeBytes)}</span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between gap-1">
                    <StatusBadge status={asset.editingStage} className="max-w-[125px] truncate text-[9px]" />
                    <button type="button" onClick={() => deleteLocalAsset(asset)} className="cursor-pointer text-ink-muted hover:text-danger" title="Archive">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-line bg-surface-2/60 text-[10px] text-ink-2 uppercase">
              <tr>
                <th className="px-4 py-2.5">Preview</th>
                <th className="px-4 py-2.5">Filename</th>
                <th className="px-4 py-2.5">Project</th>
                <th className="px-4 py-2.5">Dimensions</th>
                <th className="px-4 py-2.5">Size</th>
                <th className="px-4 py-2.5">Imported</th>
                <th className="px-4 py-2.5">Stage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.slice(0, 60).map((a) => (
                <tr key={a.id} className="hover:bg-surface-2/40">
                  <td className="px-4 py-2"><LocalBlobImage asset={a} className="h-10 w-14 rounded object-cover" /></td>
                  <td className="px-4 py-2 font-medium text-ink">{a.filename}</td>
                  <td className="px-4 py-2 text-ink-2">{a.projectTitle}</td>
                  <td className="px-4 py-2 tabular-nums">{a.width}×{a.height}</td>
                  <td className="px-4 py-2 tabular-nums">{formatBytes(a.sizeBytes)}</td>
                  <td className="px-4 py-2">{formatDate(a.importedAt)}</td>
                  <td className="px-4 py-2"><StatusBadge status={a.editingStage} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
