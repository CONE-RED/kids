import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useStoryStore } from "@/lib/store/story-store";
import Image from "next/image";

interface HistoryStory {
    id: string;
    childName: string;
    coverImageUrl: string;
    topic: string;
    createdAt: string;
}

export function BurgerMenu(): React.ReactElement {
    const t = useTranslations("history");
    const { storyIds, clearHistory } = useStoryStore();
    const [isOpen, setIsOpen] = useState(false);
    const [historyStories, setHistoryStories] = useState<HistoryStory[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (isOpen && storyIds.length > 0) {
            loadHistoryStories();
        }
    }, [isOpen, storyIds]);

    const loadHistoryStories = async () => {
        setIsLoading(true);
        try {
            const stories: HistoryStory[] = [];
            for (const id of storyIds.slice(0, 10)) {
                const res = await fetch(`/api/stories/${id}`);
                if (res.ok) {
                    const data = await res.json();
                    stories.push({
                        id: data.id,
                        childName: data.childName,
                        coverImageUrl: data.coverImageUrl,
                        topic: data.topic,
                        createdAt: data.createdAt,
                    });
                }
            }
            setHistoryStories(stories);
        } catch (error) {
            console.error("Failed to load history stories", error);
        } finally {
            setIsLoading(false);
        }
    };

    const toggleMenu = () => setIsOpen(!isOpen);

    const menuContent = (
        <>
            {/* Overlay */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/20 backdrop-blur-sm z-[9998] transition-opacity"
                    onClick={toggleMenu}
                />
            )}

            {/* Slide-out Menu */}
            <aside
                className={`fixed top-0 right-0 h-full w-80 bg-white dark:bg-slate-900 shadow-2xl z-[9999] transform transition-transform duration-300 ease-in-out ${isOpen ? "translate-x-0" : "translate-x-full"
                    } flex flex-col`}
            >
                <div className="p-6 border-b dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-purple-50 to-pink-50 dark:from-slate-800 dark:to-slate-900">
                    <h2 className="text-xl font-bold bg-gradient-to-r from-purple-600 to-pink-600 bg-clip-text text-transparent">
                        {t("title")}
                    </h2>
                    <button
                        onClick={toggleMenu}
                        className="p-1 hover:bg-white/50 dark:hover:bg-slate-700 rounded-full transition-colors"
                    >
                        <svg
                            className="w-6 h-6 text-gray-500 dark:text-gray-400"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                        >
                            <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M6 18L18 6M6 6l12 12"
                            />
                        </svg>
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {isLoading ? (
                        <div className="flex flex-col items-center justify-center h-40 space-y-2">
                            <div className="w-8 h-8 border-4 border-purple-500 border-t-transparent rounded-full animate-spin"></div>
                            <p className="text-gray-400 text-sm animate-pulse">Magic is coming...</p>
                        </div>
                    ) : historyStories.length === 0 ? (
                        <div className="text-center py-12">
                            <p className="text-4xl mb-4">📖</p>
                            <p className="text-gray-500 dark:text-gray-400 px-8 leading-relaxed">
                                {t("noStories")}
                            </p>
                            <Link
                                href="/create"
                                onClick={toggleMenu}
                                className="mt-6 inline-block text-purple-600 dark:text-purple-400 font-semibold hover:underline"
                            >
                                Start your first adventure →
                            </Link>
                        </div>
                    ) : (
                        <>
                            <div className="grid grid-cols-1 gap-4">
                                {historyStories.map((story) => (
                                    <Link
                                        key={story.id}
                                        href={`/story/${story.id}`}
                                        onClick={toggleMenu}
                                        className="group relative flex items-center gap-3 p-3 rounded-xl hover:bg-purple-50 dark:hover:bg-slate-800 transition-all border border-transparent hover:border-purple-100 dark:hover:border-slate-700"
                                    >
                                        <div className="relative w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 shadow-sm transition-transform group-hover:scale-105">
                                            <Image
                                                src={story.coverImageUrl}
                                                alt={story.childName}
                                                fill
                                                className="object-cover"
                                            />
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="font-bold text-gray-800 dark:text-gray-100 truncate">
                                                {t("storyFor", { name: story.childName })}
                                            </p>
                                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">
                                                {story.topic}
                                            </p>
                                        </div>
                                    </Link>
                                ))}
                            </div>

                            <div className="pt-6 border-t dark:border-slate-800 mt-auto">
                                <button
                                    onClick={() => {
                                        if (
                                            confirm(
                                                "Are you sure? This will remove stories from your local history."
                                            )
                                        ) {
                                            clearHistory();
                                            setHistoryStories([]);
                                        }
                                    }}
                                    className="w-full py-3 text-sm font-medium text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-all"
                                >
                                    {t("clearHistory")}
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </aside>
        </>
    );

    return (
        <div className="relative">
            <button
                onClick={toggleMenu}
                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-600 dark:text-gray-300 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50 dark:hover:bg-slate-800 rounded-lg focus:outline-none transition-colors"
                aria-label="My Stories"
            >
                <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                    />
                </svg>
                <span className="hidden sm:inline">{t("title")}</span>
            </button>

            {mounted && createPortal(menuContent, document.body)}
        </div>
    );
}
