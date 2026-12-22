import Dexie, { type Table } from 'dexie';
import type {
  Branch,
  StudioProfile,
  ReferenceCounter,
  Lead,
  Client,
  Consultation,
  PhotographyPackage,
  Quotation,
  Booking,
  PhotographyProject,
  ShootSession,
  ShotListItem,
  TeamMember,
  StudioSpace,
  EquipmentItem,
  EquipmentReservation,
  MaintenanceRecord,
  MediaAsset,
  MediaBlobRecord,
  MediaCollection,
  MediaVersion,
  EditingTask,
  VideoDeliverable,
  GalleryCollection,
  GalleryComment,
  AlbumOrder,
  PrintOrder,
  Deliverable,
  Vendor,
  VendorWorkOrder,
  Invoice,
  PaymentRecord,
  ExpenseRecord,
  RefundRecord,
  Employee,
  AttendanceRecord,
  LeaveRequest,
  PayrollRecord,
  ClientFeedback,
  AppNotification,
  ActivityLog,
  AppSettings,
} from '@/domain/types';
import { formatRefNumber } from '@/domain/calculations';
import { REFERENCE_PREFIXES } from '@/domain/constants';
import { uid } from '@/lib/utils';

export class LeoStudioDB extends Dexie {
  studioProfile!: Table<StudioProfile, string>;
  branches!: Table<Branch, string>;
  counters!: Table<ReferenceCounter, string>;
  leads!: Table<Lead, string>;
  clients!: Table<Client, string>;
  consultations!: Table<Consultation, string>;
  packages!: Table<PhotographyPackage, string>;
  quotations!: Table<Quotation, string>;
  bookings!: Table<Booking, string>;
  projects!: Table<PhotographyProject, string>;
  shootSessions!: Table<ShootSession, string>;
  shotLists!: Table<ShotListItem, string>;
  teamMembers!: Table<TeamMember, string>;
  studioSpaces!: Table<StudioSpace, string>;
  equipment!: Table<EquipmentItem, string>;
  equipmentReservations!: Table<EquipmentReservation, string>;
  maintenance!: Table<MaintenanceRecord, string>;
  mediaAssets!: Table<MediaAsset, string>;
  mediaBlobs!: Table<MediaBlobRecord, string>;
  mediaCollections!: Table<MediaCollection, string>;
  mediaVersions!: Table<MediaVersion, string>;
  editingTasks!: Table<EditingTask, string>;
  videoDeliverables!: Table<VideoDeliverable, string>;
  galleries!: Table<GalleryCollection, string>;
  galleryComments!: Table<GalleryComment, string>;
  albums!: Table<AlbumOrder, string>;
  printOrders!: Table<PrintOrder, string>;
  deliverables!: Table<Deliverable, string>;
  vendors!: Table<Vendor, string>;
  vendorWorkOrders!: Table<VendorWorkOrder, string>;
  invoices!: Table<Invoice, string>;
  payments!: Table<PaymentRecord, string>;
  expenses!: Table<ExpenseRecord, string>;
  refunds!: Table<RefundRecord, string>;
  employees!: Table<Employee, string>;
  attendance!: Table<AttendanceRecord, string>;
  leaveRequests!: Table<LeaveRequest, string>;
  payroll!: Table<PayrollRecord, string>;
  feedback!: Table<ClientFeedback, string>;
  notifications!: Table<AppNotification, string>;
  activityLogs!: Table<ActivityLog, string>;
  settings!: Table<AppSettings, string>;

  constructor() {
    super('LeoStudioCRM_DB');
    this.version(1).stores({
      studioProfile: 'id',
      branches: 'id, code, active',
      counters: 'key',
      leads: 'id, refNo, branchId, status, pipelineStage, clientName, followUpDate',
      clients: 'id, refNo, branchId, name, clientType, archived',
      consultations: 'id, refNo, clientId, branchId, consultationDate, status',
      packages: 'id, code, category, active',
      quotations: 'id, refNo, clientId, branchId, status',
      bookings: 'id, refNo, clientId, branchId, status, shootStartDate, projectId',
      projects: 'id, refNo, clientId, branchId, category, status, deliveryDeadline',
      shootSessions: 'id, refNo, projectId, branchId, date, photographerName, status',
      shotLists: 'id, projectId, status, orderIndex',
      teamMembers: 'id, refNo, branchId, role, availability',
      studioSpaces: 'id, code, branchId, status',
      equipment: 'id, assetId, branchId, category, status',
      equipmentReservations: 'id, projectId, equipmentId, startDate, endDate, status',
      maintenance: 'id, equipmentId, status, scheduledDate',
      mediaAssets: 'id, assetId, projectId, collectionId, editingStage, category, favorite, archived',
      mediaBlobs: 'id',
      mediaCollections: 'id, refNo, projectId, category',
      mediaVersions: 'id, mediaAssetId, status',
      editingTasks: 'id, projectId, assignedEditor, status, dueDate',
      videoDeliverables: 'id, projectId, status, dueDate',
      galleries: 'id, refNo, clientId, projectId, branchId, status, selectionStatus',
      galleryComments: 'id, galleryId, mediaId, resolved',
      albums: 'id, refNo, clientId, projectId, galleryId, status, proofStatus',
      printOrders: 'id, refNo, projectId, albumOrderId, status',
      deliverables: 'id, projectId, status, dueDate',
      vendors: 'id, refNo, category, status',
      vendorWorkOrders: 'id, refNo, vendorId, projectId, status',
      invoices: 'id, refNo, clientId, projectId, branchId, status, dueDate',
      payments: 'id, refNo, clientId, bookingId, projectId, invoiceId, paymentDate',
      expenses: 'id, refNo, projectId, branchId, category, date, status',
      refunds: 'id, refNo, bookingId, status',
      employees: 'id, refNo, branchId, department, active',
      attendance: 'id, employeeId, date, status',
      leaveRequests: 'id, employeeId, status',
      payroll: 'id, employeeId, month, status',
      feedback: 'id, clientId, projectId, resolved, rating',
      notifications: 'id, category, read, createdAt',
      activityLogs: 'id, module, branchId, timestamp',
      settings: 'id',
    });
  }
}

