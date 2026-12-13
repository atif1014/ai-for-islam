import { openai } from "@workspace/integrations-openai-ai-server";
import { getAuth } from "@clerk/express";
import type { Request } from "express";
import { and, desc, eq, inArray, or } from "drizzle-orm";
import { z } from "zod/v4";
import {
  communityMembersTable,
  db,
  expertsTable,
  hoursEntriesTable,
  matchesTable,
  needsTable,
} from "@workspace/db";
import type { NeedBrief } from "@workspace/api-zod";
import { DEMO_EMAIL, clerkClient } from "./community-seed";
import { isDemoEmail } from "./demo-personas";
import { logger } from "./logger";
import { rankExpertsDeterministic } from "./platform-ai";

const categories = [
  "Design & Technology",
  "Health & Medicine",
  "Business & Finance",
  "Education & Mentorship",
  "Legal & Advocacy",
  "Communications & Media",
  "Research & Impact",
  "Faith & Community",
  "Engineering & Operations",
];

const knownSkills: Array<{ category: string; terms: string[] }> = [
  { category: "Design & Technology", terms: ["website", "web development", "donation page", "design", "technology", "software", "app", "security", "privacy"] },
  { category: "Health & Medicine", terms: ["doctor", "medicine", "health", "medical", "wellbeing", "psychology", "clinic"] },
  { category: "Business & Finance", terms: ["budget", "finance", "bookkeeping", "fundraising", "grant", "donor", "business", "accounting"] },
  { category: "Education & Mentorship", terms: ["student", "mentor", "school", "college", "tutor", "scholarship", "essay", "teacher", "career"] },
  { category: "Legal & Advocacy", terms: ["lawyer", "legal", "contract", "agreement", "policy", "rights"] },
  { category: "Communications & Media", terms: ["brand", "copywriting", "social media", "video", "story", "campaign", "communications"] },
  { category: "Research & Impact", terms: ["data", "report", "survey", "impact", "research", "measure"] },
  { category: "Faith & Community", terms: ["islamic", "quran", "arabic", "masjid", "mosque", "faith", "community circle"] },
  { category: "Engineering & Operations", terms: ["facility", "building", "space", "engineering", "operations", "project planning", "accessibility"] },
];

const briefSchema = z.object({
  title: z.string().min(4).max(100),
  category: z.string().min(2).max(80),
  skillsRequired: z.array(z.string().min(2)).min(1).max(8),
  urgency: z.enum(["urgent", "soon", "flexible"]),
  estimatedHours: z.number().min(1).max(80),
  firstStep: z.string().min(8).max(220),
});

type CurrentMember = typeof communityMembersTable.$inferSelect;
type CurrentNeed = typeof needsTable.$inferSelect;
type CurrentExpert = typeof expertsTable.$inferSelect;

