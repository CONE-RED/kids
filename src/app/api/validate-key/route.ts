import { NextResponse } from "next/server";
import { z } from "zod";
import { createGeminiClient } from "@/lib/gemini/client";
import { generateText } from "@/lib/gemini/generate-text";

const schema = z.object({
  apiKey: z.string().startsWith("AIza"),
  getProphecy: z.boolean().optional(),
  locale: z.string().optional(),
});

const PROPHECY_PROMPT = `You are a mystical oracle who blends Greek mythology with Nordic sagas.
The user is a legendary hero seeking their destiny.
Generate ONE short prophecy (1-2 sentences max) that is:
- Dramatic and epic, mixing Greek and Norse mythological style
- Positive and empowering
- Fun and slightly humorous
- About their heroic future

Examples of tone:
- "The Norns have woven your thread with golden fleece — great feasts and WiFi await you, chosen one!"
- "By Thor's hammer and Zeus's lightning, your code shall compile on the first try this week!"

Now generate a unique prophecy:`;

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const body = await request.json();
    const result = schema.safeParse(body);

    if (!result.success) {
      return NextResponse.json(
        { valid: false, error: "Invalid API key format" },
        { status: 400 }
      );
    }

    const { apiKey, getProphecy } = result.data;

    try {
      const client = createGeminiClient(apiKey);

      // Step 1: Lightweight validation (doesn't consume tokens)
      await client.models.list();

      let prophecy = "";
      if (getProphecy) {
        // Step 2: Generate fun prophecy if requested
        try {
          const locale = result.data.locale || "en";
          const languageNameMap: Record<string, string> = {
            en: "English",
            uk: "Ukrainian",
            es: "Spanish",
            de: "German",
            fr: "French",
            ru: "Russian",
          };
          const languageName = languageNameMap[locale] || "English";
          const prompt = PROPHECY_PROMPT + `\n\nIMPORTANT: Write the prophecy in ${languageName}.`;

          prophecy = await generateText(client, prompt);
          prophecy = prophecy.trim().replace(/^["']|["']$/g, '');
        } catch (err) {
          console.warn("Prophecy generation failed, but key is valid", err);
          prophecy = "The Oracle is momentarily silent, but your path is clear!";
        }
      }

      return NextResponse.json({
        valid: true,
        prophecy
      });
    } catch (error) {
      console.error("API key validation failed:", error);

      const errorMessage = error instanceof Error ? error.message : "";

      // Check if it's a quota exceeded error
      if (errorMessage.includes("429") || errorMessage.includes("RESOURCE_EXHAUSTED") || errorMessage.includes("quota")) {
        return NextResponse.json(
          { valid: false, error: "quota_exceeded", message: "API quota exceeded. Please wait or check your billing settings." },
          { status: 429 }
        );
      }

      // Check if it's an invalid API key
      if (errorMessage.includes("401") || errorMessage.includes("API_KEY_INVALID")) {
        return NextResponse.json(
          { valid: false, error: "invalid_key", message: "Invalid API key" },
          { status: 400 }
        );
      }

      return NextResponse.json(
        { valid: false, error: "unknown", message: "Failed to validate API key" },
        { status: 400 }
      );
    }
  } catch {
    return NextResponse.json(
      { valid: false, error: "Invalid request" },
      { status: 400 }
    );
  }
}
