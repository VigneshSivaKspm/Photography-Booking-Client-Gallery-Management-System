import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Menu,
  X,
  Search,
  Plus,
  Bell,
  Sun,
  Moon,
  ChevronRight,
  Building2,
  UserCircle2,
  CheckSquare,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { db } from '@/database/db';
import { useUIStore } from '@/store/useUIStore';
import { BRANDING, ROLES, type UserRole } from '@/domain/constants';
import { cn, formatDate } from '@/lib/utils';
import { BrandLogo, DemoEnvironmentNotice, PoweredByLegendaryOne } from '@/components/branding/Branding';
import { NAV_GROUPS, ALL_NAV_ITEMS } from './navConfig';
import { Button } from '@/components/ui/primitives';

export function GlobalSearchModal() {
  const { searchOpen, setSearchOpen } = useUIStore();
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const clients = useLiveQuery(() => db.clients.toArray(), [], []) ?? [];
  const bookings = useLiveQuery(() => db.bookings.toArray(), [], []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), [], []) ?? [];
  const galleries = useLiveQuery(() => db.galleries.toArray(), [], []) ?? [];
  const equipment = useLiveQuery(() => db.equipment.toArray(), [], []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), [], []) ?? [];
  const packages = useLiveQuery(() => db.packages.toArray(), [], []) ?? [];
  const media = useLiveQuery(() => db.mediaAssets.limit(60).toArray(), [], []) ?? [];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(!searchOpen);
      } else if (e.key === 'Escape' && searchOpen) {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen, setSearchOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return [
        { group: 'Quick Navigation', items: ALL_NAV_ITEMS.slice(0, 6).map((i) => ({ id: i.path, title: i.label, sub: i.path, route: i.path })) },
      ];
    }
    const groups: Array<{ group: string; items: Array<{ id: string; title: string; sub: string; route: string }> }> = [];
    const match = (s: string) => s.toLowerCase().includes(q);

    const cltHits = clients.filter((c) => match(c.name) || match(c.refNo) || match(c.city)).slice(0, 5);
    if (cltHits.length) groups.push({ group: 'Clients', items: cltHits.map((c) => ({ id: c.id, title: c.name, sub: `${c.refNo} · ${c.city}`, route: '/clients' })) });

    const prjHits = projects.filter((p) => match(p.title) || match(p.refNo) || match(p.clientName) || match(p.category)).slice(0, 5);
    if (prjHits.length) groups.push({ group: 'Photography Projects', items: prjHits.map((p) => ({ id: p.id, title: p.title, sub: `${p.refNo} · ${p.status}`, route: `/projects/${p.id}` })) });

    const bkHits = bookings.filter((b) => match(b.refNo) || match(b.clientName) || match(b.packageName)).slice(0, 5);
    if (bkHits.length) groups.push({ group: 'Bookings', items: bkHits.map((b) => ({ id: b.id, title: `${b.refNo} — ${b.clientName}`, sub: `${b.packageName} · ${b.status}`, route: '/bookings' })) });

    const galHits = galleries.filter((g) => match(g.name) || match(g.refNo) || match(g.clientName)).slice(0, 5);
    if (galHits.length) groups.push({ group: 'Client Galleries', items: galHits.map((g) => ({ id: g.id, title: g.name, sub: `${g.refNo} · ${g.status}`, route: `/client-preview?id=${g.id}` })) });

    const eqHits = equipment.filter((e) => match(e.name) || match(e.assetId) || match(e.category)).slice(0, 5);
    if (eqHits.length) groups.push({ group: 'Equipment', items: eqHits.map((e) => ({ id: e.id, title: e.name, sub: `${e.assetId} · ${e.status}`, route: '/equipment' })) });

    const invHits = invoices.filter((i) => match(i.refNo) || match(i.clientName)).slice(0, 5);
    if (invHits.length) groups.push({ group: 'Invoices', items: invHits.map((i) => ({ id: i.id, title: `${i.refNo} — ${i.clientName}`, sub: i.status, route: '/invoices' })) });

    const pkgHits = packages.filter((p) => match(p.name) || match(p.category)).slice(0, 4);
    if (pkgHits.length) groups.push({ group: 'Packages', items: pkgHits.map((p) => ({ id: p.id, title: p.name, sub: p.category, route: '/packages' })) });

    const medHits = media.filter((m) => match(m.filename) || m.tags.some((t) => match(t))).slice(0, 4);
    if (medHits.length) groups.push({ group: 'Media Library', items: medHits.map((m) => ({ id: m.id, title: m.filename, sub: m.projectTitle, route: '/media-library' })) });

    const navHits = ALL_NAV_ITEMS.filter((n) => match(n.label)).slice(0, 4);
    if (navHits.length) groups.push({ group: 'Pages', items: navHits.map((n) => ({ id: n.path, title: n.label, sub: n.path, route: n.path })) });

    return groups;
  }, [query, clients, projects, bookings, galleries, equipment, invoices, packages, media]);

  if (!searchOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-16 sm:pt-24">
      <div className="fixed inset-0 bg-black/55 backdrop-blur-[2px]" onClick={() => setSearchOpen(false)} />
      <div className="relative z-10 w-full max-w-xl overflow-hidden rounded-[14px] border border-line bg-surface shadow-2xl">
        <div className="flex items-center gap-3 border-b border-line px-4 py-3">
          <Search className="h-4 w-4 text-ink-muted" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search clients, bookings, projects, galleries, equipment, invoices..."
            className="w-full bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
          />
          <kbd className="rounded border border-line bg-surface-2 px-1.5 py-0.5 text-[10px] text-ink-muted">ESC</kbd>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="py-10 text-center text-sm text-ink-muted">No matching records found for “{query}”.</div>
          ) : (
            results.map((grp) => (
              <div key={grp.group} className="mb-2">
                <div className="px-3 py-1.5 text-[10px] font-semibold tracking-wider text-ink-muted uppercase">{grp.group}</div>
                {grp.items.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      navigate(item.route);
                      setSearchOpen(false);
                      setQuery('');
                    }}
                    className="flex w-full cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-left hover:bg-surface-2"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-ink">{item.title}</div>
                      <div className="truncate text-xs text-ink-muted">{item.sub}</div>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0 text-ink-muted" />
                  </button>
                ))}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

