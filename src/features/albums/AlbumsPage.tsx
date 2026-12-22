import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { PenTool, FileDown, CheckCircle2, Printer, Plus } from 'lucide-react';
import { db, logActivity, nextRefNumber } from '@/database/db';
import { generateAlbumProofPDF } from '@/lib/pdfGenerator';
import type { AlbumOrder } from '@/domain/types';
import { formatDate, formatINR, uid } from '@/lib/utils';
import { Button, Card, Input, Label, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';

export function AlbumsPage({ mode = 'orders' }: { mode?: 'orders' | 'proofs' | 'approvals' | 'prints' | 'deliverables' }) {
  const navigate = useNavigate();
  const albums = useLiveQuery(() => db.albums.toArray(), [], []) ?? [];
  const printOrders = useLiveQuery(() => db.printOrders.toArray(), [], []) ?? [];
  const deliverables = useLiveQuery(() => db.deliverables.toArray(), [], []) ?? [];
  const galleries = useLiveQuery(() => db.galleries.toArray(), [], []) ?? [];
  const [modalOpen, setModalOpen] = useState(false);
  const [galleryId, setGalleryId] = useState('');
  const [albumType, setAlbumType] = useState('Premium Wedding Album');

  const createAlbum = async () => {
    const g = galleries.find((x) => x.id === galleryId) || galleries[0];
    if (!g) return;
    const refNo = await nextRefNumber('album');
    const now = new Date().toISOString();
    const id = uid('alb');
    await db.albums.add({
      id,
      refNo,
      clientId: g.clientId,
      clientName: g.clientName,
      projectId: g.projectId,
      projectTitle: g.projectTitle,
      galleryId: g.id,
      albumType,
      size: '12 × 18 in (Spread 12 × 36)',
      pageCount: 1,
      coverStyle: 'Warm Linen Hardcover · Bronze Foil',
      paperType: 'Silk Matte Archival 300 GSM',
      selectedMediaIds: g.selectedMediaIds,
      assignedDesigner: 'Pavani Reddy',
      vendorName: 'Kaveri Heritage Albums — Demo',
      agreedPrice: 18500,
      designDeadline: new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10),
      deliveryDate: new Date(Date.now() + 24 * 86400000).toISOString().slice(0, 10),
      status: 'Designing',
      pages: [
        {
          id: uid('ap'),
          pageNumber: 1,
          title: 'Opening Spread',
          template: 'Single Hero',
          background: '#FAF8F5',
          elements: [
            { id: uid('el'), type: 'text', text: g.clientName, x: 200, y: 200, width: 400, height: 60, rotation: 0, opacity: 1, fontSize: 28, color: '#29282A', fontFamily: 'Playfair Display' },
          ],
        },
      ],
      proofVersion: 1,
      proofStatus: 'Draft',
      proofComments: [],
      createdAt: now,
      updatedAt: now,
    });
    toast.success(`Album order ${refNo} created from gallery selection.`);
    setModalOpen(false);
    navigate(`/album-designer?id=${id}`);
  };

  const approveProof = async (a: AlbumOrder) => {
    await db.albums.update(a.id, { proofStatus: 'Approved — Demo', status: 'Approved — Demo', updatedAt: new Date().toISOString() });
    await logActivity({ module: 'Albums', branchId: 'br-erode', action: 'Proof Approved', reference: a.refNo, user: 'Demo Admin', description: `Approved album proof v${a.proofVersion} locally.` });
    toast.success(`Proof v${a.proofVersion} marked Approved — Demo.`);
  };

  const createPrintOrder = async (a: AlbumOrder) => {
    if (a.printOrderId) {
      toast.warning(`Print order already created for ${a.refNo}.`);
      return;
    }
    const refNo = await nextRefNumber('print');
    const prtId = uid('prt');
    await db.printOrders.add({
      id: prtId,
      refNo,
      projectId: a.projectId,
      projectTitle: a.projectTitle,
      clientName: a.clientName,
      albumOrderId: a.id,
      productType: 'Photo Album',
      size: a.size,
      quantity: 1,
      material: a.paperType,
      vendorName: a.vendorName,
      agreedCost: 7800,
      expectedDeliveryDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
      status: 'Order Prepared',
      notes: `Generated from approved proof ${a.refNo} v${a.proofVersion}.`,
      createdAt: new Date().toISOString().slice(0, 10),
    });
    await db.albums.update(a.id, { printOrderId: prtId, status: 'Print Order Recorded' });
    toast.success(`Print order ${refNo} prepared.`);
  };

  if (mode === 'prints') {
    return (
      <div className="space-y-4">
        <PageHeader title="Print Orders & Album Manufacturing" description="Track fictional album binding and fine art print orders (no external print API calls)." />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {printOrders.map((p) => (
            <Card key={p.id} className="p-4 text-xs">
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono text-accent">{p.refNo}</span>
                <StatusBadge status={p.status} />
              </div>
              <h3 className="mt-2 text-sm font-semibold text-ink">{p.productType} · {p.size}</h3>
              <p className="mt-0.5 text-ink-2">{p.clientName} — {p.vendorName}</p>
              <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5">
                <span className="text-ink-muted">Qty {p.quantity} · Due {formatDate(p.expectedDeliveryDate)}</span>
                <span className="font-semibold text-ink tabular-nums">{formatINR(p.agreedCost)}</span>
              </div>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'deliverables') {
    const advance = async (id: string) => {
      await db.deliverables.update(id, { status: 'Delivered — Demo' });
      toast.success('Deliverable marked Delivered — Demo.');
    };
    return (
      <div className="space-y-4">
        <PageHeader title="Project Deliverables & Handover" description="Digital galleries, highlight films, albums, and printed deliverables tracked per project." />
        <Card className="divide-y divide-line">
          {deliverables.map((d) => (
            <div key={d.id} className="flex flex-col justify-between gap-2 p-4 text-xs sm:flex-row sm:items-center">
              <div>
                <div className="font-semibold text-ink">{d.category} — {d.clientName}</div>
                <div className="text-ink-muted">{d.projectTitle} · {d.deliveryMethod} · Due {formatDate(d.dueDate)}</div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={d.status} />
                {d.status !== 'Delivered — Demo' && <Button size="sm" variant="outline" onClick={() => advance(d.id)}>Mark Delivered</Button>}
              </div>
            </div>
          ))}
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={mode === 'proofs' ? 'Album Proofs & Client Review' : mode === 'approvals' ? 'Album Approval Records' : 'Album Orders'}
        description="Connected directly to submitted client photo selections, interactive spread designer, PDF proofs, and print orders."
        actions={<Button size="sm" onClick={() => { setGalleryId(galleries[0]?.id || ''); setModalOpen(true); }}><Plus className="h-4 w-4" /> New Album Order</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {albums.map((a) => (
          <Card key={a.id} className="flex flex-col p-4 text-xs">
            <div className="flex items-start justify-between gap-2">
              <span className="font-mono text-accent">{a.refNo} · v{a.proofVersion}</span>
              <StatusBadge status={a.proofStatus} />
            </div>
            <h3 className="font-editorial mt-2 text-base font-semibold text-ink">{a.clientName}</h3>
            <p className="text-ink-2">{a.albumType} · {a.size}</p>
            <p className="mt-1 text-ink-muted">{a.pages.length} spreads · {a.coverStyle}</p>
            <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5">
              <span className="text-ink-muted">Due {formatDate(a.deliveryDate)}</span>
              <span className="font-semibold text-ink tabular-nums">{formatINR(a.agreedPrice)}</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" className="flex-1" onClick={() => navigate(`/album-designer?id=${a.id}`)}>
                <PenTool className="h-3.5 w-3.5" /> Designer
              </Button>
              <Button size="sm" variant="outline" onClick={() => generateAlbumProofPDF(a)} title="Proof PDF">
                <FileDown className="h-3.5 w-3.5" /> PDF
              </Button>
              {a.proofStatus !== 'Approved — Demo' ? (
                <Button size="sm" variant="success" onClick={() => approveProof(a)} title="Approve Proof">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                </Button>
              ) : (
                !a.printOrderId && (
                  <Button size="sm" variant="secondary" onClick={() => createPrintOrder(a)} title="Create Print Order">
                    <Printer className="h-3.5 w-3.5" /> Print
                  </Button>
                )
              )}
            </div>
          </Card>
        ))}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Album Order from Gallery" footer={<><Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button><Button onClick={createAlbum}>Create & Open Designer</Button></>}>
        <div className="space-y-3">
          <div><Label>Source Client Gallery</Label><Select value={galleryId} onChange={(e) => setGalleryId(e.target.value)}>{galleries.map((g) => <option key={g.id} value={g.id}>{g.name} ({g.selectedMediaIds.length} selected)</option>)}</Select></div>
          <div><Label>Album Category</Label><Select value={albumType} onChange={(e) => setAlbumType(e.target.value)}>{['Wedding Album', 'Premium Wedding Album', 'Engagement Album', 'Family Album', 'Coffee Table Album', 'Custom Photo Book'].map((t) => <option key={t} value={t}>{t}</option>)}</Select></div>
        </div>
      </Modal>
    </div>
  );
}
