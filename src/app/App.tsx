import React, { useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from 'sonner';
import { seedDatabaseIfEmpty } from '@/database/seed/seedData';
import { BRANDING } from '@/domain/constants';
import { BrandLogo, PoweredByLegendaryOne } from '@/components/branding/Branding';
import { AppShell } from '@/components/layout/AppShell';
import { ErrorBoundaryState } from '@/components/ui/primitives';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { ShootCalendarPage } from '@/features/calendar/ShootCalendarPage';
import { LeadsPage } from '@/features/leads/LeadsPage';
import { SalesPipelinePage } from '@/features/pipeline/SalesPipelinePage';
import { ClientsPage } from '@/features/clients/ClientsPage';
import { ConsultationsPage } from '@/features/consultations/ConsultationsPage';
import { PackagesPage } from '@/features/packages/PackagesPage';
import { QuotationsPage } from '@/features/quotations/QuotationsPage';
import { BookingsPage } from '@/features/bookings/BookingsPage';
import { ProjectsPage, ProjectDetailPage } from '@/features/projects/ProjectsPage';
import { ShotListsPage } from '@/features/shot-lists/ShotListsPage';
import { TeamPage, StudioSpacesPage } from '@/features/team/TeamAndSpacesPage';
import { EquipmentPage, EquipmentReservationsPage, MaintenancePage } from '@/features/equipment/EquipmentPages';
import { MediaLibraryPage } from '@/features/media-library/MediaLibraryPage';
import { EditingWorkflowPage, VideoTrackerPage } from '@/features/editing/EditingAndVideoPages';
import { GalleriesPage } from '@/features/galleries/GalleriesPage';
import { GalleryBuilderPage } from '@/features/gallery-builder/GalleryBuilderPage';
import { ClientPreviewPage } from '@/features/client-preview/ClientPreviewPage';
import { AlbumsPage } from '@/features/albums/AlbumsPage';
import { AlbumDesignerPage } from '@/features/album-designer/AlbumDesignerPage';
import { InvoicesPage, PaymentsPage, ExpensesPage, RefundsPage, ProfitabilityPage } from '@/features/finance/FinancePages';
import { VendorsPage, VendorOrdersPage, EmployeesPage, AttendancePage, LeavePage, PayrollPage, FeedbackPage } from '@/features/operations/VendorsAndHRPages';
import { ReportsPage, NotificationsPage, ActivityPage, SettingsPage, HelpPage, AboutPage } from '@/features/system/SystemAndReportsPages';

class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, { error: Error | null }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return <ErrorBoundaryState message={this.state.error.message} onRetry={() => window.location.reload()} />;
    }
    return this.props.children;
  }
}

