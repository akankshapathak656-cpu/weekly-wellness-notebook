import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { moods } from './journal';

const ReflectionInputSchema = z.object({
  entries: z.array(
    z.object({
      date: z.string(),
      mood: z.number().min(1).max(5),
      note: z.string().max(3000),
      tags: z.array(z.string()),
    }),
  ),
  includeNotes: z.boolean(),
  anonymizeNotes: z.boolean(),
});

export type WeeklyReflectionResult = {
  headline: string;
  summary: string;
  patternInsight: string;
  gentleAction: string;
  generatedAt: string;
};

function sanitizeText(text: string): string {
  return text
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, '[email]')
    .replace(/(\+?\d[\d\s\-().]{7,}\d)/g, '[phone]')
    .replace(/(?<!^|[.!?]\s+)\b[A-Z][a-z]{2,}\b/g, '[Name]');
}

export const generateWeeklyReflection = createServerFn({ method: 'POST' })
  .inputValidator((data: unknown) => ReflectionInputSchema.parse(data))
  .handler(async ({ data }): Promise<WeeklyReflectionResult> => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error(
        'GEMINI_API_KEY is not configured on the server yet. Add it in your Vercel Environment Variables.',
      );
    }

    if (data.entries.length === 0) {
      throw new Error('Log at least one mood check-in this week before generating a reflection.');
    }

    const formattedEntries = data.entries
      .slice(0, 14)
      .map((e) => {
        const moodLabel = moods.find((m) => m.value === e.mood)?.label ?? String(e.mood);
        const tagText = e.tags.length ? e.tags.join(', ') : 'None';
        let noteText = '[Note hidden by user privacy setting]';
        if (data.includeNotes && e.note.trim()) {
          noteText = data.anonymizeNotes ? sanitizeText(e.note.trim()) : e.note.trim();
        }
        return `- Date: ${e.date} | Mood: ${e.mood}/5 (${moodLabel}) | Tags: ${tagText} | Note: ${noteText}`;
      })
      .join('\n');

    const prompt = `You are MindSpace, a warm, grounded, non-clinical student wellness companion.
Analyze the user's past 7 days of mood check-ins and return a supportive, specific weekly reflection.

Rules:
- Be empathetic, concise, and specific to their actual moods, tags, and notes.
- Never diagnose medical or mental health conditions, and never sound robotic or preachy.
- Keep each field crisp and scannable so it reads beautifully in a wellness card.

User's Weekly Entries:
${formattedEntries}

Return ONLY valid JSON with these exact 4 string keys:
{
  "headline": "A warm 6-10 word takeaway title capturing their week",
  "summary": "2-3 sentences reflecting on their emotional arc and what stood out this week",
  "patternInsight": "1-2 sentences connecting their tags or routines to their higher or lower mood days",
  "gentleAction": "1 small, realistic self-care intention for next week"
}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.7,
            responseMimeType: 'application/json',
          },
        }),
      },
    );

    if (!response.ok) {
      const errBody = await response.text();
      throw new Error(`Gemini API request failed (${response.status}): ${errBody.slice(0, 200)}`);
    }

    const json = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      throw new Error('Gemini returned an empty response. Please try again.');
    }

    const parsed = JSON.parse(rawText) as Partial<WeeklyReflectionResult>;
    return {
      headline: parsed.headline || 'A week of showing up for yourself',
      summary:
        parsed.summary ||
        'You took time to pause and notice how your days felt. Every check-in builds self-awareness.',
      patternInsight:
        parsed.patternInsight ||
        'Noticing which tags appear on your steadier days can help you protect your energy.',
      gentleAction:
        parsed.gentleAction ||
        'Set aside five quiet minutes tomorrow to check in without judgment.',
      generatedAt: new Date().toISOString(),
    };
  });
