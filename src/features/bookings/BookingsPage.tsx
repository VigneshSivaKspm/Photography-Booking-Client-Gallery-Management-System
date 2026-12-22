import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { Plus, FileDown, FolderPlus } from 'lucide-react';
import { db, logActivity, nextRefNumber } from '@/database/db';
import type { Booking } from '@/domain/types';
import { generateDemoPhotoDataUrl } from '@/lib/demoMedia';
import { generateBookingConfirmationPDF } from '@/lib/pdfGenerator';
import { formatDate, formatINR, uid } from '@/lib/utils';
import { useUIStore } from '@/store/useUIStore';
import { Button, Input, Label, Modal, PageHeader, Select, StatusBadge, Textarea } from '@/components/ui/primitives';
import { DataTable } from '@/components/shared/DataTable';

export function BookingsPage({ openNewInitially = false, title = 'Photography Bookings' }: { openNewInitially?: boolean; title?: string }) {
  const navigate = useNavigate();
  const { activeBranchId } = useUIStore();
  const bookings = useLiveQuery(() => db.bookings.toArray(), [], []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), [], []) ?? [];
  const packages = useLiveQuery(() => db.packages.toArray(), [], []) ?? [];
  const team = useLiveQuery(() => db.teamMembers.toArray(), [], []) ?? [];
  const [modalOpen, setModalOpen] = useState(openNewInitially);

  const [form, setForm] = useState({
    clientId: '',
    packageId: '',
    shootStartDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    shootEndDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    location: 'Kaveri Heritage Mandapam, Erode',
    photographerId: '',
    depositAmount: 15000,
    notes: '',
  });

  const filtered = bookings.filter((b) => !b.archived && (activeBranchId === 'ALL' || b.branchId === activeBranchId));

  const handleCreate = async () => {
    const client = clients.find((c) => c.id === form.clientId) || clients[0];
    const pkg = packages.find((p) => p.id === form.packageId) || packages[0];
    const ph = team.find((t) => t.id === form.photographerId) || team[0];
    if (!client || !pkg) {
      toast.error('Please select a client and package.');
      return;
    }
    if (form.shootEndDate < form.shootStartDate) {
      toast.error('Shoot end date cannot precede start date.');
      return;
    }
    const refNo = await nextRefNumber('booking');
    const now = new Date().toISOString();
    await db.bookings.add({
      id: uid('bk'),
      refNo,
      clientId: client.id,
      clientName: client.name,
      branchId: client.branchId,
      packageId: pkg.id,
      packageName: pkg.name,
      category: pkg.category,
      bookingDate: now.slice(0, 10),
      shootStartDate: form.shootStartDate,
      shootEndDate: form.shootEndDate,
      location: form.location,
      assignedPhotographerId: ph?.id,
      assignedPhotographerName: ph?.name || 'Unassigned',
      deliverablesSummary: `${pkg.editedImages} edited frames`,
      deliveryDeadline: new Date(new Date(form.shootEndDate).getTime() + pkg.deliveryDays * 86400000).toISOString().slice(0, 10),
      agreedAmount: pkg.basePrice,
      depositAmount: form.depositAmount,
      paidAmount: 0,
      status: 'Confirmed',
      notes: form.notes,
      archived: false,
      createdAt: now,
      updatedAt: now,
    });
    await logActivity({ module: 'Bookings', branchId: client.branchId, action: 'Booking Created', reference: refNo, user: 'Demo Admin', description: `Confirmed ${pkg.name} booking for ${client.name}.` });
    toast.success(`Booking ${refNo} confirmed.`);
    setModalOpen(false);
  };

  const createProjectFromBooking = async (b: Booking) => {
    if (b.projectId) {
      navigate(`/projects/${b.projectId}`);
      return;
    }
    const refNo = await nextRefNumber('project');
    const prjId = uid('prj');
    const now = new Date().toISOString();
    await db.projects.add({
      id: prjId,
      refNo,
      title: `${b.clientName} — ${b.category} Story`,
      clientId: b.clientId,
      clientName: b.clientName,
      bookingId: b.id,
      branchId: b.branchId,
      category: b.category,
      coverUrl: generateDemoPhotoDataUrl({ title: b.clientName, subtitle: b.category, category: b.category, seed: Math.floor(Math.random() * 900) + 100 }),
      shootStartDate: b.shootStartDate,
      shootEndDate: b.shootEndDate,
      deliveryDeadline: b.deliveryDeadline,
      location: b.location,
      leadPhotographer: b.assignedPhotographerName,
      assignedTeam: [b.assignedPhotographerName],
      projectManager: 'Balasubramanian',
      packageScope: b.packageName,
      status: 'Planned',
      editingProgress: 0,
      galleryStatus: 'Draft',
      albumStatus: 'Pending',
      notes: `Created from booking ${b.refNo}.`,
      archived: false,
      createdAt: now,
      updatedAt: now,
    });
    await db.bookings.update(b.id, { projectId: prjId, updatedAt: now });
    toast.success(`Project ${refNo} created from ${b.refNo}.`);
    navigate(`/projects/${prjId}`);
  };

  const columns: ColumnDef<Booking>[] = [
    { accessorKey: 'refNo', header: 'Booking Ref', cell: ({ row }) => <span className="font-mono text-xs text-accent">{row.original.refNo}</span> },
    {
      accessorKey: 'clientName',
      header: 'Client',
      cell: ({ row }) => (
        <div>
          <div className="font-medium text-ink">{row.original.clientName}</div>
          <div className="text-[11px] text-ink-muted">{row.original.packageName}</div>
        </div>
      ),
    },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'shootStartDate', header: 'Shoot Date', cell: ({ row }) => formatDate(row.original.shootStartDate) },
    { accessorKey: 'assignedPhotographerName', header: 'Photographer' },
    { accessorKey: 'agreedAmount', header: 'Agreed Value', cell: ({ row }) => <span className="font-semibold tabular-nums">{formatINR(row.original.agreedAmount)}</span> },
    {
      id: 'balance',
      header: 'Balance',
      cell: ({ row }) => <span className="tabular-nums text-danger">{formatINR(Math.max(0, row.original.agreedAmount - row.original.paidAmount))}</span>,
    },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="sm" onClick={() => generateBookingConfirmationPDF(row.original)} title="Confirmation PDF">
            <FileDown className="h-3.5 w-3.5" />
          </Button>
          <Button size="sm" variant={row.original.projectId ? 'secondary' : 'primary'} onClick={() => createProjectFromBooking(row.original)}>
            <FolderPlus className="h-3.5 w-3.5" /> {row.original.projectId ? 'Project' : 'Launch'}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        description="Manage confirmed shoots, deposits, booking confirmation PDFs, and one-click project workspace creation."
        actions={<Button size="sm" onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" /> New Booking</Button>}
      />

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search booking ref, client, package..."
        exportFilename="leo_bookings"
        exportHeaders={['Ref', 'Client', 'Category', 'Shoot Date', 'Amount', 'Paid', 'Status']}
        exportRowMapper={(b) => [b.refNo, b.clientName, b.category, b.shootStartDate, b.agreedAmount, b.paidAmount, b.status]}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Photography Booking" footer={<><Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button><Button onClick={handleCreate}>Confirm Booking</Button></>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><Label>Client</Label><Select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></div>
          <div><Label>Package</Label><Select value={form.packageId} onChange={(e) => setForm({ ...form, packageId: e.target.value })}>{packages.map((p) => <option key={p.id} value={p.id}>{p.name} ({formatINR(p.basePrice)})</option>)}</Select></div>
          <div><Label>Shoot Start Date</Label><Input type="date" value={form.shootStartDate} onChange={(e) => setForm({ ...form, shootStartDate: e.target.value })} /></div>
          <div><Label>Shoot End Date</Label><Input type="date" value={form.shootEndDate} onChange={(e) => setForm({ ...form, shootEndDate: e.target.value })} /></div>
          <div><Label>Assigned Photographer</Label><Select value={form.photographerId} onChange={(e) => setForm({ ...form, photographerId: e.target.value })}>{team.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select></div>
          <div><Label>Deposit Required (INR)</Label><Input type="number" value={form.depositAmount} onChange={(e) => setForm({ ...form, depositAmount: Number(e.target.value) })} /></div>
          <div className="sm:col-span-2"><Label>Shoot Location</Label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
          <div className="sm:col-span-2"><Label>Notes</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
        </div>
      </Modal>
    </div>
  );
}
