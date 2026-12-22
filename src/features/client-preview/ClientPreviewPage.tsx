import { useMemo, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import Lightbox from 'yet-another-react-lightbox';
import 'yet-another-react-lightbox/styles.css';
import { toast } from 'sonner';
import { Heart, CheckCircle2, Download, MessageCircle, Send, Maximize2, ArrowLeft } from 'lucide-react';
import { db, logActivity } from '@/database/db';
import { validateSelectionAddition } from '@/domain/calculations';
import { downloadAssetsAsZip, downloadSingleAsset } from '@/lib/mediaUtils';
import { formatDate, uid } from '@/lib/utils';
import { BrandLogo, PoweredByLegendaryOne } from '@/components/branding/Branding';
import { Button, Input, Select, StatusBadge } from '@/components/ui/primitives';

export function ClientPreviewPage() {
  const [params, setParams] = useSearchParams();
  const galleries = useLiveQuery(() => db.galleries.toArray(), [], []) ?? [];
  const allMedia = useLiveQuery(() => db.mediaAssets.toArray(), [], []) ?? [];
  const activeId = params.get('id') || galleries[0]?.id;
  const gallery = galleries.find((g) => g.id === activeId);
  const comments = useLiveQuery(() => (activeId ? db.galleryComments.where('galleryId').equals(activeId).toArray() : []), [activeId], []) ?? [];

  const [filter, setFilter] = useState<'all' | 'favorites' | 'selected'>('all');
  const [lightboxIdx, setLightboxIdx] = useState<number>(-1);
  const [commentText, setCommentText] = useState('');
  const [commentCat, setCommentCat] = useState<'Crop Request' | 'Colour Adjustment Request' | 'Retouching Request' | 'Image Selection Question' | 'Album Placement Request' | 'General Feedback'>('General Feedback');
  const [zipPct, setZipPct] = useState<number | null>(null);

  const assets = useMemo(() => {
    if (!gallery) return [];
    const list = gallery.mediaIds.map((id) => allMedia.find((m) => m.id === id)).filter(Boolean) as typeof allMedia;
    if (filter === 'favorites') return list.filter((a) => gallery.favoriteMediaIds.includes(a.id));
    if (filter === 'selected') return list.filter((a) => gallery.selectedMediaIds.includes(a.id));
    return list;
  }, [gallery, allMedia, filter]);

  if (!gallery) {
    return <div className="p-10 text-center text-sm text-ink-muted">No gallery selected. Create one in Client Galleries.</div>;
  }

  const toggleFavorite = async (mediaId: string) => {
    const exists = gallery.favoriteMediaIds.includes(mediaId);
    const next = exists ? gallery.favoriteMediaIds.filter((id) => id !== mediaId) : [...gallery.favoriteMediaIds, mediaId];
    await db.galleries.update(gallery.id, { favoriteMediaIds: next, updatedAt: new Date().toISOString() });
  };

  const toggleSelect = async (mediaId: string) => {
    const exists = gallery.selectedMediaIds.includes(mediaId);
    if (exists) {
      const next = gallery.selectedMediaIds.filter((id) => id !== mediaId);
      await db.galleries.update(gallery.id, { selectedMediaIds: next, selectionStatus: next.length ? 'Selection in Progress' : 'Not Started' });
      return;
    }
    const check = validateSelectionAddition(gallery.selectedMediaIds, mediaId, gallery.selectionLimit);
    if (!check.allowed) {
      toast.warning(check.reason || 'Selection limit reached.');
      return;
    }
    const next = [...gallery.selectedMediaIds, mediaId];
    await db.galleries.update(gallery.id, { selectedMediaIds: next, selectionStatus: 'Selection in Progress' });
    toast.success(`Selected (${next.length}/${gallery.selectionLimit}).`);
  };

  const submitSelection = async () => {
    if (gallery.selectedMediaIds.length === 0) {
      toast.warning('Select at least one image before submitting.');
      return;
    }
    const nextVer = (gallery.selectionVersions?.length || 0) + 1;
    await db.galleries.update(gallery.id, {
      selectionStatus: 'Submitted — Demo',
      status: 'Selection Submitted — Demo',
      selectionVersions: [
        ...(gallery.selectionVersions || []),
        { version: nextVer, submittedAt: new Date().toISOString(), mediaIds: gallery.selectedMediaIds, note: `Submitted ${gallery.selectedMediaIds.length} images locally.` },
      ],
    });
    await logActivity({ module: 'Client Gallery', branchId: gallery.branchId, action: 'Selection Submitted', reference: gallery.refNo, user: gallery.clientName, description: `Submitted v${nextVer} with ${gallery.selectedMediaIds.length} selected images.` });
    toast.success(`Selection v${nextVer} submitted locally (${gallery.selectedMediaIds.length} images).`);
  };

  const handleDownloadSelectedZip = async () => {
    const targets = assets.filter((a) => (filter === 'selected' || gallery.selectedMediaIds.length === 0 ? true : gallery.selectedMediaIds.includes(a.id)));
    setZipPct(0);
    const res = await downloadAssetsAsZip(targets, `${gallery.refNo}_Demo_Gallery.zip`, setZipPct);
    setZipPct(null);
    toast.success(`ZIP downloaded (${res.added} frames included).`);
  };

  const addComment = async () => {
    if (!commentText.trim()) return;
    const firstAsset = assets[0];
    await db.galleryComments.add({
      id: uid('gcm'),
      galleryId: gallery.id,
      mediaId: firstAsset?.id || 'general',
      mediaFilename: firstAsset?.filename || 'Gallery General',
      reviewerName: gallery.clientName,
      category: commentCat,
      text: commentText.trim(),
      resolved: false,
      createdAt: new Date().toISOString(),
    });
    setCommentText('');
    toast.success('Feedback note saved locally.');
  };

  return (
    <div className="space-y-5">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Link to="/galleries" className="inline-flex items-center gap-1 text-xs font-medium text-ink-2 hover:text-ink">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Galleries
          </Link>
          <Select value={gallery.id} onChange={(e) => setParams({ id: e.target.value })} className="h-8 w-56 text-xs">
            {galleries.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </Select>
        </div>
        <span className="rounded-full border border-bronze/40 bg-bronze/10 px-3 py-1 text-[11px] font-medium text-ink">
          Local Client Preview Mode — Browser-only demonstration
        </span>
      </div>

      {/* Editorial Hero Cover */}
      <div className="relative overflow-hidden rounded-2xl border border-line bg-[#181718] text-white shadow-xl">
        <img src={gallery.coverUrl} alt={gallery.name} className="h-[280px] w-full object-cover opacity-55 sm:h-[340px]" />
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-t from-black/75 via-black/30 to-black/25 px-6 text-center">
          <BrandLogo size={38} showBackground className="mb-3" />
          <p className="text-[11px] font-medium tracking-[0.22em] text-bronze uppercase">
            {gallery.type} · {formatDate(gallery.collectionDate)}
          </p>
          <h1 className="font-editorial mt-2 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">{gallery.name}</h1>
          <p className="mt-2 max-w-xl text-xs text-white/80 sm:text-sm">{gallery.description}</p>
        </div>
      </div>

      {/* Selection & Filter Bar */}
      <div className="sticky top-16 z-20 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface/95 p-3 backdrop-blur shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `All Frames (${gallery.mediaIds.length})` },
            { id: 'favorites', label: `Favorites (${gallery.favoriteMediaIds.length})` },
            { id: 'selected', label: `Selected (${gallery.selectedMediaIds.length}/${gallery.selectionLimit})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id as any)}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${filter === t.id ? 'bg-primary text-white' : 'bg-surface-2 text-ink-2 hover:text-ink'}`}
            >
              {t.label}
            </button>
          ))}
          <StatusBadge status={gallery.selectionStatus} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {gallery.downloadEnabled && (
            <Button variant="outline" size="sm" onClick={handleDownloadSelectedZip} disabled={zipPct !== null}>
              <Download className="h-3.5 w-3.5" /> {zipPct !== null ? `Packing ${zipPct}%` : 'Download ZIP'}
            </Button>
          )}
          <Button size="sm" onClick={submitSelection}>
            <Send className="h-3.5 w-3.5" /> Submit Selection
          </Button>
        </div>
      </div>

      {/* Masonry / Grid Gallery */}
      <div className="columns-1 gap-3.5 space-y-3.5 sm:columns-2 lg:columns-3 xl:columns-4">
        {assets.map((asset, idx) => {
          const isFav = gallery.favoriteMediaIds.includes(asset.id);
          const isSel = gallery.selectedMediaIds.includes(asset.id);
          return (
            <div key={asset.id} className={`card-surface break-inside-avoid overflow-hidden transition-all ${isSel ? 'ring-2 ring-primary' : ''}`}>
              <div className="group relative cursor-pointer overflow-hidden bg-surface-2" onClick={() => setLightboxIdx(idx)}>
                <img src={asset.thumbnailUrl || asset.url} alt={asset.filename} loading="lazy" className="w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
                {gallery.watermarkEnabled && (
                  <div className="pointer-events-none absolute right-2 bottom-2 rounded bg-black/35 px-2 py-0.5 text-[9px] font-semibold tracking-widest text-white/85">
                    {gallery.watermarkText}
                  </div>
                )}
                <div className="absolute top-2.5 right-2.5 flex gap-1.5 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); toggleFavorite(asset.id); }}
                    aria-label="Toggle favorite"
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                  >
                    <Heart className={`h-4 w-4 ${isFav ? 'fill-danger text-danger' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); toggleSelect(asset.id); }}
                    aria-label="Toggle album selection"
                    className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-full ${isSel ? 'bg-primary text-white' : 'bg-black/60 text-white hover:bg-black/80'}`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setLightboxIdx(idx); }}
                    aria-label="Open fullscreen lightbox"
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                  >
                    <Maximize2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <div className="flex items-center justify-between px-3 py-2 text-[11px]">
                <span className="truncate font-medium text-ink-2">{asset.caption || asset.filename}</span>
                {gallery.downloadEnabled && (
                  <button
                    type="button"
                    onClick={() => downloadSingleAsset(asset, gallery.watermarkEnabled ? gallery.watermarkText : undefined)}
                    className="cursor-pointer text-accent hover:underline"
                    title="Download local sample"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Local Feedback Section */}
      {gallery.commentsEnabled && (
        <div className="card-surface p-4">
          <div className="mb-3 flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-accent" />
            <h3 className="text-sm font-semibold text-ink">Gallery Feedback & Revision Notes (Local)</h3>
          </div>
          <div className="mb-3 flex flex-col gap-2 sm:flex-row">
            <Select value={commentCat} onChange={(e) => setCommentCat(e.target.value as any)} className="sm:w-56 text-xs">
              {['Crop Request', 'Colour Adjustment Request', 'Retouching Request', 'Image Selection Question', 'Album Placement Request', 'General Feedback'].map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </Select>
            <Input value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder="Add a local review note for the studio..." className="flex-1 text-xs" />
            <Button size="sm" onClick={addComment}>Post Note</Button>
          </div>
          <div className="space-y-2">
            {comments.map((c) => (
              <div key={c.id} className="rounded-lg bg-surface-2/60 p-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-ink">{c.reviewerName}</span>
                  <StatusBadge status={c.category} />
                </div>
                <p className="mt-1 text-ink-2">{c.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="py-2 text-center">
        <PoweredByLegendaryOne compact />
      </div>

      <Lightbox
        open={lightboxIdx >= 0}
        index={lightboxIdx}
        close={() => setLightboxIdx(-1)}
        slides={assets.map((a) => ({ src: a.url || a.thumbnailUrl || '', alt: a.filename }))}
      />
    </div>
  );
}
