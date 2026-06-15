import { Router, type IRouter, type Request, type Response } from "express";
import OpenAI from "openai";

const router: IRouter = Router();

const client = new OpenAI({ apiKey: process.env["OPENAI_API_KEY"] });

const SYSTEM_PROMPT = `You are a UX researcher who specialises in distilling raw interview notes into precise, actionable user personas. 
Given raw interview notes, extract a single representative persona as a JSON object with EXACTLY these fields:
- name (string): a realistic full name that fits the participant's background
- age (number): an integer
- role (string): job title / primary role
- location (string): city and country
- goals (array of exactly 3 strings): their main objectives
- frustrations (array of exactly 3 strings): their main pain points
- behaviours (array of exactly 2 strings): key behavioural patterns observed
- memorable_quote (string): a verbatim-style quote that captures their voice
- tech_comfort (string): one of "Low", "Medium", "High"
- archetype (string): a short 2-4 word archetype label (e.g. "The Pragmatic Planner")

Respond with ONLY valid JSON — no markdown, no explanation, no code fences.`;

router.post("/persona", async (req: Request, res: Response) => {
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
