import { NextResponse } from "next/server";
import { z } from "zod";
import { complete } from "../../../lib/llm";

const requestSchema = z.object({
  resume: z.string().min(1),
  jobDescription: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const { resume, jobDescription } = parsed.data;

    const prompt = `You are a career coach. Tailor this resume for the job description below.
Return JSON with exactly these keys:
- tailoredContent: the full rewritten resume text
- keywordsMatched: array of keywords from the JD that you incorporated
- suggestions: array of 2-3 brief tips for further improvement

RESUME:
${resume}

JOB DESCRIPTION:
${jobDescription}

Return ONLY valid JSON, no markdown.`;

    const text = await complete(prompt);
    const data = JSON.parse(text);

    return NextResponse.json({ data });
  } catch (error) {
    console.error("Tailor error:", error);
    return NextResponse.json({ error: "Failed to tailor resume" }, { status: 500 });
  }
}
