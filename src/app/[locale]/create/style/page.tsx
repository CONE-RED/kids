"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useCreationStore } from "@/lib/store/creation-store";
import { useSettingsStore } from "@/lib/store/settings-store";
import { ART_STYLES } from "@/lib/constants/styles";

export default function StyleSelectionPage(): React.ReactElement {
  const t = useTranslations("create.style");
  const tStyles = useTranslations("styles");
  const tCommon = useTranslations("common");
  const router = useRouter();
  const locale = useLocale();

  const { artStyle, customArtStyle, isCustomArtStyle, childAge, setArtStyle } = useCreationStore();
  const { apiKey } = useSettingsStore();
  const [isGenerating, setIsGenerating] = useState(false);

  const handleSurpriseMe = async (): Promise<void> => {
    if (!apiKey) return;

    setIsGenerating(true);
    try {
      const response = await fetch("/api/suggest-random", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey, childAge, locale }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data.artStyle) {
          setArtStyle(data.artStyle.id, {
            id: data.artStyle.id,
            name: data.artStyle.name,
            description: data.artStyle.description,
            promptDescription: data.artStyle.promptDescription,
          });
        }
      }
    } catch (error) {
      console.error("Failed to generate suggestion:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleContinue = (): void => {
    if (artStyle) {
      router.push("/create/topic");
    }
  };

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2 bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
            {t("title")}
          </h1>
          <p className="text-gray-600">{t("subtitle")}</p>
        </div>

        {/* Surprise Me Button */}
        <div className="flex justify-center mb-6">
          <button
            onClick={handleSurpriseMe}
            disabled={isGenerating || !apiKey}
            className="group relative px-6 py-3 bg-gradient-to-r from-amber-400 via-orange-500 to-pink-500 text-white font-bold rounded-full shadow-lg hover:shadow-xl transition-all hover:scale-105 disabled:opacity-50 disabled:hover:scale-100"
          >
            {isGenerating ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                {t("generating")}
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <span className="text-xl">🎲</span>
                {t("surpriseMe")}
                <span className="text-xl">✨</span>
              </span>
            )}
          </button>
        </div>

        {/* Custom Style Card (if generated) */}
        {isCustomArtStyle && customArtStyle && (
          <div className="mb-6 p-4 bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl border-2 border-amber-400 shadow-lg">
            <div className="flex items-start gap-4">
              <div className="text-4xl">🎨</div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 bg-amber-400 text-white text-xs font-bold rounded-full">
                    AI GENERATED
                  </span>
                </div>
                <h3 className="font-bold text-lg text-gray-800">{customArtStyle.name}</h3>
                <p className="text-sm text-gray-600">{customArtStyle.description}</p>
              </div>
              <div className="w-8 h-8 bg-amber-500 rounded-full flex items-center justify-center">
                <span className="text-white text-lg">✓</span>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {ART_STYLES.map((style) => (
            <button
              key={style.id}
              onClick={() => setArtStyle(style.id)}
              className={`relative p-4 rounded-2xl border-2 transition-all ${
                artStyle === style.id && !isCustomArtStyle
                  ? "border-purple-500 bg-purple-50 shadow-lg"
                  : "border-gray-200 bg-white hover:border-purple-300"
              }`}
            >
              <div className="aspect-square bg-gradient-to-br from-purple-100 to-pink-100 rounded-xl mb-3 flex items-center justify-center text-4xl">
                {getStyleEmoji(style.id)}
              </div>
              <h3 className="font-semibold text-sm text-gray-800">
                {tStyles(`${style.id}.name`)}
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                {tStyles(`${style.id}.description`)}
              </p>
              {artStyle === style.id && !isCustomArtStyle && (
                <div className="absolute top-2 right-2 w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center">
                  <span className="text-white text-sm">✓</span>
                </div>
              )}
            </button>
          ))}
        </div>

        <div className="flex gap-4 justify-center">
          <button
            onClick={() => router.push("/create")}
            className="px-6 py-3 border border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition-all"
          >
            ← {tCommon("back")}
          </button>
          <button
            onClick={handleContinue}
            disabled={!artStyle}
            className="px-8 py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg transition-all"
          >
            {tCommon("continue")} →
          </button>
        </div>
      </div>
    </div>
  );
}

function getStyleEmoji(styleId: string): string {
  const emojis: Record<string, string> = {
    cartoon: "🎨",
    clay: "🎭",
    watercolor: "🌊",
    disney: "🏰",
    pixel: "👾",
    comic: "💥",
    ghibli: "🌸",
    minimal: "◻️",
  };
  return emojis[styleId] ?? "🎨";
}
