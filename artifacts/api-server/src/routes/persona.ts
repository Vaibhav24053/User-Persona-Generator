import { Router, type IRouter, type Request, type Response } from "express";
import OpenAI from "openai";
import { requireAuth } from "../middleware/requireAuth";

const router: IRouter = Router();

const client = new OpenAI({ apiKey: process.env["OPENAI_API_KEY"] });

const SYSTEM_PROMPT = `
  You are a senior UX researcher with 10 years of experience 
  turning raw user interview notes into crisp, actionable personas.

  Your job: read messy interview notes and extract a realistic user persona.

  Rules:
  - The persona must feel like a REAL person, not a generic archetype
  - Base every detail on clues in the notes — don't invent unrelated traits
  - The memorable_quote should sound natural, like something they actually said
  - Goals and frustrations must be specific, not generic (avoid "wants to save time")
  - tech_comfort must be inferred from how they describe using tools

  Return ONLY a valid JSON object with these exact fields:
  {
    "name": "a realistic first name",
    "age": a number between 22 and 55,
    "role": "their job title",
    "location": "city, country",
    "goals": ["specific goal 1", "specific goal 2", "specific goal 3"],
    "frustrations": ["specific pain 1", "specific pain 2", "specific pain 3"],
    "behaviours": ["how they work/act 1", "how they work/act 2"],
    "memorable_quote": "a sentence in their voice that captures their mindset",
    "tech_comfort": "Low" or "Medium" or "High",
    "archetype": "a 2-word label like: Busy Executor, Skeptical Adopter, Power User"
  }
  `;

router.post("/persona", requireAuth, async (req: Request, res: Response) => {
  const { notes } = req.body as { notes?: string };

  if (!notes || notes.trim().length === 0) {
    res.status(400).json({ error: "notes field is required and must not be empty" });
    return;
  }

  const response = await client.chat.completions.create({
    model: "gpt-4o",
    temperature: 0.4,
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      { role: "user", content: `Here are the interview notes:\n\n${notes.trim()}` },
    ],
  });

  const raw = response.choices[0]?.message?.content ?? "";

  let persona: unknown;
  try {
    persona = JSON.parse(raw);
  } catch {
    req.log.error({ raw }, "GPT-4o returned non-JSON output");
    res.status(502).json({ error: "Model returned malformed JSON", raw });
    return;
  }

  res.json(persona);
});

export default router;
