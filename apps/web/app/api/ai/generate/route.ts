import { NextResponse } from "next/server";
import { z } from "zod";
import { complete } from "../../../lib/llm";

const requestSchema = z.object({
  content: z.string().min(1),
  type: z.string(),
});

interface Suggestion {
  original: string;
  suggestion: string;
  explanation: string;
  type: "improvement" | "correction" | "enhancement";
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const { content, type } = parsed.data;

    const prompt = `Analyze this resume ${type} section and provide 2-3 specific improvements.
For each suggestion return a JSON object with keys: original, suggestion, explanation, type (improvement|correction|enhancement).

Content:
${content}

Return ONLY a valid JSON array, no markdown fences.`;

    const text = await complete(prompt);
    const suggestions: Suggestion[] = JSON.parse(text);

    return NextResponse.json({ data: suggestions });
  } catch (error) {
    console.error("Generate error:", error);
    return NextResponse.json({ error: "Failed to generate suggestions" }, { status: 500 });
  }
}
