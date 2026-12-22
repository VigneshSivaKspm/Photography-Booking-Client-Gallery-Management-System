import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { db } from '@/database/db';
import type { Vendor, VendorWorkOrder, Employee, AttendanceRecord, LeaveRequest, PayrollRecord, ClientFeedback } from '@/domain/types';
import { formatDate, formatINR } from '@/lib/utils';
import { Button, Card, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { DataTable } from '@/components/shared/DataTable';
import { Star } from 'lucide-react';

export function VendorsPage() {
  const vendors = useLiveQuery(() => db.vendors.toArray(), [], []) ?? [];
  const columns: ColumnDef<Vendor>[] = [
    { accessorKey: 'refNo', header: 'Code', cell: ({ row }) => <span className="font-mono text-xs text-accent">{row.original.refNo}</span> },
    { accessorKey: 'name', header: 'Supplier' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'standardRate', header: 'Demo Rate', cell: ({ row }) => formatINR(row.original.standardRate) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Supplier & Vendor Directory" description="Album manufacturers, printing labs, rental partners, and freelance collaborators (fictional records)." />
      <DataTable data={vendors} columns={columns} searchPlaceholder="Search vendor, category, city..." />
    </div>
  );
}

export function VendorOrdersPage() {
  const orders = useLiveQuery(() => db.vendorWorkOrders.toArray(), [], []) ?? [];
  const columns: ColumnDef<VendorWorkOrder>[] = [
    { accessorKey: 'refNo', header: 'WO #', cell: ({ row }) => <span className="font-mono text-xs text-accent">{row.original.refNo}</span> },
    { accessorKey: 'vendorName', header: 'Vendor' },
    { accessorKey: 'category', header: 'Service' },
    { accessorKey: 'agreedCost', header: 'Agreed Cost', cell: ({ row }) => formatINR(row.original.agreedCost) },
    { accessorKey: 'paidAmount', header: 'Paid', cell: ({ row }) => <span className="text-success">{formatINR(row.original.paidAmount)}</span> },
    { accessorKey: 'dueDate', header: 'Due', cell: ({ row }) => formatDate(row.original.dueDate) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Vendor Work Orders & Payables" description="Track supplier commitments and recorded settlements." />
      <DataTable data={orders} columns={columns} />
    </div>
  );
}

export function EmployeesPage() {
  const employees = useLiveQuery(() => db.employees.toArray(), [], []) ?? [];
  const columns: ColumnDef<Employee>[] = [
    { accessorKey: 'refNo', header: 'ID', cell: ({ row }) => <span className="font-mono text-xs text-accent">{row.original.refNo}</span> },
    { accessorKey: 'name', header: 'Employee' },
    { accessorKey: 'designation', header: 'Designation' },
    { accessorKey: 'department', header: 'Department' },
    { accessorKey: 'employmentType', header: 'Type' },
    { accessorKey: 'basicSalary', header: 'Basic Salary', cell: ({ row }) => formatINR(row.original.basicSalary) },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Employee Directory" description="Fictional studio staff records (not statutory HR data)." />
      <DataTable data={employees} columns={columns} />
    </div>
  );
}

export function AttendancePage() {
  const rows = useLiveQuery(() => db.attendance.toArray(), [], []) ?? [];
  const columns: ColumnDef<AttendanceRecord>[] = [
    { accessorKey: 'employeeName', header: 'Employee' },
    { accessorKey: 'date', header: 'Date', cell: ({ row }) => formatDate(row.original.date) },
    { accessorKey: 'shift', header: 'Shift' },
    { accessorKey: 'checkIn', header: 'Check In' },
    { accessorKey: 'checkOut', header: 'Check Out' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Attendance Tracking" description="Daily shift attendance demonstration records." />
      <DataTable data={rows} columns={columns} />
    </div>
  );
}

export function LeavePage() {
  const rows = useLiveQuery(() => db.leaveRequests.toArray(), [], []) ?? [];
  const approve = async (id: string) => {
    await db.leaveRequests.update(id, { status: 'Approved' });
    toast.success('Leave approved (demo).');
  };
  const columns: ColumnDef<LeaveRequest>[] = [
    { accessorKey: 'employeeName', header: 'Employee' },
    { accessorKey: 'type', header: 'Leave Type' },
    { accessorKey: 'startDate', header: 'From', cell: ({ row }) => formatDate(row.original.startDate) },
    { accessorKey: 'days', header: 'Days' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: 'act', header: 'Action', cell: ({ row }) => row.original.status === 'Pending' && <Button size="sm" variant="success" onClick={() => approve(row.original.id)}>Approve</Button> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Leave Management" description="Review team leave requests affecting shoot assignments." />
      <DataTable data={rows} columns={columns} />
    </div>
  );
}

export function PayrollPage() {
  const rows = useLiveQuery(() => db.payroll.toArray(), [], []) ?? [];
  const columns: ColumnDef<PayrollRecord>[] = [
    { accessorKey: 'employeeName', header: 'Employee' },
    { accessorKey: 'month', header: 'Month' },
    { accessorKey: 'basicSalary', header: 'Basic', cell: ({ row }) => formatINR(row.original.basicSalary) },
    { accessorKey: 'allowances', header: 'Allowances', cell: ({ row }) => formatINR(row.original.allowances) },
    { accessorKey: 'incentives', header: 'Incentives', cell: ({ row }) => formatINR(row.original.incentives) },
    { accessorKey: 'deductions', header: 'Deductions', cell: ({ row }) => formatINR(row.original.deductions) },
    { accessorKey: 'netPay', header: 'Net Pay', cell: ({ row }) => <span className="font-semibold text-success tabular-nums">{formatINR(row.original.netPay)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Monthly Payroll — Demo" description="Simulated gross/net salary register. Does not claim statutory payroll compliance." />
      <DataTable data={rows} columns={columns} />
    </div>
  );
}

export function FeedbackPage() {
  const rows = useLiveQuery(() => db.feedback.toArray(), [], []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Client Feedback & Reviews" description="Fictional post-project reviews — not verified customer testimonials." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((f: ClientFeedback) => (
          <Card key={f.id} className="p-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 font-semibold text-warning"><Star className="h-3.5 w-3.5 fill-warning" /> {f.rating}.0</span>
              <StatusBadge status={f.resolved ? 'Resolved' : 'Open'} />
            </div>
            <h3 className="mt-2 text-sm font-semibold text-ink">{f.clientName}</h3>
            <p className="text-accent">{f.category}</p>
            <p className="mt-2 text-ink-2">{f.text}</p>
            <div className="mt-3 text-[11px] text-ink-muted">{f.projectTitle} · {formatDate(f.createdAt)}</div>
          </Card>
        ))}
      </div>
    </div>
  );
}
