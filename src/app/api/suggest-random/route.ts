import { NextResponse } from "next/server";
import { z } from "zod";
import { createGeminiClient } from "@/lib/gemini/client";
import { generateText } from "@/lib/gemini/generate-text";

const schema = z.object({
  apiKey: z.string().min(1),
  childAge: z.number().min(2).max(99),
  locale: z.enum(["en", "uk", "es", "de", "fr", "ru"]),
});

const LANGUAGE_NAMES: Record<string, string> = {
  en: "English",
  uk: "Ukrainian",
  es: "Spanish",
  de: "German",
  fr: "French",
  ru: "Russian",
};

const SUGGESTION_PROMPT = `You are a creative children's book consultant. Suggest ONE unique, creative combination for a children's story.

Child's age: {childAge} years old
Language: {language}

IMPORTANT: Be CREATIVE and UNIQUE! Do NOT suggest common/obvious themes like:
- Dragons, pirates, robots, superheroes, tooth fairies
- Standard lessons like "be kind", "share with others", "eat vegetables"
- Common art styles like Disney, watercolor, cartoon

Instead, suggest something FRESH and UNEXPECTED that would delight both kids and parents!

Respond in JSON format:
{
  "artStyle": {
    "id": "unique-style-id",
    "name": "Creative style name in {language}",
    "description": "Brief description in {language}",
    "promptDescription": "Detailed art style description in English for the AI illustrator"
  },
  "topic": {
    "id": "unique-topic-id",
    "name": "Creative story topic/title in {language}",
    "description": "Brief fun description in {language}",
    "lesson": "The life lesson in {language}"
  }
}

Examples of GOOD creative suggestions:
- Art: "Embroidery Folk Art" - illustrations look like traditional embroidery patterns
- Art: "Chalk Drawing" - like colorful chalk art on a blackboard
- Art: "Paper Collage" - torn paper and magazine cutouts style
- Topic: "The Cloud Who Was Afraid of Heights" - about overcoming unexpected fears
- Topic: "Grandpa's Magical Mustache" - family appreciation through absurd humor
- Topic: "The Color That Ran Away" - about finding your place in the world

Now generate ONE unique suggestion:`;

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json();
    const result = schema.safeParse(body);

    if (!result.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const { apiKey, childAge, locale } = result.data;
    const language = LANGUAGE_NAMES[locale] || "English";

    const client = createGeminiClient(apiKey);

    const prompt = SUGGESTION_PROMPT
      .replace(/{childAge}/g, String(childAge))
      .replace(/{language}/g, language);

    console.log("[Suggest] Generating random suggestions...");
    const response = await generateText(client, prompt);

    // Parse the JSON response
    let cleaned = response.trim();
    if (cleaned.startsWith("```json")) {
      cleaned = cleaned.slice(7);
    } else if (cleaned.startsWith("```")) {
      cleaned = cleaned.slice(3);
    }
    if (cleaned.endsWith("```")) {
      cleaned = cleaned.slice(0, -3);
    }

    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("No JSON in response");
    }

    const suggestion = JSON.parse(jsonMatch[0]);
    console.log("[Suggest] Generated:", suggestion);

    return NextResponse.json(suggestion);
  } catch (error) {
    console.error("Suggestion generation failed:", error);
    return NextResponse.json(
      { error: "Failed to generate suggestions" },
      { status: 500 }
    );
  }
}
