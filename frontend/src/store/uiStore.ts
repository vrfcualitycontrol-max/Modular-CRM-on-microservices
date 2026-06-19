import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface UiState {
  isDarkMode: boolean;
  isSidebarOpen: boolean;
  isSidebarCollapsed: boolean;

  toggleDarkMode: () => void;
  setDarkMode: (value: boolean) => void;
  toggleSidebar: () => void;
  setSidebarOpen: (value: boolean) => void;
  toggleSidebarCollapsed: () => void;
}

export const useUiStore = create<UiState>()(
  persist(
    (set, get) => ({
      isDarkMode: false,
      isSidebarOpen: false,
      isSidebarCollapsed: false,

      toggleDarkMode: () => {
        const newVal = !get().isDarkMode;
        set({ isDarkMode: newVal });
        applyDarkMode(newVal);
      },

      setDarkMode: (value: boolean) => {
        set({ isDarkMode: value });
        applyDarkMode(value);
      },

      toggleSidebar: () => set((s) => ({ isSidebarOpen: !s.isSidebarOpen })),

      setSidebarOpen: (value: boolean) => set({ isSidebarOpen: value }),

      toggleSidebarCollapsed: () =>
        set((s) => ({ isSidebarCollapsed: !s.isSidebarCollapsed })),
    }),
    {
      name: 'crm-ui',
      partialize: (state) => ({
        isDarkMode: state.isDarkMode,
        isSidebarCollapsed: state.isSidebarCollapsed,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          applyDarkMode(state.isDarkMode);
        }
      },
    },
  ),
);

function applyDarkMode(isDark: boolean) {
  if (isDark) {
    document.documentElement.classList.add('dark');
  } else {
    document.documentElement.classList.remove('dark');
  }
}
