"use client";

import { useState } from "react";
import { useTranslations, useLocale } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useSettingsStore } from "@/lib/store/settings-store";

export default function SetupPage(): React.ReactElement {
  const t = useTranslations("setup");
  const locale = useLocale();
  const router = useRouter();
  const { apiKey, isKeyValidated, setApiKey, setKeyValidated, clearApiKey } =
    useSettingsStore();

  const [inputKey, setInputKey] = useState(apiKey ?? "");
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState("");
  const [prophecy, setProphecy] = useState("");
  const [lastValidationTime, setLastValidationTime] = useState(0);

  const handleValidate = async (requestProphecy = true): Promise<void> => {
    // Prevent rapid re-validation (minimum 3 seconds between attempts)
    const now = Date.now();
    if (now - lastValidationTime < 3000) {
      setError("Please wait a few seconds before trying again.");
      return;
    }

    if (!inputKey.startsWith("AIza")) {
      setError(t("invalid"));
      return;
    }

    setIsValidating(true);
    setError("");
    setLastValidationTime(now);

    try {
      const response = await fetch("/api/validate-key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: inputKey,
          getProphecy: requestProphecy,
          locale
        }),
      });

      const data = await response.json();

      if (data.valid) {
        setApiKey(inputKey);
        setKeyValidated(true);
        if (data.prophecy) {
          setProphecy(data.prophecy);
        }
      } else {
        // Show specific error messages based on error type
        if (data.error === "quota_exceeded") {
          setError("⚠️ API quota exceeded. Please wait a few minutes or check your Google AI Studio billing settings.");
        } else if (data.error === "invalid_key") {
          setError(t("invalid"));
        } else {
          setError(data.message || t("invalid"));
        }
      }
    } catch {
      setError(t("invalid"));
    } finally {
      setIsValidating(false);
    }
  };

  const handleChangeKey = (): void => {
    clearApiKey();
    setInputKey("");
    setProphecy("");
  };

  if (isKeyValidated && apiKey) {
    return (
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-2xl mx-auto">
          {/* Oracle Card */}
          <div className="bg-gradient-to-br from-indigo-900 via-purple-900 to-fuchsia-900 rounded-3xl p-8 md:p-12 shadow-2xl relative overflow-hidden mb-8 text-white border border-white/10">
            {/* Decorative elements */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-32 -mt-32 blur-3xl"></div>
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-purple-500/10 rounded-full -ml-32 -mb-32 blur-3xl"></div>

            <div className="relative z-10 text-center">
              <div className="text-6xl mb-6 animate-pulse">✨</div>
              <h2 className="text-3xl md:text-4xl font-bold mb-6 font-serif">
                {t("oracleTitle")}
              </h2>

              <div className="bg-black/20 backdrop-blur-sm rounded-2xl p-6 md:p-8 mb-8 border border-white/5">
                <p className="text-xl md:text-2xl italic font-serif leading-relaxed">
                  {isValidating ? t("consultingOracle") : (prophecy || "Searching the stars for your destiny...")}
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <button
                  onClick={() => router.push("/create")}
                  className="px-8 py-4 bg-white text-purple-900 font-bold rounded-xl hover:bg-purple-50 transition-all shadow-lg hover:scale-105"
                >
                  {t("startCreating")} →
                </button>
                <button
                  onClick={() => handleValidate(true)}
                  disabled={isValidating}
                  className="px-8 py-4 bg-purple-500/30 text-white font-semibold rounded-xl border border-white/10 hover:bg-purple-500/40 transition-all disabled:opacity-50"
                >
                  {t("newProphecy")}
                </button>
              </div>
            </div>
          </div>

          <div className="text-center">
            <button
              onClick={handleChangeKey}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 underline text-sm"
            >
              {t("changeKey")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-12">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-3xl md:text-4xl font-bold mb-4 bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
            {t("title")}
          </h1>
          <p className="text-gray-600 dark:text-gray-400">{t("subtitle")}</p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl p-8 mb-8 border border-transparent dark:border-slate-800">
          <div className="space-y-6">
            <Step number={1} title={t("step1.title")} description={t("step1.description")}>
              <a
                href="https://aistudio.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition-colors"
              >
                Open Google AI Studio →
              </a>
            </Step>

            <Step number={2} title={t("step2.title")} description={t("step2.description")} />
            <Step number={3} title={t("step3.title")} description={t("step3.description")} />
            <Step number={4} title={t("step4.title")} description={t("step4.description")} />
            <Step number={5} title={t("step5.title")} description={t("step5.description")} />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xl p-8 border border-transparent dark:border-slate-800">
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            {t("inputLabel")}
          </label>
          <input
            type="password"
            value={inputKey}
            onChange={(e) => setInputKey(e.target.value)}
            placeholder={t("inputPlaceholder")}
            className="w-full px-4 py-3 border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-900 dark:text-white rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent mb-4"
          />

          {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

          <button
            onClick={() => handleValidate(true)}
            disabled={isValidating || !inputKey}
            className="w-full py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg transition-all"
          >
            {isValidating ? t("validating") : t("validateButton")}
          </button>

          <div className="mt-6 p-4 bg-gray-50 dark:bg-slate-800/50 rounded-xl text-sm text-gray-600 dark:text-gray-400 space-y-2">
            <p>💰 {t("costEstimate")}</p>
            <p>🎁 {t("freeInfo")}</p>
            <p>🔒 {t("safetyInfo")}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Step({
  number,
  title,
  description,
  children,
}: {
  number: number;
  title: string;
  description: string;
  children?: React.ReactNode;
}): React.ReactElement {
  return (
    <div className="flex gap-4">
      <div className="flex-shrink-0 w-8 h-8 bg-purple-100 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400 rounded-full flex items-center justify-center font-bold">
        {number}
      </div>
      <div className="flex-1">
        <h3 className="font-semibold text-gray-800 dark:text-gray-100">{title}</h3>
        <p className="text-gray-600 dark:text-gray-400 text-sm mb-2">{description}</p>
        {children}
      </div>
    </div>
  );
}
