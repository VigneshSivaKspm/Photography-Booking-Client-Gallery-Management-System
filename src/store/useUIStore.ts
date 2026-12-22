import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { UserRole } from '@/domain/constants';
import { ROLE_PERMISSIONS, type PermissionAction } from '@/domain/constants';

interface UIState {
  theme: 'light' | 'dark';
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  activeBranchId: string; // 'ALL' or branch id
  activeRole: UserRole;
  searchOpen: boolean;
  galleryDensity: 'comfortable' | 'compact';
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  setMobileNavOpen: (open: boolean) => void;
  setActiveBranchId: (branchId: string) => void;
  setActiveRole: (role: UserRole) => void;
  setSearchOpen: (open: boolean) => void;
  setGalleryDensity: (density: 'comfortable' | 'compact') => void;
  can: (action: PermissionAction) => boolean;
}

export const useUIStore = create<UIState>()(
  persist(
    (set, get) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileNavOpen: false,
      activeBranchId: 'ALL',
      activeRole: 'Super Administrator',
      searchOpen: false,
      galleryDensity: 'comfortable',
      setTheme: (theme) => {
        document.documentElement.classList.toggle('dark', theme === 'dark');
        set({ theme });
      },
      toggleTheme: () => {
        const next = get().theme === 'light' ? 'dark' : 'light';
        document.documentElement.classList.toggle('dark', next === 'dark');
        set({ theme: next });
      },
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
      setActiveBranchId: (activeBranchId) => set({ activeBranchId }),
      setActiveRole: (activeRole) => set({ activeRole }),
      setSearchOpen: (searchOpen) => set({ searchOpen }),
      setGalleryDensity: (galleryDensity) => set({ galleryDensity }),
      can: (action) => ROLE_PERMISSIONS[get().activeRole]?.includes(action) ?? false,
    }),
    {
      name: 'leo-studio-ui-prefs',
      partialize: (state) => ({
        theme: state.theme,
        sidebarCollapsed: state.sidebarCollapsed,
        activeBranchId: state.activeBranchId,
        activeRole: state.activeRole,
        galleryDensity: state.galleryDensity,
      }),
    }
  )
);
