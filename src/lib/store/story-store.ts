"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface StoryHistoryState {
    storyIds: string[];
    addStoryId: (id: string) => void;
    clearHistory: () => void;
}

export const useStoryStore = create<StoryHistoryState>()(
    persist(
        (set) => ({
            storyIds: [],

            addStoryId: (id) =>
                set((state) => ({
                    storyIds: state.storyIds.includes(id)
                        ? state.storyIds
                        : [id, ...state.storyIds],
                })),

            clearHistory: () => set({ storyIds: [] }),
        }),
        {
            name: "storyforge-history",
        }
    )
);
