import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { ArrowUp, ArrowDown, Plus, Trash2, Eye, Save, Monitor, Smartphone } from 'lucide-react';
import { db } from '@/database/db';
import { GALLERY_LAYOUTS } from '@/domain/constants';
import type { GalleryCollection } from '@/domain/types';
import { Button, Card, Input, Label, PageHeader, Select, Textarea } from '@/components/ui/primitives';

export function GalleryBuilderPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const galleries = useLiveQuery(() => db.galleries.toArray(), [], []) ?? [];
  const allMedia = useLiveQuery(() => db.mediaAssets.toArray(), [], []) ?? [];

  const [selectedGalId, setSelectedGalId] = useState<string>(params.get('id') || '');
  const [draft, setDraft] = useState<GalleryCollection | null>(null);
  const [previewDevice, setPreviewDevice] = useState<'desktop' | 'mobile'>('desktop');

  useEffect(() => {
    const id = selectedGalId || params.get('id') || galleries[0]?.id;
    if (!id) return;
    if (!selectedGalId) setSelectedGalId(id);
    const found = galleries.find((g) => g.id === id);
    if (found) setDraft({ ...found });
  }, [selectedGalId, galleries, params]);

  if (!draft) {
    return <div className="p-8 text-sm text-ink-muted">Loading gallery builder...</div>;
  }

  const projectMedia = allMedia.filter((m) => !m.archived && (m.projectId === draft.projectId || !draft.mediaIds.includes(m.id))).slice(0, 24);
  const includedAssets = draft.mediaIds.map((id) => allMedia.find((m) => m.id === id)).filter(Boolean) as typeof allMedia;

  const addMedia = (mediaId: string) => {
    if (draft.mediaIds.includes(mediaId)) return;
    setDraft({ ...draft, mediaIds: [...draft.mediaIds, mediaId] });
  };

  const removeMedia = (mediaId: string) => {
    setDraft({ ...draft, mediaIds: draft.mediaIds.filter((id) => id !== mediaId) });
  };

  const moveMedia = (idx: number, dir: -1 | 1) => {
    const next = [...draft.mediaIds];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    setDraft({ ...draft, mediaIds: next });
  };

  const saveGallery = async () => {
    await db.galleries.put({ ...draft, updatedAt: new Date().toISOString() });
    toast.success(`Gallery "${draft.name}" saved locally.`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Visual Gallery Builder"
        description="Assemble curated collections, reorder frames, configure selection limits, and preview watermarks before client viewing."
        actions={
          <>
            <Select value={draft.id} onChange={(e) => setSelectedGalId(e.target.value)} className="h-9 w-56 text-xs">
              {galleries.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </Select>
            <Button variant="outline" size="sm" onClick={() => setPreviewDevice((d) => (d === 'desktop' ? 'mobile' : 'desktop'))}>
              {previewDevice === 'desktop' ? <Smartphone className="h-3.5 w-3.5" /> : <Monitor className="h-3.5 w-3.5" />}
              {previewDevice === 'desktop' ? 'Mobile View' : 'Desktop View'}
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate(`/client-preview?id=${draft.id}`)}>
              <Eye className="h-3.5 w-3.5" /> Preview as Client
            </Button>
            <Button size="sm" onClick={saveGallery}><Save className="h-3.5 w-3.5" /> Save</Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left Panel: Media Browser */}
        <Card className="p-3 lg:col-span-3">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-xs font-semibold tracking-wider text-ink-muted uppercase">Media Browser</h3>
            <span className="text-[11px] text-accent">{draft.mediaIds.length} in gallery</span>
          </div>
          <div className="grid max-h-[560px] grid-cols-2 gap-2 overflow-y-auto pr-1">
            {projectMedia.map((m) => {
              const inGal = draft.mediaIds.includes(m.id);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => (inGal ? removeMedia(m.id) : addMedia(m.id))}
                  className={`group relative cursor-pointer overflow-hidden rounded-lg border text-left transition-all ${inGal ? 'border-primary ring-1 ring-primary' : 'border-line hover:border-accent'}`}
                >
                  <img src={m.thumbnailUrl || m.url} alt={m.filename} className="aspect-[4/3] w-full object-cover" />
                  <div className={`absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold ${inGal ? 'bg-primary text-white' : 'bg-black/50 text-white'}`}>
                    {inGal ? '✓' : <Plus className="h-3 w-3" />}
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Center Workspace: Live Preview */}
        <Card className="flex flex-col items-center overflow-hidden p-4 lg:col-span-6">
          <div className={`w-full transition-all ${previewDevice === 'mobile' ? 'max-w-[360px] rounded-2xl border-4 border-sidebar p-3 shadow-xl' : ''}`}>
            <div className="relative mb-4 overflow-hidden rounded-xl bg-sidebar">
              <img src={draft.coverUrl} alt={draft.name} className="h-44 w-full object-cover opacity-70" />
              <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center text-white">
                <h2 className="font-editorial text-2xl font-bold">{draft.name}</h2>
                <p className="mt-1 text-[11px] tracking-widest text-bronze uppercase">{draft.clientName} · {draft.layout}</p>
              </div>
            </div>
            <div className={`grid gap-2.5 ${previewDevice === 'mobile' ? 'grid-cols-2' : draft.layout === 'Compact Thumbnail Grid' ? 'grid-cols-4' : 'grid-cols-2 sm:grid-cols-3'}`}>
              {includedAssets.map((a, idx) => (
                <div key={a.id} className="group relative overflow-hidden rounded-lg border border-line bg-surface-2">
                  <img src={a.thumbnailUrl || a.url} alt={a.filename} className="aspect-[4/3] w-full object-cover" />
                  {draft.watermarkEnabled && (
                    <div className="pointer-events-none absolute right-2 bottom-2 rounded bg-black/30 px-1.5 py-0.5 text-[8px] font-semibold tracking-wider text-white/80">
                      {draft.watermarkText}
                    </div>
                  )}
                  <div className="absolute inset-x-1 top-1 flex items-center justify-between opacity-0 transition-opacity group-hover:opacity-100">
                    <div className="flex gap-1">
                      <button type="button" onClick={() => moveMedia(idx, -1)} className="cursor-pointer rounded bg-black/65 p-1 text-white" aria-label="Move earlier"><ArrowUp className="h-3 w-3" /></button>
                      <button type="button" onClick={() => moveMedia(idx, 1)} className="cursor-pointer rounded bg-black/65 p-1 text-white" aria-label="Move later"><ArrowDown className="h-3 w-3" /></button>
                    </div>
                    <button type="button" onClick={() => removeMedia(a.id)} className="cursor-pointer rounded bg-danger/90 p-1 text-white" aria-label="Remove frame"><Trash2 className="h-3 w-3" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* Right Panel: Gallery Settings */}
        <Card className="space-y-3 p-4 lg:col-span-3">
          <h3 className="text-xs font-semibold tracking-wider text-ink-muted uppercase">Gallery Settings</h3>
          <div><Label>Gallery Title</Label><Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} /></div>
          <div><Label>Description</Label><Textarea value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></div>
          <div><Label>Display Layout</Label><Select value={draft.layout} onChange={(e) => setDraft({ ...draft, layout: e.target.value as any })}>{GALLERY_LAYOUTS.map((l) => <option key={l} value={l}>{l}</option>)}</Select></div>
          <div><Label>Selection Limit</Label><Input type="number" min={1} max={500} value={draft.selectionLimit} onChange={(e) => setDraft({ ...draft, selectionLimit: Number(e.target.value) })} /></div>
          <label className="flex items-center gap-2 text-xs text-ink-2">
            <input type="checkbox" checked={draft.selectionEnabled} onChange={(e) => setDraft({ ...draft, selectionEnabled: e.target.checked })} className="accent-[#8B653D]" />
            Enable Photo Selection
          </label>
          <label className="flex items-center gap-2 text-xs text-ink-2">
            <input type="checkbox" checked={draft.downloadEnabled} onChange={(e) => setDraft({ ...draft, downloadEnabled: e.target.checked })} className="accent-[#8B653D]" />
            Allow Local Demo Downloads
          </label>
          <label className="flex items-center gap-2 text-xs text-ink-2">
            <input type="checkbox" checked={draft.watermarkEnabled} onChange={(e) => setDraft({ ...draft, watermarkEnabled: e.target.checked })} className="accent-[#8B653D]" />
            Visible Preview Watermark
          </label>
          {draft.watermarkEnabled && (
            <div><Label>Watermark Text</Label><Input value={draft.watermarkText} onChange={(e) => setDraft({ ...draft, watermarkText: e.target.value })} /></div>
          )}
          <div className="rounded-lg bg-surface-2/70 p-2.5 text-[11px] text-ink-muted">
            Client gallery previews and watermarks are frontend presentation simulations — not production-grade copy protection.
          </div>
        </Card>
      </div>
    </div>
  );
}
