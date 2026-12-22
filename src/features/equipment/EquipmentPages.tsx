import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { Plus, RotateCcw } from 'lucide-react';
import { db, logActivity, nextRefNumber } from '@/database/db';
import { findEquipmentConflicts } from '@/domain/calculations';
import { EQUIPMENT_CATEGORIES } from '@/domain/constants';
import type { EquipmentItem, EquipmentReservation } from '@/domain/types';
import { formatDate, formatINR, uid } from '@/lib/utils';
import { Button, Card, Input, Label, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { DataTable } from '@/components/shared/DataTable';

export function EquipmentPage() {
  const equipment = useLiveQuery(() => db.equipment.toArray(), [], []) ?? [];
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', category: EQUIPMENT_CATEGORIES[0] as string, brand: '', model: '', rentalRate: 1500, quantity: 1, purchaseCost: 85000 });

  const handleAdd = async () => {
    if (!form.name.trim()) {
      toast.error('Enter equipment name.');
      return;
    }
    const assetId = await nextRefNumber('equipment');
    await db.equipment.add({
      id: uid('eq'),
      assetId,
      name: form.name.trim(),
      category: form.category,
      brand: form.brand || 'Generic',
      model: form.model || 'Demo Model',
      serialRef: `DEMO-SN-${Date.now().toString().slice(-6)}`,
      purchaseDate: new Date().toISOString().slice(0, 10),
      purchaseCost: form.purchaseCost,
      ownershipType: 'Owned',
      branchId: 'br-erode',
      storageLocation: 'Erode Locker A',
      rentalRate: form.rentalRate,
      quantity: form.quantity,
      maintenanceDueDate: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
      conditionNotes: 'Newly registered fictional asset.',
      status: 'Available',
    });
    toast.success(`Equipment ${assetId} registered.`);
    setModalOpen(false);
    setForm((f) => ({ ...f, name: '', brand: '', model: '' }));
  };

  const columns: ColumnDef<EquipmentItem>[] = [
    { accessorKey: 'assetId', header: 'Asset ID', cell: ({ row }) => <span className="font-mono text-xs text-accent">{row.original.assetId}</span> },
    {
      accessorKey: 'name',
      header: 'Equipment',
      cell: ({ row }) => (
        <div>
          <div className="font-medium text-ink">{row.original.name}</div>
          <div className="text-[11px] text-ink-muted">{row.original.brand} {row.original.model}</div>
        </div>
      ),
    },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'quantity', header: 'Qty' },
    { accessorKey: 'rentalRate', header: 'Demo Rate', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.rentalRate)}/day</span> },
    { accessorKey: 'storageLocation', header: 'Location' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Equipment Inventory" description="Serialized cameras, lenses, lighting, audio, and accessories register (fictional demo items)." actions={<Button size="sm" onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" /> Register Equipment</Button>} />
      <DataTable data={equipment} columns={columns} searchPlaceholder="Search asset ID, camera, lens..." exportFilename="leo_equipment" exportHeaders={['Asset ID', 'Name', 'Category', 'Qty', 'Status']} exportRowMapper={(e) => [e.assetId, e.name, e.category, e.quantity, e.status]} />
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Register Equipment Asset" footer={<><Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button><Button onClick={handleAdd}>Register</Button></>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><Label>Equipment Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><Label>Category</Label><Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{EQUIPMENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</Select></div>
          <div><Label>Brand</Label><Input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} /></div>
          <div><Label>Model</Label><Input value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} /></div>
          <div><Label>Quantity</Label><Input type="number" min={1} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} /></div>
          <div><Label>Daily Rental Rate (INR)</Label><Input type="number" value={form.rentalRate} onChange={(e) => setForm({ ...form, rentalRate: Number(e.target.value) })} /></div>
          <div><Label>Purchase Cost (INR)</Label><Input type="number" value={form.purchaseCost} onChange={(e) => setForm({ ...form, purchaseCost: Number(e.target.value) })} /></div>
        </div>
      </Modal>
    </div>
  );
}

