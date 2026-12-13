import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import {
  CreateNeedBody,
  CreateNeedResponse,
  GetCommunityImpactResponse,
  GetCommunityInboxResponse,
  GetCommunitySessionResponse,
  GetNeedMatchesParams,
  GetNeedMatchesResponse,
  InviteExpertParams,
  InviteExpertResponse,
  ListExpertsResponse,
  ListNeedsResponse,
  LogMatchHoursBody,
  LogMatchHoursParams,
  LogMatchHoursResponse,
  RespondToMatchBody,
  RespondToMatchParams,
  RespondToMatchResponse,
  SaveExpertProfileBody,
  SaveExpertProfileResponse,
  StructureNeedBody,
  StructureNeedResponse,
} from "@workspace/api-zod";
import {
  db,
  expertsTable,
  matchesTable,
  needsTable,
} from "@workspace/db";
import {
  currentMember,
  expertView,
  getNeedAndMatch,
  inferCategory,
  logHours,
  memberInbox,
  needView,
  rankedMatches,
  structureCommunityNeed,
} from "../lib/community-service";

const router: IRouter = Router();

router.get("/community/session", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to continue." });
    return;
  }
  const [expert] = await db
    .select({ id: expertsTable.id })
    .from(expertsTable)
    .where(eq(expertsTable.memberId, member.id))
    .limit(1);
  res.json(GetCommunitySessionResponse.parse({
    id: member.clerkId,
    email: member.email,
    name: member.name,
    isDemo: member.isDemo,
    expertId: expert?.id ?? null,
  }));
});

router.get("/community/impact", async (_req, res): Promise<void> => {
  const [needs, experts, matches] = await Promise.all([
    db.select().from(needsTable),
    db.select().from(expertsTable),
    db.select().from(matchesTable),
  ]);
  const categoryCounts = new Map<string, number>();
  for (const need of needs) {
    categoryCounts.set(need.category, (categoryCounts.get(need.category) ?? 0) + 1);
  }
  res.json(GetCommunityImpactResponse.parse({
    needsPosted: needs.length,
    matched: matches.filter((match) => ["invited", "accepted", "in_progress", "completed"].includes(match.status)).length,
    completed: needs.filter((need) => need.status === "completed").length,
    expertsJoined: experts.length,
    hoursPledged: Math.round(experts.reduce((sum, expert) => sum + expert.pledgedHours, 0) * 10) / 10,
    hoursGiven: Math.round(matches.reduce((sum, match) => sum + match.hoursGiven, 0) * 10) / 10,
    categories: [...categoryCounts.entries()]
      .map(([category, count]) => ({ category, count }))
      .sort((a, b) => b.count - a.count),
  }));
});

router.get("/community/experts", async (_req, res): Promise<void> => {
  const experts = await db.select().from(expertsTable).orderBy(desc(expertsTable.pledgedHours));
  res.json(ListExpertsResponse.parse(experts.map(expertView)));
});

router.post("/community/experts", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to share your skills." });
    return;
  }
  const parsed = SaveExpertProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const profile = parsed.data;
  const values = {
    memberId: member.id,
    name: profile.name,
    profession: profile.profession,
    skills: profile.skills,
    languages: profile.languages,
    location: profile.location,
    timezone: profile.timezone,
    availability: profile.availability,
    pledgedHours: profile.pledgedHours,
    bio: profile.bio,
    category: inferCategory(`${profile.profession} ${profile.skills.join(" ")}`),
    linkedinUrl: profile.linkedinUrl?.trim() || null,
    websiteUrl: profile.websiteUrl?.trim() || null,
    contactEmail: profile.contactEmail?.trim() || null,
    isDemo: member.isDemo,
  };
  const [expert] = await db
    .insert(expertsTable)
    .values(values)
    .onConflictDoUpdate({
      target: expertsTable.memberId,
      set: values,
    })
    .returning();
  res.json(SaveExpertProfileResponse.parse(expertView(expert)));
});

router.get("/community/needs", async (_req, res): Promise<void> => {
  const needs = await db.select().from(needsTable).orderBy(desc(needsTable.createdAt));
  res.json(ListNeedsResponse.parse(needs.map(needView)));
});

router.post("/community/needs/structure", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to structure a community need." });
    return;
  }
  const parsed = StructureNeedBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const brief = await structureCommunityNeed(parsed.data.description);
  res.json(StructureNeedResponse.parse(brief));
});

router.post("/community/needs", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to post a community need." });
    return;
  }
  const parsed = CreateNeedBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [need] = await db
    .insert(needsTable)
    .values({
      ...parsed.data,
      memberId: member.id,
      requesterName: member.name,
      status: "open",
    })
    .returning();
  res.status(201).json(CreateNeedResponse.parse(needView(need)));
});

