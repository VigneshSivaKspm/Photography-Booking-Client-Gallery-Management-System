import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { Plus, FileDown } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { db, logActivity, nextRefNumber } from '@/database/db';
import { calculateDocumentTotals, calculateOutstandingBalance, calculateProjectProfit } from '@/domain/calculations';
import { PAYMENT_METHODS } from '@/domain/constants';
import type { ExpenseRecord, Invoice, PaymentRecord, RefundRecord } from '@/domain/types';
import { generateInvoicePDF, generatePaymentReceiptPDF } from '@/lib/pdfGenerator';
import { formatDate, formatINR, uid } from '@/lib/utils';
import { Button, Card, Input, KPICard, Label, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { DataTable } from '@/components/shared/DataTable';
import { TrendingUp, Wallet, Receipt, TrendingDown } from 'lucide-react';

export function InvoicesPage({ onlyOutstanding = false }: { onlyOutstanding?: boolean }) {
  const invoices = useLiveQuery(() => db.invoices.toArray(), [], []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), [], []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), [], []) ?? [];
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ clientId: '', projectId: '', description: 'Photography Coverage & Editing', unitPrice: 45000, taxRate: 18 });

  const filtered = onlyOutstanding ? invoices.filter((i) => calculateOutstandingBalance(i.totalAmount, i.paidAmount, i.creditedAmount) > 0) : invoices;

  const createInvoice = async () => {
    const c = clients.find((x) => x.id === form.clientId) || clients[0];
    const p = projects.find((x) => x.id === form.projectId);
    if (!c) return;
    const lines = [{ id: uid('il'), description: form.description, quantity: 1, unitPrice: form.unitPrice, discount: 0 }];
    const totals = calculateDocumentTotals(lines, form.taxRate);
    const refNo = await nextRefNumber('invoice');
    await db.invoices.add({
      id: uid('inv'),
      refNo,
      clientId: c.id,
      clientName: c.name,
      projectId: p?.id,
      projectTitle: p?.title,
      branchId: c.branchId,
      invoiceDate: new Date().toISOString().slice(0, 10),
      dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
      lines,
      taxRate: form.taxRate,
      subtotal: totals.subtotal,
      discountTotal: totals.discountTotal,
      taxAmount: totals.taxAmount,
      totalAmount: totals.totalAmount,
      paidAmount: 0,
      creditedAmount: 0,
      status: 'Issued',
      paymentTerms: 'Due within 14 days (Demo).',
      notes: 'Simulated invoice.',
      createdAt: new Date().toISOString().slice(0, 10),
    });
    await logActivity({ module: 'Finance', branchId: c.branchId, action: 'Invoice Issued', reference: refNo, user: 'Demo Admin', description: `Issued ${refNo} for ${c.name} (${formatINR(totals.totalAmount)}).` });
    toast.success(`Invoice ${refNo} created.`);
    setModalOpen(false);
  };

  const columns: ColumnDef<Invoice>[] = [
    { accessorKey: 'refNo', header: 'Invoice #', cell: ({ row }) => <span className="font-mono text-xs text-accent">{row.original.refNo}</span> },
    { accessorKey: 'clientName', header: 'Client' },
    { accessorKey: 'invoiceDate', header: 'Date', cell: ({ row }) => formatDate(row.original.invoiceDate) },
    { accessorKey: 'totalAmount', header: 'Total', cell: ({ row }) => <span className="font-semibold tabular-nums">{formatINR(row.original.totalAmount)}</span> },
    { accessorKey: 'paidAmount', header: 'Paid', cell: ({ row }) => <span className="tabular-nums text-success">{formatINR(row.original.paidAmount)}</span> },
    {
      id: 'balance',
      header: 'Outstanding',
      cell: ({ row }) => <span className="tabular-nums font-medium text-danger">{formatINR(calculateOutstandingBalance(row.original.totalAmount, row.original.paidAmount, row.original.creditedAmount))}</span>,
    },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'PDF',
      cell: ({ row }) => (
        <Button variant="outline" size="sm" onClick={() => generateInvoicePDF(row.original)}>
          <FileDown className="h-3.5 w-3.5" /> PDF
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={onlyOutstanding ? 'Outstanding Client Balances' : 'Invoices & Billing'}
        description="Integer-paise arithmetic invoice register with branded A4 PDFs. Not for statutory tax filing."
        actions={<Button size="sm" onClick={() => { setForm((f) => ({ ...f, clientId: clients[0]?.id || '' })); setModalOpen(true); }}><Plus className="h-4 w-4" /> New Invoice</Button>}
      />
      <DataTable data={filtered} columns={columns} searchPlaceholder="Search invoice #, client..." exportFilename="leo_invoices" exportHeaders={['Ref', 'Client', 'Date', 'Total', 'Paid', 'Status']} exportRowMapper={(i) => [i.refNo, i.clientName, i.invoiceDate, i.totalAmount, i.paidAmount, i.status]} />
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="New Invoice — Demo" footer={<><Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button><Button onClick={createInvoice}>Issue Invoice</Button></>}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><Label>Client</Label><Select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })}>{clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></div>
          <div><Label>Project (Optional)</Label><Select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}><option value="">None</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</Select></div>
          <div className="sm:col-span-2"><Label>Line Item Description</Label><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div><Label>Amount (INR)</Label><Input type="number" value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: Number(e.target.value) })} /></div>
          <div><Label>Configured Tax (%)</Label><Input type="number" value={form.taxRate} onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) })} /></div>
        </div>
      </Modal>
    </div>
  );
}