export function EquipmentReservationsPage() {
  const reservations = useLiveQuery(() => db.equipmentReservations.toArray(), [], []) ?? [];
  const equipment = useLiveQuery(() => db.equipment.toArray(), [], []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), [], []) ?? [];
  const team = useLiveQuery(() => db.teamMembers.toArray(), [], []) ?? [];
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    equipmentId: '',
    projectId: '',
    assignedTo: '',
    quantity: 1,
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
  });

  const handleReserve = async () => {
    const eq = equipment.find((e) => e.id === form.equipmentId) || equipment[0];
    const prj = projects.find((p) => p.id === form.projectId) || projects[0];
    if (!eq || !prj) return;
    if (eq.status === 'Maintenance' || eq.status === 'Out of Service') {
      toast.error(`${eq.name} is currently in "${eq.status}" and cannot be reserved.`);
      return;
    }
    const conflicts = findEquipmentConflicts(reservations, { equipmentId: eq.id, startDate: form.startDate, endDate: form.endDate, quantity: form.quantity }, eq.quantity);
    if (conflicts.length > 0) {
      toast.error(`Reservation conflict: ${eq.name} is already reserved for "${conflicts[0].projectTitle}" during those dates.`);
      return;
    }
    await db.equipmentReservations.add({
      id: uid('er'),
      projectId: prj.id,
      projectTitle: prj.title,
      equipmentId: eq.id,
      equipmentName: eq.name,
      quantity: form.quantity,
      assignedTo: form.assignedTo || prj.leadPhotographer,
      startDate: form.startDate,
      endDate: form.endDate,
      pickupLocation: 'Erode Flagship Studio',
      returnDeadline: form.endDate,
      status: 'Reserved',
      notes: 'Conflict-validated reservation.',
    });
    await logActivity({ module: 'Equipment', branchId: prj.branchId, action: 'Equipment Reserved', reference: eq.assetId, user: 'Demo Admin', description: `Reserved ${eq.name} for ${prj.title}.` });
    toast.success(`Reserved ${eq.name}.`);
    setModalOpen(false);
  };

  const markReturned = async (r: EquipmentReservation) => {
    await db.equipmentReservations.update(r.id, { status: 'Returned', conditionOnReturn: 'Returned — Demo Check' });
    await db.equipment.update(r.equipmentId, { status: 'Available' });
    toast.success(`${r.equipmentName} marked returned.`);
  };

  const columns: ColumnDef<EquipmentReservation>[] = [
    { accessorKey: 'equipmentName', header: 'Equipment' },
    { accessorKey: 'projectTitle', header: 'Project' },
    { accessorKey: 'assignedTo', header: 'Assigned To' },
    { accessorKey: 'startDate', header: 'From', cell: ({ row }) => formatDate(row.original.startDate) },
    { accessorKey: 'returnDeadline', header: 'Return Due', cell: ({ row }) => formatDate(row.original.returnDeadline) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Action',
      cell: ({ row }) =>
        row.original.status !== 'Returned' && (
          <Button variant="outline" size="sm" onClick={() => markReturned(row.original)}>
            <RotateCcw className="h-3.5 w-3.5" /> Return
          </Button>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Equipment Reservations & Returns" description="Prevents overlapping assignments and blocks assets currently in maintenance." actions={<Button size="sm" onClick={() => { setForm((f) => ({ ...f, equipmentId: equipment[0]?.id || '', projectId: projects[0]?.id || '' })); setModalOpen(true); }}><Plus className="h-4 w-4" /> Reserve Equipment</Button>} />
      <DataTable data={reservations} columns={columns} searchPlaceholder="Search equipment, project, assignee..." />
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Reserve Equipment" footer={<><Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button><Button onClick={handleReserve}>Create Reservation</Button></>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><Label>Equipment</Label><Select value={form.equipmentId} onChange={(e) => setForm({ ...form, equipmentId: e.target.value })}>{equipment.map((e) => <option key={e.id} value={e.id}>{e.assetId} — {e.name} ({e.status})</option>)}</Select></div>
          <div className="sm:col-span-2"><Label>Project</Label><Select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>{projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</Select></div>
          <div><Label>Start Date</Label><Input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></div>
          <div><Label>End Date</Label><Input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></div>
          <div><Label>Quantity</Label><Input type="number" min={1} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} /></div>
          <div><Label>Assigned To</Label><Select value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })}><option value="">Lead Photographer</option>{team.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}</Select></div>
        </div>
      </Modal>
    </div>
  );
}

export function MaintenancePage() {
  const records = useLiveQuery(() => db.maintenance.toArray(), [], []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Equipment Maintenance" description="Scheduled servicing records that automatically block gear from new reservations." />
      <div className="grid gap-4 sm:grid-cols-2">
        {records.map((r) => (
          <Card key={r.id} className="p-4">
            <div className="flex items-start justify-between">
              <h3 className="text-sm font-semibold text-ink">{r.equipmentName}</h3>
              <StatusBadge status={r.status} />
            </div>
            <p className="mt-1 text-xs text-accent">{r.category}</p>
            <p className="mt-2 text-xs text-ink-2">{r.issueDescription}</p>
            <div className="mt-3 flex items-center justify-between border-t border-line pt-2 text-xs text-ink-muted">
              <span>Due: {formatDate(r.expectedCompletion)}</span>
              <span className="font-semibold text-ink">{formatINR(r.cost)}</span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
