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
  memberId?: number | null;
  name: string;
  profession: string;
  location: string;
  city?: string | null;
  country?: string | null;
  availability?: string;
  pledgedHours?: number;
  category: string;
  skills: string[];
  score: number;
  reason: string;
}

export interface ClosestMatchItem extends RecommendedMentor {
  locationMatch: "same_city" | "same_country" | "online_only";
  locationLabel: string;
  canMeetInPerson: boolean;
  meetingMode: "In person or online" | "Online";
  whyMatch: string[];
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

export type ProfessionFamily =
  | "legal"
  | "mental_health"
  | "medical"
  | "education"
  | "finance"
  | "engineering_tech"
  | "media"
  | "planning_environment";

export const PROFESSION_FAMILIES: Record<ProfessionFamily, string[]> = {
  legal: ["lawyer", "attorney", "paralegal", "legal", "advocate", "counsel", "immigration"],
  mental_health: [
    "psychologist",
    "psychiatrist",
    "therapist",
    "counsellor",
    "counselor",
    "social worker",
    "clinical",
  ],
  medical: ["physician", "doctor", "nurse", "health educator", "medicine"],
  education: ["teacher", "educator", "tutor", "admissions", "curriculum", "professor"],
  finance: ["accountant", "finance", "fundraising", "zakat", "bookkeeper"],
  engineering_tech: [
    "software",
    "engineer",
    "cybersecurity",
    "data analyst",
    "developer",
    "ux",
    "designer",
  ],
  media: ["video producer", "brand", "communications", "journalist", "storyteller"],
  planning_environment: ["urban planner", "civil engineer", "environmental", "sustainability"],
};

export const FIELD_KEYWORDS: Record<ProfessionFamily, string[]> = {
  legal: [
    "tenant",
    "tenancy",
    "landlord",
    "rent",
    "lease",
    "eviction",
    "housing",
    "immigration",
    "discrimination",
    "rights",
    "contract",
    "zoning",
    "lawyer",
    "legal",
    "advocacy",
    "policy writing",
  ],
  mental_health: [
    "mental health",
    "anxiety",
    "depression",
    "stress",
    "trauma",
    "burnout",
    "grief",
    "therapy",
    "counselling",
    "counseling",
    "wellbeing",
    "psychologist",
    "psychiatrist",
  ],
  medical: [
    "clinic",
    "doctor",
    "health",
    "patient",
    "medical",
    "insulin",
    "hospital",
    "physician",
    "medicine",
    "primary care",
    "clinical care",
  ],
  education: [
    "school",
    "student",
    "tutor",
    "tutoring",
    "curriculum",
    "teacher",
    "educator",
    "college",
    "scholarship",
    "admissions",
    "lesson",
  ],
  finance: [
    "zakat",
    "budget",
    "budgeting",
    "grant",
    "donor",
    "accounting",
    "fundraising",
    "finance",
    "financial",
    "bookkeeping",
    "tax",
  ],
  engineering_tech: [
    "software",
    "website",
    "web development",
    "cybersecurity",
    "security",
    "privacy",
    "automation",
    "data",
    "ux",
    "designer",
    "donation page",
    "coding",
    "python",
    "ai literacy",
  ],
  media: [
    "media",
    "press",
    "video",
    "story",
    "storytelling",
    "misinformation",
    "brand",
    "copywriting",
    "communications",
    "journalism",
    "social media",
    "campaign",
  ],
  planning_environment: [
    "solar",
    "water",
    "food waste",
    "climate",
    "garden",
    "zoning",
    "urban",
    "environment",
    "sustainability",
    "facilities",
    "facility",
    "public space",
  ],
};

const FAMILY_LABELS: Record<ProfessionFamily, string> = {
  legal: "legal",
  mental_health: "mental health",
  medical: "health & medical",
  education: "education",
  finance: "finance & zakat",
  engineering_tech: "technology & design",
  media: "media & communications",
  planning_environment: "planning & environment",
};

const CATEGORY_TO_FAMILIES: Record<string, ProfessionFamily[]> = {
  "legal & advocacy": ["legal"],
  "mental health": ["mental_health"],
  "health & medicine": ["medical"],
  education: ["education"],
  "education & mentorship": ["education"],
  "finance & zakat": ["finance"],
  "business & finance": ["finance"],
  "ai & technology": ["engineering_tech"],
  "design & technology": ["engineering_tech"],
  "research & impact": ["engineering_tech"],
  "media & advocacy": ["media"],
  "communications & media": ["media"],
  "environment & stewardship": ["planning_environment"],
  "engineering & operations": ["planning_environment"],
};

const CATEGORY_ALIASES: Record<string, string> = {
  "legal & advocacy": "legal",
  "mental health": "mental_health",
  "health & medicine": "medical",
  education: "education",
  "education & mentorship": "education",
  "finance & zakat": "finance",
  "business & finance": "finance",
  "ai & technology": "tech",
  "design & technology": "tech",
  "media & advocacy": "media",
  "communications & media": "media",
  "environment & stewardship": "environment",
  "engineering & operations": "environment",
};

function matchesKeyword(haystack: string, keyword: string): boolean {
  const kw = keyword.toLowerCase();
  // Avoid matching "counsel" against "counsellor"/"counselling" (mental_health)
  if (kw === "counsel") {
    return /\bcounsel\b/i.test(haystack);
  }
  // Avoid matching short 2-char keywords like "ux" inside unrelated words
  if (kw.length <= 3) {
    return new RegExp(`\\b${kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(haystack);
  }
  return haystack.includes(kw);
}

export function getExpertProfessionFamilies(profession: string): ProfessionFamily[] {
  const prof = profession.toLowerCase();
  const families: ProfessionFamily[] = [];
  for (const [family, keywords] of Object.entries(PROFESSION_FAMILIES) as Array<
    [ProfessionFamily, string[]]
  >) {
    // Civil engineer belongs to planning_environment, not generic software engineering_tech
    if (family === "engineering_tech" && prof.includes("civil engineer")) {
      continue;
    }
    if (keywords.some((kw) => matchesKeyword(prof, kw))) {
      families.push(family);
    }
  }
  return families;
}

function detectFamiliesInText(text: string): ProfessionFamily[] {
  const normalized = text.toLowerCase();
  // Strip "mental health" before checking medical keywords so "health" doesn't falsely trigger medical
  const withoutMentalHealth = normalized.replace(/mental[- ]health/g, " ");
  const families: ProfessionFamily[] = [];
  for (const [family, keywords] of Object.entries(FIELD_KEYWORDS) as Array<
    [ProfessionFamily, string[]]
  >) {
    const targetText = family === "medical" ? withoutMentalHealth : normalized;
    if (keywords.some((kw) => matchesKeyword(targetText, kw))) {
      families.push(family);
    }
  }
  return families;
}

export function deriveTargetFamilies(
  problemCategory: string | undefined,
  skillsNeeded: string[],
  problemText: string,
): ProfessionFamily[] {
  // 1. Explicit problem category takes highest priority when it maps to a profession family
  if (problemCategory) {
    const mapped = CATEGORY_TO_FAMILIES[problemCategory.trim().toLowerCase()];
    if (mapped && mapped.length > 0) {
      return [...mapped];
    }
  }

  // 2. Otherwise derive from skillsNeeded (e.g. for broad categories like Youth & Community)
  if (skillsNeeded.length > 0) {
    const fromSkills = detectFamiliesInText(skillsNeeded.join(" "));
    if (fromSkills.length > 0) {
      return fromSkills;
    }
  }

  // 3. Fallback: derive from problem text
  return detectFamiliesInText(problemText);
}

function categoriesMatch(expertCategory: string, problemCategory?: string): boolean {
  if (!problemCategory) return false;
  const ec = expertCategory.trim().toLowerCase();
  const pc = problemCategory.trim().toLowerCase();
  if (ec === pc) return true;
  const ea = CATEGORY_ALIASES[ec];
  const pa = CATEGORY_ALIASES[pc];
  return Boolean(ea && pa && ea === pa);
}

export interface ExpertRankResult {
  expert: Expert;
  score: number;
  reason: string;
  matchedFamilies: ProfessionFamily[];
  overlappingSkills: string[];
}

export function rankExpertsDeterministic(
  experts: Expert[],
  contextText: string,
  skillsNeeded: string[],
  problemCategory?: string,
): ExpertRankResult[] {
  const effectiveCategory = problemCategory || inferProblemCategory(contextText);
  const targetFamilies = deriveTargetFamilies(problemCategory, skillsNeeded, contextText);
  const targetSet = new Set<ProfessionFamily>(targetFamilies);

  const expertFamiliesMap = new Map<number, ProfessionFamily[]>();
  let hasTargetedExpertInPool = false;

  for (const expert of experts) {
    const fams = getExpertProfessionFamilies(expert.profession);
    expertFamiliesMap.set(expert.id, fams);
    if (fams.some((f) => targetSet.has(f))) {
      hasTargetedExpertInPool = true;
    }
  }

  const hay = contextText.toLowerCase();
  const cleanTargetSkills = skillsNeeded.map((s) => s.trim().toLowerCase()).filter(Boolean);

  return experts
    .map((expert) => {
      const fams = expertFamiliesMap.get(expert.id) ?? [];
      const matchedFamilies = fams.filter((f) => targetSet.has(f));
      const isDirectFamilyMatch = matchedFamilies.length > 0;
      const isDifferentFamily = fams.length > 0 && !isDirectFamilyMatch;

      let score = 40;

      // +38 for direct profession family match
      if (isDirectFamilyMatch) {
        score += 38;
      }

      // +10 if expert.category matches problem category
      if (categoriesMatch(expert.category, effectiveCategory)) {
        score += 10;
      }

      // +6 per expert skill overlapping skillsNeeded (cap +18, case-insensitive, substring either way)
      const overlappingSkills = expert.skills.filter((skill) => {
        const sl = skill.toLowerCase();
        return cleanTargetSkills.some((needed) => sl.includes(needed) || needed.includes(sl));
      });
      score += Math.min(18, overlappingSkills.length * 6);

      // +3 per loose keyword hit between profession/skills and problem text (cap +9) as fallback path
      if (overlappingSkills.length === 0) {
        const tokens = new Set<string>();
        for (const s of expert.skills) {
          for (const w of s.toLowerCase().split(/[^a-z0-9]+/)) {
            if (w.length > 3) tokens.add(w);
          }
        }
        for (const w of expert.profession.toLowerCase().split(/[^a-z0-9]+/)) {
          if (w.length > 3) tokens.add(w);
        }
        let looseHits = 0;
        for (const token of tokens) {
          if (hay.includes(token)) looseHits += 1;
        }
        score += Math.min(9, looseHits * 3);
      }

      // -12 if expert belongs to a different, non-targeted profession family when a targeted-family expert exists
      if (isDifferentFamily && hasTargetedExpertInPool) {
        score -= 12;
      }

      const finalScore = Math.min(98, Math.max(35, Math.round(score)));

      const primaryFamilyLabel = matchedFamilies[0]
        ? FAMILY_LABELS[matchedFamilies[0]]
        : effectiveCategory.toLowerCase();
      const article = /^[aeiou]/i.test(primaryFamilyLabel) ? "an" : "a";

      let reason: string;
      if (isDirectFamilyMatch) {
        reason = overlappingSkills.length
          ? `Direct profession match: ${expert.profession} for ${article} ${primaryFamilyLabel} problem. Also covers ${overlappingSkills.slice(0, 2).join(" & ")}.`
          : `Direct profession match: ${expert.profession} for ${article} ${primaryFamilyLabel} problem (${expert.pledgedHours} hrs pledged).`;
      } else if (overlappingSkills.length) {
        reason = `${expert.profession} covering ${overlappingSkills.slice(0, 2).join(" & ")} (${expert.pledgedHours} hrs pledged).`;
      } else {
        reason = `${expert.profession} (${expert.category}) available to support this initiative (${expert.pledgedHours} hrs pledged).`;
      }

      return {
        expert,
        score: finalScore,
        reason,
        matchedFamilies,
        overlappingSkills,
      };
    })
    .sort((a, b) => b.score - a.score || b.expert.pledgedHours - a.expert.pledgedHours);
}

export function scoreExpertAgainstText(
  expert: Expert,
  text: string,
  targetSkills: string[],
  problemCategory?: string,
): number {
  const [result] = rankExpertsDeterministic([expert], text, targetSkills, problemCategory);
  return result?.score ?? 40;
}

export function deterministicRecommendExperts(
  experts: Expert[],
  contextText: string,
  skillsNeeded: string[],
  limit = 4,
  problemCategory?: string,
): RecommendedMentor[] {
  return rankExpertsDeterministic(experts, contextText, skillsNeeded, problemCategory)
    .slice(0, limit)
    .map(({ expert, score, reason }) => ({
      expertId: expert.id,
      memberId: expert.memberId,
      name: expert.name,
      profession: expert.profession,
      location: expert.location,
      city: expert.city,
      country: expert.country,
      availability: expert.availability,
      pledgedHours: expert.pledgedHours,
      category: expert.category,
      skills: expert.skills,
      score,
      reason,
    }));
}

function parseExpertCityCountry(expert: Expert): { city: string; country: string } {
  if (expert.city || expert.country) {
    return {
      city: (expert.city ?? "").trim(),
      country: (expert.country ?? "").trim(),
    };
  }
  const parts = (expert.location ?? "").split(",").map((p) => p.trim()).filter(Boolean);
  return {
    city: parts[0] ?? "",
    country: parts[parts.length - 1] ?? "",
  };
}

export function recommendClosestMatches(
  experts: Expert[],
  contextText: string,
  skillsNeeded: string[],
  options: {
    problemCategory?: string;
    projectCity?: string | null;
    projectCountry?: string | null;
    meetingPreference?: string | null;
    limit?: number;
  } = {},
): ClosestMatchItem[] {
  const {
    problemCategory,
    projectCity,
    projectCountry,
    meetingPreference = "either",
    limit = 5,
  } = options;

  const baseRanked = rankExpertsDeterministic(experts, contextText, skillsNeeded, problemCategory);
  const pCity = (projectCity ?? "").trim().toLowerCase();
  const pCountry = (projectCountry ?? "").trim().toLowerCase();
  const pref = (meetingPreference ?? "either").toLowerCase();

  return baseRanked
    .map(({ expert, score, reason, overlappingSkills }) => {
      const { city, country } = parseExpertCityCountry(expert);
      const eCity = city.toLowerCase();
      const eCountry = country.toLowerCase();

      let locationMatch: "same_city" | "same_country" | "online_only" = "online_only";
      let locationLabel = "Online only";
      let locationBonus = 0;

      if (pCity && eCity && pCity === eCity) {
        locationMatch = "same_city";
        locationLabel = `Same city: ${city}`;
        locationBonus = 8;
      } else if (pCountry && eCountry && pCountry === eCountry) {
        locationMatch = "same_country";
        locationLabel = `Same country: ${country}`;
        locationBonus = 4;
      }

      const canMeetInPerson =
        pref !== "online" &&
        (locationMatch === "same_city" ||
          (locationMatch === "same_country" && pref === "either"));

      const meetingMode: "In person or online" | "Online" = canMeetInPerson
        ? "In person or online"
        : "Online";

      const whyMatch: string[] = [];
      if (overlappingSkills.length > 0) {
        whyMatch.push(`Skills: ${overlappingSkills.slice(0, 3).join(", ")}`);
      } else {
        whyMatch.push(`Role: ${expert.profession} (${expert.category})`);
      }
      whyMatch.push(locationLabel);
      whyMatch.push(`${expert.pledgedHours} hrs pledged · ${expert.availability}`);

      const combinedScore = Math.min(99, score + locationBonus);

      return {
        expertId: expert.id,
        memberId: expert.memberId,
        name: expert.name,
        profession: expert.profession,
        location: expert.location,
        city: city || null,
        country: country || null,
        availability: expert.availability,
        pledgedHours: expert.pledgedHours,
        category: expert.category,
        skills: expert.skills,
        score: combinedScore,
        reason,
        locationMatch,
        locationLabel,
        canMeetInPerson,
        meetingMode,
        whyMatch,
      };
    })
    .sort((a, b) => b.score - a.score || (b.pledgedHours ?? 0) - (a.pledgedHours ?? 0))
    .slice(0, limit);
}

export function inferProblemCategory(text: string): string {
  const l = text.toLowerCase();
  if (/zoning|lawyer|legal|immigration|eviction|tenancy|tenant|landlord|rent|lease|housing|discrimination|rights|contract/.test(l))
    return "Legal & Advocacy";
  if (/mental|anxiety|depress|stress|trauma|wellbeing|psycholog|counsel|therapy|burnout|grief/.test(l))
    return "Mental Health";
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
  const recommended = deterministicRecommendExperts(experts, `${category} ${description}`, skillsNeeded, 4, category);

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
      validCategory,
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

    const aiPicked = candidates.find((c) => c.expertId === parsed.data.expertId);
    // Keep profession-family deterministic match dominant: AI cannot override a direct profession match
    const picked = aiPicked && top.score - aiPicked.score <= 10 ? aiPicked : top;
    const blendedScore = Math.min(98, Math.max(35, Math.round(0.65 * picked.score + 0.35 * parsed.data.score)));
    const reason = picked.expertId === aiPicked?.expertId ? parsed.data.reason : picked.reason;
    return {
      expertId: picked.expertId,
      mentorName: picked.name,
      score: blendedScore,
      reason,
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
