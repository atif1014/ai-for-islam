import { openai } from "@workspace/integrations-openai-ai-server";
import { z } from "zod/v4";
import type { Expert } from "@workspace/db";
import { logger } from "./logger";

export interface ProblemBreakdown {
  title: string;
  category: string;
  summary: string;
  rootCauses: string[];
  solutionPlan: string[];
  skillsNeeded: string[];
  urgency: "urgent" | "soon" | "flexible";
  recommendedExperts: Array<{
    expertId: number;
    name: string;
    profession: string;
    score: number;
    reason: string;
    skills: string[];
  }>;
  aiPowered: boolean;
}

export interface RecommendedMentor {
  expertId: number;
  name: string;
  profession: string;
  location: string;
  category: string;
  skills: string[];
  score: number;
  reason: string;
}

export const PROBLEM_CATEGORIES = [
  "AI & Technology",
  "Legal & Advocacy",
  "Health & Medicine",
  "Education",
  "Mental Health",
  "Finance & Zakat",
  "Media & Advocacy",
  "Environment & Stewardship",
  "Youth & Community",
];

function scoreExpertAgainstText(expert: Expert, text: string, targetSkills: string[]): number {
  const hay = text.toLowerCase();
  let score = 62;
  const matchedSkills: string[] = [];

  for (const s of expert.skills) {
    const sl = s.toLowerCase();
    if (hay.includes(sl) || targetSkills.some((t) => sl.includes(t.toLowerCase()) || t.toLowerCase().includes(sl))) {
      score += 9;
      matchedSkills.push(s);
    }
  }
  if (hay.includes(expert.category.toLowerCase().split(" ")[0])) score += 8;
  for (const word of expert.profession.toLowerCase().split(/\W+/)) {
    if (word.length > 3 && hay.includes(word)) score += 5;
  }
  return Math.min(98, Math.max(66, score));
}

