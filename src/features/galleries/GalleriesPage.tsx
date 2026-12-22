import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { Eye, Wand2, Plus, Heart, CheckCircle2 } from 'lucide-react';
import { db, logActivity, nextRefNumber } from '@/database/db';
import { GALLERY_LAYOUTS } from '@/domain/constants';
import { formatDate, uid } from '@/lib/utils';
import { Button, Input, Label, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';

export function GalleriesPage({ mode = 'all' }: { mode?: 'all' | 'selection' | 'feedback' | 'downloads' }) {
  const navigate = useNavigate();
  const galleries = useLiveQuery(() => db.galleries.toArray(), [], []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), [], []) ?? [];
  const mediaAssets = useLiveQuery(() => db.mediaAssets.toArray(), [], []) ?? [];
  const comments = useLiveQuery(() => db.galleryComments.toArray(), [], []) ?? [];
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    name: '',
    projectId: '',
    layout: GALLERY_LAYOUTS[0] as (typeof GALLERY_LAYOUTS)[number],
    selectionLimit: 10,
    watermarkEnabled: true,
  });

  const handleCreate = async () => {
    const p = projects.find((x) => x.id === form.projectId) || projects[0];
    if (!p || !form.name.trim()) {
      toast.error('Please enter a gallery name and select a project.');
      return;
    }
    const pMedia = mediaAssets.filter((m) => m.projectId === p.id && !m.archived).map((m) => m.id);
    const refNo = await nextRefNumber('gallery');
    const galId = uid('gal');
    const now = new Date().toISOString();
    await db.galleries.add({
      id: galId,
      refNo,
      name: form.name.trim(),
      clientId: p.clientId,
      clientName: p.clientName,
      projectId: p.id,
      projectTitle: p.title,
      branchId: p.branchId,
      type: `${p.category} Collection`,
      coverUrl: p.coverUrl,
      description: `Curated demonstration gallery for ${p.clientName}.`,
      collectionDate: p.shootStartDate,
      mediaIds: pMedia,
      sections: [{ id: uid('sec'), title: 'Highlights', mediaIds: pMedia }],
      layout: form.layout,
      selectionEnabled: true,
      selectionLimit: form.selectionLimit,
      commentsEnabled: true,
      downloadEnabled: true,
      watermarkEnabled: form.watermarkEnabled,
      watermarkText: 'LEO STUDIO · DEMO PREVIEW',
      watermarkOpacity: 28,
      watermarkPosition: 'bottom-right',
      status: 'Ready for Client Preview',
      favoriteMediaIds: [],
      selectedMediaIds: [],
      selectionStatus: 'Not Started',
      selectionVersions: [],
      archived: false,
      createdAt: now,
      updatedAt: now,
    });
    await logActivity({ module: 'Galleries', branchId: p.branchId, action: 'Gallery Created', reference: refNo, user: 'Demo Admin', description: `Created gallery "${form.name}" with ${pMedia.length} assets.` });
    toast.success(`Gallery ${refNo} created.`);
    setModalOpen(false);
    navigate(`/gallery-builder?id=${galId}`);
  };

  if (mode === 'feedback') {
    const toggleResolved = async (id: string, resolved: boolean) => {
      await db.galleryComments.update(id, { resolved: !resolved });
      toast.success(!resolved ? 'Comment resolved.' : 'Comment reopened.');
    };
    return (
      <div className="space-y-4">
        <PageHeader title="Gallery Feedback & Review Notes" description="Local image-level client comments and revision tracking." />
        <div className="space-y-3">
          {comments.map((c) => {
            const g = galleries.find((x) => x.id === c.galleryId);
            return (
              <div key={c.id} className="card-surface flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-ink">{c.reviewerName}</span>
                    <StatusBadge status={c.category} />
                    <StatusBadge status={c.resolved ? 'Resolved' : 'Open'} />
                  </div>
                  <p className="mt-1 text-sm text-ink-2">{c.text}</p>
                  <p className="mt-1 text-[11px] text-ink-muted">{g?.name || c.galleryId} · {c.mediaFilename} · {formatDate(c.createdAt)}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button variant="outline" size="sm" onClick={() => navigate(`/client-preview?id=${c.galleryId}`)}>Open Gallery</Button>
                  <Button variant={c.resolved ? 'secondary' : 'success'} size="sm" onClick={() => toggleResolved(c.id, c.resolved)}>
                    {c.resolved ? 'Reopen' : 'Resolve'}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={mode === 'selection' ? 'Photo Selection Tracker' : mode === 'downloads' ? 'Gallery Downloads & Local Delivery' : 'Client Gallery Collections'}
        description="Local demonstration galleries with editorial layouts, selection limits, watermarks, comments, and ZIP exports."
        actions={
          <Button size="sm" onClick={() => { setForm((f) => ({ ...f, projectId: projects[0]?.id || '' })); setModalOpen(true); }}>
            <Plus className="h-4 w-4" /> Create Gallery
          </Button>
        }
      />

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {galleries.filter((g) => !g.archived).map((g) => (
          <div key={g.id} className="card-surface group overflow-hidden">
            <div className="relative aspect-[16/10] overflow-hidden bg-surface-2">
              <img src={g.coverUrl} alt={g.name} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
              <div className="absolute top-2.5 left-2.5"><StatusBadge status={g.status} className="bg-black/60 text-white border-white/20" /></div>
              <div className="absolute right-3 bottom-3 left-3 text-white">
                <div className="font-mono text-[10px] text-bronze">{g.refNo} · {g.layout}</div>
                <h3 className="font-editorial truncate text-lg font-semibold">{g.name}</h3>
              </div>
            </div>
            <div className="p-4 text-xs">
              <div className="flex items-center justify-between text-ink-2">
                <span>{g.clientName}</span>
                <span>{g.mediaIds.length} frames</span>
              </div>
              <div className="mt-2.5 flex items-center gap-3 text-[11px] text-ink-muted">
                <span className="inline-flex items-center gap-1"><Heart className="h-3.5 w-3.5 text-danger" /> {g.favoriteMediaIds.length} favs</span>
                <span className="inline-flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5 text-success" /> {g.selectedMediaIds.length}/{g.selectionLimit} selected</span>
              </div>
              <div className="mt-4 flex items-center gap-2 border-t border-line pt-3">
                <Button size="sm" className="flex-1" onClick={() => navigate(`/client-preview?id=${g.id}`)}>
                  <Eye className="h-3.5 w-3.5" /> Client Preview
                </Button>
                <Button size="sm" variant="outline" onClick={() => navigate(`/gallery-builder?id=${g.id}`)}>
                  <Wand2 className="h-3.5 w-3.5" /> Builder
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Client Gallery" footer={<><Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button><Button onClick={handleCreate}>Create & Open Builder</Button></>}>
        <div className="space-y-3">
          <div><Label>Gallery Title *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g., Arjun & Meera — Final Edit Collection" /></div>
          <div><Label>Linked Project</Label><Select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>{projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</Select></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div><Label>Default Layout</Label><Select value={form.layout} onChange={(e) => setForm({ ...form, layout: e.target.value as any })}>{GALLERY_LAYOUTS.map((l) => <option key={l} value={l}>{l}</option>)}</Select></div>
            <div><Label>Selection Limit</Label><Input type="number" min={1} max={500} value={form.selectionLimit} onChange={(e) => setForm({ ...form, selectionLimit: Number(e.target.value) })} /></div>
          </div>
          <label className="flex items-center gap-2 text-xs text-ink-2">
            <input type="checkbox" checked={form.watermarkEnabled} onChange={(e) => setForm({ ...form, watermarkEnabled: e.target.checked })} className="accent-[#8B653D]" />
            Enable non-destructive demonstration preview watermark
          </label>
        </div>
      </Modal>
    </div>
  );
}
