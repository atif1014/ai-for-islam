import { Router, type IRouter } from "express";
import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod/v4";
import {
  aiToolsTable,
  caseStudiesTable,
  communityMembersTable,
  db,
  directoryLinksTable,
  engagementsTable,
  expertsTable,
  helpOffersTable,
  matchesTable,
  mentorshipApplicationsTable,
  mentorshipCirclesTable,
  needsTable,
  organizationsTable,
  problemsTable,
  problemSolversTable,
  projectMembersTable,
  projectsTable,
} from "@workspace/db";
import { currentMember } from "../lib/community-service";
import { getDemoPersonaKey } from "../lib/demo-personas";
import {
  analyzeProblemWithAI,
  deterministicRecommendExperts,
  matchMentorshipWithAI,
  recommendClosestMatches,
} from "../lib/platform-ai";
import { isMemberOnProjectTeam } from "./engagements";

const router: IRouter = Router();

const briefFieldsSchema = {
  problemSummary: z.string().trim().max(1500).nullable().optional(),
  affectedCommunity: z.string().trim().max(300).nullable().optional(),
  peopleAffectedEstimate: z.coerce.number().int().min(0).max(10_000_000).nullable().optional(),
  currentStatus: z.enum(["idea", "started", "stuck", "needs_scaling"]).nullable().optional(),
  triedBefore: z.string().trim().max(2000).nullable().optional(),
  helpSkills: z.array(z.string().trim().min(1)).max(12).nullable().optional(),
  hoursPerWeek: z.coerce.number().int().min(1).max(60).nullable().optional(),
  communityBenefit: z.string().trim().max(1200).nullable().optional(),
  city: z.string().trim().max(120).nullable().optional(),
  region: z.string().trim().max(120).nullable().optional(),
  country: z.string().trim().max(120).nullable().optional(),
  meetingPreference: z.enum(["online", "in_person", "either"]).nullable().optional(),
  timelineUrgency: z.string().trim().max(120).nullable().optional(),
};

function derivePublicStatus(
  projectStatus: string,
  projectEngagements: Array<{ status: string }>,
  activeHelpersCount: number,
): "open" | "matched_in_progress" | "completed" {
  if (
    projectStatus === "completed" ||
    projectEngagements.some((e) => e.status === "completed")
  ) {
    return "completed";
  }
  if (
    projectEngagements.some((e) => e.status === "active" || e.status === "continuing") ||
    activeHelpersCount > 0
  ) {
    return "matched_in_progress";
  }
  return "open";
}

// Combined Impact Overview
router.get("/platform/overview", async (_req, res): Promise<void> => {
  const [experts, needs, matches, problems, projects, circles, applications, [toolsRow], [dirRow], [acceptedOffersRow]] = await Promise.all([
    db.select().from(expertsTable),
    db.select().from(needsTable),
    db.select().from(matchesTable),
    db.select().from(problemsTable).orderBy(desc(problemsTable.createdAt)),
    db.select().from(projectsTable).orderBy(desc(projectsTable.followersCount)),
    db.select().from(mentorshipCirclesTable),
    db.select().from(mentorshipApplicationsTable),
    db.select({ count: sql<number>`COUNT(*)::int` }).from(aiToolsTable),
    db
      .select({
        verified: sql<number>`COUNT(*) FILTER (WHERE ${directoryLinksTable.verified} = true)::int`,
        total: sql<number>`COUNT(*)::int`,
      })
      .from(directoryLinksTable),
    db
      .select({
        accepted: sql<number>`COUNT(*) FILTER (WHERE ${helpOffersTable.status} = 'accepted')::int`,
      })
      .from(helpOffersTable),
  ]);

  const hoursPledged = experts.reduce((sum, e) => sum + Number(e.pledgedHours || 0), 0);
  const hoursGiven = matches.reduce((sum, m) => sum + Number(m.hoursGiven || 0), 0);
  const problemsSolved = problems.filter((p) => p.status === "solved").length;
  const problemsInProgress = problems.filter((p) => p.status === "in_progress").length;
  const activeProjects = projects.filter((p) => p.status !== "completed").length;
  const mentorshipMatches = applications.length + circles.reduce((sum, c) => sum + c.enrolledCount, 0);

  const categoryCounts = new Map<string, number>();
  for (const p of problems) {
    categoryCounts.set(p.category, (categoryCounts.get(p.category) ?? 0) + 1);
  }
  for (const n of needs) {
    categoryCounts.set(n.category, (categoryCounts.get(n.category) ?? 0) + 1);
  }

  const categories = Array.from(categoryCounts.entries())
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);

  res.json({
    expertsJoined: experts.length,
    needsPosted: needs.length,
    hoursPledged,
    hoursGiven,
    problemsTotal: problems.length,
    problemsSolved,
    problemsInProgress,
    activeProjects,
    mentorshipCircles: circles.length,
    mentorshipMatches,
    helpOffersAccepted: acceptedOffersRow?.accepted ?? 0,
    toolsCount: toolsRow?.count ?? 0,
    directoryVerified: dirRow?.verified ?? 0,
    directoryTotal: dirRow?.total ?? 0,
    categories,
  });
});

