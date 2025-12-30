"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { useSettingsStore } from "@/lib/store/settings-store";

export default function SetupPage(): React.ReactElement {
  const t = useTranslations("setup");
  const router = useRouter();
  const { apiKey, isKeyValidated, setApiKey, setKeyValidated, clearApiKey } =
    useSettingsStore();

  const [inputKey, setInputKey] = useState(apiKey ?? "");
  const [isValidating, setIsValidating] = useState(false);
  const [error, setError] = useState("");
  const [prophecy, setProphecy] = useState("");
  const [isLoadingProphecy, setIsLoadingProphecy] = useState(false);

  const fetchProphecy = async (key: string): Promise<string> => {
    const response = await fetch("/api/validate-key", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiKey: key }),
    });
    const data = await response.json();
    return data.prophecy || "";
  };

  const handleValidate = async (): Promise<void> => {
    if (!inputKey.startsWith("AIza")) {
      setError(t("invalid"));
      return;
    }

    setIsValidating(true);
    setError("");

    try {
      const response = await fetch("/api/validate-key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: inputKey }),
      });

      const data = await response.json();

      if (data.valid) {
        setApiKey(inputKey);
        setKeyValidated(true);
        setProphecy(data.prophecy || "");
      } else {
        setError(t("invalid"));
      }
    } catch {
      setError(t("invalid"));
    } finally {
      setIsValidating(false);
    }
  };

  const handleNewProphecy = async (): Promise<void> => {
    if (!apiKey) return;
    setIsLoadingProphecy(true);
    try {
      const newProphecy = await fetchProphecy(apiKey);
      setProphecy(newProphecy);
    } catch {
      // Keep the old prophecy
    } finally {
      setIsLoadingProphecy(false);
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
        <div className="max-w-lg mx-auto">
          {/* Success Header */}
          <div className="text-center mb-8">
            <div className="text-6xl mb-4">⚡</div>
            <h1 className="text-2xl font-bold text-green-600 mb-2">
              {t("keyWorking")}
            </h1>
            <p className="text-gray-500 text-sm">{t("keyWorkingDesc")}</p>
          </div>

          {/* Prophecy Box */}
          <div className="relative bg-gradient-to-br from-purple-900 via-indigo-900 to-purple-800 rounded-2xl p-6 mb-8 shadow-2xl overflow-hidden">
            {/* Decorative elements */}
            <div className="absolute top-0 left-0 w-full h-full opacity-10">
              <div className="absolute top-2 left-4 text-4xl">⚔️</div>
              <div className="absolute top-2 right-4 text-4xl">🏛️</div>
              <div className="absolute bottom-2 left-4 text-4xl">🐉</div>
              <div className="absolute bottom-2 right-4 text-4xl">⚡</div>
            </div>

            {/* Oracle header */}
            <div className="text-center mb-4 relative z-10">
              <span className="text-yellow-400 text-sm font-medium tracking-widest uppercase">
                {t("oracleTitle")}
              </span>
            </div>

            {/* Prophecy text */}
            <div className="relative z-10 min-h-[80px] flex items-center justify-center">
              {isLoadingProphecy ? (
                <div className="flex items-center gap-2 text-purple-200">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="none"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  <span>{t("consultingOracle")}</span>
                </div>
              ) : (
                <p className="text-white text-lg text-center italic leading-relaxed">
                  &ldquo;{prophecy}&rdquo;
                </p>
              )}
            </div>

            {/* New prophecy button */}
            <div className="text-center mt-4 relative z-10">
              <button
                onClick={handleNewProphecy}
                disabled={isLoadingProphecy}
                className="text-purple-300 hover:text-yellow-400 text-sm flex items-center gap-2 mx-auto transition-colors disabled:opacity-50"
              >
                <span>🔮</span>
                {t("newProphecy")}
              </button>
            </div>
          </div>

          {/* Action buttons */}
          <div className="space-y-3">
            <button
              onClick={() => router.push("/create")}
              className="w-full py-4 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-bold rounded-xl hover:shadow-lg hover:scale-[1.02] transition-all text-lg"
            >
              {t("startCreating")} ✨
            </button>
            <button
              onClick={handleChangeKey}
              className="w-full text-gray-500 hover:text-gray-700 text-sm underline"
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
          <p className="text-gray-600">{t("subtitle")}</p>
        </div>

        <div className="bg-white rounded-2xl shadow-xl p-8 mb-8">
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

        <div className="bg-white rounded-2xl shadow-xl p-8">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {t("inputLabel")}
          </label>
          <input
            type="password"
            value={inputKey}
            onChange={(e) => setInputKey(e.target.value)}
            placeholder={t("inputPlaceholder")}
            className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-purple-500 focus:border-transparent mb-4"
          />

          {error && <p className="text-red-500 text-sm mb-4">{error}</p>}

          <button
            onClick={handleValidate}
            disabled={isValidating || !inputKey}
            className="w-full py-3 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-semibold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-lg transition-all"
          >
            {isValidating ? t("validating") : t("validateButton")}
          </button>

          <div className="mt-6 p-4 bg-gray-50 rounded-xl text-sm text-gray-600 space-y-2">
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
      <div className="flex-shrink-0 w-8 h-8 bg-purple-100 text-purple-600 rounded-full flex items-center justify-center font-bold">
        {number}
      </div>
      <div className="flex-1">
        <h3 className="font-semibold text-gray-800">{title}</h3>
        <p className="text-gray-600 text-sm mb-2">{description}</p>
        {children}
      </div>
    </div>
  );
}