export function deterministicRecommendExperts(
  experts: Expert[],
  contextText: string,
  skillsNeeded: string[],
  limit = 4,
): RecommendedMentor[] {
  return experts
    .map((expert) => {
      const score = scoreExpertAgainstText(expert, contextText, skillsNeeded);
      const overlapping = expert.skills.filter(
        (s) =>
          contextText.toLowerCase().includes(s.toLowerCase()) ||
          skillsNeeded.some(
            (n) => s.toLowerCase().includes(n.toLowerCase()) || n.toLowerCase().includes(s.toLowerCase()),
          ),
      );
      const reason = overlapping.length
        ? `${expert.name} brings hands-on ${overlapping.slice(0, 2).join(" & ")} experience as a ${expert.profession} (${expert.pledgedHours} hrs pledged).`
        : `${expert.name}'s background in ${expert.profession} and ${expert.category} aligns well with this initiative.`;
      return {
        expertId: expert.id,
        name: expert.name,
        profession: expert.profession,
        location: expert.location,
        category: expert.category,
        skills: expert.skills,
        score,
        reason,
      };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

function inferProblemCategory(text: string): string {
  const l = text.toLowerCase();
  if (/zoning|lawyer|legal|immigration|eviction|tenant|discrimination|rights|contract/.test(l)) return "Legal & Advocacy";
  if (/mental|anxiety|depress|counsel|therapy|burnout|grief/.test(l)) return "Mental Health";
  if (/clinic|doctor|health|medical|patient|hospital|insulin/.test(l)) return "Health & Medicine";
  if (/zakat|finance|budget|fundrais|accounting|grant|donor/.test(l)) return "Finance & Zakat";
  if (/solar|energy|water|food waste|environment|climate|green|garden/.test(l)) return "Environment & Stewardship";
  if (/media|press|video|story|misinformation|islamophobia|journal/.test(l)) return "Media & Advocacy";
  if (/school|student|curriculum|tutor|quran|arabic|teacher|college/.test(l)) return "Education";
  if (/youth|teen|mentor|career|apprentice/.test(l)) return "Youth & Community";
  return "AI & Technology";
}

function fallbackBreakdown(description: string, experts: Expert[]): ProblemBreakdown {
  const category = inferProblemCategory(description);
  const urgent = /urgent|deadline|city|hearing|evict|asap|ramadan|last 10|week/i.test(description);
  const cleanTitle =
    description.trim().replace(/\s+/g, " ").slice(0, 72).replace(/[.!?]+$/, "") ||
    "Community problem seeking Muslim experts";

  const skillsMap: Record<string, string[]> = {
    "AI & Technology": ["AI automation", "Software engineering", "Workflow design", "Data privacy"],
    "Legal & Advocacy": ["Legal counsel", "Civil rights", "Policy writing", "Community organizing"],
    "Health & Medicine": ["Clinical care", "Healthcare ops", "Public health", "Patient outreach"],
    Education: ["Curriculum design", "Mentoring", "AI literacy", "Facilitation"],
    "Mental Health": ["Faith-informed counseling", "Youth wellbeing", "Workshop design"],
    "Finance & Zakat": ["Nonprofit finance", "Zakat compliance", "Grant writing", "Bookkeeping"],
    "Media & Advocacy": ["Journalism", "Communications", "Storytelling", "Civic advocacy"],
    "Environment & Stewardship": ["Sustainability", "Energy audit", "Operations", "Grant writing"],
    "Youth & Community": ["Youth mentoring", "Career coaching", "Program design"],
  };

  const skillsNeeded = skillsMap[category] ?? ["Strategy", "Community organizing", "Technology"];
  const recommended = deterministicRecommendExperts(experts, `${category} ${description}`, skillsNeeded, 4);

  return {
    title: cleanTitle.length > 64 ? `${cleanTitle.slice(0, 61)}…` : cleanTitle,
    category,
    summary: `Structured community challenge in ${category}: mobilize skilled Muslim professionals to deliver a practical, dignified solution rooted in justice and stewardship.`,
    rootCauses: [
      "Limited specialist capacity inside small community institutions",
      "Lack of a documented step-by-step playbook and expert review",
      "Need for coordinated follow-through with accountable milestones",
    ],
    solutionPlan: [
      "Hold a 30-minute discovery call to confirm scope, deadlines, and key stakeholders",
      "Draft the core deliverable or legal/technical blueprint with matched experts",
      "Review with community leadership and launch the first working milestone",
      "Document lessons learned so other masjids and centers can reuse the solution",
    ],
    skillsNeeded,
    urgency: urgent ? "urgent" : "soon",
    recommendedExperts: recommended.map((r) => ({
      expertId: r.expertId,
      name: r.name,
      profession: r.profession,
      score: r.score,
      reason: r.reason,
      skills: r.skills,
    })),
    aiPowered: false,
  };
}

export async function analyzeProblemWithAI(
  description: string,
  organization: string,
  experts: Expert[],
): Promise<ProblemBreakdown> {
  const fallback = fallbackBreakdown(description, experts);

  try {
    const schema = z.object({
      title: z.string().min(4).max(110),
      category: z.string(),
      summary: z.string().min(15).max(320),
      rootCauses: z.array(z.string()).min(2).max(4),
      solutionPlan: z.array(z.string()).min(3).max(5),
      skillsNeeded: z.array(z.string()).min(2).max(6),
      urgency: z.enum(["urgent", "soon", "flexible"]),
    });

    const response = await openai.chat.completions.create({
      model: "gpt-6.1-sol",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `You are the AI Problem-Solving Strategist for AI for Islam, a platform empowering Muslims to establish justice ('Adl) and care for the earth (Khilafah).
Return valid JSON with: title, category (one of: ${PROBLEM_CATEGORIES.join(", ")}), summary (1-2 clear sentences), rootCauses (3 concise bullet strings), solutionPlan (4 concrete, actionable steps), skillsNeeded (3-5 concise skill strings), urgency ("urgent"|"soon"|"flexible").`,
        },
        {
          role: "user",
          content: `Organization: ${organization || "Community group"}\nProblem described in plain words:\n${description}`,
        },
      ],
    });

    const raw = response.choices[0]?.message.content;
    if (!raw) return fallback;
    const parsed = schema.safeParse(JSON.parse(raw));
    if (!parsed.success) return fallback;

    const validCategory = PROBLEM_CATEGORIES.includes(parsed.data.category)
      ? parsed.data.category
      : fallback.category;

    const recommended = deterministicRecommendExperts(
      experts,
      `${parsed.data.title} ${validCategory} ${parsed.data.summary} ${description}`,
      parsed.data.skillsNeeded,
      4,
    );

    return {
      ...parsed.data,
      category: validCategory,
      recommendedExperts: recommended.map((r) => ({
        expertId: r.expertId,
        name: r.name,
        profession: r.profession,
        score: r.score,
        reason: r.reason,
        skills: r.skills,
      })),
      aiPowered: true,
    };
  } catch (error) {
    logger.warn({ error }, "AI problem breakdown failed; using deterministic fallback");
    return fallback;
  }
}

export async function matchMentorshipWithAI(
  track: string,
  applicantRole: string,
  goals: string,
  experts: Expert[],
): Promise<{
  expertId: number | null;
  mentorName: string;
  score: number;
  reason: string;
  aiPowered: boolean;
}> {
  const candidates = deterministicRecommendExperts(experts, `${track} ${applicantRole} ${goals}`, [track], 4);
  const top = candidates[0];

  if (!top) {
    return {
      expertId: null,
      mentorName: "AI for Islam Mentor Circle",
      score: 88,
      reason: "Matched with our core mentorship faculty based on your selected track and community goals.",
      aiPowered: false,
    };
  }

  try {
    const schema = z.object({
      expertId: z.number(),
      score: z.number().min(70).max(99),
      reason: z.string().min(15).max(260),
    });

    const response = await openai.chat.completions.create({
      model: "gpt-6.1-sol",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You match Muslim mentees (youth, students, project teams, community centers) with the best mentor from the candidate list. Return JSON: { expertId, score (70-99), reason (1 concise warm sentence explaining why this mentor fits their goals) }.",
        },
        {
          role: "user",
          content: JSON.stringify({
            track,
            applicantRole,
            goals,
            candidates: candidates.map((c) => ({
              expertId: c.expertId,
              name: c.name,
              profession: c.profession,
              skills: c.skills,
              category: c.category,
            })),
          }),
        },
      ],
    });

    const raw = response.choices[0]?.message.content;
    if (!raw) return { expertId: top.expertId, mentorName: top.name, score: top.score, reason: top.reason, aiPowered: false };
    const parsed = schema.safeParse(JSON.parse(raw));
    if (!parsed.success) return { expertId: top.expertId, mentorName: top.name, score: top.score, reason: top.reason, aiPowered: false };

    const picked = candidates.find((c) => c.expertId === parsed.data.expertId) ?? top;
    return {
      expertId: picked.expertId,
      mentorName: picked.name,
      score: Math.round(parsed.data.score),
      reason: parsed.data.reason,
      aiPowered: true,
    };
  } catch (error) {
    logger.warn({ error }, "AI mentorship match failed; using deterministic match");
    return {
      expertId: top.expertId,
      mentorName: top.name,
      score: top.score,
      reason: top.reason,
      aiPowered: false,
    };
  }
}
