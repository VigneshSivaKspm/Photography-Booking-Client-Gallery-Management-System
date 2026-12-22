import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Star } from 'lucide-react';
import { db } from '@/database/db';
import { formatINR } from '@/lib/utils';
import { Card, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';

export function TeamPage() {
  const team = useLiveQuery(() => db.teamMembers.toArray(), [], []) ?? [];
  const [roleFilter, setRoleFilter] = useState('ALL');
  const filtered = team.filter((t) => roleFilter === 'ALL' || t.role.toLowerCase().includes(roleFilter.toLowerCase()));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Photographers & Creative Team"
        description="Fictional team profiles, availability statuses, specializations, and configured project fees."
        actions={
          <Select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="h-9 w-48 text-xs">
            <option value="ALL">All Roles</option>
            <option value="Photographer">Photographers</option>
            <option value="Cinema">Cinematographers</option>
            <option value="Editor">Editors</option>
            <option value="Album">Album Designers</option>
          </Select>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filtered.map((m) => (
          <Card key={m.id} className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sidebar text-sm font-bold text-bronze">
                {m.name.slice(0, 2).toUpperCase()}
              </div>
              <StatusBadge status={m.availability} />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-ink">{m.name}</h3>
            <p className="text-xs text-accent">{m.role}</p>
            <p className="mt-1 text-xs text-ink-2">{m.specialization} · {m.experience}</p>
            <div className="mt-3 flex items-center justify-between border-t border-line pt-2.5 text-xs">
              <span className="inline-flex items-center gap-1 font-medium text-warning"><Star className="h-3.5 w-3.5 fill-warning" /> {m.rating}</span>
              <span className="font-semibold text-ink tabular-nums">{formatINR(m.projectFee)}/proj</span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function StudioSpacesPage() {
  const spaces = useLiveQuery(() => db.studioSpaces.toArray(), [], []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Photography Studio Spaces" description="Configured demonstration rooms, cycloramas, editing suites, and consultation lounges." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {spaces.map((s) => (
          <Card key={s.id} className="p-4">
            <div className="flex items-start justify-between">
              <span className="font-mono text-xs text-ink-muted">{s.code}</span>
              <StatusBadge status={s.status} />
            </div>
            <h3 className="font-editorial mt-2 text-lg font-semibold text-ink">{s.name}</h3>
            <p className="text-xs text-ink-2">{s.type} · {s.workingHours}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {s.facilities.map((f) => (
                <span key={f} className="rounded-md bg-surface-2 px-2 py-0.5 text-[11px] text-ink-2">{f}</span>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-line pt-2.5 text-xs">
              <span className="text-ink-muted">Demo Capacity: {s.capacity}</span>
              <span className="font-semibold text-primary dark:text-accent tabular-nums">{formatINR(s.hourlyRate)}/hr</span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
