import { Router, type IRouter } from "express";
import { desc, eq, sql } from "drizzle-orm";
import { z } from "zod/v4";
import {
  aiToolsTable,
  communityMembersTable,
  db,
  directoryLinksTable,
  expertsTable,
  helpOffersTable,
  matchesTable,
  mentorshipApplicationsTable,
  mentorshipCirclesTable,
  needsTable,
  problemsTable,
  problemSolversTable,
  projectMembersTable,
  projectsTable,
} from "@workspace/db";
import { currentMember } from "../lib/community-service";
import {
  analyzeProblemWithAI,
  deterministicRecommendExperts,
  matchMentorshipWithAI,
} from "../lib/platform-ai";

const router: IRouter = Router();

// Combined Impact Overview (includes problems solved, active projects, mentorship matches, needs, experts, hours)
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
    skillsNeeded: z.array(z.string()).min(1).max(8),
    urgency: z.enum(["urgent", "soon", "flexible"]).default("soon"),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please complete all required problem fields." });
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
  const [projects, members, communityMembers] = await Promise.all([
    db.select().from(projectsTable).orderBy(desc(projectsTable.followersCount)),
    db.select().from(projectMembersTable),
    db.select({
      id: communityMembersTable.id,
      name: communityMembersTable.name,
      isDemo: communityMembersTable.isDemo,
    }).from(communityMembersTable),
  ]);

  const cmMap = new Map(communityMembers.map((m) => [m.id, m]));
  const membersByProject = new Map<number, Array<(typeof members)[number] & { isDemo: boolean }>>();
  for (const m of members) {
    const list = membersByProject.get(m.projectId) ?? [];
    const cm = m.memberId ? cmMap.get(m.memberId) : undefined;
    list.push({ ...m, isDemo: cm?.isDemo ?? false });
    membersByProject.set(m.projectId, list);
  }

  res.json(
    projects.map((p) => {
      const owner = p.memberId ? cmMap.get(p.memberId) : undefined;
      return {
        ...p,
        ownerName: owner?.name ?? p.teamMembers[0] ?? p.teamName,
        ownerIsDemo: owner?.isDemo ?? false,
        contributors: membersByProject.get(p.id) ?? [],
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

  const [contributors, communityMembers, experts] = await Promise.all([
    db.select().from(projectMembersTable).where(eq(projectMembersTable.projectId, projectId)),
    db
      .select({
        id: communityMembersTable.id,
        name: communityMembersTable.name,
        isDemo: communityMembersTable.isDemo,
      })
      .from(communityMembersTable),
    db.select().from(expertsTable),
  ]);

  const cmMap = new Map(communityMembers.map((m) => [m.id, m]));
  const owner = project.memberId ? cmMap.get(project.memberId) : undefined;
  const recommendedMentors = deterministicRecommendExperts(
    experts,
    `${project.title} ${project.problemSolved} ${project.category} ${project.techStack.join(" ")} ${project.needs.join(" ")}`,
    [...project.needs, ...project.techStack],
    4,
    project.category,
  );

  res.json({
    ...project,
    ownerName: owner?.name ?? project.teamMembers[0] ?? project.teamName,
    ownerIsDemo: owner?.isDemo ?? false,
    contributors: contributors.map((c) => ({
      ...c,
      isDemo: c.memberId ? (cmMap.get(c.memberId)?.isDemo ?? false) : false,
    })),
    recommendedMentors,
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
  const mentors = deterministicRecommendExperts(
    experts,
    `${project.title} ${project.problemSolved} ${project.category} ${project.techStack.join(" ")} ${project.needs.join(" ")}`,
    [...project.needs, ...project.techStack],
    4,
    project.category,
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
    tagline: z.string().min(6).max(200),
    problemSolved: z.string().min(10).max(800),
    teamName: z.string().min(2).max(120),
    currentMilestone: z.string().min(5).max(300),
    techStack: z.array(z.string()).min(1).max(8),
    needs: z.array(z.string()).min(1).max(8),
    category: z.string().min(2).max(80),
    progress: z.number().min(0).max(100).default(20),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Please complete all required project fields." });
    return;
  }

  const [created] = await db
    .insert(projectsTable)
    .values({
      ...parsed.data,
      memberId: member.id,
      teamMembers: [member.name],
      followersCount: 1,
      status: "active",
    })
    .returning();

  res.status(201).json({ ...created, contributors: [] });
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
