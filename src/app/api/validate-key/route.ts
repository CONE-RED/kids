import { NextResponse } from "next/server";
import { z } from "zod";
import { createGeminiClient } from "@/lib/gemini/client";

const schema = z.object({
  apiKey: z.string().startsWith("AIza"),
});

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

    const { apiKey } = result.data;

    try {
      const client = createGeminiClient(apiKey);
      // Use models.list() to validate API key - this doesn't consume tokens/quota
      await client.models.list();
      return NextResponse.json({ valid: true });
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
