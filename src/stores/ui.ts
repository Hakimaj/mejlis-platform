import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AppLocale, CalendarSystem, Density, ThemeMode } from '@/types';

interface UiState {
  theme: ThemeMode;
  density: Density;
  calendar: CalendarSystem;
  language: AppLocale;
  sidebarCollapsed: boolean;
  mobileNavOpen: boolean;
  zoneFilter: string | null;
  simulateErrors: boolean;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setDensity: (density: Density) => void;
  setCalendar: (calendar: CalendarSystem) => void;
  setLanguage: (language: AppLocale) => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setMobileNavOpen: (open: boolean) => void;
  setZoneFilter: (zoneId: string | null) => void;
  setSimulateErrors: (value: boolean) => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set) => ({
      theme: 'light',
      density: 'comfortable',
      calendar: 'ethiopian',
      language: 'am',
      sidebarCollapsed: false,
      mobileNavOpen: false,
      zoneFilter: null,
      simulateErrors: false,
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),
      setDensity: (density) => set({ density }),
      setCalendar: (calendar) => set({ calendar }),
      setLanguage: (language) => set({ language }),
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
      setZoneFilter: (zoneFilter) => set({ zoneFilter }),
      setSimulateErrors: (simulateErrors) => set({ simulateErrors }),
    }),
    { name: 'majlis-ui' },
  ),
);