export function PaymentsPage({ title = 'Client Payments & Receipts' }: { title?: string }) {
  const payments = useLiveQuery(() => db.payments.toArray(), [], []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), [], []) ?? [];
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ invoiceId: '', amount: 15000, method: PAYMENT_METHODS[1] as string, milestone: 'Booking Advance' as PaymentRecord['milestone'] });

  const recordPayment = async () => {
    const inv = invoices.find((i) => i.id === form.invoiceId) || invoices[0];
    if (!inv || form.amount <= 0) return;
    const due = calculateOutstandingBalance(inv.totalAmount, inv.paidAmount, inv.creditedAmount);
    const alloc = Math.min(form.amount, due > 0 ? due : form.amount);
    const refNo = await nextRefNumber('receipt');
    await db.payments.add({
      id: uid('pay'),
      refNo,
      clientId: inv.clientId,
      clientName: inv.clientName,
      bookingId: inv.bookingId,
      projectId: inv.projectId,
      projectTitle: inv.projectTitle,
      invoiceId: inv.id,
      invoiceRef: inv.refNo,
      branchId: inv.branchId,
      milestone: form.milestone,
      amount: alloc,
      paymentDate: new Date().toISOString().slice(0, 10),
      method: form.method,
      transactionRef: `DEMO-TXN-${Date.now().toString().slice(-6)}`,
      notes: 'Simulated payment receipt.',
    });
    const nextPaid = inv.paidAmount + alloc;
    await db.invoices.update(inv.id, { paidAmount: nextPaid, status: nextPaid >= inv.totalAmount ? 'Paid' : 'Partially Paid' });
    await logActivity({ module: 'Finance', branchId: inv.branchId, action: 'Payment Recorded', reference: refNo, user: 'Demo Admin', description: `Recorded ${formatINR(alloc)} against ${inv.refNo}.` });
    toast.success(`Payment receipt ${refNo} recorded (${formatINR(alloc)}).`);
    setModalOpen(false);
  };

  const columns: ColumnDef<PaymentRecord>[] = [
    { accessorKey: 'refNo', header: 'Receipt #', cell: ({ row }) => <span className="font-mono text-xs text-accent">{row.original.refNo}</span> },
    { accessorKey: 'clientName', header: 'Client' },
    { accessorKey: 'invoiceRef', header: 'Invoice' },
    { accessorKey: 'milestone', header: 'Milestone' },
    { accessorKey: 'method', header: 'Method' },
    { accessorKey: 'paymentDate', header: 'Date', cell: ({ row }) => formatDate(row.original.paymentDate) },
    { accessorKey: 'amount', header: 'Amount', cell: ({ row }) => <span className="font-semibold text-success tabular-nums">{formatINR(row.original.amount)}</span> },
    {
      id: 'pdf',
      header: 'Receipt',
      cell: ({ row }) => <Button variant="outline" size="sm" onClick={() => generatePaymentReceiptPDF(row.original)}><FileDown className="h-3.5 w-3.5" /></Button>,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title={title} description="Simulated payment allocations updating invoice balances in real time. No real payment processing." actions={<Button size="sm" onClick={() => { setForm((f) => ({ ...f, invoiceId: invoices.find((i) => i.status !== 'Paid')?.id || invoices[0]?.id || '' })); setModalOpen(true); }}><Plus className="h-4 w-4" /> Record Payment</Button>} />
      <DataTable data={payments} columns={columns} searchPlaceholder="Search receipt #, client, invoice..." exportFilename="leo_payments" exportHeaders={['Receipt', 'Client', 'Invoice', 'Milestone', 'Method', 'Date', 'Amount']} exportRowMapper={(p) => [p.refNo, p.clientName, p.invoiceRef || '', p.milestone, p.method, p.paymentDate, p.amount]} />
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Record Simulated Payment" footer={<><Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button><Button onClick={recordPayment}>Save Receipt</Button></>}>
        <div className="space-y-3">
          <div><Label>Invoice</Label><Select value={form.invoiceId} onChange={(e) => setForm({ ...form, invoiceId: e.target.value })}>{invoices.map((i) => <option key={i.id} value={i.id}>{i.refNo} — {i.clientName} (Due {formatINR(calculateOutstandingBalance(i.totalAmount, i.paidAmount, i.creditedAmount))})</option>)}</Select></div>
          <div><Label>Amount (INR)</Label><Input type="number" min={1} value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} /></div>
          <div><Label>Milestone</Label><Select value={form.milestone} onChange={(e) => setForm({ ...form, milestone: e.target.value as any })}>{['Booking Advance', 'Pre-shoot Payment', 'Shoot Completion Payment', 'Gallery Delivery Payment', 'Album Approval Payment', 'Final Settlement'].map((m) => <option key={m} value={m}>{m}</option>)}</Select></div>
          <div><Label>Payment Method</Label><Select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>{PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}</Select></div>
        </div>
      </Modal>
    </div>
  );
}