// ==================== PROBLEMS BOARD ====================

router.get("/platform/problems", async (_req, res): Promise<void> => {
  const [problems, solvers, experts] = await Promise.all([
    db.select().from(problemsTable).orderBy(desc(problemsTable.createdAt)),
    db.select().from(problemSolversTable),
    db.select().from(expertsTable),
  ]);

  const solversByProblem = new Map<number, typeof solvers>();
  for (const s of solvers) {
    const list = solversByProblem.get(s.problemId) ?? [];
    list.push(s);
    solversByProblem.set(s.problemId, list);
  }

  res.json(
    problems.map((p) => ({
      ...p,
      solvers: solversByProblem.get(p.id) ?? [],
      recommendedExperts: deterministicRecommendExperts(
        experts,
        `${p.title} ${p.category} ${p.description}`,
        p.skillsNeeded,
        3,
        p.category,
      ),
    })),
  );
});

router.post("/platform/problems/analyze", async (req, res): Promise<void> => {
  const schema = z.object({
    description: z.string().min(10).max(2000),
    organization: z.string().max(160).optional().default(""),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please describe the problem in at least 10 characters." });
    return;
  }

  const experts = await db.select().from(expertsTable);
  const breakdown = await analyzeProblemWithAI(parsed.data.description, parsed.data.organization, experts);
  res.json(breakdown);
});

router.post("/platform/problems", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to post a community problem." });
    return;
  }

  const schema = z.object({
    organization: z.string().min(2).max(160),
    category: z.string().min(2).max(80),
    title: z.string().min(4).max(160),
    description: z.string().min(10).max(2500),
    summary: z.string().min(5).max(500),
    rootCauses: z.array(z.string()).min(1).max(6),
    solutionPlan: z.array(z.string()).min(1).max(6),
    skillsNeeded: z.array(z.string()).min(1).max(10),
    urgency: z.enum(["urgent", "soon", "flexible"]).default("soon"),
    ...briefFieldsSchema,
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Please complete all required problem fields." });
    return;
  }

  const [created] = await db
    .insert(problemsTable)
    .values({
      ...parsed.data,
      memberId: member.id,
      authorName: member.name,
      status: "open",
    })
    .returning();

  const experts = await db.select().from(expertsTable);
  res.status(201).json({
    ...created,
    solvers: [],
    recommendedExperts: deterministicRecommendExperts(
      experts,
      `${created.title} ${created.category} ${created.description}`,
      created.skillsNeeded,
      3,
      created.category,
    ),
  });
});

router.post("/platform/problems/:id/take-on", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to join as a problem solver." });
    return;
  }
  const problemId = Number(req.params.id);
  if (!Number.isFinite(problemId)) {
    res.status(400).json({ error: "Invalid problem id." });
    return;
  }

  const note = typeof req.body?.note === "string" ? req.body.note.trim().slice(0, 300) : "Joining to help solve this challenge.";

  await db
    .insert(problemSolversTable)
    .values({
      problemId,
      memberId: member.id,
      solverName: member.name,
      note: note || "Joining to help solve this challenge.",
    })
    .onConflictDoNothing();

  const [problem] = await db.select().from(problemsTable).where(eq(problemsTable.id, problemId));
  if (problem && problem.status === "open") {
    await db.update(problemsTable).set({ status: "in_progress" }).where(eq(problemsTable.id, problemId));
  }

  const solvers = await db.select().from(problemSolversTable).where(eq(problemSolversTable.problemId, problemId));
  res.json({ ok: true, solvers });
});

