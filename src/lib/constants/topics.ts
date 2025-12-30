export interface Topic {
  id: string;
  lesson: {
    en: string;
    uk: string;
  };
}

export const STORY_TOPICS: Topic[] = [
  {
    id: "vegetables",
    lesson: { en: "Healthy eating", uk: "Здорове харчування" },
  },
  {
    id: "dragon",
    lesson: { en: "Managing emotions", uk: "Керування емоціями" },
  },
  {
    id: "homework",
    lesson: { en: "Responsibility", uk: "Відповідальність" },
  },
  {
    id: "grandma",
    lesson: { en: "Respecting elders", uk: "Повага до старших" },
  },
  {
    id: "gravity",
    lesson: { en: "Problem-solving", uk: "Вирішення проблем" },
  },
  {
    id: "robot",
    lesson: { en: "Making friends", uk: "Як знаходити друзів" },
  },
  {
    id: "tooth",
    lesson: { en: "Money basics", uk: "Основи грошей" },
  },
  {
    id: "pirates",
    lesson: { en: "Facing fears", uk: "Подолання страхів" },
  },
  {
    id: "superhero",
    lesson: { en: "Finding purpose", uk: "Пошук мети" },
  },
  {
    id: "teddy",
    lesson: { en: "Appreciating the present", uk: "Цінувати теперішнє" },
  },
];

type SupportedLocale = "en" | "uk" | "es" | "de" | "fr" | "ru";

export function getTopicLesson(topicId: string, locale: SupportedLocale): string {
  const topic = STORY_TOPICS.find((t) => t.id === topicId);
  if (!topic) return "";

  // For en and uk, use the translations we have
  if (locale === "en" || locale === "uk") {
    return topic.lesson[locale];
  }

  // For other languages, fall back to English (the AI will translate in context)
  return topic.lesson.en;
}
