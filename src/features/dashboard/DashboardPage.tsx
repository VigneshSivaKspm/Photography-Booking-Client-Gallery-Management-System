import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Camera,
  Calendar,
  FolderKanban,
  Sliders,
  Film,
  Heart,
  BookOpen,
  Truck,
  IndianRupee,
  Wallet,
  AlertTriangle,
  TrendingUp,
  ArrowRight,
  Clock,
  CheckCircle2,
  Wrench,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { db } from '@/database/db';
import { useUIStore } from '@/store/useUIStore';
import { formatDate, formatINR } from '@/lib/utils';
import { Button, Card, KPICard, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { calculateProjectProfit } from '@/domain/calculations';

export function DashboardPage() {
  const navigate = useNavigate();
  const branchId = useUIStore((s) => s.activeBranchId);
  const today = new Date().toISOString().slice(0, 10);

  const bookings = useLiveQuery(() => db.bookings.toArray(), [], []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), [], []) ?? [];
  const shoots = useLiveQuery(() => db.shootSessions.toArray(), [], []) ?? [];
  const editing = useLiveQuery(() => db.editingTasks.toArray(), [], []) ?? [];
  const videos = useLiveQuery(() => db.videoDeliverables.toArray(), [], []) ?? [];
  const galleries = useLiveQuery(() => db.galleries.toArray(), [], []) ?? [];
  const albums = useLiveQuery(() => db.albums.toArray(), [], []) ?? [];
  const deliverables = useLiveQuery(() => db.deliverables.toArray(), [], []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), [], []) ?? [];
  const payments = useLiveQuery(() => db.payments.toArray(), [], []) ?? [];
  const expenses = useLiveQuery(() => db.expenses.toArray(), [], []) ?? [];
  const equipment = useLiveQuery(() => db.equipment.toArray(), [], []) ?? [];
  const reservations = useLiveQuery(() => db.equipmentReservations.toArray(), [], []) ?? [];
  const logs = useLiveQuery(() => db.activityLogs.orderBy('timestamp').reverse().limit(8).toArray(), [], []) ?? [];

  const inBranch = <T extends { branchId?: string }>(arr: T[]) =>
    branchId === 'ALL' ? arr : arr.filter((x) => x.branchId === branchId);

  const fBookings = inBranch(bookings);
  const fProjects = inBranch(projects);
  const fShoots = inBranch(shoots);
  const fGalleries = inBranch(galleries);
  const fInvoices = inBranch(invoices);
  const fPayments = inBranch(payments);
  const fExpenses = inBranch(expenses);
  const fEquipment = inBranch(equipment);

  const metrics = useMemo(() => {
    const todaysShoots = fShoots.filter((s) => s.date === today && s.status !== 'Cancelled').length;
    const upcomingBookings = fBookings.filter((b) => b.shootStartDate >= today && b.status !== 'Cancelled').length;
    const activeProjects = fProjects.filter((p) => p.status !== 'Completed' && p.status !== 'Archived').length;
    const pendingPhotoEdit = editing.filter((e) => !['Delivered', 'Gallery Ready', 'Approved for Demo Gallery'].includes(e.status)).length;
    const pendingVideoEdit = videos.filter((v) => !['Delivered — Demo', 'Approved — Demo'].includes(v.status)).length;
    const galleriesAwaiting = fGalleries.filter((g) => g.selectionStatus === 'Selection in Progress' || g.selectionStatus === 'Not Started').length;
    const albumsAwaiting = albums.filter((a) => a.proofStatus === 'Client Preview Ready' || a.proofStatus === 'Revision Requested').length;
    const pendingDeliveries = deliverables.filter((d) => !['Delivered — Demo', 'Accepted — Demo', 'Archived'].includes(d.status)).length;

    const bookingValue = fBookings.filter((b) => b.status !== 'Cancelled').reduce((s, b) => s + b.agreedAmount, 0);
    const invoicedTotal = fInvoices.reduce((s, i) => s + i.totalAmount, 0);
    const collectedTotal = fPayments.reduce((s, p) => s + p.amount, 0);
    const todayCollections = fPayments.filter((p) => p.paymentDate === today).reduce((s, p) => s + p.amount, 0);
    const outstanding = fInvoices.reduce((s, i) => s + Math.max(0, i.totalAmount - i.paidAmount - i.creditedAmount), 0);
    const expenseTotal = fExpenses.reduce((s, e) => s + e.amount, 0);
    const profit = calculateProjectProfit(invoicedTotal > 0 ? invoicedTotal : bookingValue, expenseTotal);

    return {
      todaysShoots,
      upcomingBookings,
      activeProjects,
      pendingPhotoEdit,
      pendingVideoEdit,
      galleriesAwaiting,
      albumsAwaiting,
      pendingDeliveries,
      bookingValue,
      invoicedTotal,
      collectedTotal,
      todayCollections,
      outstanding,
      expenseTotal,
      profit: profit.grossProfit,
      margin: profit.grossMargin,
    };
  }, [fBookings, fProjects, fShoots, editing, videos, fGalleries, albums, deliverables, fInvoices, fPayments, fExpenses, today]);

  const pipelineCounts = useMemo(() => {
    const stages = [
      { label: 'Shoot Scheduled', count: fProjects.filter((p) => p.status === 'Shoot Scheduled').length },
      { label: 'Post-production', count: fProjects.filter((p) => p.status === 'Post-production').length },
      { label: 'Client Review', count: fProjects.filter((p) => p.status === 'Client Review').length },
      { label: 'Final Production', count: fProjects.filter((p) => p.status === 'Final Production').length },
      { label: 'Completed', count: fProjects.filter((p) => p.status === 'Completed').length },
    ];
    return stages;
  }, [fProjects]);

  const eqSummary = useMemo(() => {
    const cats = ['Camera Bodies', 'Prime Lenses', 'Zoom Lenses', 'Lighting Equipment', 'Gimbals', 'Audio Recorders'];
    return cats.map((cat) => {
      const items = fEquipment.filter((e) => e.category === cat);
      return {
        category: cat,
        total: items.length,
        available: items.filter((e) => e.status === 'Available').length,
        busy: items.filter((e) => ['Issued', 'Reserved', 'In Use'].includes(e.status)).length,
        maintenance: items.filter((e) => e.status === 'Maintenance').length,
      };
    });
  }, [fEquipment]);

  const financialChart = [
    { name: 'Booking Val', value: Math.round(metrics.bookingValue / 1000) },
    { name: 'Invoiced', value: Math.round(metrics.invoicedTotal / 1000) },
    { name: 'Collected', value: Math.round(metrics.collectedTotal / 1000) },
    { name: 'Outstanding', value: Math.round(metrics.outstanding / 1000) },
    { name: 'Expenses', value: Math.round(metrics.expenseTotal / 1000) },
    { name: 'Est. Profit', value: Math.round(metrics.profit / 1000) },
  ];

  const upcomingShoots = fShoots
    .filter((s) => s.status !== 'Cancelled')
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 6);

  const overdueEquipment = reservations.filter((r) => r.status === 'Overdue');
  const attentionItems = [
    { label: 'Equipment returns overdue', count: overdueEquipment.length, route: '/equipment-reservations', tone: 'danger' as const },
    { label: 'Galleries awaiting client selection', count: metrics.galleriesAwaiting, route: '/photo-selection', tone: 'warning' as const },
    { label: 'Album proofs awaiting review', count: metrics.albumsAwaiting, route: '/album-proofs', tone: 'warning' as const },
    { label: 'Invoices with outstanding balance', count: fInvoices.filter((i) => i.totalAmount > i.paidAmount + i.creditedAmount).length, route: '/outstanding', tone: 'info' as const },
    { label: 'Pending photo editing tasks', count: metrics.pendingPhotoEdit, route: '/editing', tone: 'accent' as const },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Photography Studio Dashboard"
        description="Live operational overview derived from local IndexedDB records across bookings, shoots, galleries, albums, and finance."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => navigate('/calendar')}>
              <Calendar className="h-4 w-4" /> Shoot Calendar
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate('/client-preview')}>
              <Heart className="h-4 w-4" /> Client Gallery
            </Button>
            <Button size="sm" onClick={() => navigate('/bookings/new')}>
              New Booking
            </Button>
          </>
        }
      />

      {/* A. Core Business KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        <KPICard label="Today's Shoots" value={metrics.todaysShoots} icon={Camera} tone="accent" onClick={() => navigate('/calendar')} />
        <KPICard label="Upcoming Bookings" value={metrics.upcomingBookings} icon={Calendar} tone="info" onClick={() => navigate('/bookings')} />
        <KPICard label="Active Projects" value={metrics.activeProjects} icon={FolderKanban} tone="default" onClick={() => navigate('/projects')} />
        <KPICard label="Pending Photo Edits" value={metrics.pendingPhotoEdit} icon={Sliders} tone="warning" onClick={() => navigate('/editing')} />
        <KPICard label="Pending Video Edits" value={metrics.pendingVideoEdit} icon={Film} tone="info" onClick={() => navigate('/video-tracker')} />
        <KPICard label="Galleries Awaiting" value={metrics.galleriesAwaiting} icon={Heart} tone="warning" onClick={() => navigate('/photo-selection')} />
        <KPICard label="Album Proofs Review" value={metrics.albumsAwaiting} icon={BookOpen} tone="warning" onClick={() => navigate('/album-proofs')} />
        <KPICard label="Pending Deliveries" value={metrics.pendingDeliveries} icon={Truck} tone="default" onClick={() => navigate('/deliverables')} />
        <KPICard label="Booking Value" value={formatINR(metrics.bookingValue)} icon={IndianRupee} tone="accent" onClick={() => navigate('/bookings')} />
        <KPICard label="Today's Collections" value={formatINR(metrics.todayCollections)} icon={CheckCircle2} tone="success" onClick={() => navigate('/payments')} />
        <KPICard label="Outstanding Due" value={formatINR(metrics.outstanding)} icon={Wallet} tone="danger" onClick={() => navigate('/outstanding')} />
        <KPICard label="Est. Gross Profit" value={formatINR(metrics.profit)} sublabel={`${metrics.margin}% margin`} icon={TrendingUp} tone="success" onClick={() => navigate('/profitability')} />
      </div>

      {/* B. Featured Project Workspace */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-ink">Featured Photography Projects</h2>
          <Link to="/projects" className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline">
            View all projects <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {fProjects.slice(0, 4).map((p) => (
            <Link key={p.id} to={`/projects/${p.id}`} className="card-surface group overflow-hidden transition-all hover:border-accent/50 hover:shadow-md">
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-2">
                <img src={p.coverUrl} alt={p.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                <div className="absolute top-2.5 left-2.5">
                  <span className="rounded-full bg-black/65 px-2.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">{p.category}</span>
                </div>
              </div>
              <div className="p-3.5">
                <h3 className="font-editorial truncate text-[15px] font-semibold text-ink">{p.title}</h3>
                <p className="mt-0.5 truncate text-xs text-ink-2">{p.clientName} · {p.leadPhotographer}</p>
                <div className="mt-3 flex items-center justify-between text-[11px] text-ink-muted">
                  <span>Shoot: {formatDate(p.shootStartDate)}</span>
                  <span>Due: {formatDate(p.deliveryDeadline)}</span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                  <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${p.editingProgress}%` }} />
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-ink-2">Edit {p.editingProgress}%</span>
                  <StatusBadge status={p.galleryStatus} />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* C. Schedule + D. Pipeline */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="p-4 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">Upcoming Shoot Schedule</h2>
            <Link to="/calendar" className="text-xs font-medium text-accent hover:underline">Open Calendar</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead className="border-b border-line text-[10px] tracking-wider text-ink-muted uppercase">
                <tr>
                  <th className="py-2 pr-3">Date & Time</th>
                  <th className="py-2 pr-3">Client / Project</th>
                  <th className="py-2 pr-3">Category</th>
                  <th className="py-2 pr-3">Team</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {upcomingShoots.map((s) => (
                  <tr key={s.id} className="hover:bg-surface-2/40">
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      <div className="font-medium text-ink">{formatDate(s.date)}</div>
                      <div className="text-[11px] text-ink-muted">{s.startTime}–{s.endTime}</div>
                    </td>
                    <td className="py-2.5 pr-3">
                      <div className="font-medium text-ink">{s.clientName}</div>
                      <div className="truncate text-[11px] text-ink-muted">{s.location}</div>
                    </td>
                    <td className="py-2.5 pr-3">{s.category}</td>
                    <td className="py-2.5 pr-3">{s.photographerName}</td>
                    <td className="py-2.5"><StatusBadge status={s.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="mb-3 text-base font-semibold text-ink">Attention Required</h2>
          <div className="space-y-2.5">
            {attentionItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => navigate(item.route)}
                className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-line bg-surface-2/40 px-3 py-2.5 text-left transition-colors hover:border-accent/40"
              >
                <span className="flex items-center gap-2 text-xs font-medium text-ink">
                  <AlertTriangle className={item.tone === 'danger' ? 'h-4 w-4 text-danger' : item.tone === 'warning' ? 'h-4 w-4 text-warning' : 'h-4 w-4 text-info'} />
                  {item.label}
                </span>
                <span className="rounded-full bg-surface px-2 py-0.5 text-xs font-bold text-ink tabular-nums">{item.count}</span>
              </button>
            ))}
          </div>
          <div className="mt-5">
            <h3 className="mb-2 text-xs font-semibold tracking-wider text-ink-muted uppercase">Creative Production Pipeline</h3>
            <div className="space-y-2">
              {pipelineCounts.map((st) => (
                <div key={st.label} className="flex items-center gap-2 text-xs">
                  <span className="w-28 truncate text-ink-2">{st.label}</span>
                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-surface-2">
                    <div
                      className="h-full rounded-full bg-bronze"
                      style={{ width: `${Math.min(100, (st.count / Math.max(1, fProjects.length)) * 100)}%` }}
                    />
                  </div>
                  <span className="w-6 text-right font-semibold text-ink tabular-nums">{st.count}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* E. Financial Overview + F. Equipment + H. Recent Activity */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="p-4 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink">Financial Overview (INR Thousands)</h2>
              <p className="text-xs text-ink-muted">Booking value, invoices, collections, outstanding, expenses & estimated gross profit</p>
            </div>
            <Link to="/profitability" className="text-xs font-medium text-accent hover:underline">Profitability</Link>
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={financialChart} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v: number) => [`₹${v}k`, 'Amount']}
                  contentStyle={{ background: 'var(--bg-surface)', border: '1px solid var(--border-color)', borderRadius: 8, fontSize: 12 }}
                />
                <Bar dataKey="value" fill="#8B653D" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-ink">Equipment Availability</h2>
            <Link to="/equipment" className="text-xs font-medium text-accent hover:underline">Register</Link>
          </div>
          <div className="space-y-2.5">
            {eqSummary.map((row) => (
              <div key={row.category} className="flex items-center justify-between rounded-lg bg-surface-2/40 px-3 py-2 text-xs">
                <span className="flex items-center gap-2 font-medium text-ink">
                  <Wrench className="h-3.5 w-3.5 text-ink-muted" />
                  {row.category}
                </span>
                <div className="flex items-center gap-2 tabular-nums">
                  <span className="text-success font-semibold">{row.available} free</span>
                  <span className="text-ink-muted">/ {row.total}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold tracking-wider text-ink-muted uppercase">Recent Activity</h3>
              <Link to="/activity" className="text-[11px] text-accent hover:underline">All logs</Link>
            </div>
            <div className="space-y-2">
              {logs.slice(0, 4).map((l) => (
                <div key={l.id} className="flex items-start gap-2 text-xs">
                  <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-bronze" />
                  <div className="min-w-0">
                    <div className="truncate font-medium text-ink">{l.action} · {l.reference}</div>
                    <div className="truncate text-[11px] text-ink-muted">{l.description}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
