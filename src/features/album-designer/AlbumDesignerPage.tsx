import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { Plus, Trash2, Save, FileDown, Type, Image as ImageIcon } from 'lucide-react';
import { db } from '@/database/db';
import type { AlbumOrder, AlbumPage } from '@/domain/types';
import { generateAlbumProofPDF } from '@/lib/pdfGenerator';
import { uid } from '@/lib/utils';
import { Button, Card, Input, Label, PageHeader, Select } from '@/components/ui/primitives';

export function AlbumDesignerPage() {
  const [params] = useSearchParams();
  const albums = useLiveQuery(() => db.albums.toArray(), [], []) ?? [];
  const allMedia = useLiveQuery(() => db.mediaAssets.toArray(), [], []) ?? [];
  const [activeAlbumId, setActiveAlbumId] = useState(params.get('id') || '');
  const [draft, setDraft] = useState<AlbumOrder | null>(null);
  const [pageIdx, setPageIdx] = useState(0);
  const [selectedElId, setSelectedElId] = useState<string | null>(null);

  useEffect(() => {
    const id = activeAlbumId || params.get('id') || albums[0]?.id;
    if (!id) return;
    if (!activeAlbumId) setActiveAlbumId(id);
    const found = albums.find((a) => a.id === id);
    if (found) {
      setDraft(JSON.parse(JSON.stringify(found)));
      setPageIdx(0);
    }
  }, [activeAlbumId, albums, params]);

  if (!draft) {
    return <div className="p-8 text-sm text-ink-muted">Loading interactive album designer...</div>;
  }

  const page: AlbumPage = draft.pages[pageIdx] || draft.pages[0];
  const selectedEl = page?.elements.find((e) => e.id === selectedElId);
  const availableMedia = allMedia.filter((m) => m.projectId === draft.projectId || draft.selectedMediaIds.includes(m.id)).slice(0, 16);

  const updateCurrentPage = (updater: (p: AlbumPage) => AlbumPage) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const pages = prev.pages.map((p, i) => (i === pageIdx ? updater(p) : p));
      return { ...prev, pages };
    });
  };

  const addImageToSpread = (mediaId: string, imageUrl: string) => {
    const id = uid('el');
    updateCurrentPage((p) => ({
      ...p,
      elements: [
        ...p.elements,
        { id, type: 'image', mediaId, imageUrl, x: 60 + (p.elements.length % 4) * 35, y: 60 + (p.elements.length % 4) * 24, width: 260, height: 190, rotation: 0, opacity: 1 },
      ],
    }));
    setSelectedElId(id);
  };

  const addTextToSpread = () => {
    const id = uid('el');
    updateCurrentPage((p) => ({
      ...p,
      elements: [
        ...p.elements,
        { id, type: 'text', text: 'Editorial Caption', x: 240, y: 400, width: 320, height: 48, rotation: 0, opacity: 1, fontSize: 22, color: page.background === '#242425' ? '#D9B183' : '#29282A', fontFamily: 'Playfair Display' },
      ],
    }));
    setSelectedElId(id);
  };

  const updateEl = (field: string, value: any) => {
    if (!selectedElId) return;
    updateCurrentPage((p) => ({
      ...p,
      elements: p.elements.map((e) => (e.id === selectedElId ? { ...e, [field]: value } : e)),
    }));
  };

  const removeSelectedEl = () => {
    if (!selectedElId) return;
    updateCurrentPage((p) => ({ ...p, elements: p.elements.filter((e) => e.id !== selectedElId) }));
    setSelectedElId(null);
  };

  const addSpread = () => {
    const num = draft.pages.length + 1;
    setDraft({
      ...draft,
      pageCount: num,
      pages: [...draft.pages, { id: uid('ap'), pageNumber: num, title: `Spread ${num}`, template: 'Blank', background: '#FAF8F5', elements: [] }],
    });
    setPageIdx(num - 1);
  };

  const saveLayout = async () => {
    await db.albums.put({ ...draft, pageCount: draft.pages.length, updatedAt: new Date().toISOString() });
    toast.success(`Saved album layout (${draft.pages.length} spreads).`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Interactive Album Designer"
        description="Compose two-page spreads, place selected gallery frames, style typography, persist layouts, and export proof PDFs."
        actions={
          <>
            <Select value={draft.id} onChange={(e) => setActiveAlbumId(e.target.value)} className="h-9 w-52 text-xs">
              {albums.map((a) => <option key={a.id} value={a.id}>{a.refNo} — {a.clientName}</option>)}
            </Select>
            <Button variant="outline" size="sm" onClick={() => generateAlbumProofPDF(draft)}>
              <FileDown className="h-3.5 w-3.5" /> Proof PDF
            </Button>
            <Button size="sm" onClick={saveLayout}><Save className="h-3.5 w-3.5" /> Save Layout</Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-12">
        {/* Left: Pages & Selected Photos */}
        <Card className="space-y-4 p-3 lg:col-span-3">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[11px] font-semibold tracking-wider text-ink-muted uppercase">Spreads ({draft.pages.length})</span>
              <button type="button" onClick={addSpread} className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-accent hover:underline"><Plus className="h-3 w-3" /> Add</button>
            </div>
            <div className="space-y-1.5">
              {draft.pages.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => { setPageIdx(i); setSelectedElId(null); }}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-lg border px-2.5 py-2 text-left text-xs ${i === pageIdx ? 'border-primary bg-primary/10 font-semibold text-ink' : 'border-line hover:bg-surface-2'}`}
                >
                  <span>#{p.pageNumber} {p.title}</span>
                  <span className="text-[10px] text-ink-muted">{p.elements.length} el</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-2 block text-[11px] font-semibold tracking-wider text-ink-muted uppercase">Click to Place Photo</span>
            <div className="grid max-h-[300px] grid-cols-2 gap-1.5 overflow-y-auto">
              {availableMedia.map((m) => (
                <button key={m.id} type="button" onClick={() => addImageToSpread(m.id, m.url || m.thumbnailUrl || '')} className="cursor-pointer overflow-hidden rounded border border-line hover:border-primary" title={`Place ${m.filename}`}>
                  <img src={m.thumbnailUrl || m.url} alt={m.filename} className="aspect-[4/3] w-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        </Card>

        {/* Center: SVG Spread Canvas */}
        <Card className="flex flex-col p-4 lg:col-span-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-ink">Spread {page.pageNumber}: {page.title}</span>
            <div className="flex gap-1.5">
              <Button variant="outline" size="sm" onClick={addTextToSpread}><Type className="h-3.5 w-3.5" /> Add Text</Button>
              <Select value={page.background} onChange={(e) => updateCurrentPage((p) => ({ ...p, background: e.target.value }))} className="h-8 w-28 text-xs">
                <option value="#FAF8F5">Warm Ivory</option>
                <option value="#FFFFFF">Pure White</option>
                <option value="#F4F1EB">Linen Cream</option>
                <option value="#242425">Charcoal</option>
              </Select>
            </div>
          </div>
          <div className="overflow-hidden rounded-lg border border-line shadow-inner">
            <svg viewBox="0 0 800 480" className="w-full h-auto block" style={{ background: page.background }}>
              {/* Spine guide */}
              <line x1="400" y1="0" x2="400" y2="480" stroke="#8B653D" strokeDasharray="4 4" strokeOpacity="0.3" />
              {page.elements.map((el) => {
                const isSel = el.id === selectedElId;
                const transform = `rotate(${el.rotation || 0} ${el.x + el.width / 2} ${el.y + el.height / 2})`;
                if (el.type === 'image') {
                  return (
                    <g key={el.id} transform={transform} onClick={() => setSelectedElId(el.id)} className="cursor-pointer">
                      <image href={el.imageUrl} x={el.x} y={el.y} width={el.width} height={el.height} opacity={el.opacity} preserveAspectRatio="xMidYMid slice" />
                      {isSel && <rect x={el.x} y={el.y} width={el.width} height={el.height} fill="none" stroke="#8B653D" strokeWidth="3" strokeDasharray="6 3" />}
                    </g>
                  );
                }
                return (
                  <g key={el.id} transform={transform} onClick={() => setSelectedElId(el.id)} className="cursor-pointer">
                    <text x={el.x + el.width / 2} y={el.y + (el.fontSize || 22)} textAnchor="middle" fill={el.color || '#29282A'} fontFamily={el.fontFamily || 'Playfair Display'} fontSize={el.fontSize || 22} opacity={el.opacity}>
                      {el.text}
                    </text>
                    {isSel && <rect x={el.x} y={el.y} width={el.width} height={el.height} fill="none" stroke="#8B653D" strokeWidth="2" strokeDasharray="4 3" />}
                  </g>
                );
              })}
            </svg>
          </div>
          <p className="mt-2 text-[11px] text-ink-muted">Click any element on the spread to adjust position, size, rotation, opacity, or caption text. Proof PDF is a demo layout summary (not a prepress print-ready file).</p>
        </Card>

        {/* Right: Element Inspector */}
        <Card className="space-y-3 p-4 lg:col-span-3">
          <h3 className="text-xs font-semibold tracking-wider text-ink-muted uppercase">Element Controls</h3>
          {!selectedEl ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-line py-10 text-center text-xs text-ink-muted">
              <ImageIcon className="mb-2 h-6 w-6 opacity-50" />
              Select an image or text element on the spread canvas to customize it.
            </div>
          ) : (
            <div className="space-y-2.5 text-xs">
              {selectedEl.type === 'text' && (
                <>
                  <div><Label>Text Content</Label><Input value={selectedEl.text || ''} onChange={(e) => updateEl('text', e.target.value)} /></div>
                  <div><Label>Font Size</Label><Input type="number" value={selectedEl.fontSize || 22} onChange={(e) => updateEl('fontSize', Number(e.target.value))} /></div>
                  <div><Label>Text Color</Label><Input type="color" value={selectedEl.color || '#29282A'} onChange={(e) => updateEl('color', e.target.value)} className="h-8 p-1" /></div>
                </>
              )}
              <div className="grid grid-cols-2 gap-2">
                <div><Label>X Position</Label><Input type="number" value={Math.round(selectedEl.x)} onChange={(e) => updateEl('x', Number(e.target.value))} /></div>
                <div><Label>Y Position</Label><Input type="number" value={Math.round(selectedEl.y)} onChange={(e) => updateEl('y', Number(e.target.value))} /></div>
                <div><Label>Width</Label><Input type="number" value={Math.round(selectedEl.width)} onChange={(e) => updateEl('width', Number(e.target.value))} /></div>
                <div><Label>Height</Label><Input type="number" value={Math.round(selectedEl.height)} onChange={(e) => updateEl('height', Number(e.target.value))} /></div>
              </div>
              <div><Label>Rotation ({selectedEl.rotation}°)</Label><input type="range" min={-45} max={45} value={selectedEl.rotation} onChange={(e) => updateEl('rotation', Number(e.target.value))} className="w-full accent-[#8B653D]" /></div>
              <div><Label>Opacity ({Math.round(selectedEl.opacity * 100)}%)</Label><input type="range" min={0.1} max={1} step={0.05} value={selectedEl.opacity} onChange={(e) => updateEl('opacity', Number(e.target.value))} className="w-full accent-[#8B653D]" /></div>
              <Button variant="danger" size="sm" className="w-full" onClick={removeSelectedEl}><Trash2 className="h-3.5 w-3.5" /> Remove Element</Button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
