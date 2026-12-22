import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { Plus, Eye } from 'lucide-react';
import { db, logActivity, nextRefNumber } from '@/database/db';
import type { Client } from '@/domain/types';
import { PHOTOGRAPHY_CATEGORIES, type PhotographyCategory } from '@/domain/constants';
import { useUIStore } from '@/store/useUIStore';
import { formatDate, formatINR, uid } from '@/lib/utils';
import { Button, Input, Label, Modal, PageHeader, Select, StatusBadge, Textarea } from '@/components/ui/primitives';
import { DataTable } from '@/components/shared/DataTable';

export function ClientsPage() {
  const { activeBranchId, can } = useUIStore();
  const clients = useLiveQuery(() => db.clients.toArray(), [], []) ?? [];
  const bookings = useLiveQuery(() => db.bookings.toArray(), [], []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), [], []) ?? [];
  const payments = useLiveQuery(() => db.payments.toArray(), [], []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), [], []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), [], []) ?? [];

  const [addOpen, setAddOpen] = useState(false);
  const [selected, setSelected] = useState<Client | null>(null);
  const [form, setForm] = useState({
    name: '',
    phone: '+91 98XXX XX000',
    email: 'client@example.com',
    city: 'Erode',
    branchId: 'br-erode',
    preferredCategory: 'Wedding' as PhotographyCategory,
    preferredLanguage: 'Tamil',
    assignedConsultant: 'Keerthi Vasan',
    clientType: 'Couple' as Client['clientType'],
    notes: '',
  });

  const enriched = useMemo(() => {
    return clients
      .filter((c) => !c.archived && (activeBranchId === 'ALL' || c.branchId === activeBranchId))
      .map((c) => {
        const cBookings = bookings.filter((b) => b.clientId === c.id);
        const cPaid = payments.filter((p) => p.clientId === c.id).reduce((s, p) => s + p.amount, 0);
        const cInv = invoices.filter((i) => i.clientId === c.id).reduce((s, i) => s + Math.max(0, i.totalAmount - i.paidAmount - i.creditedAmount), 0);
        return { ...c, bookingCount: cBookings.length, totalPaid: cPaid, outstanding: cInv };
      });
  }, [clients, bookings, payments, invoices, activeBranchId]);

  const handleSave = async () => {
    if (!form.name.trim()) {
      toast.error('Enter a fictional client name.');
      return;
    }
    const refNo = await nextRefNumber('client');
    const now = new Date().toISOString();
    await db.clients.add({ id: uid('clt'), refNo, ...form, archived: false, createdAt: now, updatedAt: now });
    await logActivity({ module: 'Clients', branchId: form.branchId, action: 'Client Created', reference: refNo, user: 'Demo Admin', description: `Added fictional client ${form.name}.` });
    toast.success(`Client ${refNo} added.`);
    setAddOpen(false);
    setForm((f) => ({ ...f, name: '', notes: '' }));
  };

  type Row = (typeof enriched)[number];
  const columns: ColumnDef<Row>[] = [
    { accessorKey: 'refNo', header: 'Client ID', cell: ({ row }) => <span className="font-mono text-xs text-accent">{row.original.refNo}</span> },
    {
      accessorKey: 'name',
      header: 'Client Name',
      cell: ({ row }) => (
        <div>
          <div className="font-medium text-ink">{row.original.name}</div>
          <div className="text-[11px] text-ink-muted">{row.original.email}</div>
        </div>
      ),
    },
    { accessorKey: 'clientType', header: 'Type', cell: ({ row }) => <StatusBadge status={row.original.clientType} /> },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'bookingCount', header: 'Bookings', cell: ({ row }) => <span className="tabular-nums font-medium">{row.original.bookingCount}</span> },
    { accessorKey: 'totalPaid', header: 'Recorded Spend', cell: ({ row }) => <span className="tabular-nums text-success">{formatINR(row.original.totalPaid)}</span> },
    { accessorKey: 'outstanding', header: 'Balance', cell: ({ row }) => <span className="tabular-nums text-danger">{formatINR(row.original.outstanding)}</span> },
    {
      id: 'actions',
      header: 'Profile',
      enableSorting: false,
      cell: ({ row }) => (
        <Button variant="outline" size="sm" onClick={() => setSelected(row.original)}>
          <Eye className="h-3.5 w-3.5" /> View
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Client Directory"
        description="Fictional client records with dynamically calculated booking counts, spending, and outstanding balances."
        actions={can('create') && <Button size="sm" onClick={() => setAddOpen(true)}><Plus className="h-4 w-4" /> Add Client</Button>}
      />

      <DataTable
        data={enriched}
        columns={columns}
        searchPlaceholder="Search clients, IDs, cities..."
        exportFilename="leo_clients_export"
        exportHeaders={['ID', 'Name', 'Type', 'City', 'Bookings', 'Spend', 'Outstanding']}
        exportRowMapper={(c) => [c.refNo, c.name, c.clientType, c.city, c.bookingCount, c.totalPaid, c.outstanding]}
      />

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Fictional Client" footer={<><Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button><Button onClick={handleSave}>Save Client</Button></>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><Label>Client Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><Label>Masked Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div><Label>Demo Email</Label><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><Label>City</Label><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          <div><Label>Branch</Label><Select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</Select></div>
          <div><Label>Client Type</Label><Select value={form.clientType} onChange={(e) => setForm({ ...form, clientType: e.target.value as Client['clientType'] })}>{['Individual', 'Couple', 'Family', 'Wedding Client', 'Commercial Client', 'Corporate Client', 'Event Organizer', 'Repeat Client', 'Creative Agency'].map((t) => <option key={t} value={t}>{t}</option>)}</Select></div>
          <div><Label>Preferred Category</Label><Select value={form.preferredCategory} onChange={(e) => setForm({ ...form, preferredCategory: e.target.value as PhotographyCategory })}>{PHOTOGRAPHY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</Select></div>
          <div><Label>Preferred Language</Label><Input value={form.preferredLanguage} onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value })} /></div>
          <div className="sm:col-span-2"><Label>Administrative Notes</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
        </div>
      </Modal>

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.name || ''} subtitle={`${selected?.refNo} · ${selected?.city} · ${selected?.email}`} maxWidth="max-w-3xl">
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg bg-surface-2/60 p-3">
                <div className="text-[11px] text-ink-muted">Linked Bookings</div>
                <div className="mt-1 text-xl font-bold text-ink">{bookings.filter((b) => b.clientId === selected.id).length}</div>
              </div>
              <div className="rounded-lg bg-surface-2/60 p-3">
                <div className="text-[11px] text-ink-muted">Linked Projects</div>
                <div className="mt-1 text-xl font-bold text-ink">{projects.filter((p) => p.clientId === selected.id).length}</div>
              </div>
              <div className="rounded-lg bg-surface-2/60 p-3">
                <div className="text-[11px] text-ink-muted">Total Recorded Paid</div>
                <div className="mt-1 text-xl font-bold text-success">{formatINR(payments.filter((p) => p.clientId === selected.id).reduce((s, p) => s + p.amount, 0))}</div>
              </div>
            </div>
            <div>
              <h4 className="mb-2 text-xs font-semibold tracking-wider text-ink-muted uppercase">Bookings & Projects</h4>
              {bookings.filter((b) => b.clientId === selected.id).map((b) => (
                <div key={b.id} className="mb-2 flex items-center justify-between rounded-lg border border-line p-3 text-xs">
                  <div>
                    <div className="font-semibold text-ink">{b.refNo} — {b.packageName}</div>
                    <div className="text-ink-muted">Shoot: {formatDate(b.shootStartDate)} · {b.location}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold tabular-nums">{formatINR(b.agreedAmount)}</div>
                    <StatusBadge status={b.status} />
                  </div>
                </div>
              ))}
              {bookings.filter((b) => b.clientId === selected.id).length === 0 && <p className="text-xs text-ink-muted">No bookings recorded yet.</p>}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
