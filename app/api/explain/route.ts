import { NextRequest, NextResponse } from 'next/server';
import { GroundedSourceRow } from '@/lib/explain';

interface ExplainRequestBody {
  question: string;
  fallbackAnswer: string;
  sources: GroundedSourceRow[];
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ExplainRequestBody;
    const { question, fallbackAnswer, sources } = body;

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json({
        answer: fallbackAnswer,
        usedGemini: false,
        sources,
      });
    }

    const contextLines = (sources ?? [])
      .map((s) => `- ${s.label}: ${s.metric}`)
      .join('\n');

    const prompt = [
      'You are MediMesh AI, a clinical supply-chain decision-support assistant for Patna District.',
      'Answer concisely in 2-4 bullet points using ONLY the verified numbers provided below. Never invent numbers or facilities.',
      `User question: ${question}`,
      'Verified computed context:',
      contextLines || fallbackAnswer,
      'Reference baseline summary:',
      fallbackAnswer,
    ].join('\n\n');

    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 320,
          },
        }),
      }
    );

    if (!resp.ok) {
      return NextResponse.json({
        answer: fallbackAnswer,
        usedGemini: false,
        sources,
      });
    }

    const data = await resp.json();
    const geminiText =
      data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    if (!geminiText) {
      return NextResponse.json({
        answer: fallbackAnswer,
        usedGemini: false,
        sources,
      });
    }

    return NextResponse.json({
      answer: geminiText,
      usedGemini: true,
      sources,
    });
  } catch {
    return NextResponse.json(
      {
        answer: 'Offline deterministic explainer active.',
        usedGemini: false,
        sources: [],
      },
      { status: 200 }
    );
  }
}