export function App() {
  const [ready, setReady] = useState(false);
  const [bootError, setBootError] = useState<string | null>(null);

  useEffect(() => {
    seedDatabaseIfEmpty(false)
      .then(() => setReady(true))
      .catch((err) => setBootError(err?.message || 'Failed to initialize IndexedDB database.'));
  }, []);

  if (bootError) {
    return <ErrorBoundaryState message={bootError} onRetry={() => window.location.reload()} />;
  }

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-sidebar text-white">
        <BrandLogo size={64} showBackground className="mb-4" />
        <h1 className="font-editorial text-2xl font-bold tracking-tight">{BRANDING.shortName}</h1>
        <p className="mt-1 text-xs tracking-widest text-bronze uppercase">{BRANDING.productTagline}</p>
        <div className="mt-6 h-1 w-44 overflow-hidden rounded-full bg-white/10">
          <div className="h-full w-2/3 animate-pulse rounded-full bg-bronze" />
        </div>
        <p className="mt-3 text-[11px] text-white/50">Initializing local studio database...</p>
        <div className="mt-8">
          <PoweredByLegendaryOne className="text-white/45" compact />
        </div>
      </div>
    );
  }

  return (
    <AppErrorBoundary>
      <BrowserRouter>
        <Toaster position="top-right" richColors closeButton />
        <AppShell>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/studio-operations" element={<DashboardPage />} />
            <Route path="/calendar" element={<ShootCalendarPage />} />
            <Route path="/tasks" element={<ShotListsPage />} />

            {/* CRM */}
            <Route path="/leads" element={<LeadsPage mode="all" />} />
            <Route path="/enquiries" element={<LeadsPage mode="enquiries" />} />
            <Route path="/follow-ups" element={<LeadsPage mode="followups" />} />
            <Route path="/pipeline" element={<SalesPipelinePage />} />
            <Route path="/clients" element={<ClientsPage />} />
            <Route path="/consultations" element={<ConsultationsPage />} />
            <Route path="/quotations" element={<QuotationsPage />} />

            {/* Bookings */}
            <Route path="/bookings" element={<BookingsPage />} />
            <Route path="/bookings/new" element={<BookingsPage openNewInitially title="New Photography Booking" />} />
            <Route path="/upcoming-shoots" element={<ShootCalendarPage />} />
            <Route path="/packages" element={<PackagesPage />} />
            <Route path="/locations" element={<StudioSpacesPage />} />
            <Route path="/booking-confirmations" element={<BookingsPage title="Booking Confirmations" />} />

            {/* Projects & Media */}
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/projects/:projectId" element={<ProjectDetailPage />} />
            <Route path="/shot-lists" element={<ShotListsPage />} />
            <Route path="/assignments" element={<TeamPage />} />
            <Route path="/media-library" element={<MediaLibraryPage />} />
            <Route path="/editing" element={<EditingWorkflowPage mode="all" />} />
            <Route path="/retouching" element={<EditingWorkflowPage mode="retouching" />} />
            <Route path="/video-tracker" element={<VideoTrackerPage />} />

            {/* Galleries */}
            <Route path="/galleries" element={<GalleriesPage mode="all" />} />
            <Route path="/gallery-builder" element={<GalleryBuilderPage />} />
            <Route path="/client-preview" element={<ClientPreviewPage />} />
            <Route path="/photo-selection" element={<GalleriesPage mode="selection" />} />
            <Route path="/gallery-feedback" element={<GalleriesPage mode="feedback" />} />
            <Route path="/gallery-downloads" element={<GalleriesPage mode="downloads" />} />

            {/* Albums & Deliverables */}
            <Route path="/albums" element={<AlbumsPage mode="orders" />} />
            <Route path="/album-designer" element={<AlbumDesignerPage />} />
            <Route path="/album-proofs" element={<AlbumsPage mode="proofs" />} />
            <Route path="/approvals" element={<AlbumsPage mode="approvals" />} />
            <Route path="/print-orders" element={<AlbumsPage mode="prints" />} />
            <Route path="/deliverables" element={<AlbumsPage mode="deliverables" />} />

            {/* Resources */}
            <Route path="/team" element={<TeamPage />} />
            <Route path="/studio-spaces" element={<StudioSpacesPage />} />
            <Route path="/equipment" element={<EquipmentPage />} />
            <Route path="/equipment-reservations" element={<EquipmentReservationsPage />} />
            <Route path="/maintenance" element={<MaintenancePage />} />

            {/* Vendors */}
            <Route path="/vendors" element={<VendorsPage />} />
            <Route path="/vendor-orders" element={<VendorOrdersPage />} />

            {/* Finance */}
            <Route path="/invoices" element={<InvoicesPage />} />
            <Route path="/payments" element={<PaymentsPage />} />
            <Route path="/advances" element={<PaymentsPage title="Booking Advances" />} />
            <Route path="/milestones" element={<PaymentsPage title="Payment Milestones" />} />
            <Route path="/outstanding" element={<InvoicesPage onlyOutstanding />} />
            <Route path="/expenses" element={<ExpensesPage />} />
            <Route path="/refunds" element={<RefundsPage />} />
            <Route path="/profitability" element={<ProfitabilityPage />} />

            {/* HR */}
            <Route path="/employees" element={<EmployeesPage />} />
            <Route path="/attendance" element={<AttendancePage />} />
            <Route path="/leave" element={<LeavePage />} />
            <Route path="/payroll" element={<PayrollPage />} />
            <Route path="/feedback" element={<FeedbackPage />} />

            {/* Insights & System */}
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/activity" element={<ActivityPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/help" element={<HelpPage />} />
            <Route path="/about" element={<AboutPage />} />

            {/* 404 */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </AppShell>
      </BrowserRouter>
    </AppErrorBoundary>
  );
}

export default App;