const QUICK_CREATE_LINKS = [
  { label: 'New Client Enquiry', path: '/leads' },
  { label: 'Create Booking', path: '/bookings/new' },
  { label: 'Add Photography Package', path: '/packages' },
  { label: 'Create Project', path: '/projects' },
  { label: 'Schedule Shoot', path: '/calendar' },
  { label: 'Upload Demo Media', path: '/media-library' },
  { label: 'Create Gallery', path: '/gallery-builder' },
  { label: 'Add Album Order', path: '/albums' },
  { label: 'Register Equipment', path: '/equipment' },
  { label: 'Record Payment', path: '/payments' },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const {
    theme,
    toggleTheme,
    sidebarCollapsed,
    toggleSidebar,
    mobileNavOpen,
    setMobileNavOpen,
    activeBranchId,
    setActiveBranchId,
    activeRole,
    setActiveRole,
    setSearchOpen,
  } = useUIStore();

  const [quickMenuOpen, setQuickMenuOpen] = useState(false);
  const branches = useLiveQuery(() => db.branches.toArray(), [], []) ?? [];
  const unreadCount = useLiveQuery(() => db.notifications.filter((n) => !n.read).count(), [], 0) ?? 0;

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    setMobileNavOpen(false);
    setQuickMenuOpen(false);
  }, [location.pathname, setMobileNavOpen]);

  const activeNav = ALL_NAV_ITEMS.find((i) => location.pathname === i.path || (i.path !== '/dashboard' && location.pathname.startsWith(i.path + '/')));

  const SidebarContent = ({ mobile = false }: { mobile?: boolean }) => (
    <div className="flex h-full flex-col bg-sidebar text-[#E8E4DF]">
      <div className={cn('flex h-16 shrink-0 items-center border-b border-white/10 px-3', sidebarCollapsed && !mobile ? 'justify-center' : 'justify-between')}>
        <Link to="/dashboard" className="flex min-w-0 items-center gap-2.5">
          <BrandLogo size={34} showBackground />
          {(!sidebarCollapsed || mobile) && (
            <div className="min-w-0">
              <div className="truncate font-heading text-sm font-bold tracking-tight text-white">LEO Studio CRM</div>
              <div className="truncate text-[10px] tracking-wider text-bronze uppercase">Photography Suite</div>
            </div>
          )}
        </Link>
        {mobile && (
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-3">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="mb-4">
            {(!sidebarCollapsed || mobile) && (
              <div className="mb-1 px-2.5 text-[10px] font-semibold tracking-[0.08em] text-white/40 uppercase">{group.title}</div>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = location.pathname === item.path;
                return (
                  <Link
                    key={item.path}
                    to={item.path}
                    title={sidebarCollapsed && !mobile ? item.label : undefined}
                    className={cn(
                      'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors',
                      sidebarCollapsed && !mobile && 'justify-center px-0',
                      isActive ? 'bg-sidebar-active text-white shadow-sm' : 'text-white/70 hover:bg-white/6 hover:text-white'
                    )}
                  >
                    <Icon className={cn('h-4 w-4 shrink-0', isActive ? 'text-bronze' : 'text-white/55')} />
                    {(!sidebarCollapsed || mobile) && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-white/10 p-3">
        {!sidebarCollapsed || mobile ? (
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <BrandLogo size={18} />
              <span className="truncate text-[10px] text-white/55">{BRANDING.companyTagline}</span>
            </div>
            <PoweredByLegendaryOne className="text-white/55" />
          </div>
        ) : (
          <div className="flex justify-center">
            <a href={BRANDING.companyUrl} target="_blank" rel="noopener noreferrer" title="Powered by Legendary One">
              <BrandLogo size={22} />
            </a>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-app-bg text-ink">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'no-print sticky top-0 hidden h-screen shrink-0 transition-all duration-200 lg:block',
          sidebarCollapsed ? 'w-[72px]' : 'w-[248px]'
        )}
      >
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/55" onClick={() => setMobileNavOpen(false)} />
          <div className="relative z-10 h-full w-[264px] max-w-[82vw] shadow-2xl">
            <SidebarContent mobile />
          </div>
        </div>
      )}

      {/* Main area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <DemoEnvironmentNotice />

        {/* Header */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-line bg-surface/95 px-3 backdrop-blur sm:px-5">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-ink-2 hover:bg-surface-2 lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={toggleSidebar}
              className="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-ink-2 hover:bg-surface-2 lg:flex"
              aria-label="Toggle sidebar width"
            >
              {sidebarCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
            </button>
            <div className="hidden items-center gap-1.5 text-sm md:flex">
              <span className="text-ink-muted">LEO Studio</span>
              <ChevronRight className="h-3.5 w-3.5 text-ink-muted" />
              <span className="truncate font-semibold text-ink">{activeNav?.label || 'Dashboard'}</span>
            </div>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-9 items-center gap-2 rounded-lg border border-line bg-surface-2/60 px-2.5 text-xs text-ink-muted transition-colors hover:border-accent/40 sm:w-56 md:w-64"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden truncate sm:inline">Search studio records...</span>
              <kbd className="ml-auto hidden rounded border border-line bg-surface px-1 py-0.5 text-[10px] sm:inline">⌘K</kbd>
            </button>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Branch Selector */}
            <div className="hidden items-center gap-1 rounded-lg border border-line bg-surface px-2 xl:flex">
              <Building2 className="h-3.5 w-3.5 text-ink-muted" />
              <select
                aria-label="Select branch"
                value={activeBranchId}
                onChange={(e) => setActiveBranchId(e.target.value)}
                className="h-8 bg-transparent text-xs font-medium text-ink focus:outline-none"
              >
                <option value="ALL">All Branches</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.city} ({b.code})
                  </option>
                ))}
              </select>
            </div>

            {/* Role Switcher */}
            <div className="hidden items-center gap-1 rounded-lg border border-line bg-surface px-2 md:flex">
              <UserCircle2 className="h-3.5 w-3.5 text-bronze" />
              <select
                aria-label="Switch demonstration role"
                value={activeRole}
                onChange={(e) => setActiveRole(e.target.value as UserRole)}
                className="h-8 max-w-[150px] bg-transparent text-xs font-medium text-ink focus:outline-none"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            {/* Date */}
            <span className="hidden text-xs font-medium text-ink-muted xl:inline">{formatDate(new Date().toISOString())}</span>

            {/* Quick Create */}
            <div className="relative">
              <Button size="sm" onClick={() => setQuickMenuOpen((v) => !v)} className="px-2.5 sm:px-3">
                <Plus className="h-4 w-4" />
                <span className="hidden sm:inline">Quick Add</span>
              </Button>
              {quickMenuOpen && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setQuickMenuOpen(false)} />
                  <div className="absolute right-0 z-40 mt-2 w-56 rounded-xl border border-line bg-surface p-1.5 shadow-xl">
                    <div className="px-2.5 py-1 text-[10px] font-semibold tracking-wider text-ink-muted uppercase">Quick Create</div>
                    {QUICK_CREATE_LINKS.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => {
                          navigate(item.path);
                          setQuickMenuOpen(false);
                        }}
                        className="flex w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-ink hover:bg-surface-2"
                      >
                        {item.label}
                        <ChevronRight className="h-3.5 w-3.5 text-ink-muted" />
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            <Link
              to="/tasks"
              aria-label="My Tasks"
              className="hidden h-9 w-9 items-center justify-center rounded-lg text-ink-2 hover:bg-surface-2 sm:flex"
            >
              <CheckSquare className="h-4 w-4" />
            </Link>

            <Link
              to="/notifications"
              aria-label="Notifications"
              className="relative flex h-9 w-9 items-center justify-center rounded-lg text-ink-2 hover:bg-surface-2"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-danger px-1 text-[9px] font-bold text-white">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-ink-2 hover:bg-surface-2"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
          </div>
        </header>

        {/* Active Client Role Banner */}
        {activeRole === 'Demonstration Client' && (
          <div className="flex items-center justify-between gap-2 border-b border-bronze/30 bg-bronze/10 px-4 py-2 text-xs text-ink">
            <span>
              <strong>Simulated Client Mode:</strong> Viewing with restricted Demonstration Client permissions (not production-grade authentication).
            </span>
            <Button size="sm" variant="outline" onClick={() => setActiveRole('Super Administrator')}>
              Return to Admin
            </Button>
          </div>
        )}

        {/* Content */}
        <main className="min-w-0 flex-1 p-3.5 sm:p-5 lg:p-6">{children}</main>
      </div>

      <GlobalSearchModal />
    </div>
  );
}
