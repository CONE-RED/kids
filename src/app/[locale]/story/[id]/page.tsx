"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import type { GetStoryResponse } from "@/types/api";
import { generateStoryPDF, downloadPDF } from "@/lib/utils/pdf";

export default function StoryViewerPage(): React.ReactElement {
  const params = useParams();
  const storyId = params.id as string;
  const t = useTranslations("viewer");
  const tCommon = useTranslations("common");

  const [story, setStory] = useState<GetStoryResponse | null>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [isDownloading, setIsDownloading] = useState(false);

  useEffect(() => {
    const fetchStory = async (): Promise<void> => {
      try {
        const response = await fetch(`/api/stories/${storyId}`);
        if (!response.ok) throw new Error("Story not found");
        const data = await response.json();
        setStory(data);
      } catch {
        setError("Story not found");
      } finally {
        setIsLoading(false);
      }
    };

    fetchStory();
  }, [storyId]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === "ArrowRight" && story) {
        setCurrentPage((prev) => Math.min(prev + 1, story.pages.length + 1));
      } else if (e.key === "ArrowLeft") {
        setCurrentPage((prev) => Math.max(prev - 1, 0));
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [story]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-4xl animate-bounce">📚</div>
      </div>
    );
  }

  if (error || !story) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">😢</div>
          <p className="text-gray-600 mb-4">{error || "Story not found"}</p>
          <Link href="/" className="text-purple-600 hover:underline">
            {tCommon("home")}
          </Link>
        </div>
      </div>
    );
  }

  const totalPages = story.pages.length + 2; // Cover + pages + end

  const handleDownloadPDF = async (): Promise<void> => {
    if (!story || isDownloading) return;
    setIsDownloading(true);
    try {
      const blob = await generateStoryPDF(story);
      const filename = `${story.childName}-story-${new Date().toISOString().split("T")[0]}.pdf`;
      downloadPDF(blob, filename);
    } catch (err) {
      console.error("PDF generation failed:", err);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-amber-50 to-orange-50 dark:from-slate-900 dark:to-slate-800 flex flex-col items-center justify-center py-4 transition-colors">
      <div className="container mx-auto px-4 flex items-center justify-center gap-2 md:gap-6 lg:gap-8 h-[95vh]">

        {/* Back Button (Desktop) */}
        <button
          onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 0))}
          disabled={currentPage === 0}
          className="hidden md:flex flex-col items-center justify-center w-12 md:w-16 h-full rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-all disabled:opacity-0 text-gray-400 hover:text-purple-600 dark:text-gray-600 dark:hover:text-purple-400"
          aria-label={tCommon("back")}
        >
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-10 h-10 md:w-16 md:h-16">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
          </svg>
        </button>

        {/* Book container - Responsive 2:1 Aspect Ratio that fits */}
        <div
          className="w-full h-auto max-h-full aspect-[2/1] bg-white dark:bg-slate-900 rounded-2xl shadow-2xl overflow-hidden relative border dark:border-slate-800 cursor-default"
        >
          {currentPage === 0 ? (
            // Cover page
            <CoverPage story={story} />
          ) : currentPage <= story.pages.length ? (
            // Story page
            <StoryPage
              page={story.pages[currentPage - 1]}
              pageNumber={currentPage}
              totalPages={story.pages.length}
            />
          ) : (
            // End page
            <EndPage childName={story.childName} parentName={story.parentName} />
          )}
        </div>

        {/* Mobile Navigation & Actions */}
        <div className="flex items-center justify-between w-full px-4 md:hidden">
          <button
            onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 0))}
            disabled={currentPage === 0}
            className="p-2 bg-white dark:bg-slate-800 rounded-full shadow disabled:opacity-50"
          >
            ←
          </button>
          <span className="text-gray-600 dark:text-gray-400 text-sm">
            {t("pageOf", { current: currentPage, total: totalPages - 1 })}
          </span>
          <button
            onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages - 1))}
            disabled={currentPage === totalPages - 1}
            className="p-2 bg-white dark:bg-slate-800 rounded-full shadow disabled:opacity-50"
          >
            →
          </button>
        </div>

        {/* Footer Actions */}
        <div className="flex justify-center gap-4 mt-2">
          <button
            onClick={handleDownloadPDF}
            disabled={isDownloading}
            className="px-4 py-2 md:px-6 md:py-2 text-sm md:text-base bg-white dark:bg-slate-800 border-2 border-purple-600 dark:border-purple-500 text-purple-600 dark:text-purple-400 rounded-xl hover:bg-purple-50 dark:hover:bg-purple-900/20 disabled:opacity-50"
          >
            {isDownloading ? t("downloading") : tCommon("download")}
          </button>
          <Link
            href="/"
            className="px-4 py-2 md:px-6 md:py-2 text-sm md:text-base bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-xl hover:opacity-90"
          >
            {tCommon("createAnother")}
          </Link>
        </div>
      </div>

      {/* Next Button (Desktop) */}
      <button
        onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages - 1))}
        disabled={currentPage === totalPages - 1}
        className="hidden md:flex flex-col items-center justify-center w-12 md:w-16 h-full rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-all disabled:opacity-0 text-gray-400 hover:text-purple-600 dark:text-gray-600 dark:hover:text-purple-400"
        aria-label={tCommon("continue")}
      >
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="w-10 h-10 md:w-16 md:h-16">
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
        </svg>
      </button>

    </div>

  );
}

