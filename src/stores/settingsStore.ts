import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface Settings {
  geminiApiKey: string;
  autoBackup: boolean;
  theme: 'light' | 'dark' | 'system';
}

interface SettingsState {
  settings: Settings;
  setGeminiApiKey: (key: string) => void;
  setAutoBackup: (enabled: boolean) => void;
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
  hasGeminiKey: () => boolean;
  clearAllSettings: () => void;
}

const defaultSettings: Settings = {
  geminiApiKey: '',
  autoBackup: true,
  theme: 'dark',
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      settings: defaultSettings,

      setGeminiApiKey: (key: string) => {
        set((state) => ({
          settings: { ...state.settings, geminiApiKey: key },
        }));
      },

      setAutoBackup: (enabled: boolean) => {
        set((state) => ({
          settings: { ...state.settings, autoBackup: enabled },
        }));
      },

      setTheme: (theme: 'light' | 'dark' | 'system') => {
        set((state) => ({
          settings: { ...state.settings, theme },
        }));
      },

      hasGeminiKey: () => {
        return get().settings.geminiApiKey.length > 0;
      },

      clearAllSettings: () => {
        set({ settings: defaultSettings });
      },
    }),
    {
      name: 'swayai-settings',
    }
  )
);
