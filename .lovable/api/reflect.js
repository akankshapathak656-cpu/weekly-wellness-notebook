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

    const prompt = `You are an empathetic wellness coach for MindSpace. Review these recent mood and journal entries and give a warm, concise response with:
1. Mood Pattern Summary
2. Key Emotional Theme
3. Two Gentle Actionable Tips

Entries:
${JSON.stringify(entries)}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
      }
    );

    const data = await response.json();
    const insight =
      data.candidates?.[0]?.content?.parts?.[0]?.text ||
      "Could not generate reflection right now.";

    return res.status(200).json({ insight });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