export async function currentMember(request: Request): Promise<CurrentMember | null> {
  const clerkUserId = getAuth(request).userId;
  if (!clerkUserId) return null;

  const clerkUser = await clerkClient.users.getUser(clerkUserId);
  const email = clerkUser.emailAddresses.find(
    (address) => address.id === clerkUser.primaryEmailAddressId,
  )?.emailAddress ?? clerkUser.emailAddresses[0]?.emailAddress;
  if (!email) return null;

  const name =
    [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(" ") ||
    email.split("@")[0] ||
    "Community member";
  const isDemo = isDemoEmail(email);
  const [member] = await db
    .insert(communityMembersTable)
    .values({ clerkId: clerkUserId, email, name, isDemo })
    .onConflictDoUpdate({
      target: communityMembersTable.clerkId,
      set: { email, name, isDemo },
    })
    .returning();
  return member ?? null;
}

export function expertView(expert: CurrentExpert) {
  return {
    id: expert.id,
    name: expert.name,
    profession: expert.profession,
    skills: expert.skills,
    languages: expert.languages,
    location: expert.location,
    timezone: expert.timezone,
    availability: expert.availability,
    pledgedHours: expert.pledgedHours,
    bio: expert.bio,
    category: expert.category,
    linkedinUrl: expert.linkedinUrl ?? null,
    websiteUrl: expert.websiteUrl ?? null,
    contactEmail: expert.contactEmail ?? null,
    isDemo: expert.isDemo,
  };
}

export function needView(need: CurrentNeed) {
  return {
    id: need.id,
    requesterName: need.requesterName,
    organization: need.organization,
    description: need.description,
    title: need.title,
    category: need.category,
    skillsRequired: need.skillsRequired,
    urgency: need.urgency,
    estimatedHours: need.estimatedHours,
    firstStep: need.firstStep,
    status: need.status,
    createdAt: need.createdAt,
  };
}

export function inferCategory(text: string): string {
  const normalized = text.toLowerCase();
  let bestCategory = "Faith & Community";
  let bestScore = 0;
  for (const row of knownSkills) {
    const score = row.terms.reduce(
      (sum, term) => sum + (normalized.includes(term) ? 1 : 0),
      0,
    );
    if (score > bestScore) {
      bestScore = score;
      bestCategory = row.category;
    }
  }
  return bestCategory;
}

export function fallbackBrief(description: string): NeedBrief {
  const category = inferCategory(description);
  const skillMap: Record<string, string[]> = {
    "Design & Technology": ["Digital product planning", "Web development", "Accessibility"],
    "Health & Medicine": ["Health education", "Community outreach", "Mentorship"],
    "Business & Finance": ["Financial planning", "Budgeting", "Fundraising"],
    "Education & Mentorship": ["Mentorship", "Teaching", "Career guidance"],
    "Legal & Advocacy": ["Legal research", "Policy writing", "Community advocacy"],
    "Communications & Media": ["Copywriting", "Storytelling", "Community outreach"],
    "Research & Impact": ["Research", "Data analysis", "Impact measurement"],
    "Faith & Community": ["Community engagement", "Program planning", "Facilitation"],
    "Engineering & Operations": ["Project planning", "Facilities assessment", "Operations"],
  };
  const firstSentence = description.trim().split(/[.!?]/, 1)[0] ?? description;
  const title = firstSentence.length > 68
    ? `${firstSentence.slice(0, 65).trimEnd()}…`
    : firstSentence;
  const urgency = /before|deadline|urgent|asap|last ten|last 10|tonight|this week/i.test(description)
    ? "urgent"
    : /soon|next month|in a few weeks|upcoming/i.test(description)
      ? "soon"
      : "flexible";
  const estimatedHours = /donation|website|page|platform|site/i.test(description)
    ? 8
    : /mentor|student|career|tutor/i.test(description)
      ? 4
      : /review|check|feedback|consult/i.test(description)
        ? 3
        : 5;
  return {
    title: title || "Community support request",
    category,
    skillsRequired: skillMap[category] ?? skillMap["Faith & Community"],
    urgency,
    estimatedHours,
    firstStep: "Share your goal, any deadline, and what you have already tried so an expert can suggest a practical first step.",
    aiGenerated: false,
  };
}

export async function structureCommunityNeed(description: string): Promise<NeedBrief> {
  const fallback = fallbackBrief(description);
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-6.1-sol",
      max_completion_tokens: 8192,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `Convert a Muslim community's request for volunteer professional help into a concise structured brief. Do not invent details. Choose a category from this list: ${categories.join(", ")}. Return only a JSON object with title, category, skillsRequired (array), urgency (urgent, soon, or flexible), estimatedHours (number 1–80), and firstStep (one practical next action).`,
        },
        { role: "user", content: description },
      ],
    });
    const content = response.choices[0]?.message.content;
    if (!content) return fallback;
    const parsed = briefSchema.safeParse(JSON.parse(content));
    if (!parsed.success) return fallback;
    return { ...parsed.data, aiGenerated: true };
  } catch (error) {
    logger.warn({ error }, "AI brief generation failed; using the fallback brief");
    return fallback;
  }
}

async function aiReasons(
  need: CurrentNeed,
  experts: CurrentExpert[],
  scores: number[],
): Promise<Map<number, { score: number; reason: string }>> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-6.1-sol",
      max_completion_tokens: 8192,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: "Rank the candidate Muslim professionals for this community request. Use only their listed skills, profession, availability, and the request. Return JSON {\"rankings\":[{\"expertId\":number,\"score\":integer 1-99,\"reason\":\"one concise sentence\"}]} with up to 8 candidates. Do not infer protected traits or religious knowledge; all candidates already opted into this Muslim community service.",
        },
        {
          role: "user",
          content: JSON.stringify({
            need: {
              title: need.title,
              category: need.category,
              skills: need.skillsRequired,
              urgency: need.urgency,
              hours: need.estimatedHours,
              description: need.description,
            },
            candidates: experts.map((expert, index) => ({
              expertId: expert.id,
              name: expert.name,
              profession: expert.profession,
              skills: expert.skills,
              languages: expert.languages,
              availability: expert.availability,
              scoreHint: scores[index],
            })),
          }),
        },
      ],
    });
    const content = response.choices[0]?.message.content;
    if (!content) return new Map();
    const rankingSchema = z.object({
      rankings: z.array(z.object({
        expertId: z.number(),
        score: z.number().min(1).max(99),
        reason: z.string().min(10).max(300),
      })).max(8),
    });
    const parsed = rankingSchema.safeParse(JSON.parse(content));
    if (!parsed.success) return new Map();
    return new Map(parsed.data.rankings.map((item) => [item.expertId, {
      score: Math.round(item.score),
      reason: item.reason,
    }]));
  } catch (error) {
    logger.warn({ error }, "AI expert ranking failed; using deterministic scores");
    return new Map();
  }
}

