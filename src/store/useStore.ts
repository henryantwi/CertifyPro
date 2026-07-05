import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type ThemeMode = 'light' | 'dark' | 'system';
export type FontSizeScale = 'small' | 'medium' | 'large';

interface NotificationPrefs {
  examWarnings: boolean;
  successConfetti: boolean;
}

interface AppState {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;

  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;

  fontSize: FontSizeScale;
  setFontSize: (size: FontSizeScale) => void;

  notifications: NotificationPrefs;
  setNotificationPref: <K extends keyof NotificationPrefs>(
    key: K,
    value: NotificationPrefs[K],
  ) => void;
}

const DEFAULT_NOTIFICATIONS: NotificationPrefs = {
  examWarnings: true,
  successConfetti: true,
};

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      sidebarOpen: false,
      setSidebarOpen: (open) => set({ sidebarOpen: open }),
      toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),

      themeMode: 'system',
      setThemeMode: (mode) => set({ themeMode: mode }),

      fontSize: 'medium',
      setFontSize: (size) => set({ fontSize: size }),

      notifications: DEFAULT_NOTIFICATIONS,
      setNotificationPref: (key, value) =>
        set((state) => ({
          notifications: { ...state.notifications, [key]: value },
        })),
    }),
    {
      name: 'certifypro-app-store',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        themeMode: state.themeMode,
        fontSize: state.fontSize,
        notifications: state.notifications,
      }),
    },
  ),
);
