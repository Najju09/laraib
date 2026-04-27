import type { Express } from "express";
import OpenAI from "openai";
import { isAuthenticated } from "./replit_integrations/auth";
import { z } from "zod";

let _openai: OpenAI | null = null;
function getOpenAI(): OpenAI {
  if (_openai) return _openai;
  const apiKey =
    process.env.AI_INTEGRATIONS_OPENAI_API_KEY || process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "OpenAI API key not configured. Set OPENAI_API_KEY to enable AI features."
    );
  }
  _openai = new OpenAI({
    apiKey,
    baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL,
  });
  return _openai;
}

const bioRequestSchema = z.object({
  role: z.string().min(1),
  skills: z.string().min(1),
  tone: z.enum(["formal", "creative", "punchy"]),
});

const caseStudyRequestSchema = z.object({
  brief: z.string().min(1),
  projectTitle: z.string().optional(),
});

export function registerAIRoutes(app: Express): void {
  app.post("/api/ai/generate-bio", isAuthenticated, async (req: any, res) => {
    try {
      const parsed = bioRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.errors[0]?.message || "Invalid data" });
      }

      const { role, skills, tone } = parsed.data;

      const toneGuide = {
        formal: "professional, polished, and corporate-appropriate",
        creative: "warm, expressive, and personality-rich",
        punchy: "bold, concise, and attention-grabbing with strong verbs",
      };

      const completion = await getOpenAI().chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are a professional bio writer for portfolio websites. Write bios that are ${toneGuide[tone]}. Return exactly 3 variants as a JSON array of objects with "label" (Short/Medium/Long) and "text" fields. Short: 1-2 sentences. Medium: 3-4 sentences. Long: 5-6 sentences. Do not include markdown or code blocks, return only valid JSON.`,
          },
          {
            role: "user",
            content: `Write 3 professional bio variants for someone who is a ${role} with skills in ${skills}. Tone: ${tone}.`,
          },
        ],
        temperature: 0.8,
      });

      const content = completion.choices[0]?.message?.content || "[]";
      let bios;
      try {
        const cleaned = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
        bios = JSON.parse(cleaned);
      } catch {
        bios = [{ label: "Generated", text: content }];
      }

      res.json({ bios });
    } catch (error) {
      console.error("Error generating bio:", error);
      res.status(500).json({ message: "Failed to generate bio" });
    }
  });

  app.post("/api/ai/generate-case-study", isAuthenticated, async (req: any, res) => {
    try {
      const parsed = caseStudyRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ message: parsed.error.errors[0]?.message || "Invalid data" });
      }

      const { brief, projectTitle } = parsed.data;

      const completion = await getOpenAI().chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are a professional case study writer. Generate a structured case study based on the user's brief. Return a JSON object with exactly these fields: "problem" (2-3 sentences), "approach" (2-3 sentences), "solution" (2-3 sentences), "outcome" (2-3 sentences). Do not include markdown or code blocks, return only valid JSON.`,
          },
          {
            role: "user",
            content: `Write a case study${projectTitle ? ` for the project "${projectTitle}"` : ""}. Brief: ${brief}`,
          },
        ],
        temperature: 0.7,
      });

      const content = completion.choices[0]?.message?.content || "{}";
      let caseStudy;
      try {
        const cleaned = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
        caseStudy = JSON.parse(cleaned);
      } catch {
        caseStudy = { problem: content, approach: "", solution: "", outcome: "" };
      }

      res.json({ caseStudy });
    } catch (error) {
      console.error("Error generating case study:", error);
      res.status(500).json({ message: "Failed to generate case study" });
    }
  });
}