export const db = new LeoStudioDB();

export const SCHEMA_VERSION = 1;

const NO_YEAR_KEYS = new Set(['lead', 'client', 'equipment', 'vendor', 'employee']);

export async function nextRefNumber(key: string): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = REFERENCE_PREFIXES[key] || key.toUpperCase().slice(0, 4);
  const includeYear = !NO_YEAR_KEYS.has(key);
  const padLength = includeYear ? 5 : 6;

  return db.transaction('rw', db.counters, async () => {
    const existing = await db.counters.get(key);
    if (!existing) {
      await db.counters.put({ key, prefix, year, current: 1, padLength });
      return formatRefNumber(prefix, year, 1, padLength, includeYear);
    }
    const nextSeq = existing.current + 1;
    await db.counters.put({ ...existing, current: nextSeq, year });
    return formatRefNumber(existing.prefix || prefix, year, nextSeq, existing.padLength || padLength, includeYear);
  });
}

export async function logActivity(entry: Omit<ActivityLog, 'id' | 'timestamp'>): Promise<void> {
  try {
    await db.activityLogs.add({
      id: uid('act'),
      timestamp: new Date().toISOString(),
      ...entry,
    });
  } catch {
    // Non-blocking audit log write
  }
}

export async function exportFullBackupJSON(): Promise<Record<string, unknown>> {
  const tables: Record<string, unknown[]> = {
    studioProfile: await db.studioProfile.toArray(),
    branches: await db.branches.toArray(),
    counters: await db.counters.toArray(),
    leads: await db.leads.toArray(),
    clients: await db.clients.toArray(),
    consultations: await db.consultations.toArray(),
    packages: await db.packages.toArray(),
    quotations: await db.quotations.toArray(),
    bookings: await db.bookings.toArray(),
    projects: await db.projects.toArray(),
    shootSessions: await db.shootSessions.toArray(),
    shotLists: await db.shotLists.toArray(),
    teamMembers: await db.teamMembers.toArray(),
    studioSpaces: await db.studioSpaces.toArray(),
    equipment: await db.equipment.toArray(),
    equipmentReservations: await db.equipmentReservations.toArray(),
    maintenance: await db.maintenance.toArray(),
    mediaAssets: await db.mediaAssets.toArray(),
    mediaCollections: await db.mediaCollections.toArray(),
    mediaVersions: await db.mediaVersions.toArray(),
    editingTasks: await db.editingTasks.toArray(),
    videoDeliverables: await db.videoDeliverables.toArray(),
    galleries: await db.galleries.toArray(),
    galleryComments: await db.galleryComments.toArray(),
    albums: await db.albums.toArray(),
    printOrders: await db.printOrders.toArray(),
    deliverables: await db.deliverables.toArray(),
    vendors: await db.vendors.toArray(),
    vendorWorkOrders: await db.vendorWorkOrders.toArray(),
    invoices: await db.invoices.toArray(),
    payments: await db.payments.toArray(),
    expenses: await db.expenses.toArray(),
    refunds: await db.refunds.toArray(),
    employees: await db.employees.toArray(),
    attendance: await db.attendance.toArray(),
    leaveRequests: await db.leaveRequests.toArray(),
    payroll: await db.payroll.toArray(),
    feedback: await db.feedback.toArray(),
    notifications: await db.notifications.toArray(),
    activityLogs: await db.activityLogs.toArray(),
    settings: await db.settings.toArray(),
  };

  return {
    appName: 'LEO Photography Booking & Client Gallery Management System',
    appVersion: '1.0.0',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    note: 'Metadata backup only. Local user-uploaded Blob originals require ZIP export.',
    tables,
  };
}

export async function restoreFullBackupJSON(payload: { tables: Record<string, any[]> }): Promise<number> {
  const tableNames = Object.keys(payload.tables).filter((k) => k in db && k !== 'mediaBlobs');
  let totalRestored = 0;

  await db.transaction('rw', db.tables.filter((t) => t.name !== 'mediaBlobs'), async () => {
    for (const name of tableNames) {
      const table = (db as any)[name] as Table<any, string> | undefined;
      const rows = payload.tables[name];
      if (table && Array.isArray(rows)) {
        await table.clear();
        if (rows.length > 0) {
          await table.bulkPut(rows);
          totalRestored += rows.length;
        }
      }
    }
  });

  return totalRestored;
}