export function ExpensesPage() {
  const expenses = useLiveQuery(() => db.expenses.toArray(), [], []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), [], []) ?? [];
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ projectId: '', category: 'Album Printing', description: '', amount: 5000, payee: '' });

  const addExpense = async () => {
    const p = projects.find((x) => x.id === form.projectId);
    if (form.amount <= 0) return;
    const refNo = await nextRefNumber('expense');
    await db.expenses.add({
      id: uid('exp'),
      refNo,
      projectId: p?.id,
      projectTitle: p?.title,
      branchId: p?.branchId || 'br-erode',
      category: form.category,
      description: form.description || form.category,
      amount: form.amount,
      date: new Date().toISOString().slice(0, 10),
      payee: form.payee || 'Demo Payee',
      method: 'Bank Transfer — Simulated',
      status: 'Approved',
      notes: 'Single-counted direct expense.',
    });
    toast.success(`Expense ${refNo} logged.`);
    setModalOpen(false);
  };

  const columns: ColumnDef<ExpenseRecord>[] = [
    { accessorKey: 'refNo', header: 'Ref #', cell: ({ row }) => <span className="font-mono text-xs text-accent">{row.original.refNo}</span> },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'projectTitle', header: 'Project', cell: ({ row }) => row.original.projectTitle || 'Studio Overhead' },
    { accessorKey: 'payee', header: 'Payee' },
    { accessorKey: 'date', header: 'Date', cell: ({ row }) => formatDate(row.original.date) },
    { accessorKey: 'amount', header: 'Amount', cell: ({ row }) => <span className="font-semibold text-danger tabular-nums">{formatINR(row.original.amount)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Studio & Project Expenses" description="Record direct production costs once to keep project profitability accurate." actions={<Button size="sm" onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" /> Log Expense</Button>} />
      <DataTable data={expenses} columns={columns} searchPlaceholder="Search expense ref, category, payee..." exportFilename="leo_expenses" exportHeaders={['Ref', 'Category', 'Payee', 'Date', 'Amount', 'Status']} exportRowMapper={(e) => [e.refNo, e.category, e.payee, e.date, e.amount, e.status]} />
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Record Expense" footer={<><Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button><Button onClick={addExpense}>Save Expense</Button></>}>
        <div className="space-y-3">
          <div><Label>Project (Optional)</Label><Select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}><option value="">General Overhead</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</Select></div>
          <div><Label>Category</Label><Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{['Photographer Fees', 'Cinematographer Fees', 'Editor Fees', 'Album Printing', 'Photo Printing', 'Equipment Rental', 'Transportation', 'Studio Rent', 'Marketing'].map((c) => <option key={c} value={c}>{c}</option>)}</Select></div>
          <div><Label>Payee</Label><Input value={form.payee} onChange={(e) => setForm({ ...form, payee: e.target.value })} /></div>
          <div><Label>Amount (INR)</Label><Input type="number" min={1} value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} /></div>
          <div><Label>Description</Label><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        </div>
      </Modal>
    </div>
  );
}

