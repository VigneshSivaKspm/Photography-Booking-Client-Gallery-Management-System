import { useState } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { ArrowLeft, Calendar, Images, Heart, BookOpen, CheckSquare, Plus } from 'lucide-react';
import { db } from '@/database/db';
import { PROJECT_STATUSES } from '@/domain/constants';
import { formatDate, formatINR } from '@/lib/utils';
import { Button, Card, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { useUIStore } from '@/store/useUIStore';

export function ProjectsPage() {
  const { activeBranchId } = useUIStore();
  const projects = useLiveQuery(() => db.projects.toArray(), [], []) ?? [];
  const [statusFilter, setStatusFilter] = useState('ALL');

  const visible = projects.filter(
    (p) => !p.archived && (activeBranchId === 'ALL' || p.branchId === activeBranchId) && (statusFilter === 'ALL' || p.status === statusFilter)
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Photography Projects"
        description="Editorial cover cards linked to shoots, media libraries, client galleries, album proofs, and financials."
        actions={
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-9 w-48 text-xs">
            <option value="ALL">All Statuses</option>
            {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        }
      />

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {visible.map((p) => (
          <Link key={p.id} to={`/projects/${p.id}`} className="card-surface group overflow-hidden transition-all hover:border-accent/50 hover:shadow-lg">
            <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-2">
              <img src={p.coverUrl} alt={p.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
              <div className="absolute top-2.5 left-2.5 flex gap-1.5">
                <span className="rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-medium text-white backdrop-blur-sm">{p.category}</span>
              </div>
              <div className="absolute right-2.5 bottom-2.5">
                <span className="rounded bg-black/65 px-2 py-0.5 font-mono text-[10px] text-bronze backdrop-blur-sm">{p.refNo}</span>
              </div>
            </div>
            <div className="p-4">
              <h3 className="font-editorial truncate text-base font-semibold text-ink">{p.title}</h3>
              <p className="mt-0.5 truncate text-xs text-ink-2">{p.clientName} · {p.leadPhotographer}</p>
              <div className="mt-3 flex items-center justify-between text-[11px] text-ink-muted">
                <span>{formatDate(p.shootStartDate)}</span>
                <span>Due {formatDate(p.deliveryDeadline)}</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-2">
                <div className="h-full rounded-full bg-primary" style={{ width: `${p.editingProgress}%` }} />
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <StatusBadge status={p.status} />
                <span className="text-[11px] font-semibold text-ink-2 tabular-nums">{p.editingProgress}%</span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function ProjectDetailPage() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'overview' | 'shots' | 'media' | 'finance'>('overview');

  const project = useLiveQuery(() => (projectId ? db.projects.get(projectId) : undefined), [projectId]);
  const shotLists = useLiveQuery(() => (projectId ? db.shotLists.where('projectId').equals(projectId).toArray() : []), [projectId], []) ?? [];
  const media = useLiveQuery(() => (projectId ? db.mediaAssets.where('projectId').equals(projectId).toArray() : []), [projectId], []) ?? [];
  const galleries = useLiveQuery(() => (projectId ? db.galleries.where('projectId').equals(projectId).toArray() : []), [projectId], []) ?? [];
  const invoices = useLiveQuery(() => (projectId ? db.invoices.where('projectId').equals(projectId).toArray() : []), [projectId], []) ?? [];
  const expenses = useLiveQuery(() => (projectId ? db.expenses.where('projectId').equals(projectId).toArray() : []), [projectId], []) ?? [];
  const sessions = useLiveQuery(() => (projectId ? db.shootSessions.where('projectId').equals(projectId).toArray() : []), [projectId], []) ?? [];

  if (!project) {
    return (
      <div className="p-10 text-center">
        <p className="text-sm text-ink-muted">Loading project or project not found...</p>
        <Button className="mt-4" variant="outline" onClick={() => navigate('/projects')}>Back to Projects</Button>
      </div>
    );
  }

  const updateStatus = async (status: string) => {
    await db.projects.update(project.id, { status, updatedAt: new Date().toISOString() });
    toast.success(`Project status updated to "${status}".`);
  };

  const toggleShot = async (id: string, current: string) => {
    const next = current === 'Completed' ? 'Planned' : 'Completed';
    await db.shotLists.update(id, { status: next as any });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button variant="ghost" size="sm" onClick={() => navigate('/projects')}>
          <ArrowLeft className="h-4 w-4" /> All Projects
        </Button>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={project.status} onChange={(e) => updateStatus(e.target.value)} className="h-8 w-48 text-xs">
            {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
          {galleries[0] && (
            <Button size="sm" variant="outline" onClick={() => navigate(`/client-preview?id=${galleries[0].id}`)}>
              <Heart className="h-3.5 w-3.5" /> Client Gallery
            </Button>
          )}
          <Button size="sm" onClick={() => navigate('/media-library')}>
            <Images className="h-3.5 w-3.5" /> Media Library
          </Button>
        </div>
      </div>

      {/* Hero Cover */}
      <div className="relative overflow-hidden rounded-2xl border border-line bg-sidebar">
        <img src={project.coverUrl} alt={project.title} className="h-56 w-full object-cover opacity-55 sm:h-64" />
        <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-black/80 via-black/35 to-transparent p-6 text-white">
          <span className="font-mono text-xs text-bronze">{project.refNo} · {project.category}</span>
          <h1 className="font-editorial mt-1 text-2xl font-bold sm:text-3xl">{project.title}</h1>
          <p className="mt-1 text-xs text-white/80">
            {project.clientName} · {project.location} · Shoot {formatDate(project.shootStartDate)} · Lead: {project.leadPhotographer}
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-line">
        {[
          { id: 'overview', label: 'Overview', icon: Calendar },
          { id: 'shots', label: `Shot List (${shotLists.length})`, icon: CheckSquare },
          { id: 'media', label: `Media (${media.length})`, icon: Images },
          { id: 'finance', label: 'Financials', icon: BookOpen },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as any)}
              className={`inline-flex cursor-pointer items-center gap-1.5 border-b-2 px-4 py-2.5 text-xs font-semibold whitespace-nowrap transition-colors ${tab === t.id ? 'border-primary text-primary dark:border-accent dark:text-accent' : 'border-transparent text-ink-2 hover:text-ink'}`}
            >
              <Icon className="h-3.5 w-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'overview' && (
        <div className="grid gap-4 lg:grid-cols-3">
          <Card className="p-4 lg:col-span-2">
            <h3 className="mb-3 text-sm font-semibold text-ink">Scheduled Sessions</h3>
            <div className="space-y-2">
              {sessions.map((s) => (
                <div key={s.id} className="flex items-center justify-between rounded-lg border border-line p-3 text-xs">
                  <div>
                    <div className="font-semibold text-ink">{s.title}</div>
                    <div className="text-ink-muted">{formatDate(s.date)} · {s.startTime}–{s.endTime} · {s.photographerName}</div>
                  </div>
                  <StatusBadge status={s.status} />
                </div>
              ))}
              {sessions.length === 0 && <p className="text-xs text-ink-muted">No sessions scheduled yet.</p>}
            </div>
          </Card>
          <Card className="p-4 space-y-3 text-xs">
            <h3 className="text-sm font-semibold text-ink">Project Scope</h3>
            <div className="flex justify-between"><span className="text-ink-muted">Package</span><span className="font-medium">{project.packageScope}</span></div>
            <div className="flex justify-between"><span className="text-ink-muted">Delivery Due</span><span className="font-medium">{formatDate(project.deliveryDeadline)}</span></div>
            <div className="flex justify-between"><span className="text-ink-muted">Editing Progress</span><span className="font-semibold">{project.editingProgress}%</span></div>
            <div className="flex justify-between"><span className="text-ink-muted">Gallery Status</span><StatusBadge status={project.galleryStatus} /></div>
            <div className="flex justify-between"><span className="text-ink-muted">Album Status</span><StatusBadge status={project.albumStatus} /></div>
            <div className="border-t border-line pt-2 text-ink-muted">Team: {project.assignedTeam.join(', ')}</div>
          </Card>
        </div>
      )}

      {tab === 'shots' && (
        <Card className="p-4">
          <div className="space-y-2">
            {shotLists.map((s) => (
              <label key={s.id} className="flex cursor-pointer items-center justify-between rounded-lg border border-line p-3 text-xs hover:bg-surface-2/40">
                <div className="flex items-center gap-3">
                  <input type="checkbox" checked={s.status === 'Completed'} onChange={() => toggleShot(s.id, s.status)} className="h-4 w-4 accent-[#8B653D]" />
                  <div>
                    <div className={`font-medium ${s.status === 'Completed' ? 'line-through text-ink-muted' : 'text-ink'}`}>{s.description}</div>
                    <div className="text-ink-muted">{s.category} · Assigned: {s.assignedPhotographer}</div>
                  </div>
                </div>
                <StatusBadge status={s.status} />
              </label>
            ))}
          </div>
        </Card>
      )}

      {tab === 'media' && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {media.map((m) => (
            <div key={m.id} className="card-surface overflow-hidden">
              <img src={m.thumbnailUrl || m.url} alt={m.filename} loading="lazy" className="aspect-[4/3] w-full object-cover" />
              <div className="p-2.5 text-xs">
                <div className="truncate font-medium text-ink">{m.filename}</div>
                <div className="text-[11px] text-ink-muted">{m.editingStage}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'finance' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Card className="p-4">
            <h3 className="mb-3 text-sm font-semibold text-ink">Invoices</h3>
            {invoices.map((i) => (
              <div key={i.id} className="mb-2 flex items-center justify-between rounded-lg border border-line p-3 text-xs">
                <div><div className="font-mono text-accent">{i.refNo}</div><div className="text-ink-muted">Paid: {formatINR(i.paidAmount)}</div></div>
                <div className="text-right"><div className="font-semibold tabular-nums">{formatINR(i.totalAmount)}</div><StatusBadge status={i.status} /></div>
              </div>
            ))}
          </Card>
          <Card className="p-4">
            <h3 className="mb-3 text-sm font-semibold text-ink">Direct Expenses</h3>
            {expenses.map((e) => (
              <div key={e.id} className="mb-2 flex items-center justify-between rounded-lg border border-line p-3 text-xs">
                <div><div className="font-medium text-ink">{e.category}</div><div className="text-ink-muted">{e.payee}</div></div>
                <div className="font-semibold tabular-nums text-danger">{formatINR(e.amount)}</div>
              </div>
            ))}
          </Card>
        </div>
      )}
    </div>
  );
}
