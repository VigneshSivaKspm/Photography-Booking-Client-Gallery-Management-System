import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { ChevronLeft, ChevronRight, Plus, Calendar as CalIcon, List, AlertTriangle } from 'lucide-react';
import { db, logActivity, nextRefNumber } from '@/database/db';
import { findPhotographerConflicts } from '@/domain/calculations';
import { PHOTOGRAPHY_CATEGORIES, type PhotographyCategory } from '@/domain/constants';
import { uid, formatDate } from '@/lib/utils';
import { Button, Card, Input, Label, Modal, PageHeader, Select, StatusBadge, Textarea } from '@/components/ui/primitives';
import { useUIStore } from '@/store/useUIStore';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function ShootCalendarPage() {
  const { activeBranchId } = useUIStore();
  const [view, setView] = useState<'month' | 'list'>('month');
  const [cursor, setCursor] = useState(() => new Date());
  const [photographerFilter, setPhotographerFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);

  const sessions = useLiveQuery(() => db.shootSessions.toArray(), [], []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), [], []) ?? [];
  const team = useLiveQuery(() => db.teamMembers.toArray(), [], []) ?? [];
  const spaces = useLiveQuery(() => db.studioSpaces.toArray(), [], []) ?? [];

  const [form, setForm] = useState({
    projectId: '',
    title: '',
    date: new Date().toISOString().slice(0, 10),
    startTime: '09:00',
    endTime: '14:00',
    setupMinutes: 30,
    travelMinutes: 30,
    location: '',
    photographerName: '',
    studioSpaceId: '',
    notes: '',
  });

  const filtered = useMemo(() => {
    return sessions.filter((s) => {
      if (activeBranchId !== 'ALL' && s.branchId !== activeBranchId) return false;
      if (photographerFilter !== 'ALL' && s.photographerName !== photographerFilter) return false;
      if (categoryFilter !== 'ALL' && s.category !== categoryFilter) return false;
      return true;
    });
  }, [sessions, activeBranchId, photographerFilter, categoryFilter]);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = Array.from({ length: firstDay + daysInMonth }, (_, i) => (i < firstDay ? null : i - firstDay + 1));

  const openForDate = (day: number) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    setForm((f) => ({
      ...f,
      date: dateStr,
      projectId: projects[0]?.id || '',
      photographerName: team[0]?.name || '',
    }));
    setModalOpen(true);
  };

  const handleSave = async () => {
    const proj = projects.find((p) => p.id === form.projectId);
    if (!proj || !form.photographerName || !form.title.trim()) {
      toast.error('Please select a project, enter a session title, and assign a photographer.');
      return;
    }
    const conflicts = findPhotographerConflicts(sessions, {
      photographerName: form.photographerName,
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
    });
    if (conflicts.length > 0) {
      toast.error(`Scheduling conflict: ${form.photographerName} is already assigned to "${conflicts[0].title}" at ${conflicts[0].startTime}–${conflicts[0].endTime}.`);
      return;
    }
    const refNo = await nextRefNumber('shoot');
    const space = spaces.find((s) => s.id === form.studioSpaceId);
    await db.shootSessions.add({
      id: uid('shoot'),
      refNo,
      projectId: proj.id,
      projectTitle: proj.title,
      clientName: proj.clientName,
      branchId: proj.branchId,
      category: proj.category as PhotographyCategory,
      title: form.title.trim(),
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      setupMinutes: Number(form.setupMinutes) || 0,
      travelMinutes: Number(form.travelMinutes) || 0,
      location: form.location || proj.location,
      studioSpaceId: space?.id,
      studioSpaceName: space?.name,
      photographerName: form.photographerName,
      equipmentSummary: 'Pending reservation check',
      status: 'Scheduled',
      notes: form.notes,
    });
    await logActivity({
      module: 'Calendar',
      branchId: proj.branchId,
      action: 'Shoot Scheduled',
      reference: refNo,
      user: 'Demo Admin',
      description: `Scheduled ${form.title} for ${proj.clientName} on ${form.date}.`,
    });
    toast.success(`Shoot session ${refNo} scheduled.`);
    setModalOpen(false);
  };

  const monthLabel = cursor.toLocaleString('en-IN', { month: 'long', year: 'numeric' });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Shoot Calendar"
        description="Conflict-checked scheduling across photography sessions, team assignments, and studio spaces."
        actions={
          <>
            <div className="inline-flex rounded-lg border border-line bg-surface p-0.5">
              <button type="button" onClick={() => setView('month')} className={`flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${view === 'month' ? 'bg-primary text-white' : 'text-ink-2'}`}>
                <CalIcon className="h-3.5 w-3.5" /> Month
              </button>
              <button type="button" onClick={() => setView('list')} className={`flex cursor-pointer items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium ${view === 'list' ? 'bg-primary text-white' : 'text-ink-2'}`}>
                <List className="h-3.5 w-3.5" /> List
              </button>
            </div>
            <Button size="sm" onClick={() => openForDate(new Date().getDate())}>
              <Plus className="h-4 w-4" /> Schedule Shoot
            </Button>
          </>
        }
      />

      <Card className="flex flex-wrap items-center justify-between gap-3 p-3">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setCursor(new Date(year, month - 1, 1))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="min-w-[140px] text-center font-heading text-sm font-semibold text-ink">{monthLabel}</span>
          <Button variant="outline" size="sm" onClick={() => setCursor(new Date(year, month + 1, 1))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setCursor(new Date())}>Today</Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={photographerFilter} onChange={(e) => setPhotographerFilter(e.target.value)} className="h-8 w-44 text-xs">
            <option value="ALL">All Photographers</option>
            {team.filter((t) => t.role.includes('Photographer') || t.role.includes('Cinematographer')).map((t) => (
              <option key={t.id} value={t.name}>{t.name}</option>
            ))}
          </Select>
          <Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="h-8 w-44 text-xs">
            <option value="ALL">All Categories</option>
            {PHOTOGRAPHY_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>
        </div>
      </Card>

      {view === 'month' ? (
        <Card className="overflow-hidden">
          <div className="grid grid-cols-7 border-b border-line bg-surface-2/60">
            {WEEKDAYS.map((d) => (
              <div key={d} className="px-2 py-2 text-center text-[11px] font-semibold text-ink-2 uppercase">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-line">
            {cells.map((day, idx) => {
              if (!day) return <div key={`empty-${idx}`} className="min-h-[96px] bg-surface-2/25" />;
              const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const dayEvents = filtered.filter((s) => s.date === dateStr);
              const isToday = dateStr === new Date().toISOString().slice(0, 10);
              return (
                <div key={dateStr} className="group min-h-[96px] p-1.5 transition-colors hover:bg-surface-2/35 sm:min-h-[112px]">
                  <div className="mb-1 flex items-center justify-between">
                    <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${isToday ? 'bg-primary text-white' : 'text-ink-2'}`}>
                      {day}
                    </span>
                    <button
                      type="button"
                      onClick={() => openForDate(day)}
                      className="hidden cursor-pointer rounded px-1 text-[10px] text-accent hover:bg-surface-2 group-hover:inline"
                    >
                      + Add
                    </button>
                  </div>
                  <div className="space-y-1">
                    {dayEvents.map((ev) => (
                      <div key={ev.id} className="truncate rounded-md border border-bronze/30 bg-bronze/12 px-1.5 py-0.5 text-[10px] font-medium text-ink" title={`${ev.title} (${ev.startTime}–${ev.endTime}) · ${ev.photographerName}`}>
                        {ev.startTime} {ev.clientName.split(' ')[0]}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-xs">
            <thead className="border-b border-line bg-surface-2/60 text-[10px] font-semibold text-ink-2 uppercase">
              <tr>
                <th className="px-4 py-3">Ref</th>
                <th className="px-4 py-3">Date & Window</th>
                <th className="px-4 py-3">Session / Client</th>
                <th className="px-4 py-3">Photographer</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Buffers</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.sort((a, b) => a.date.localeCompare(b.date)).map((s) => (
                <tr key={s.id} className="hover:bg-surface-2/40">
                  <td className="px-4 py-3 font-medium text-accent">{s.refNo}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatDate(s.date)} · {s.startTime}–{s.endTime}</td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-ink">{s.title}</div>
                    <div className="text-ink-muted">{s.clientName}</div>
                  </td>
                  <td className="px-4 py-3">{s.photographerName}</td>
                  <td className="px-4 py-3">{s.location}</td>
                  <td className="px-4 py-3 text-ink-muted">Setup {s.setupMinutes}m · Travel {s.travelMinutes}m</td>
                  <td className="px-4 py-3"><StatusBadge status={s.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Schedule Photography Session"
        subtitle="Conflicts with existing team assignments are blocked automatically."
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSave}>Save Session</Button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label>Photography Project</Label>
            <Select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>
              <option value="">Select project...</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.refNo} — {p.title}</option>)}
            </Select>
          </div>
          <div className="sm:col-span-2">
            <Label>Session Title</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g., Muhurtham Morning Coverage" />
          </div>
          <div>
            <Label>Date</Label>
            <Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </div>
          <div>
            <Label>Lead Photographer</Label>
            <Select value={form.photographerName} onChange={(e) => setForm({ ...form, photographerName: e.target.value })}>
              <option value="">Select photographer...</option>
              {team.map((t) => <option key={t.id} value={t.name}>{t.name} ({t.role})</option>)}
            </Select>
          </div>
          <div>
            <Label>Start Time</Label>
            <Input type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} />
          </div>
          <div>
            <Label>End Time</Label>
            <Input type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} />
          </div>
          <div>
            <Label>Setup Buffer (min)</Label>
            <Input type="number" value={form.setupMinutes} onChange={(e) => setForm({ ...form, setupMinutes: Number(e.target.value) })} />
          </div>
          <div>
            <Label>Manual Travel Buffer (min)</Label>
            <Input type="number" value={form.travelMinutes} onChange={(e) => setForm({ ...form, travelMinutes: Number(e.target.value) })} />
          </div>
          <div>
            <Label>Studio Space (Optional)</Label>
            <Select value={form.studioSpaceId} onChange={(e) => setForm({ ...form, studioSpaceId: e.target.value })}>
              <option value="">On-Location</option>
              {spaces.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </div>
          <div>
            <Label>Location</Label>
            <Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Venue or studio address" />
          </div>
          <div className="sm:col-span-2">
            <Label>Notes</Label>
            <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Call sheet notes..." />
          </div>
        </div>
        <div className="mt-3 flex items-center gap-2 rounded-lg bg-surface-2/70 p-2.5 text-[11px] text-ink-2">
          <AlertTriangle className="h-4 w-4 shrink-0 text-warning" />
          Travel buffers are manually entered values — no fabricated travel times are calculated.
        </div>
      </Modal>
    </div>
  );
}
