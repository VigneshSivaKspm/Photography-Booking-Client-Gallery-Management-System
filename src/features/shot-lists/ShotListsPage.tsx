import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { Plus } from 'lucide-react';
import { db } from '@/database/db';
import { uid } from '@/lib/utils';
import { Button, Card, Input, Label, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';

export function ShotListsPage() {
  const shotLists = useLiveQuery(() => db.shotLists.toArray(), [], []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), [], []) ?? [];
  const [projFilter, setProjFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ projectId: '', category: 'Couple Portraits', description: '', priority: 'High' as const });

  const filtered = shotLists.filter((s) => projFilter === 'ALL' || s.projectId === projFilter);

  const toggleStatus = async (id: string, current: string) => {
    await db.shotLists.update(id, { status: current === 'Completed' ? 'Planned' : 'Completed' });
  };

  const addShot = async () => {
    const p = projects.find((x) => x.id === form.projectId) || projects[0];
    if (!p || !form.description.trim()) {
      toast.error('Select a project and enter a shot description.');
      return;
    }
    await db.shotLists.add({
      id: uid('shot'),
      projectId: p.id,
      projectTitle: p.title,
      category: form.category,
      description: form.description.trim(),
      assignedPhotographer: p.leadPhotographer,
      orderIndex: shotLists.length + 1,
      priority: form.priority,
      status: 'Planned',
      notes: '',
    });
    toast.success('Shot item added.');
    setModalOpen(false);
    setForm((f) => ({ ...f, description: '' }));
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Shot Lists & Shoot Planning"
        description="Organize ceremony, portrait, candid, and commercial shot checklists per project."
        actions={
          <>
            <Select value={projFilter} onChange={(e) => setProjFilter(e.target.value)} className="h-9 w-56 text-xs">
              <option value="ALL">All Projects</option>
              {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
            </Select>
            <Button size="sm" onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" /> Add Shot</Button>
          </>
        }
      />
      <Card className="divide-y divide-line">
        {filtered.map((s) => (
          <label key={s.id} className="flex cursor-pointer items-center justify-between gap-3 p-3.5 hover:bg-surface-2/40">
            <div className="flex items-center gap-3 min-w-0">
              <input type="checkbox" checked={s.status === 'Completed'} onChange={() => toggleStatus(s.id, s.status)} className="h-4 w-4 accent-[#8B653D]" />
              <div className="min-w-0">
                <div className={`truncate text-sm font-medium ${s.status === 'Completed' ? 'line-through text-ink-muted' : 'text-ink'}`}>{s.description}</div>
                <div className="truncate text-xs text-ink-muted">{s.projectTitle} · {s.category} · {s.assignedPhotographer}</div>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <StatusBadge status={s.priority} />
              <StatusBadge status={s.status} />
            </div>
          </label>
        ))}
      </Card>
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Shot List Item" footer={<><Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button><Button onClick={addShot}>Add Shot</Button></>}>
        <div className="space-y-3">
          <div><Label>Project</Label><Select value={form.projectId} onChange={(e) => setForm({ ...form, projectId: e.target.value })}>{projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</Select></div>
          <div><Label>Category</Label><Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{['Couple Portraits', 'Family Portraits', 'Ceremony Coverage', 'Candid Moments', 'Bridal Portraits', 'Product Angles', 'Venue Detail Shots'].map((c) => <option key={c} value={c}>{c}</option>)}</Select></div>
          <div><Label>Shot Description *</Label><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="e.g., Sunset silhouette wide shot" /></div>
        </div>
      </Modal>
    </div>
  );
}
