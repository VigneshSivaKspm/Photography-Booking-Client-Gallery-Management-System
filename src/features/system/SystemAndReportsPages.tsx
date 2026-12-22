import { useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { FileDown, Download, Upload, RotateCcw, CheckCheck, ExternalLink, Info, ShieldAlert } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { db, exportFullBackupJSON, restoreFullBackupJSON } from '@/database/db';
import { seedDatabaseIfEmpty } from '@/database/seed/seedData';
import { validateBackupPayload } from '@/domain/calculations';
import { BRANDING } from '@/domain/constants';
import { generateReportPDF } from '@/lib/pdfGenerator';
import { downloadTextFile, exportToCSV, formatDateTime, formatINR } from '@/lib/utils';
import { useUIStore } from '@/store/useUIStore';
import { BrandLogo, PoweredByLegendaryOne } from '@/components/branding/Branding';
import { Button, Card, Input, Label, PageHeader, StatusBadge } from '@/components/ui/primitives';

const CHART_COLORS = ['#8B653D', '#C29A69', '#238060', '#4775AA', '#B57C26', '#C54450'];

export function ReportsPage() {
  const bookings = useLiveQuery(() => db.bookings.toArray(), [], []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), [], []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), [], []) ?? [];
  const galleries = useLiveQuery(() => db.galleries.toArray(), [], []) ?? [];
  const expenses = useLiveQuery(() => db.expenses.toArray(), [], []) ?? [];

  const byCategory = Object.entries(
    bookings.reduce<Record<string, number>>((acc, b) => {
      acc[b.category] = (acc[b.category] || 0) + b.agreedAmount;
      return acc;
    }, {})
  ).map(([name, value]) => ({ name, value }));

  const exportBookingsPDF = () =>
    generateReportPDF(
      'Booking Summary Report',
      ['Ref', 'Client', 'Category', 'Agreed (INR)', 'Paid (INR)', 'Status'],
      bookings.map((b) => [b.refNo, b.clientName, b.category, formatINR(b.agreedAmount), formatINR(b.paidAmount), b.status]),
      'LEO_Booking_Report.pdf'
    );

  const exportInvoicesCSV = () =>
    exportToCSV(
      ['Invoice', 'Client', 'Total', 'Paid', 'Status'],
      invoices.map((i) => [i.refNo, i.clientName, i.totalAmount, i.paidAmount, i.status]),
      'LEO_Invoice_Report.csv'
    );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports & Studio Analytics"
        description="Dynamic operational and financial reports generated strictly from persisted demonstration records."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={exportInvoicesCSV}><Download className="h-3.5 w-3.5" /> Invoices CSV</Button>
            <Button size="sm" onClick={exportBookingsPDF}><FileDown className="h-3.5 w-3.5" /> Bookings PDF</Button>
          </>
        }
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-4">
          <h3 className="mb-3 text-sm font-semibold text-ink">Booking Value by Photography Category</h3>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={byCategory} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={56} outerRadius={96} paddingAngle={2}>
                  {byCategory.map((_, i) => <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />)}
                </Pie>
                <Tooltip formatter={(v: number) => formatINR(v)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-4 space-y-3 text-xs">
          <h3 className="text-sm font-semibold text-ink">Executive Snapshot</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-surface-2/60 p-3"><div className="text-ink-muted">Total Bookings</div><div className="mt-1 text-xl font-bold text-ink">{bookings.length}</div></div>
            <div className="rounded-lg bg-surface-2/60 p-3"><div className="text-ink-muted">Active Projects</div><div className="mt-1 text-xl font-bold text-ink">{projects.length}</div></div>
            <div className="rounded-lg bg-surface-2/60 p-3"><div className="text-ink-muted">Client Galleries</div><div className="mt-1 text-xl font-bold text-ink">{galleries.length}</div></div>
            <div className="rounded-lg bg-surface-2/60 p-3"><div className="text-ink-muted">Recorded Expenses</div><div className="mt-1 text-xl font-bold text-danger">{formatINR(expenses.reduce((s, e) => s + e.amount, 0))}</div></div>
          </div>
        </Card>
      </div>
    </div>
  );
}