router.patch("/platform/problems/:id/status", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to update problem status." });
    return;
  }
  const problemId = Number(req.params.id);
  const status = req.body?.status;
  if (!["open", "in_progress", "solved"].includes(status)) {
    res.status(400).json({ error: "Invalid status." });
    return;
  }

  const [updated] = await db
    .update(problemsTable)
    .set({ status })
    .where(eq(problemsTable.id, problemId))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Problem not found." });
    return;
  }
  res.json(updated);
});

// ==================== PROJECTS SHOWCASE ====================

router.get("/platform/projects", async (_req, res): Promise<void> => {
  const [projects, members, communityMembers, engagements, studies] = await Promise.all([
    db.select().from(projectsTable).orderBy(desc(projectsTable.followersCount)),
    db.select().from(projectMembersTable),
    db.select({
      id: communityMembersTable.id,
      name: communityMembersTable.name,
      isDemo: communityMembersTable.isDemo,
    }).from(communityMembersTable),
    db
      .select({
        targetType: engagementsTable.targetType,
        targetId: engagementsTable.targetId,
        status: engagementsTable.status,
      })
      .from(engagementsTable),
    db.select({ projectId: caseStudiesTable.projectId }).from(caseStudiesTable),
  ]);

  const cmMap = new Map(communityMembers.map((m) => [m.id, m]));
  const studySet = new Set(studies.map((s) => s.projectId));

  const membersByProject = new Map<number, Array<{ id: number; projectId: number; memberId: number | null; memberName: string; role: string; isDemo: boolean }>>();
  for (const m of members) {
    const list = membersByProject.get(m.projectId) ?? [];
    const cm = m.memberId ? cmMap.get(m.memberId) : undefined;
    list.push({
      id: m.id,
      projectId: m.projectId,
      memberId: m.memberId,
      memberName: m.memberName,
      role: m.role,
      isDemo: cm?.isDemo ?? false,
    });
    membersByProject.set(m.projectId, list);
  }

  const engsByProject = new Map<number, Array<{ status: string }>>();
  for (const e of engagements) {
    if (e.targetType !== "project") continue;
    const list = engsByProject.get(e.targetId) ?? [];
    list.push({ status: e.status });
    engsByProject.set(e.targetId, list);
  }

  res.json(
    projects.map((p) => {
      const owner = p.memberId ? cmMap.get(p.memberId) : undefined;
      const contribs = membersByProject.get(p.id) ?? [];
      const activeHelpersCount = contribs.filter((c) => c.role === "helper" || c.role === "member").length;
      const publicStatus = derivePublicStatus(p.status, engsByProject.get(p.id) ?? [], activeHelpersCount);
      return {
        ...p,
        ownerName: owner?.name ?? p.teamMembers[0] ?? p.teamName,
        ownerIsDemo: owner?.isDemo ?? false,
        publicStatus,
        hasCaseStudy: studySet.has(p.id),
        contributors: contribs,
      };
    }),
  );
});