router.get("/community/needs/:id/matches", async (req, res): Promise<void> => {
  const parsed = GetNeedMatchesParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [need] = await db
    .select()
    .from(needsTable)
    .where(eq(needsTable.id, parsed.data.id))
    .limit(1);
  if (!need) {
    res.status(404).json({ error: "Community need not found." });
    return;
  }
  res.json(GetNeedMatchesResponse.parse(await rankedMatches(need)));
});

router.get("/community/inbox", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to view your requests." });
    return;
  }
  res.json(GetCommunityInboxResponse.parse(await memberInbox(member.id)));
});

router.post("/community/matches/:id/invite", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to invite an expert." });
    return;
  }
  const parsed = InviteExpertParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const row = await getNeedAndMatch(parsed.data.id);
  if (!row) {
    res.status(404).json({ error: "Suggested match not found." });
    return;
  }
  if (row.need.memberId !== member.id) {
    res.status(403).json({ error: "Only the person who posted this need can invite an expert." });
    return;
  }
  if (!["suggested", "declined"].includes(row.match.status)) {
    res.status(409).json({ error: "This match already has an active response." });
    return;
  }
  const [match] = await db
    .update(matchesTable)
    .set({ status: "invited" })
    .where(eq(matchesTable.id, row.match.id))
    .returning();
  await db.update(needsTable).set({ status: "matched" }).where(eq(needsTable.id, row.need.id));
  res.status(201).json(InviteExpertResponse.parse({
    id: match.id,
    expertId: row.expert.id,
    expertName: row.expert.name,
    profession: row.expert.profession,
    skills: row.expert.skills,
    languages: row.expert.languages,
    location: row.expert.location,
    pledgedHours: row.expert.pledgedHours,
    score: match.score,
    reason: match.reason,
    status: match.status,
    needId: row.need.id,
    needTitle: row.need.title,
    estimatedHours: row.need.estimatedHours,
    hoursGiven: match.hoursGiven,
    isDemoExpert: row.expert.isDemo,
  }));
});

router.post("/community/matches/:id/respond", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to respond to a request." });
    return;
  }
  const params = RespondToMatchParams.safeParse(req.params);
  const body = RespondToMatchBody.safeParse(req.body);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const row = await getNeedAndMatch(params.data.id);
  if (!row) {
    res.status(404).json({ error: "Match not found." });
    return;
  }
  if (row.expert.memberId !== member.id) {
    res.status(403).json({ error: "Only the invited expert can respond." });
    return;
  }
  if (row.match.status !== "invited") {
    res.status(409).json({ error: "This invitation is no longer waiting for a response." });
    return;
  }
  const nextStatus = body.data.decision === "accept" ? "in_progress" : "declined";
  const [match] = await db
    .update(matchesTable)
    .set({ status: nextStatus })
    .where(eq(matchesTable.id, row.match.id))
    .returning();
  await db
    .update(needsTable)
    .set({ status: body.data.decision === "accept" ? "in_progress" : "open" })
    .where(eq(needsTable.id, row.need.id));
  res.json(RespondToMatchResponse.parse({
    id: match.id,
    expertId: row.expert.id,
    expertName: row.expert.name,
    profession: row.expert.profession,
    skills: row.expert.skills,
    languages: row.expert.languages,
    location: row.expert.location,
    pledgedHours: row.expert.pledgedHours,
    score: match.score,
    reason: match.reason,
    status: match.status,
    needId: row.need.id,
    needTitle: row.need.title,
    estimatedHours: row.need.estimatedHours,
    hoursGiven: match.hoursGiven,
    isDemoExpert: row.expert.isDemo,
  }));
});

router.post("/community/matches/:id/hours", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to log donated hours." });
    return;
  }
  const params = LogMatchHoursParams.safeParse(req.params);
  const body = LogMatchHoursBody.safeParse(req.body);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const result = await logHours(params.data.id, member.id, body.data.hours, body.data.note);
  if (!result) {
    res.status(404).json({ error: "Match not found." });
    return;
  }
  if (result === "forbidden") {
    res.status(403).json({ error: "Only the matched expert can log hours." });
    return;
  }
  res.json(LogMatchHoursResponse.parse({
    id: result.match.id,
    expertId: result.expert.id,
    expertName: result.expert.name,
    profession: result.expert.profession,
    skills: result.expert.skills,
    languages: result.expert.languages,
    location: result.expert.location,
    pledgedHours: result.expert.pledgedHours,
    score: result.match.score,
    reason: result.match.reason,
    status: result.match.status,
    needId: result.need.id,
    needTitle: result.need.title,
    estimatedHours: result.need.estimatedHours,
    hoursGiven: result.match.hoursGiven,
    isDemoExpert: result.expert.isDemo,
  }));
});

export default router;
