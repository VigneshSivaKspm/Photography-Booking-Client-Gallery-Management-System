import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { db, logActivity } from '@/database/db';
import { PIPELINE_STAGES } from '@/domain/constants';
import { formatDate, formatINR } from '@/lib/utils';
import { PageHeader, StatusBadge } from '@/components/ui/primitives';
import { useUIStore } from '@/store/useUIStore';

export function SalesPipelinePage() {
  const { activeBranchId } = useUIStore();
  const leads = useLiveQuery(() => db.leads.toArray(), [], []) ?? [];
  const bookings = useLiveQuery(() => db.bookings.toArray(), [], []) ?? [];

  const visibleLeads = leads.filter((l) => !l.archived && (activeBranchId === 'ALL' || l.branchId === activeBranchId));

  const moveStage = async (leadId: string, dir: -1 | 1) => {
    const lead = leads.find((l) => l.id === leadId);
    if (!lead) return;
    const idx = PIPELINE_STAGES.indexOf(lead.pipelineStage as (typeof PIPELINE_STAGES)[number]);
    const nextIdx = Math.max(0, Math.min(PIPELINE_STAGES.length - 1, idx + dir));
    const nextStage = PIPELINE_STAGES[nextIdx];
    if (nextStage === 'Booking Confirmed') {
      const hasBooking = bookings.some((b) => b.clientName === lead.clientName);
      if (!hasBooking) {
        toast.warning('Booking Confirmed requires a linked booking record. Create one in Bookings first.');
        return;
      }
    }
    await db.leads.update(lead.id, { pipelineStage: nextStage, status: nextStage === 'Lost' ? 'Lost' : lead.status, updatedAt: new Date().toISOString() });
    await logActivity({
      module: 'Pipeline',
      branchId: lead.branchId,
      action: 'Stage Updated',
      reference: lead.refNo,
      user: 'Demo Admin',
      description: `Moved ${lead.clientName} to ${nextStage}.`,
    });
    toast.success(`Moved ${lead.clientName} to ${nextStage}.`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Photography Sales Pipeline"
        description="Interactive Kanban board with stage totals and validated booking confirmation transitions."
      />
      <div className="flex gap-3 overflow-x-auto pb-4">
        {PIPELINE_STAGES.map((stage, stageIdx) => {
          const cards = visibleLeads.filter((l) => l.pipelineStage === stage);
          const total = cards.reduce((s, c) => s + c.estimatedBudget, 0);
          return (
            <div key={stage} className="flex w-[272px] shrink-0 flex-col rounded-xl border border-line bg-surface-2/50">
              <div className="border-b border-line p-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-ink">{stage}</h3>
                  <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-bold text-ink tabular-nums">{cards.length}</span>
                </div>
                <div className="mt-1 text-[11px] font-medium text-accent tabular-nums">{formatINR(total)}</div>
              </div>
              <div className="flex-1 space-y-2.5 p-2.5">
                {cards.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-line py-6 text-center text-[11px] text-ink-muted">No enquiries</div>
                ) : (
                  cards.map((card) => (
                    <div key={card.id} className="card-surface p-3 transition-shadow hover:shadow-md">
                      <div className="flex items-start justify-between gap-1">
                        <span className="font-mono text-[10px] text-ink-muted">{card.refNo}</span>
                        <StatusBadge status={card.priority} />
                      </div>
                      <div className="mt-1 text-sm font-semibold text-ink">{card.clientName}</div>
                      <div className="text-xs text-ink-2">{card.photographyType}</div>
                      <div className="mt-2 flex items-center justify-between text-[11px] text-ink-muted">
                        <span>Event: {formatDate(card.eventDate)}</span>
                        <span className="font-semibold text-ink tabular-nums">{formatINR(card.estimatedBudget)}</span>
                      </div>
                      <div className="mt-2.5 flex items-center justify-between border-t border-line pt-2">
                        <button
                          type="button"
                          disabled={stageIdx === 0}
                          onClick={() => moveStage(card.id, -1)}
                          className="inline-flex cursor-pointer items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] text-ink-2 hover:bg-surface-2 disabled:opacity-30"
                          aria-label="Move to previous stage"
                        >
                          <ArrowLeft className="h-3 w-3" /> Back
                        </button>
                        <button
                          type="button"
                          disabled={stageIdx === PIPELINE_STAGES.length - 1}
                          onClick={() => moveStage(card.id, 1)}
                          className="inline-flex cursor-pointer items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-medium text-accent hover:bg-surface-2 disabled:opacity-30"
                          aria-label="Move to next stage"
                        >
                          Next <ArrowRight className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