export function NotificationsPage() {
  const rows = useLiveQuery(() => db.notifications.orderBy('createdAt').reverse().toArray(), [], []) ?? [];
  const markAllRead = async () => {
    await db.notifications.toCollection().modify({ read: true });
    toast.success('All notifications marked read.');
  };
  return (
    <div className="space-y-4">
      <PageHeader title="Notification Centre" description="Local operational alerts — no external email, SMS, or WhatsApp messages sent." actions={<Button variant="outline" size="sm" onClick={markAllRead}><CheckCheck className="h-3.5 w-3.5" /> Mark All Read</Button>} />
      <div className="space-y-2.5">
        {rows.map((n) => (
          <Card key={n.id} className={`flex items-start justify-between gap-3 p-4 text-xs ${n.read ? 'opacity-70' : 'border-accent/40'}`}>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-ink">{n.title}</span>
                <StatusBadge status={n.category} />
              </div>
              <p className="mt-1 text-ink-2">{n.message}</p>
            </div>
            <span className="shrink-0 text-[11px] text-ink-muted">{formatDateTime(n.createdAt)}</span>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function ActivityPage() {
  const logs = useLiveQuery(() => db.activityLogs.orderBy('timestamp').reverse().limit(100).toArray(), [], []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Activity History (Local Audit Log)" description="Chronological demonstration action log stored in IndexedDB (not tamper-proof)." />
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-left text-xs">
          <thead className="border-b border-line bg-surface-2/60 text-[10px] text-ink-2 uppercase">
            <tr><th className="px-4 py-2.5">Timestamp</th><th className="px-4 py-2.5">Module</th><th className="px-4 py-2.5">Action</th><th className="px-4 py-2.5">Reference</th><th className="px-4 py-2.5">Description</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {logs.map((l) => (
              <tr key={l.id} className="hover:bg-surface-2/40">
                <td className="px-4 py-2.5 whitespace-nowrap text-ink-muted">{formatDateTime(l.timestamp)}</td>
                <td className="px-4 py-2.5"><StatusBadge status={l.module} /></td>
                <td className="px-4 py-2.5 font-medium text-ink">{l.action}</td>
                <td className="px-4 py-2.5 font-mono text-accent">{l.reference}</td>
                <td className="px-4 py-2.5 text-ink-2">{l.description}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

export function SettingsPage() {
  const { theme, setTheme } = useUIStore();
  const profile = useLiveQuery(() => db.studioProfile.get('studio-main'));
  const [resetText, setResetText] = useState('');
  const restoreInputRef = useRef<HTMLInputElement>(null);

  const handleBackup = async () => {
    const payload = await exportFullBackupJSON();
    downloadTextFile(JSON.stringify(payload, null, 2), `LEO_Studio_Backup_${new Date().toISOString().slice(0, 10)}.json`, 'application/json');
    toast.success('JSON metadata backup exported.');
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const check = validateBackupPayload(parsed);
      if (!check.valid) {
        toast.error(`Invalid backup rejected: ${check.errors[0]}`);
        return;
      }
      const count = await restoreFullBackupJSON(parsed);
      toast.success(`Backup restored successfully (${count} records).`);
    } catch {
      toast.error('Failed to parse backup JSON. Existing data was not modified.');
    }
    e.target.value = '';
  };

  const handleReset = async () => {
    if (resetText.trim() !== 'RESET') {
      toast.error('Please type RESET in capitals to confirm database reset.');
      return;
    }
    await seedDatabaseIfEmpty(true);
    setResetText('');
    toast.success('Demonstration database reset to default seeded state.');
  };

  return (
    <div className="space-y-5">
      <PageHeader title="System Settings & Data Management" description="Configure studio preferences, appearance, JSON backups, and demonstration database reset." />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-semibold text-ink">Studio Profile (Fictional Identity)</h3>
          <div className="grid gap-2 text-xs">
            <div className="flex justify-between border-b border-line py-1.5"><span className="text-ink-muted">Studio Name</span><span className="font-medium text-ink">{profile?.studioName}</span></div>
            <div className="flex justify-between border-b border-line py-1.5"><span className="text-ink-muted">Primary City</span><span className="font-medium text-ink">{profile?.city}, {profile?.state}</span></div>
            <div className="flex justify-between border-b border-line py-1.5"><span className="text-ink-muted">Currency / Locale</span><span className="font-medium text-ink">{profile?.currency} ({profile?.locale})</span></div>
            <div className="flex justify-between py-1.5"><span className="text-ink-muted">Default Tax Rate</span><span className="font-medium text-ink">{profile?.defaultTaxRate}% (Demo)</span></div>
          </div>
          <div className="pt-2">
            <Label>Application Theme</Label>
            <div className="flex gap-2">
              <Button variant={theme === 'light' ? 'primary' : 'outline'} size="sm" onClick={() => setTheme('light')}>Light Editorial</Button>
              <Button variant={theme === 'dark' ? 'primary' : 'outline'} size="sm" onClick={() => setTheme('dark')}>Dark Studio</Button>
            </div>
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <h3 className="text-sm font-semibold text-ink">JSON Backup & Restore</h3>
          <p className="text-xs text-ink-2">Export all IndexedDB tables as structured JSON metadata. Invalid backup files are safely rejected without losing existing records.</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={handleBackup}><Download className="h-3.5 w-3.5" /> Export JSON Backup</Button>
            <input ref={restoreInputRef} type="file" accept="application/json" className="hidden" onChange={handleRestoreFile} />
            <Button variant="outline" size="sm" onClick={() => restoreInputRef.current?.click()}><Upload className="h-3.5 w-3.5" /> Restore Backup</Button>
          </div>
          <div className="border-t border-line pt-4">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-danger">
              <ShieldAlert className="h-4 w-4" /> Reset Demonstration Database
            </div>
            <div className="flex gap-2">
              <Input value={resetText} onChange={(e) => setResetText(e.target.value)} placeholder="Type RESET to confirm" className="h-9 max-w-[200px] text-xs" />
              <Button variant="danger" size="sm" onClick={handleReset}><RotateCcw className="h-3.5 w-3.5" /> Reset DB</Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

export function HelpPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="Help & User Guide" description="Complete photography lifecycle walkthrough inside LEO Studio CRM." />
      <Card className="p-5 space-y-3 text-sm text-ink-2">
        <p><strong>1. CRM & Bookings:</strong> Create leads in <em>Leads</em>, track stages in <em>Sales Pipeline</em>, build itemized PDF quotes in <em>Quotations</em>, and convert accepted quotes directly into <em>Bookings</em>.</p>
        <p><strong>2. Production & Equipment:</strong> Schedule conflict-checked shoots in <em>Shoot Calendar</em>, manage <em>Shot Lists</em>, reserve cameras/lenses in <em>Equipment Reservations</em>, and track editing progress in <em>Editing Workflow</em>.</p>
        <p><strong>3. Client Galleries & Media:</strong> Import local JPEG/PNG/WebP images in <em>Media Library</em> (Canvas thumbnails saved to IndexedDB), curate frames in <em>Gallery Builder</em>, and open <em>Client Preview</em> for Masonry viewing, Lightbox, Favorites, Photo Selection, Comments, and ZIP downloads.</p>
        <p><strong>4. Albums & Finance:</strong> Turn submitted selections into two-page spreads inside <em>Album Designer</em>, export proof PDFs, generate print orders, issue invoices, record simulated payments, and review real-time margins in <em>Project Profitability</em>.</p>
        <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs text-ink">
          <strong>Important Demonstration Note:</strong> All records, role permissions, client previews, watermarks, and media files live strictly inside your current browser's IndexedDB. Clearing site data removes local changes.
        </div>
      </Card>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Card className="flex flex-col items-center p-8 text-center">
        <BrandLogo size={72} showBackground />
        <h1 className="font-editorial mt-4 text-2xl font-bold text-ink">{BRANDING.productName}</h1>
        <p className="mt-1 text-sm font-medium text-accent">{BRANDING.productTagline}</p>
        <p className="mt-3 text-xs text-ink-muted">Version {BRANDING.version} · Static Frontend Architecture (React, TypeScript, Vite, IndexedDB)</p>
        <div className="mt-5 w-full rounded-xl bg-surface-2/70 p-4 text-xs text-ink-2">
          <div className="font-semibold text-ink">Developed by {BRANDING.companyName}</div>
          <div className="mt-0.5">{BRANDING.companyTagline}</div>
          <a href={BRANDING.companyUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 font-semibold text-bronze hover:underline">
            {BRANDING.companyUrl} <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
        <div className="mt-5 flex items-start gap-2 rounded-lg border border-line p-3 text-left text-[11px] text-ink-muted">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-info" />
          <span>{BRANDING.demoNotice} No backend server, external database, API keys, cloud media storage, or real payment processing are used.</span>
        </div>
        <div className="mt-5">
          <PoweredByLegendaryOne />
        </div>
      </Card>
    </div>
  );
}
