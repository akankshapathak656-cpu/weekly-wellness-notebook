export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { entries } = req.body;
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({ error: "GEMINI_API_KEY is not configured in Vercel." });
    }

    const prompt = `You are an empathetic wellness coach inside MindSpace. Review these recent mood and journal entries and return ONLY valid JSON (no markdown, no backticks, no asterisks) in this exact structure:
{
  "headline": "A warm 5-8 word title summarizing their week",
  "patternSummary": "2-3 gentle sentences summarizing their mood trend and tag patterns.",
  "emotionalTheme": "2-3 empathetic sentences identifying the core emotional thread.",
  "tips": [
    "First small, practical self-care suggestion tailored to their week.",
    "Second small, practical self-care suggestion tailored to their week."
  ],
  "closing": "One short, encouraging closing sentence."
}

Entries:
${JSON.stringify(entries)}`;

    const models = [
      "gemini-4-hydrogen",
      "gemini-2.5-flash",
      "gemini-2.5-flash-lite"
    ];

    let lastError = "Could not reach Gemini right now.";

    for (const model of models) {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: "application/json",
            },
          }),
        }
      );

      const data = await response.json();

      if (response.ok && data.candidates?.[0]?.content?.parts?.[0]?.text) {
        const rawText = data.candidates[0].content.parts[0].text;
        const parsed = JSON.parse(rawText);
        return res.status(200).json({ insight: parsed, modelUsed: model });
      }

      lastError = data.error?.message || lastError;
    }

    return res.status(503).json({ error: lastError });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
