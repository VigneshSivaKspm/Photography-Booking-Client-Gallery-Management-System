import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { Plus, FileDown, ArrowRightCircle } from 'lucide-react';
import { db, logActivity, nextRefNumber } from '@/database/db';
import { calculateDocumentTotals } from '@/domain/calculations';
import type { Quotation } from '@/domain/types';
import { formatDate, formatINR, uid } from '@/lib/utils';
import { generateQuotationPDF } from '@/lib/pdfGenerator';
import { Button, Input, Label, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { DataTable } from '@/components/shared/DataTable';

export function QuotationsPage() {
  const quotations = useLiveQuery(() => db.quotations.toArray(), [], []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), [], []) ?? [];
  const packages = useLiveQuery(() => db.packages.toArray(), [], []) ?? [];
  const team = useLiveQuery(() => db.teamMembers.toArray(), [], []) ?? [];

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    clientId: '',
    packageId: '',
    shootDate: new Date(Date.now() + 25 * 86400000).toISOString().slice(0, 10),
    shootDays: 1,
    addonLabel: 'Highlight Reel & Extra Album Spreads',
    addonPrice: 0,
    discount: 0,
    taxRate: 18,
  });

  const handleCreate = async () => {
    const client = clients.find((c) => c.id === form.clientId) || clients[0];
    const pkg = packages.find((p) => p.id === form.packageId) || packages[0];
    if (!client || !pkg) {
      toast.error('Please select a client and package.');
      return;
    }
    const items = [
      { id: uid('qi'), label: pkg.name, quantity: Math.max(1, form.shootDays), unitPrice: pkg.basePrice, discount: form.discount },
      ...(form.addonPrice > 0 ? [{ id: uid('qi'), label: form.addonLabel, quantity: 1, unitPrice: form.addonPrice, discount: 0 }] : []),
    ];
    const totals = calculateDocumentTotals(items, form.taxRate);
    const refNo = await nextRefNumber('quotation');
    const now = new Date().toISOString();
    await db.quotations.add({
      id: uid('quo'),
      refNo,
      version: 1,
      clientId: client.id,
      clientName: client.name,
      branchId: client.branchId,
      packageId: pkg.id,
      packageName: pkg.name,
      category: pkg.category,
      shootDate: form.shootDate,
      shootDays: form.shootDays,
      items,
      subtotal: totals.subtotal,
      discountTotal: totals.discountTotal,
      taxRate: form.taxRate,
      taxAmount: totals.taxAmount,
      totalAmount: totals.totalAmount,
      depositRequired: Math.round(totals.totalAmount * 0.35),
      validUntil: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
      deliverySchedule: `${pkg.deliveryDays} days post shoot`,
      terms: 'Demo quotation — not a legally binding photography contract.',
      status: 'Shared — Demo',
      createdAt: now,
      updatedAt: now,
    });
    await logActivity({ module: 'Quotations', branchId: client.branchId, action: 'Quotation Created', reference: refNo, user: 'Demo Admin', description: `Created quotation ${refNo} for ${client.name} (${formatINR(totals.totalAmount)}).` });
    toast.success(`Quotation ${refNo} created.`);
    setModalOpen(false);
  };

  const convertToBooking = async (q: Quotation) => {
    if (q.bookingId || q.status === 'Converted to Booking') {
      toast.warning(`Quotation ${q.refNo} was already converted to a booking.`);
      return;
    }
    const bkRef = await nextRefNumber('booking');
    const bkId = uid('bk');
    const now = new Date().toISOString();
    const leadPh = team[0];
    await db.bookings.add({
      id: bkId,
      refNo: bkRef,
      clientId: q.clientId,
      clientName: q.clientName,
      quotationId: q.id,
      branchId: q.branchId,
      packageId: q.packageId,
      packageName: q.packageName,
      category: q.category,
      bookingDate: now.slice(0, 10),
      shootStartDate: q.shootDate,
      shootEndDate: q.shootDate,
      location: 'TBD — Demo Venue',
      assignedPhotographerId: leadPh?.id,
      assignedPhotographerName: leadPh?.name || 'Unassigned',
      deliverablesSummary: `${q.packageName} scope snapshot`,
      deliveryDeadline: new Date(new Date(q.shootDate).getTime() + 21 * 86400000).toISOString().slice(0, 10),
      agreedAmount: q.totalAmount,
      depositAmount: q.depositRequired,
      paidAmount: 0,
      status: 'Pending Deposit',
      notes: `Converted from quotation ${q.refNo}.`,
      archived: false,
      createdAt: now,
      updatedAt: now,
    });
    await db.quotations.update(q.id, { status: 'Converted to Booking', bookingId: bkId, updatedAt: now });
    await logActivity({ module: 'Bookings', branchId: q.branchId, action: 'Quotation Converted', reference: `${q.refNo} → ${bkRef}`, user: 'Demo Admin', description: `Converted ${q.clientName} quotation into booking ${bkRef}.` });
    toast.success(`Converted ${q.refNo} to Booking ${bkRef}.`);
  };

  const columns: ColumnDef<Quotation>[] = [
    { accessorKey: 'refNo', header: 'Quotation #', cell: ({ row }) => <span className="font-mono text-xs text-accent">{row.original.refNo}</span> },
    { accessorKey: 'clientName', header: 'Client' },
    { accessorKey: 'packageName', header: 'Package' },
    { accessorKey: 'shootDate', header: 'Shoot Date', cell: ({ row }) => formatDate(row.original.shootDate) },
    { accessorKey: 'totalAmount', header: 'Estimated Total', cell: ({ row }) => <span className="font-semibold tabular-nums">{formatINR(row.original.totalAmount)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="sm" onClick={() => generateQuotationPDF(row.original)} title="Download PDF">
            <FileDown className="h-3.5 w-3.5" /> PDF
          </Button>
          {row.original.status !== 'Converted to Booking' && (
            <Button size="sm" onClick={() => convertToBooking(row.original)} title="Convert to Booking">
              <ArrowRightCircle className="h-3.5 w-3.5" /> Book
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Photography Quotations"
        description="Build itemized quotations, generate branded A4 PDFs, and convert accepted quotes to bookings without duplicates."
        actions={<Button size="sm" onClick={() => { setForm((f) => ({ ...f, clientId: clients[0]?.id || '', packageId: packages[0]?.id || '' })); setModalOpen(true); }}><Plus className="h-4 w-4" /> New Quotation</Button>}
      />

      <DataTable
        data={quotations}
        columns={columns}
        searchPlaceholder="Search quotation #, client, package..."
        exportFilename="leo_quotations"
        exportHeaders={['Ref', 'Client', 'Package', 'Shoot Date', 'Total', 'Status']}
        exportRowMapper={(q) => [q.refNo, q.clientName, q.packageName, q.shootDate, q.totalAmount, q.status]}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Photography Quotation" footer={<><Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button><Button onClick={handleCreate}>Create Quotation</Button></>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><Label>Client</Label><Select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></div>
          <div><Label>Package</Label><Select value={form.packageId} onChange={(e) => setForm({ ...form, packageId: e.target.value })}>{packages.map((p) => <option key={p.id} value={p.id}>{p.name} ({formatINR(p.basePrice)})</option>)}</Select></div>
          <div><Label>Shoot Date</Label><Input type="date" value={form.shootDate} onChange={(e) => setForm({ ...form, shootDate: e.target.value })} /></div>
          <div><Label>Shoot Days</Label><Input type="number" min={1} value={form.shootDays} onChange={(e) => setForm({ ...form, shootDays: Number(e.target.value) })} /></div>
          <div><Label>Optional Add-on Label</Label><Input value={form.addonLabel} onChange={(e) => setForm({ ...form, addonLabel: e.target.value })} /></div>
          <div><Label>Add-on Amount (INR)</Label><Input type="number" min={0} value={form.addonPrice} onChange={(e) => setForm({ ...form, addonPrice: Number(e.target.value) })} /></div>
          <div><Label>Discount (INR)</Label><Input type="number" min={0} value={form.discount} onChange={(e) => setForm({ ...form, discount: Number(e.target.value) })} /></div>
          <div><Label>Configured Tax (%)</Label><Input type="number" min={0} max={50} value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) })} /></div>
        </div>
      </Modal>
    </div>
  );
}