function CoverPage({ story }: { story: GetStoryResponse }): React.ReactElement {
  return (
    <div className="h-full flex flex-col bg-gradient-to-br from-purple-200 via-pink-100 to-amber-100 dark:from-purple-950 dark:via-slate-900 dark:to-slate-800 p-6 md:p-10 transition-colors">
      {/* Cover image area */}
      {story.coverImageUrl ? (
        <div className="flex-1 flex items-center justify-center min-h-0 mb-8">
          <img
            src={story.coverImageUrl}
            alt="Cover"
            className="max-w-full max-h-full object-contain rounded-2xl shadow-2xl"
          />
        </div>
      ) : (
        <div className="flex-1 flex items-center justify-center min-h-0 mb-8">
          <div className="text-8xl">📚</div>
        </div>
      )}
      {/* Title and info */}
      <div className="text-center bg-white/80 dark:bg-slate-900/80 backdrop-blur rounded-xl p-6 md:p-8 shadow-lg border dark:border-slate-800 max-w-2xl mx-auto w-full">
        <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold text-purple-800 dark:text-purple-300 font-serif mb-4">
          {story.title}
        </h1>
        <p className="text-xl md:text-2xl text-purple-600 dark:text-purple-400">
          A story for <span className="font-semibold">{story.childName}</span>, age {story.childAge}
        </p>
        {story.parentName && (
          <p className="text-gray-600 dark:text-gray-400 mt-2 text-lg">With love from {story.parentName}</p>
        )}
        <p className="mt-6 text-sm text-gray-500 dark:text-gray-500 animate-pulse">Click to start reading →</p>
      </div>
    </div>
  );
}

function StoryPage({
  page,
  pageNumber,
  totalPages,
}: {
  page: { text: string; imageUrl: string };
  pageNumber: number;
  totalPages: number;
}): React.ReactElement {
  // Determine layout based on page number:
  // Odd pages: Image Left, Text Right
  // Even pages: Text Left, Image Right
  const isImageLeft = pageNumber % 2 !== 0;

  return (
    <div className="h-full flex flex-col md:flex-row">
      {/* Image Panel */}
      <div
        className={`w-full md:w-1/2 h-1/2 md:h-full relative bg-gray-100 dark:bg-slate-950 ${isImageLeft ? "md:order-1" : "md:order-2"
          }`}
      >
        {page.imageUrl ? (
          <img
            src={page.imageUrl}
            alt={`Page ${pageNumber}`}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="text-6xl opacity-20">🖼️</span>
          </div>
        )}
      </div>

      {/* Text Panel */}
      <div
        className={`w-full md:w-1/2 h-1/2 md:h-full flex items-center justify-center bg-white dark:bg-slate-900 ${isImageLeft ? "md:order-2" : "md:order-1"
          }`}
      >
        <div className="w-full h-full p-8 md:p-12 overflow-y-auto flex flex-col justify-center">
          <div className="max-w-prose mx-auto text-center md:text-left py-8 md:py-12">
            <p className="text-lg md:text-2xl lg:text-3xl leading-relaxed text-gray-800 dark:text-gray-200 font-serif">
              {page.text}
            </p>
            <p className="mt-8 text-sm text-gray-400 dark:text-gray-600 font-sans">
              {pageNumber} / {totalPages}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function EndPage({
  childName,
  parentName,
}: {
  childName: string;
  parentName?: string;
}): React.ReactElement {
  const t = useTranslations("viewer");

  return (
    <div className="h-full flex flex-col items-center justify-center bg-gradient-to-br from-purple-100 to-pink-100 dark:from-purple-950 dark:to-slate-900 p-8 text-center">
      <div className="text-6xl mb-6">✨</div>
      <h1 className="text-4xl font-bold mb-4 text-purple-800 dark:text-purple-300">{t("theEnd")}</h1>
      <p className="text-xl text-purple-600 dark:text-purple-400">
        {parentName
          ? t("dedication", { childName, parentName })
          : t("dedicationNoParent", { childName })}
      </p>
      <div className="mt-8 text-sm text-gray-500 dark:text-gray-400">
        by Dima Levin • linkedin.com/in/leeevind
      </div>
    </div>
  );
}
