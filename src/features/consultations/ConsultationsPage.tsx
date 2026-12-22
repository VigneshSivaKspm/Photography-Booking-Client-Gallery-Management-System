import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import type { Consultation } from '@/domain/types';
import { formatDate, formatINR } from '@/lib/utils';
import { PageHeader, StatusBadge } from '@/components/ui/primitives';
import { DataTable } from '@/components/shared/DataTable';

export function ConsultationsPage() {
  const rows = useLiveQuery(() => db.consultations.toArray(), [], []) ?? [];
  const columns: ColumnDef<Consultation>[] = [
    { accessorKey: 'refNo', header: 'Ref #', cell: ({ row }) => <span className="font-mono text-xs text-accent">{row.original.refNo}</span> },
    { accessorKey: 'clientName', header: 'Client' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'mode', header: 'Mode' },
    { accessorKey: 'consultationDate', header: 'Date', cell: ({ row }) => formatDate(row.original.consultationDate) },
    { accessorKey: 'approxBudget', header: 'Approx Budget', cell: ({ row }) => formatINR(row.original.approxBudget) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Consultations & Requirements" description="Structured creative brief records and approved scope history." />
      <DataTable data={rows} columns={columns} searchPlaceholder="Search consultations..." />
    </div>
  );
}