export function RefundsPage() {
  const refunds = useLiveQuery(() => db.refunds.toArray(), [], []) ?? [];
  const columns: ColumnDef<RefundRecord>[] = [
    { accessorKey: 'refNo', header: 'Ref #', cell: ({ row }) => <span className="font-mono text-xs text-accent">{row.original.refNo}</span> },
    { accessorKey: 'clientName', header: 'Client' },
    { accessorKey: 'cancellationDate', header: 'Cancelled', cell: ({ row }) => formatDate(row.original.cancellationDate) },
    { accessorKey: 'recordedPaid', header: 'Paid', cell: ({ row }) => formatINR(row.original.recordedPaid) },
    { accessorKey: 'approvedCharges', header: 'Retained', cell: ({ row }) => formatINR(row.original.approvedCharges) },
    { accessorKey: 'eligibleRefund', header: 'Eligible Refund', cell: ({ row }) => <span className="font-semibold text-warning tabular-nums">{formatINR(row.original.eligibleRefund)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Cancellations & Refunds" description="Simulated refund eligibility calculations. Not legally enforceable contract terms." />
      <DataTable data={refunds} columns={columns} />
    </div>
  );
}

export function ProfitabilityPage() {
  const projects = useLiveQuery(() => db.projects.toArray(), [], []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), [], []) ?? [];
  const expenses = useLiveQuery(() => db.expenses.toArray(), [], []) ?? [];

  const rows = useMemo(() => {
    return projects.map((p) => {
      const rev = invoices.filter((i) => i.projectId === p.id).reduce((s, i) => s + i.totalAmount, 0);
      const cost = expenses.filter((e) => e.projectId === p.id).reduce((s, e) => s + e.amount, 0);
      const calc = calculateProjectProfit(rev, cost);
      return { id: p.id, title: p.title.split('—')[0].trim(), rev, cost, profit: calc.grossProfit, margin: calc.grossMargin };
    });
  }, [projects, invoices, expenses]);

  const totalRev = rows.reduce((s, r) => s + r.rev, 0);
  const totalCost = rows.reduce((s, r) => s + r.cost, 0);
  const totalProfit = calculateProjectProfit(totalRev, totalCost);

  return (
    <div className="space-y-5">
      <PageHeader title="Project Profitability" description="Gross profit & margin derived directly from linked project invoices and single-counted direct expenses." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KPICard label="Recognized Revenue" value={formatINR(totalRev)} icon={Receipt} tone="accent" />
        <KPICard label="Direct Project Costs" value={formatINR(totalCost)} icon={TrendingDown} tone="danger" />
        <KPICard label="Gross Profit" value={formatINR(totalProfit.grossProfit)} icon={TrendingUp} tone="success" />
        <KPICard label="Gross Margin" value={`${totalProfit.grossMargin}%`} icon={Wallet} tone="info" />
      </div>
      <Card className="p-4">
        <h3 className="mb-3 text-sm font-semibold text-ink">Revenue vs Direct Costs by Project (INR)</h3>
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows.slice(0, 8)}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
              <XAxis dataKey="title" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
              <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
              <Tooltip contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border-color)', borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="rev" name="Revenue" fill="#8B653D" radius={[4, 4, 0, 0]} />
              <Bar dataKey="cost" name="Direct Cost" fill="#C54450" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[600px] text-left text-xs">
          <thead className="border-b border-line bg-surface-2/60 text-[10px] text-ink-2 uppercase">
            <tr><th className="px-4 py-2.5">Project</th><th className="px-4 py-2.5 text-right">Revenue</th><th className="px-4 py-2.5 text-right">Direct Cost</th><th className="px-4 py-2.5 text-right">Gross Profit</th><th className="px-4 py-2.5 text-right">Margin</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-surface-2/40">
                <td className="px-4 py-2.5 font-medium text-ink">{r.title}</td>
                <td className="px-4 py-2.5 text-right tabular-nums">{formatINR(r.rev)}</td>
                <td className="px-4 py-2.5 text-right text-danger tabular-nums">{formatINR(r.cost)}</td>
                <td className="px-4 py-2.5 text-right font-semibold text-success tabular-nums">{formatINR(r.profit)}</td>
                <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{r.margin}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
