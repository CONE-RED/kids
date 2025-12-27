"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface SettingsState {
  apiKey: string | null;
  isKeyValidated: boolean;
  theme: "light" | "dark";

  setApiKey: (key: string) => void;
  setKeyValidated: (validated: boolean) => void;
  clearApiKey: () => void;
  setTheme: (theme: "light" | "dark") => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      apiKey: null,
      isKeyValidated: false,
      theme: "light",

      setApiKey: (key) => set({ apiKey: key }),
      setKeyValidated: (validated) => set({ isKeyValidated: validated }),
      clearApiKey: () => set({ apiKey: null, isKeyValidated: false }),
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: "storyforge-settings",
    }
  )
);
