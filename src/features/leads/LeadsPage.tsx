import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { Plus, UserCheck, Archive } from 'lucide-react';
import { db, logActivity, nextRefNumber } from '@/database/db';
import type { Lead } from '@/domain/types';
import { LEAD_SOURCES, LEAD_STATUSES, PHOTOGRAPHY_CATEGORIES, PIPELINE_STAGES, type PhotographyCategory } from '@/domain/constants';
import { useUIStore } from '@/store/useUIStore';
import { formatDate, formatINR, uid } from '@/lib/utils';
import { Button, Input, Label, Modal, PageHeader, Select, StatusBadge, Textarea } from '@/components/ui/primitives';
import { DataTable } from '@/components/shared/DataTable';

export function LeadsPage({ mode = 'all' }: { mode?: 'all' | 'enquiries' | 'followups' }) {
  const { activeBranchId, can } = useUIStore();
  const leads = useLiveQuery(() => db.leads.toArray(), [], []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), [], []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), [], []) ?? [];
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    clientName: '',
    phone: '+91 98XXX XX000',
    email: 'enquiry@example.com',
    city: 'Erode',
    branchId: 'br-erode',
    photographyType: 'Wedding' as PhotographyCategory,
    eventDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
    location: '',
    estimatedBudget: 65000,
    photoRequirements: '',
    videoRequirements: '',
    albumRequirements: '',
    source: LEAD_SOURCES[0] as string,
    assignedConsultant: 'Keerthi Vasan',
    followUpDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    priority: 'Medium' as Lead['priority'],
    notes: '',
  });

  const filtered = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return leads.filter((l) => {
      if (l.archived) return false;
      if (activeBranchId !== 'ALL' && l.branchId !== activeBranchId) return false;
      if (statusFilter !== 'ALL' && l.status !== statusFilter) return false;
      if (mode === 'followups' && (!l.followUpDate || l.followUpDate > today)) return false;
      return true;
    });
  }, [leads, activeBranchId, statusFilter, mode]);

  const handleCreate = async () => {
    if (!form.clientName.trim()) {
      toast.error('Please enter a fictional client name.');
      return;
    }
    const refNo = await nextRefNumber('lead');
    const now = new Date().toISOString();
    await db.leads.add({
      id: uid('lead'),
      refNo,
      ...form,
      status: 'New',
      pipelineStage: PIPELINE_STAGES[0],
      archived: false,
      createdAt: now,
      updatedAt: now,
    });
    await logActivity({
      module: 'CRM',
      branchId: form.branchId,
      action: 'Lead Created',
      reference: refNo,
      user: 'Demo Admin',
      description: `New ${form.photographyType} enquiry for ${form.clientName}.`,
    });
    toast.success(`Enquiry ${refNo} created.`);
    setModalOpen(false);
    setForm((f) => ({ ...f, clientName: '', location: '', notes: '' }));
  };

  const convertToClient = async (lead: Lead) => {
    const existing = lead.clientId
      ? clients.find((c) => c.id === lead.clientId)
      : clients.find((c) => c.email.toLowerCase() === lead.email.toLowerCase() || c.name.toLowerCase() === lead.clientName.toLowerCase());
    if (existing) {
      await db.leads.update(lead.id, { clientId: existing.id, status: 'Qualified', updatedAt: new Date().toISOString() });
      toast.info(`Linked to existing client ${existing.refNo} (${existing.name}) — duplicate prevented.`);
      return;
    }
    const refNo = await nextRefNumber('client');
    const newId = uid('clt');
    const now = new Date().toISOString();
    await db.clients.add({
      id: newId,
      refNo,
      name: lead.clientName,
      phone: lead.phone,
      email: lead.email,
      city: lead.city,
      branchId: lead.branchId,
      preferredCategory: lead.photographyType,
      preferredLanguage: 'English',
      assignedConsultant: lead.assignedConsultant,
      clientType: lead.photographyType === 'Wedding' ? 'Wedding Client' : 'Individual',
      notes: `Converted from ${lead.refNo}. ${lead.notes}`,
      archived: false,
      createdAt: now,
      updatedAt: now,
    });
    await db.leads.update(lead.id, { clientId: newId, status: 'Qualified', pipelineStage: 'Consultation', updatedAt: now });
    await logActivity({
      module: 'CRM',
      branchId: lead.branchId,
      action: 'Lead Converted',
      reference: `${lead.refNo} → ${refNo}`,
      user: 'Demo Admin',
      description: `Converted ${lead.clientName} to Client Directory.`,
    });
    toast.success(`Converted ${lead.clientName} to client ${refNo}.`);
  };

  const archiveLead = async (lead: Lead) => {
    await db.leads.update(lead.id, { archived: true, updatedAt: new Date().toISOString() });
    toast.success(`${lead.refNo} archived.`);
  };

  const columns: ColumnDef<Lead>[] = [
    { accessorKey: 'refNo', header: 'Lead ID', cell: ({ row }) => <span className="font-mono text-xs font-medium text-accent">{row.original.refNo}</span> },
    {
      accessorKey: 'clientName',
      header: 'Client Name',
      cell: ({ row }) => (
        <div>
          <div className="font-medium text-ink">{row.original.clientName}</div>
          <div className="text-[11px] text-ink-muted">{row.original.city} · {row.original.source}</div>
        </div>
      ),
    },
    { accessorKey: 'photographyType', header: 'Photography Type' },
    { accessorKey: 'eventDate', header: 'Event Date', cell: ({ row }) => formatDate(row.original.eventDate) },
    { accessorKey: 'estimatedBudget', header: 'Budget', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.estimatedBudget)}</span> },
    { accessorKey: 'followUpDate', header: 'Next Follow-up', cell: ({ row }) => formatDate(row.original.followUpDate) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          {can('create') && !row.original.clientId && (
            <Button variant="outline" size="sm" onClick={() => convertToClient(row.original)} title="Convert to Client">
              <UserCheck className="h-3.5 w-3.5" />
            </Button>
          )}
          {can('archive') && (
            <Button variant="ghost" size="sm" onClick={() => archiveLead(row.original)} title="Archive">
              <Archive className="h-3.5 w-3.5 text-ink-muted" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  const title = mode === 'followups' ? 'Pending Follow-ups' : mode === 'enquiries' ? 'Photography Enquiries' : 'Leads & Enquiries';

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        description="Track fictional photography enquiries, follow-up schedules, and duplicate-free client conversions."
        actions={
          can('create') && (
            <Button size="sm" onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" /> New Enquiry
            </Button>
          )
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search lead ID, client, city, source..."
        exportFilename="leo_leads_export"
        exportHeaders={['Lead ID', 'Client', 'Type', 'Event Date', 'Budget', 'Source', 'Status']}
        exportRowMapper={(l) => [l.refNo, l.clientName, l.photographyType, l.eventDate, l.estimatedBudget, l.source, l.status]}
        toolbarExtra={
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-8 w-44 text-xs">
            <option value="ALL">All Statuses</option>
            {LEAD_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="New Fictional Photography Enquiry"
        subtitle="Use masked contact placeholders and @example.com emails only."
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate}>Save Enquiry</Button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div><Label>Client Name *</Label><Input value={form.clientName} onChange={(e) => setForm({ ...form, clientName: e.target.value })} placeholder="e.g., Rohan & Sneha" /></div>
          <div><Label>Masked Mobile</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div><Label>Demo Email</Label><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><Label>City</Label><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          <div>
            <Label>Branch</Label>
            <Select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
          </div>
          <div>
            <Label>Photography Service</Label>
            <Select value={form.photographyType} onChange={(e) => setForm({ ...form, photographyType: e.target.value as PhotographyCategory })}>
              {PHOTOGRAPHY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </div>
          <div><Label>Proposed Event Date</Label><Input type="date" value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} /></div>
          <div><Label>Estimated Budget (INR)</Label><Input type="number" value={form.estimatedBudget} onChange={(e) => setForm({ ...form, estimatedBudget: Number(e.target.value) })} /></div>
          <div>
            <Label>Lead Source</Label>
            <Select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
              {LEAD_SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
          </div>
          <div><Label>Next Follow-up</Label><Input type="date" value={form.followUpDate} onChange={(e) => setForm({ ...form, followUpDate: e.target.value })} /></div>
          <div className="sm:col-span-2"><Label>Location</Label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Venue placeholder" /></div>
          <div className="sm:col-span-2"><Label>Requirements & Notes</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
        </div>
      </Modal>
    </div>
  );
}