router.get("/platform/projects/:id", async (req, res): Promise<void> => {
  const projectId = Number(req.params.id);
  if (!Number.isFinite(projectId)) {
    res.status(400).json({ error: "Invalid project id." });
    return;
  }

  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId)).limit(1);
  if (!project) {
    res.status(404).json({ error: "Project not found." });
    return;
  }

  const viewer = await currentMember(req);

  const [contributors, communityMembers, experts, projectEngagements, [studyRow]] = await Promise.all([
    db.select().from(projectMembersTable).where(eq(projectMembersTable.projectId, projectId)),
    db
      .select({
        id: communityMembersTable.id,
        name: communityMembersTable.name,
        isDemo: communityMembersTable.isDemo,
      })
      .from(communityMembersTable),
    db.select().from(expertsTable),
    db
      .select({ status: engagementsTable.status })
      .from(engagementsTable)
      .where(
        sql`${engagementsTable.targetType} = 'project' AND ${engagementsTable.targetId} = ${projectId}`,
      ),
    db
      .select({ id: caseStudiesTable.id })
      .from(caseStudiesTable)
      .where(eq(caseStudiesTable.projectId, projectId))
      .limit(1),
  ]);

  const cmMap = new Map(communityMembers.map((m) => [m.id, m]));
  const owner = project.memberId ? cmMap.get(project.memberId) : undefined;
  const combinedSkills = [
    ...(project.helpSkills ?? []),
    ...project.needs,
    ...project.techStack,
  ];
  const contextText = `${project.title} ${project.problemSummary ?? ""} ${project.problemSolved} ${project.category} ${combinedSkills.join(" ")}`;

  const recommendedMentors = deterministicRecommendExperts(
    experts,
    contextText,
    combinedSkills,
    4,
    project.category,
  );

  const closestMatches = recommendClosestMatches(experts, contextText, combinedSkills, {
    problemCategory: project.category,
    projectCity: project.city,
    projectCountry: project.country,
    meetingPreference: project.meetingPreference,
    limit: 5,
  });

  const activeHelpersCount = contributors.filter((c) => c.role === "helper" || c.role === "member").length;
  const publicStatus = derivePublicStatus(project.status, projectEngagements, activeHelpersCount);

  const isTeamMember = viewer
    ? await isMemberOnProjectTeam(viewer.id, viewer.email, projectId)
    : false;
  const isOwner = viewer
    ? project.memberId === viewer.id || getDemoPersonaKey(viewer.email) === "judge"
    : false;

  res.json({
    ...project,
    ownerName: owner?.name ?? project.teamMembers[0] ?? project.teamName,
    ownerIsDemo: owner?.isDemo ?? false,
    publicStatus,
    hasCaseStudy: Boolean(studyRow),
    isTeamMember,
    isOwner,
    // Public contributors expose names + roles only (no private meeting links/notes)
    contributors: contributors.map((c) => ({
      id: c.id,
      projectId: c.projectId,
      memberId: c.memberId,
      memberName: c.memberName,
      role: c.role,
      isDemo: c.memberId ? (cmMap.get(c.memberId)?.isDemo ?? false) : false,
    })),
    recommendedMentors,
    closestMatches,
  });
});

router.get("/platform/projects/:id/mentors", async (req, res): Promise<void> => {
  const projectId = Number(req.params.id);
  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId));
  if (!project) {
    res.status(404).json({ error: "Project not found." });
    return;
  }
  const experts = await db.select().from(expertsTable);
  const combinedSkills = [...(project.helpSkills ?? []), ...project.needs, ...project.techStack];
  const mentors = recommendClosestMatches(
    experts,
    `${project.title} ${project.problemSummary ?? ""} ${project.problemSolved} ${project.category} ${combinedSkills.join(" ")}`,
    combinedSkills,
    {
      problemCategory: project.category,
      projectCity: project.city,
      projectCountry: project.country,
      meetingPreference: project.meetingPreference,
      limit: 5,
    },
  );
  res.json(mentors);
});

router.post("/platform/projects", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to submit a project." });
    return;
  }

  const schema = z.object({
    title: z.string().min(3).max(120),
    tagline: z.string().min(4).max(200),
    problemSolved: z.string().min(10).max(1200),
    teamName: z.string().min(2).max(120),
    currentMilestone: z.string().min(4).max(300),
    techStack: z.array(z.string()).min(1).max(10),
    needs: z.array(z.string()).min(1).max(10),
    category: z.string().min(2).max(80),
    progress: z.coerce.number().min(0).max(100).default(20),
    ...briefFieldsSchema,
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Please complete all required project fields." });
    return;
  }

  const [memberOrg] = await db
    .select({ id: organizationsTable.id })
    .from(organizationsTable)
    .where(eq(organizationsTable.ownerMemberId, member.id))
    .limit(1);

  const [created] = await db
    .insert(projectsTable)
    .values({
      ...parsed.data,
      problemSummary: parsed.data.problemSummary ?? parsed.data.problemSolved,
      memberId: member.id,
      organizationId: memberOrg?.id ?? null,
      teamMembers: [member.name],
      followersCount: 1,
      status: "active",
    })
    .returning();

  res.status(201).json({
    ...created,
    ownerName: member.name,
    ownerIsDemo: member.isDemo,
    publicStatus: "open",
    hasCaseStudy: false,
    contributors: [],
  });
});

