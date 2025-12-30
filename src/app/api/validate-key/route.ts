import { NextResponse } from "next/server";
import { z } from "zod";
import { createGeminiClient } from "@/lib/gemini/client";
import { generateText } from "@/lib/gemini/generate-text";

const schema = z.object({
  apiKey: z.string().startsWith("AIza"),
  getProphecy: z.boolean().optional(),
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

      // Generate a fun prophecy instead of boring "hello"
      const prophecy = await generateText(client, PROPHECY_PROMPT);

      return NextResponse.json({
        valid: true,
        prophecy: prophecy.trim().replace(/^["']|["']$/g, ''), // Remove quotes if present
      });
    } catch (error) {
      console.error("API key validation failed:", error);

      // Check if it's a rate limit error
      const errorMessage = error instanceof Error ? error.message : "";
      if (errorMessage.includes("429") || errorMessage.includes("rate")) {
        return NextResponse.json({
          valid: true,
          prophecy: "The Oracle is resting... but your key is blessed by the gods!",
          warning: "Rate limited, but key appears valid",
        });
      }

      return NextResponse.json(
        { valid: false, error: "Invalid API key" },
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