export async function rankedMatches(need: CurrentNeed) {
  const experts = await db.select().from(expertsTable).orderBy(desc(expertsTable.pledgedHours));
  const deterministic = rankExpertsDeterministic(
    experts,
    `${need.title} ${need.category} ${need.description}`,
    need.skillsRequired,
    need.category,
  );
  const detExperts = deterministic.map((d) => d.expert);
  const detScores = deterministic.map((d) => d.score);
  const aiRanking = await aiReasons(need, detExperts, detScores);
  const ranked = deterministic
    .map((det) => {
      const ai = aiRanking.get(det.expert.id);
      const blendedScore = ai
        ? Math.min(98, Math.max(35, Math.round(0.65 * det.score + 0.35 * ai.score)))
        : det.score;
      return {
        expert: det.expert,
        score: blendedScore,
        reason: ai?.reason ?? det.reason,
      };
    })
    .sort((a, b) => b.score - a.score || b.expert.pledgedHours - a.expert.pledgedHours)
    .slice(0, 8);

  for (const candidate of ranked) {
    await db.insert(matchesTable).values({
      needId: need.id,
      expertId: candidate.expert.id,
      score: candidate.score,
      reason: candidate.reason,
      status: "suggested",
      hoursGiven: 0,
    }).onConflictDoUpdate({
      target: [matchesTable.needId, matchesTable.expertId],
      set: { score: candidate.score, reason: candidate.reason },
    });
  }

  const persisted = await db
    .select({ match: matchesTable, expert: expertsTable })
    .from(matchesTable)
    .innerJoin(expertsTable, eq(matchesTable.expertId, expertsTable.id))
    .where(and(eq(matchesTable.needId, need.id), inArray(matchesTable.expertId, ranked.map(({ expert }) => expert.id))));
  return persisted
    .map(({ match, expert }) => ({
      id: match.id,
      expertId: expert.id,
      expertName: expert.name,
      profession: expert.profession,
      skills: expert.skills,
      languages: expert.languages,
      location: expert.location,
      pledgedHours: expert.pledgedHours,
      score: match.score,
      reason: match.reason,
      status: match.status,
      needId: need.id,
      needTitle: need.title,
      estimatedHours: need.estimatedHours,
      hoursGiven: match.hoursGiven,
      isDemoExpert: expert.isDemo,
    }))
    .sort((a, b) => b.score - a.score || b.pledgedHours - a.pledgedHours);
}

export async function memberInbox(memberId: number) {
  const rows = await db
    .select({ match: matchesTable, expert: expertsTable, need: needsTable })
    .from(matchesTable)
    .innerJoin(expertsTable, eq(matchesTable.expertId, expertsTable.id))
    .innerJoin(needsTable, eq(matchesTable.needId, needsTable.id))
    .where(or(eq(expertsTable.memberId, memberId), eq(needsTable.memberId, memberId)))
    .orderBy(desc(matchesTable.createdAt));
  return rows.map(({ match, expert, need }) => ({
    id: match.id,
    expertId: expert.id,
    expertName: expert.name,
    profession: expert.profession,
    skills: expert.skills,
    languages: expert.languages,
    location: expert.location,
    pledgedHours: expert.pledgedHours,
    score: match.score,
    reason: match.reason,
    status: match.status,
    needId: need.id,
    needTitle: need.title,
    estimatedHours: need.estimatedHours,
    hoursGiven: match.hoursGiven,
    isDemoExpert: expert.isDemo,
  }));
}

export async function getNeedAndMatch(id: number) {
  const [row] = await db
    .select({ match: matchesTable, expert: expertsTable, need: needsTable })
    .from(matchesTable)
    .innerJoin(expertsTable, eq(matchesTable.expertId, expertsTable.id))
    .innerJoin(needsTable, eq(matchesTable.needId, needsTable.id))
    .where(eq(matchesTable.id, id))
    .limit(1);
  return row ?? null;
}

export async function logHours(matchId: number, memberId: number, hours: number, note: string) {
  const row = await getNeedAndMatch(matchId);
  if (!row) return null;
  if (row.expert.memberId !== memberId) return "forbidden" as const;
  await db.insert(hoursEntriesTable).values({ matchId, memberId, hours, note });
  const total = row.match.hoursGiven + hours;
  const completed = total >= row.need.estimatedHours;
  const [updated] = await db
    .update(matchesTable)
    .set({ hoursGiven: total, status: completed ? "completed" : "in_progress" })
    .where(eq(matchesTable.id, matchId))
    .returning();
  await db
    .update(needsTable)
    .set({ status: completed ? "completed" : "in_progress" })
    .where(eq(needsTable.id, row.need.id));
  return { ...row, match: updated, need: { ...row.need, status: completed ? "completed" : "in_progress" } };
}