router.patch("/platform/projects/:id", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to edit this project." });
    return;
  }
  const projectId = Number(req.params.id);
  const [project] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId)).limit(1);
  if (!project) {
    res.status(404).json({ error: "Project not found." });
    return;
  }
  if (project.memberId !== member.id && getDemoPersonaKey(member.email) !== "judge") {
    res.status(403).json({ error: "Only the project owner can edit this project brief." });
    return;
  }

  const schema = z.object({
    title: z.string().min(3).max(120).optional(),
    tagline: z.string().min(4).max(200).optional(),
    problemSolved: z.string().min(10).max(1200).optional(),
    teamName: z.string().min(2).max(120).optional(),
    currentMilestone: z.string().min(4).max(300).optional(),
    techStack: z.array(z.string()).min(1).max(10).optional(),
    needs: z.array(z.string()).min(1).max(10).optional(),
    category: z.string().min(2).max(80).optional(),
    progress: z.coerce.number().min(0).max(100).optional(),
    ...briefFieldsSchema,
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid project fields." });
    return;
  }

  const [updated] = await db
    .update(projectsTable)
    .set(parsed.data)
    .where(eq(projectsTable.id, projectId))
    .returning();

  res.json(updated);
});

router.post("/platform/projects/:id/engage", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to follow or join a project." });
    return;
  }
  const projectId = Number(req.params.id);
  const role = req.body?.role;
  if (!["follower", "helper", "member"].includes(role)) {
    res.status(400).json({ error: "Role must be follower, helper, or member." });
    return;
  }
  const note = typeof req.body?.note === "string" ? req.body.note.trim().slice(0, 300) : "";

  await db
    .insert(projectMembersTable)
    .values({
      projectId,
      memberId: member.id,
      memberName: member.name,
      role,
      note,
    })
    .onConflictDoNothing();

  if (role === "follower") {
    await db
      .update(projectsTable)
      .set({ followersCount: sql`${projectsTable.followersCount} + 1` })
      .where(eq(projectsTable.id, projectId));
  }

  const [updated] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId));
  const contributors = await db
    .select()
    .from(projectMembersTable)
    .where(eq(projectMembersTable.projectId, projectId));
  res.json({ ...updated, contributors });
});

// ==================== MENTORSHIP PROGRAM ====================

router.get("/platform/mentorship/circles", async (_req, res): Promise<void> => {
  const circles = await db.select().from(mentorshipCirclesTable).orderBy(mentorshipCirclesTable.id);
  res.json(circles);
});

router.get("/platform/mentorship/applications", async (_req, res): Promise<void> => {
  const apps = await db
    .select()
    .from(mentorshipApplicationsTable)
    .orderBy(desc(mentorshipApplicationsTable.createdAt));
  res.json(apps);
});

router.post("/platform/mentorship/apply", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to apply for mentorship." });
    return;
  }

  const schema = z.object({
    applicantRole: z.string().min(2).max(120),
    track: z.string().min(2).max(80),
    goals: z.string().min(10).max(1000),
    circleId: z.number().nullable().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please share your role, track, and mentorship goals." });
    return;
  }

  const experts = await db.select().from(expertsTable);
  const aiMatch = await matchMentorshipWithAI(
    parsed.data.track,
    parsed.data.applicantRole,
    parsed.data.goals,
    experts,
  );

  if (parsed.data.circleId) {
    await db
      .update(mentorshipCirclesTable)
      .set({ enrolledCount: sql`${mentorshipCirclesTable.enrolledCount} + 1` })
      .where(eq(mentorshipCirclesTable.id, parsed.data.circleId));
  }

  const [created] = await db
    .insert(mentorshipApplicationsTable)
    .values({
      memberId: member.id,
      circleId: parsed.data.circleId ?? null,
      applicantName: member.name,
      applicantRole: parsed.data.applicantRole,
      track: parsed.data.track,
      goals: parsed.data.goals,
      matchedMentorName: aiMatch.mentorName,
      matchedExpertId: aiMatch.expertId,
      matchScore: aiMatch.score,
      matchReason: aiMatch.reason,
      sessionRequested: false,
      status: "matched",
    })
    .returning();

  res.status(201).json({ ...created, aiPowered: aiMatch.aiPowered });
});

router.post("/platform/mentorship/applications/:id/session", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to request a mentorship session." });
    return;
  }
  const appId = Number(req.params.id);
  const [updated] = await db
    .update(mentorshipApplicationsTable)
    .set({ sessionRequested: true, status: "session_requested" })
    .where(eq(mentorshipApplicationsTable.id, appId))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Application not found." });
    return;
  }
  res.json(updated);
});

export default router;
