"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CustomArtStyle {
  id: string;
  name: string;
  description: string;
  promptDescription: string;
}

export interface CustomTopic {
  id: string;
  name: string;
  description: string;
  lesson: string;
}

export interface CreationState {
  childName: string;
  childAge: number;
  parentName: string;
  childAppearance: string;
  artStyle: string;
  customArtStyle: CustomArtStyle | null;
  isCustomArtStyle: boolean;
  topic: string;
  customTopic: string;
  customTopicData: CustomTopic | null;
  isCustomTopic: boolean;

  setChildName: (name: string) => void;
  setChildAge: (age: number) => void;
  setParentName: (name: string) => void;
  setChildAppearance: (appearance: string) => void;
  setArtStyle: (style: string, customData?: CustomArtStyle) => void;
  setTopic: (topic: string, isCustom?: boolean, customData?: CustomTopic) => void;
  setCustomTopic: (topic: string) => void;
  reset: () => void;
}

const initialState = {
  childName: "",
  childAge: 6,
  parentName: "",
  childAppearance: "",
  artStyle: "",
  customArtStyle: null,
  isCustomArtStyle: false,
  topic: "",
  customTopic: "",
  customTopicData: null,
  isCustomTopic: false,
};

export const useCreationStore = create<CreationState>()(
  persist(
    (set) => ({
      ...initialState,

      setChildName: (name) => set({ childName: name }),
      setChildAge: (age) => set({ childAge: age }),
      setParentName: (name) => set({ parentName: name }),
      setChildAppearance: (appearance) => set({ childAppearance: appearance }),
      setArtStyle: (style, customData) =>
        set({
          artStyle: style,
          customArtStyle: customData || null,
          isCustomArtStyle: !!customData,
        }),
      setTopic: (topic, isCustom = false, customData) =>
        set({
          topic,
          isCustomTopic: isCustom,
          customTopic: isCustom ? topic : "",
          customTopicData: customData || null,
        }),
      setCustomTopic: (topic) =>
        set({ customTopic: topic, topic: topic, isCustomTopic: true, customTopicData: null }),
      reset: () => set(initialState),
    }),
    {
      name: "storyforge-creation",
    }
  )
);
