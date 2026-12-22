import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { db } from '@/database/db';
import { EDITING_STAGES } from '@/domain/constants';
import { formatDate } from '@/lib/utils';
import { PageHeader, StatusBadge } from '@/components/ui/primitives';

export function EditingWorkflowPage({ mode = 'all' }: { mode?: 'all' | 'retouching' }) {
  const tasks = useLiveQuery(() => db.editingTasks.toArray(), [], []) ?? [];
  const visible = mode === 'retouching' ? tasks.filter((t) => t.editingType === 'Skin Retouching' || t.status === 'Retouching' || t.status === 'Revision Required') : tasks;

  const move = async (id: string, current: string, dir: -1 | 1) => {
    const idx = EDITING_STAGES.indexOf(current as (typeof EDITING_STAGES)[number]);
    const nextIdx = Math.max(0, Math.min(EDITING_STAGES.length - 1, idx + dir));
    const nextStatus = EDITING_STAGES[nextIdx];
    await db.editingTasks.update(id, { status: nextStatus });
    toast.success(`Editing stage updated to "${nextStatus}".`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={mode === 'retouching' ? 'Retouching Queue' : 'Photography Editing Workflow'}
        description="Post-production Kanban board tracking demonstration culling, grading, retouching, and gallery readiness milestones."
      />
      <div className="flex gap-3 overflow-x-auto pb-4">
        {EDITING_STAGES.slice(0, 8).map((stage, idx) => {
          const items = visible.filter((t) => t.status === stage);
          return (
            <div key={stage} className="flex w-[256px] shrink-0 flex-col rounded-xl border border-line bg-surface-2/45">
              <div className="flex items-center justify-between border-b border-line px-3 py-2.5">
                <span className="truncate text-xs font-semibold text-ink">{stage}</span>
                <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-bold text-ink">{items.length}</span>
              </div>
              <div className="flex-1 space-y-2 p-2">
                {items.map((t) => (
                  <div key={t.id} className="card-surface p-3 text-xs">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-medium text-accent">{t.editingType}</span>
                      <StatusBadge status={t.priority} />
                    </div>
                    <div className="mt-1 font-semibold text-ink">{t.projectTitle.split('—')[0]}</div>
                    <div className="text-[11px] text-ink-muted">{t.assignedEditor} · Due {formatDate(t.dueDate)}</div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
                      <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(100, Math.round((t.completedCount / Math.max(1, t.imageCount)) * 100))}%` }} />
                    </div>
                    <div className="mt-2 flex items-center justify-between border-t border-line pt-2">
                      <button type="button" disabled={idx === 0} onClick={() => move(t.id, t.status, -1)} className="inline-flex cursor-pointer items-center gap-0.5 text-[10px] text-ink-2 hover:text-ink disabled:opacity-30"><ArrowLeft className="h-3 w-3" /> Prev</button>
                      <button type="button" onClick={() => move(t.id, t.status, 1)} className="inline-flex cursor-pointer items-center gap-0.5 text-[10px] font-medium text-accent hover:underline">Next <ArrowRight className="h-3 w-3" /></button>
                    </div>
                  </div>
                ))}
                {items.length === 0 && <div className="py-6 text-center text-[11px] text-ink-muted">Queue clear</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function VideoTrackerPage() {
  const items = useLiveQuery(() => db.videoDeliverables.toArray(), [], []) ?? [];
  const advance = async (id: string, status: string) => {
    const order = ['Planned', 'Footage Recorded', 'Editing Assigned', 'Editing', 'Review Pending', 'Approved — Demo', 'Ready for Delivery', 'Delivered — Demo'];
    const next = order[Math.min(order.length - 1, order.indexOf(status) + 1)] || 'Approved — Demo';
    await db.videoDeliverables.update(id, { status: next as any });
    toast.success(`Video deliverable updated to "${next}".`);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Video Production Tracker" description="Track wedding highlight films, teasers, and social reels milestones (no video transcoding claimed)." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((v) => (
          <div key={v.id} className="card-surface p-4 text-xs">
            <div className="flex items-start justify-between gap-2">
              <span className="font-mono text-[10px] text-ink-muted">v{v.versionNumber} · {v.expectedDuration}</span>
              <StatusBadge status={v.status} />
            </div>
            <h3 className="mt-2 text-sm font-semibold text-ink">{v.type}</h3>
            <p className="mt-0.5 text-ink-2">{v.projectTitle}</p>
            <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5">
              <span className="text-ink-muted">{v.assignedEditor} · Due {formatDate(v.dueDate)}</span>
              {v.status !== 'Delivered — Demo' && (
                <button type="button" onClick={() => advance(v.id, v.status)} className="cursor-pointer font-semibold text-accent hover:underline">
                  Advance →
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
