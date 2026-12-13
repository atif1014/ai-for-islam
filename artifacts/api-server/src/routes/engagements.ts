import { Router, type IRouter } from "express";
import { and, asc, desc, eq, gte, inArray, or } from "drizzle-orm";
import { z } from "zod/v4";
import {
  activityEventsTable,
  caseStudiesTable,
  communityMembersTable,
  db,
  engagementMeetingsTable,
  engagementsTable,
  engagementUpdatesTable,
  expertsTable,
  mentorshipCirclesTable,
  notificationsTable,
  problemsTable,
  projectMembersTable,
  projectsTable,
} from "@workspace/db";
import { currentMember } from "../lib/community-service";
import { getDemoPersonaKey } from "../lib/demo-personas";

const router: IRouter = Router();

function isJudgeMember(email: string): boolean {
  return getDemoPersonaKey(email) === "judge";
}

export async function isMemberOnProjectTeam(
  memberId: number,
  memberEmail: string,
  projectId: number,
): Promise<boolean> {
  if (isJudgeMember(memberEmail)) return true;

  const [project] = await db
    .select({ memberId: projectsTable.memberId })
    .from(projectsTable)
    .where(eq(projectsTable.id, projectId))
    .limit(1);
  if (!project) return false;
  if (project.memberId === memberId) return true;

  const [teamRow] = await db
    .select({ id: projectMembersTable.id, role: projectMembersTable.role })
    .from(projectMembersTable)
    .where(
      and(
        eq(projectMembersTable.projectId, projectId),
        eq(projectMembersTable.memberId, memberId),
        inArray(projectMembersTable.role, ["helper", "member"]),
      ),
    )
    .limit(1);
  if (teamRow) return true;

  const [engRow] = await db
    .select({ id: engagementsTable.id })
    .from(engagementsTable)
    .where(
      and(
        eq(engagementsTable.targetType, "project"),
        eq(engagementsTable.targetId, projectId),
        or(
          eq(engagementsTable.ownerMemberId, memberId),
          eq(engagementsTable.helperMemberId, memberId),
        ),
      ),
    )
    .limit(1);
  return Boolean(engRow);
}

async function canAccessEngagement(
  member: { id: number; email: string },
  engagement: typeof engagementsTable.$inferSelect,
): Promise<boolean> {
  if (isJudgeMember(member.email)) return true;
  if (engagement.ownerMemberId === member.id || engagement.helperMemberId === member.id) {
    return true;
  }
  if (engagement.targetType === "project") {
    return isMemberOnProjectTeam(member.id, member.email, engagement.targetId);
  }
  return false;
}

async function enrichEngagements(
  engagements: Array<typeof engagementsTable.$inferSelect>,
  viewer: { id: number; email: string },
) {
  if (engagements.length === 0) return [];

  const engIds = engagements.map((e) => e.id);
  const [meetings, updates, members, experts, projects, problems, circles] = await Promise.all([
    db
      .select()
      .from(engagementMeetingsTable)
      .where(inArray(engagementMeetingsTable.engagementId, engIds))
      .orderBy(asc(engagementMeetingsTable.startsAt)),
    db
      .select()
      .from(engagementUpdatesTable)
      .where(inArray(engagementUpdatesTable.engagementId, engIds))
      .orderBy(desc(engagementUpdatesTable.createdAt)),
    db.select().from(communityMembersTable),
    db.select().from(expertsTable),
    db.select({ id: projectsTable.id, title: projectsTable.title, status: projectsTable.status }).from(projectsTable),
    db.select({ id: problemsTable.id, title: problemsTable.title }).from(problemsTable),
    db.select({ id: mentorshipCirclesTable.id, title: mentorshipCirclesTable.title }).from(mentorshipCirclesTable),
  ]);

  const memberMap = new Map(members.map((m) => [m.id, m]));
  const expertByMember = new Map(
    experts.filter((e) => e.memberId !== null).map((e) => [e.memberId as number, e]),
  );
  const projectMap = new Map(projects.map((p) => [p.id, p]));
  const problemMap = new Map(problems.map((p) => [p.id, p.title]));
  const circleMap = new Map(circles.map((c) => [c.id, c.title]));

  const meetingsByEng = new Map<number, typeof meetings>();
  for (const m of meetings) {
    const list = meetingsByEng.get(m.engagementId) ?? [];
    list.push(m);
    meetingsByEng.set(m.engagementId, list);
  }

  const updatesByEng = new Map<number, typeof updates>();
  for (const u of updates) {
    const list = updatesByEng.get(u.engagementId) ?? [];
    list.push(u);
    updatesByEng.set(u.engagementId, list);
  }

  const viewerIsJudge = isJudgeMember(viewer.email);

  return engagements.map((eng) => {
    const owner = memberMap.get(eng.ownerMemberId);
    const helper = memberMap.get(eng.helperMemberId);
    const helperExpert = expertByMember.get(eng.helperMemberId);
    const referredMember = eng.referredMemberId ? memberMap.get(eng.referredMemberId) : undefined;

    let targetTitle = "Community initiative";
    let targetLink = "/projects";
    if (eng.targetType === "project") {
      const proj = projectMap.get(eng.targetId);
      targetTitle = proj?.title ?? `Project #${eng.targetId}`;
      targetLink = `/projects/${eng.targetId}`;
    } else if (eng.targetType === "problem") {
      targetTitle = problemMap.get(eng.targetId) ?? `Problem #${eng.targetId}`;
      targetLink = "/problems";
    } else if (eng.targetType === "circle") {
      targetTitle = circleMap.get(eng.targetId) ?? `Circle #${eng.targetId}`;
      targetLink = "/mentorship";
    }

    const engMeetings = (meetingsByEng.get(eng.id) ?? []).map((m) => ({
      ...m,
      proposedByName: memberMap.get(m.proposedByMemberId)?.name ?? "Team member",
      confirmedByName: m.confirmedByMemberId ? (memberMap.get(m.confirmedByMemberId)?.name ?? null) : null,
      attendees: [owner?.name ?? "Project lead", helper?.name ?? "Helper"],
    }));

    const engUpdates = (updatesByEng.get(eng.id) ?? []).map((u) => ({
      ...u,
      authorName: memberMap.get(u.authorMemberId)?.name ?? "Team member",
      authorIsDemo: memberMap.get(u.authorMemberId)?.isDemo ?? false,
    }));

    const hasConfirmedMeeting = engMeetings.some((m) => m.status === "confirmed" || m.status === "held");
    const hasHeldMeeting = engMeetings.some((m) => m.status === "held");
    const viewerRole: "owner" | "helper" | "judge" =
      eng.ownerMemberId === viewer.id
        ? "owner"
        : eng.helperMemberId === viewer.id
          ? "helper"
          : viewerIsJudge
            ? "judge"
            : "helper";

    let nextAction = "Propose a first meeting";
    if (eng.status === "completed") nextAction = "Completed";
    else if (eng.status === "didnt_work_out") nextAction = "Closed — didn't work out";
    else if (eng.status === "referred") nextAction = `Referred to ${eng.referredName || referredMember?.name || "another expert"}`;
    else if (hasHeldMeeting && engUpdates.length === 0) nextAction = "Add a post-meeting update";
    else if (hasHeldMeeting) nextAction = "Record outcome or schedule next meeting";
    else if (hasConfirmedMeeting) nextAction = "Confirm meeting held after call";
    else if (engMeetings.some((m) => m.status === "proposed")) nextAction = "Confirm proposed meeting";

    return {
      ...eng,
      targetTitle,
      targetLink,
      ownerName: owner?.name ?? "Project lead",
      ownerIsDemo: owner?.isDemo ?? false,
      helperName: helper?.name ?? "Helper",
      helperIsDemo: helper?.isDemo ?? false,
      helperProfession: helperExpert?.profession ?? "Community builder",
      referredMemberName: eng.referredName ?? referredMember?.name ?? null,
      viewerRole,
      hasConfirmedMeeting,
      hasHeldMeeting,
      nextAction,
      meetings: engMeetings,
      updates: engUpdates,
    };
  });
}

// ==================== ENGAGEMENTS & TRACKER (PRIVATE) ====================

// GET /api/engagements (optional ?projectId=X)
router.get("/engagements", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(403).json({ error: "Private tracker details are only available to the project team." });
    return;
  }

  const projectIdParam = req.query.projectId ? Number(req.query.projectId) : null;
  if (projectIdParam !== null) {
    if (!Number.isFinite(projectIdParam)) {
      res.status(400).json({ error: "Invalid projectId." });
      return;
    }
    const allowed = await isMemberOnProjectTeam(member.id, member.email, projectIdParam);
    if (!allowed) {
      res.status(403).json({
        error: "Only the project owner, accepted helpers, and evaluation judges can view private engagement details.",
      });
      return;
    }
    const rows = await db
      .select()
      .from(engagementsTable)
      .where(
        and(
          eq(engagementsTable.targetType, "project"),
          eq(engagementsTable.targetId, projectIdParam),
        ),
      )
      .orderBy(desc(engagementsTable.updatedAt));
    res.json(await enrichEngagements(rows, member));
    return;
  }

  const rows = isJudgeMember(member.email)
    ? await db.select().from(engagementsTable).orderBy(desc(engagementsTable.updatedAt))
    : await db
        .select()
        .from(engagementsTable)
        .where(
          or(
            eq(engagementsTable.ownerMemberId, member.id),
            eq(engagementsTable.helperMemberId, member.id),
          ),
        )
        .orderBy(desc(engagementsTable.updatedAt));

  res.json(await enrichEngagements(rows, member));
});

// GET /api/engagements/:id
router.get("/engagements/:id", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(403).json({ error: "Private engagement details are restricted to the project team." });
    return;
  }
  const engId = Number(req.params.id);
  if (!Number.isFinite(engId)) {
    res.status(400).json({ error: "Invalid engagement id." });
    return;
  }
  const [eng] = await db.select().from(engagementsTable).where(eq(engagementsTable.id, engId)).limit(1);
  if (!eng) {
    res.status(404).json({ error: "Engagement not found." });
    return;
  }
  if (!(await canAccessEngagement(member, eng))) {
    res.status(403).json({ error: "You do not have access to this private engagement." });
    return;
  }
  const [enriched] = await enrichEngagements([eng], member);
  res.json(enriched);
});

// POST /api/engagements/:id/meetings (propose meeting)
router.post("/engagements/:id/meetings", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(403).json({ error: "Sign in as a team member to propose a meeting." });
    return;
  }
  const engId = Number(req.params.id);
  const [eng] = await db.select().from(engagementsTable).where(eq(engagementsTable.id, engId)).limit(1);
  if (!eng) {
    res.status(404).json({ error: "Engagement not found." });
    return;
  }
  if (!(await canAccessEngagement(member, eng))) {
    res.status(403).json({ error: "Only the project team can schedule meetings for this engagement." });
    return;
  }

  const schema = z.object({
    meetingType: z.enum(["online", "in_person"]).default("online"),
    meetingLink: z.string().trim().max(500).nullable().optional(),
    place: z.string().trim().max(300).nullable().optional(),
    city: z.string().trim().max(120).nullable().optional(),
    startsAt: z.string().min(4),
    timezone: z.string().trim().min(2).max(80).default("America/Toronto"),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid meeting details." });
    return;
  }

  const startsDate = new Date(parsed.data.startsAt);
  if (Number.isNaN(startsDate.getTime())) {
    res.status(400).json({ error: "Please provide a valid meeting date and time." });
    return;
  }

  if (parsed.data.meetingType === "online" && !parsed.data.meetingLink?.trim()) {
    res.status(400).json({ error: "Please paste a Zoom, Google Meet, or Teams link for online meetings." });
    return;
  }
  if (parsed.data.meetingType === "in_person" && !parsed.data.place?.trim()) {
    res.status(400).json({ error: "Please enter a meeting place for in-person meetings." });
    return;
  }

  const [created] = await db
    .insert(engagementMeetingsTable)
    .values({
      engagementId: eng.id,
      proposedByMemberId: member.id,
      meetingType: parsed.data.meetingType,
      meetingLink: parsed.data.meetingLink?.trim() || null,
      place: parsed.data.place?.trim() || null,
      city: parsed.data.city?.trim() || null,
      startsAt: startsDate,
      timezone: parsed.data.timezone,
      status: "proposed",
    })
    .returning();

  await db
    .update(engagementsTable)
    .set({ updatedAt: new Date() })
    .where(eq(engagementsTable.id, eng.id));

  // Notify the other side
  const recipientId =
    member.id === eng.ownerMemberId ? eng.helperMemberId : eng.ownerMemberId;
  if (recipientId !== member.id) {
    await db.insert(notificationsTable).values({
      memberId: recipientId,
      kind: "meeting_proposed",
      title: `${member.name} proposed a ${parsed.data.meetingType === "online" ? "online" : "in-person"} meeting`,
      body: `Review and confirm the proposed time (${startsDate.toUTCString()}) in your Tracker.`,
      link: eng.targetType === "project" ? `/projects/${eng.targetId}` : "/tracker",
      read: false,
    });
  }

  res.status(201).json(created);
});

// PATCH /api/engagements/:id/meetings/:meetingId (confirm / cancel / mark_held)
router.patch("/engagements/:id/meetings/:meetingId", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(403).json({ error: "Sign in as a team member to update this meeting." });
    return;
  }
  const engId = Number(req.params.id);
  const meetingId = Number(req.params.meetingId);
  const [eng] = await db.select().from(engagementsTable).where(eq(engagementsTable.id, engId)).limit(1);
  if (!eng) {
    res.status(404).json({ error: "Engagement not found." });
    return;
  }
  if (!(await canAccessEngagement(member, eng))) {
    res.status(403).json({ error: "Only the project team can update meetings for this engagement." });
    return;
  }

  const [meeting] = await db
    .select()
    .from(engagementMeetingsTable)
    .where(
      and(
        eq(engagementMeetingsTable.id, meetingId),
        eq(engagementMeetingsTable.engagementId, eng.id),
      ),
    )
    .limit(1);
  if (!meeting) {
    res.status(404).json({ error: "Meeting not found." });
    return;
  }

  const schema = z.object({
    action: z.enum(["confirm", "cancel", "mark_held"]),
    side: z.enum(["owner", "helper"]).optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Action must be confirm, cancel, or mark_held." });
    return;
  }

  const now = new Date();
  const judge = isJudgeMember(member.email);

  if (parsed.data.action === "confirm") {
    if (meeting.proposedByMemberId === member.id && !judge) {
      res.status(403).json({ error: "The other party must confirm a meeting you proposed." });
      return;
    }
    const [updated] = await db
      .update(engagementMeetingsTable)
      .set({
        status: "confirmed",
        confirmedByMemberId: member.id,
        confirmedAt: now,
      })
      .where(eq(engagementMeetingsTable.id, meeting.id))
      .returning();

    if (meeting.proposedByMemberId !== member.id) {
      await db.insert(notificationsTable).values({
        memberId: meeting.proposedByMemberId,
        kind: "meeting_confirmed",
        title: `${member.name} confirmed your meeting`,
        body: `Your ${meeting.meetingType === "online" ? "online" : "in-person"} meeting is confirmed. View it in Upcoming meetings or Tracker.`,
        link: "/dashboard",
        read: false,
      });
    }
    res.json(updated);
    return;
  }

  if (parsed.data.action === "cancel") {
    const [updated] = await db
      .update(engagementMeetingsTable)
      .set({ status: "cancelled" })
      .where(eq(engagementMeetingsTable.id, meeting.id))
      .returning();
    res.json(updated);
    return;
  }

  // mark_held — two-sided confirmation
  let nextOwnerHeld = meeting.ownerHeldAt;
  let nextHelperHeld = meeting.helperHeldAt;

  if (member.id === eng.ownerMemberId || (judge && parsed.data.side === "owner")) {
    nextOwnerHeld = nextOwnerHeld ?? now;
  } else if (member.id === eng.helperMemberId || (judge && parsed.data.side === "helper")) {
    nextHelperHeld = nextHelperHeld ?? now;
  } else if (judge) {
    if (!nextOwnerHeld) nextOwnerHeld = now;
    else nextHelperHeld = now;
  }

  const nextStatus = nextOwnerHeld && nextHelperHeld ? "held" : meeting.status;

  const [updated] = await db
    .update(engagementMeetingsTable)
    .set({
      ownerHeldAt: nextOwnerHeld,
      helperHeldAt: nextHelperHeld,
      status: nextStatus,
    })
    .where(eq(engagementMeetingsTable.id, meeting.id))
    .returning();

  await db
    .update(engagementsTable)
    .set({ updatedAt: now })
    .where(eq(engagementsTable.id, eng.id));

  res.json(updated);
});

// GET /api/meetings/upcoming (confirmed future meetings for signed-in user)
router.get("/meetings/upcoming", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(403).json({ error: "Sign in to view your upcoming meetings." });
    return;
  }

  const myEngagements = isJudgeMember(member.email)
    ? await db.select().from(engagementsTable)
    : await db
        .select()
        .from(engagementsTable)
        .where(
          or(
            eq(engagementsTable.ownerMemberId, member.id),
            eq(engagementsTable.helperMemberId, member.id),
          ),
        );

  if (myEngagements.length === 0) {
    res.json([]);
    return;
  }

  const engIds = myEngagements.map((e) => e.id);
  const now = new Date();
  const [meetings, members, projects, problems, circles] = await Promise.all([
    db
      .select()
      .from(engagementMeetingsTable)
      .where(
        and(
          inArray(engagementMeetingsTable.engagementId, engIds),
          eq(engagementMeetingsTable.status, "confirmed"),
          gte(engagementMeetingsTable.startsAt, now),
        ),
      )
      .orderBy(asc(engagementMeetingsTable.startsAt)),
    db.select().from(communityMembersTable),
    db.select({ id: projectsTable.id, title: projectsTable.title }).from(projectsTable),
    db.select({ id: problemsTable.id, title: problemsTable.title }).from(problemsTable),
    db.select({ id: mentorshipCirclesTable.id, title: mentorshipCirclesTable.title }).from(mentorshipCirclesTable),
  ]);

  const engMap = new Map(myEngagements.map((e) => [e.id, e]));
  const memberMap = new Map(members.map((m) => [m.id, m.name]));
  const projectMap = new Map(projects.map((p) => [p.id, p.title]));
  const problemMap = new Map(problems.map((p) => [p.id, p.title]));
  const circleMap = new Map(circles.map((c) => [c.id, c.title]));

  res.json(
    meetings.map((m) => {
      const eng = engMap.get(m.engagementId)!;
      const targetTitle =
        eng.targetType === "project"
          ? (projectMap.get(eng.targetId) ?? `Project #${eng.targetId}`)
          : eng.targetType === "problem"
            ? (problemMap.get(eng.targetId) ?? `Problem #${eng.targetId}`)
            : (circleMap.get(eng.targetId) ?? `Circle #${eng.targetId}`);
      const targetLink =
        eng.targetType === "project"
          ? `/projects/${eng.targetId}`
          : eng.targetType === "problem"
            ? "/problems"
            : "/mentorship";
      const counterpartyId =
        eng.ownerMemberId === member.id ? eng.helperMemberId : eng.ownerMemberId;
      return {
        ...m,
        targetType: eng.targetType,
        targetId: eng.targetId,
        targetTitle,
        targetLink,
        counterpartyName: memberMap.get(counterpartyId) ?? "Team member",
        ownerName: memberMap.get(eng.ownerMemberId) ?? "Project lead",
        helperName: memberMap.get(eng.helperMemberId) ?? "Helper",
      };
    }),
  );
});

// POST /api/engagements/:id/updates (post-meeting update)
router.post("/engagements/:id/updates", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(403).json({ error: "Sign in as a team member to post an update." });
    return;
  }
  const engId = Number(req.params.id);
  const [eng] = await db.select().from(engagementsTable).where(eq(engagementsTable.id, engId)).limit(1);
  if (!eng) {
    res.status(404).json({ error: "Engagement not found." });
    return;
  }
  if (!(await canAccessEngagement(member, eng))) {
    res.status(403).json({ error: "Only the project team can add updates to this engagement." });
    return;
  }

  const schema = z.object({
    meetingId: z.coerce.number().int().positive().nullable().optional(),
    summary: z.string().trim().min(5, "Please write a short summary of what was discussed.").max(2000),
    nextStep: z.string().trim().max(600).optional().default(""),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid update." });
    return;
  }

  const [created] = await db
    .insert(engagementUpdatesTable)
    .values({
      engagementId: eng.id,
      meetingId: parsed.data.meetingId ?? null,
      authorMemberId: member.id,
      summary: parsed.data.summary,
      nextStep: parsed.data.nextStep,
    })
    .returning();

  await db
    .update(engagementsTable)
    .set({ updatedAt: new Date() })
    .where(eq(engagementsTable.id, eng.id));

  res.status(201).json({
    ...created,
    authorName: member.name,
    authorIsDemo: member.isDemo,
  });
});

// PATCH /api/engagements/:id/outcome
router.patch("/engagements/:id/outcome", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(403).json({ error: "Sign in as a team member to set the engagement outcome." });
    return;
  }
  const engId = Number(req.params.id);
  const [eng] = await db.select().from(engagementsTable).where(eq(engagementsTable.id, engId)).limit(1);
  if (!eng) {
    res.status(404).json({ error: "Engagement not found." });
    return;
  }
  if (!(await canAccessEngagement(member, eng))) {
    res.status(403).json({ error: "Only the project team can update this outcome." });
    return;
  }

  const schema = z.object({
    status: z.enum(["continuing", "didnt_work_out", "referred", "completed"]),
    outcomeReason: z.enum(["skills_mismatch", "timing", "scope_changed", "other"]).nullable().optional(),
    outcomeNote: z.string().trim().max(1500).nullable().optional(),
    referredMemberId: z.coerce.number().int().positive().nullable().optional(),
    referredName: z.string().trim().max(160).nullable().optional(),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid outcome." });
    return;
  }

  if (parsed.data.status === "didnt_work_out" && !parsed.data.outcomeReason) {
    res.status(400).json({ error: "Please pick a reason when marking Didn't work out." });
    return;
  }
  if (
    parsed.data.status === "referred" &&
    !parsed.data.referredMemberId &&
    !parsed.data.referredName?.trim()
  ) {
    res.status(400).json({ error: "Please pick an expert or enter the name of who you referred to." });
    return;
  }

  const now = new Date();
  const [updated] = await db
    .update(engagementsTable)
    .set({
      status: parsed.data.status,
      outcome: parsed.data.status,
      outcomeReason: parsed.data.outcomeReason ?? null,
      outcomeNote: parsed.data.outcomeNote?.trim() || null,
      referredMemberId: parsed.data.referredMemberId ?? null,
      referredName: parsed.data.referredName?.trim() || null,
      updatedAt: now,
      completedAt: parsed.data.status === "completed" ? now : eng.completedAt,
    })
    .where(eq(engagementsTable.id, eng.id))
    .returning();

  if (parsed.data.status === "completed" && eng.targetType === "project") {
    const [proj] = await db
      .update(projectsTable)
      .set({ status: "completed", progress: 100 })
      .where(eq(projectsTable.id, eng.targetId))
      .returning();

    if (proj) {
      await db.insert(activityEventsTable).values({
        type: "project_completed",
        actorMemberId: member.id,
        targetType: "project",
        targetId: proj.id,
        message: `${proj.title} completed`,
        isPublic: true,
      });
    }
  }

  const [enriched] = await enrichEngagements([updated], member);
  res.json(enriched);
});

// ==================== PUBLIC ACTIVITY FEED ====================

// GET /api/activity (PUBLIC — never contains meeting links or private notes)
router.get("/activity", async (req, res): Promise<void> => {
  const limitRaw = Number(req.query.limit ?? 30);
  const limit = Number.isFinite(limitRaw) ? Math.min(100, Math.max(1, limitRaw)) : 30;
  const typeFilter = typeof req.query.type === "string" && req.query.type !== "all" ? req.query.type : null;

  const events = typeFilter
    ? await db
        .select()
        .from(activityEventsTable)
        .where(and(eq(activityEventsTable.isPublic, true), eq(activityEventsTable.type, typeFilter)))
        .orderBy(desc(activityEventsTable.createdAt))
        .limit(limit)
    : await db
        .select()
        .from(activityEventsTable)
        .where(eq(activityEventsTable.isPublic, true))
        .orderBy(desc(activityEventsTable.createdAt))
        .limit(limit);

  res.json(
    events.map((e) => ({
      id: e.id,
      type: e.type,
      targetType: e.targetType,
      targetId: e.targetId,
      targetLink:
        e.targetType === "project"
          ? e.type === "case_study_published"
            ? `/projects/${e.targetId}/case-study`
            : `/projects/${e.targetId}`
          : e.targetType === "problem"
            ? "/problems"
            : "/mentorship",
      message: e.message,
      createdAt: e.createdAt,
    })),
  );
});

// ==================== CASE STUDIES (PUBLIC READ, OWNER WRITE) ====================

async function buildCaseStudyPayload(study: typeof caseStudiesTable.$inferSelect) {
  const [project] = await db
    .select()
    .from(projectsTable)
    .where(eq(projectsTable.id, study.projectId))
    .limit(1);

  const [contributors, engagements] = await Promise.all([
    db.select().from(projectMembersTable).where(eq(projectMembersTable.projectId, study.projectId)),
    db
      .select()
      .from(engagementsTable)
      .where(
        and(
          eq(engagementsTable.targetType, "project"),
          eq(engagementsTable.targetId, study.projectId),
        ),
      ),
  ]);

  const engIds = engagements.map((e) => e.id);
  const meetings =
    engIds.length > 0
      ? await db
          .select({
            id: engagementMeetingsTable.id,
            startsAt: engagementMeetingsTable.startsAt,
            status: engagementMeetingsTable.status,
          })
          .from(engagementMeetingsTable)
          .where(inArray(engagementMeetingsTable.engagementId, engIds))
          .orderBy(asc(engagementMeetingsTable.startsAt))
      : [];

  const nonCancelledMeetings = meetings.filter((m) => m.status !== "cancelled");
  const authors = [
    ...(project?.teamMembers ?? []).map((name) => ({ name, role: "Core team" })),
    ...contributors
      .filter((c) => c.role === "helper" || c.role === "member")
      .map((c) => ({ name: c.memberName, role: c.role === "helper" ? "Expert contributor" : "Team member" })),
  ];

  // Deduplicate authors by name
  const uniqueAuthors = Array.from(new Map(authors.map((a) => [a.name, a])).values());

  return {
    ...study,
    projectTitle: project?.title ?? `Project #${study.projectId}`,
    projectTagline: project?.tagline ?? "",
    projectCategory: project?.category ?? "Community Impact",
    projectCity: project?.city ?? null,
    projectCountry: project?.country ?? null,
    authors: uniqueAuthors,
    meetingCount: nonCancelledMeetings.length,
    firstMeetingAt: nonCancelledMeetings[0]?.startsAt ?? null,
    lastMeetingAt: nonCancelledMeetings[nonCancelledMeetings.length - 1]?.startsAt ?? null,
    completedAt:
      engagements.find((e) => e.completedAt)?.completedAt ?? study.publishedAt,
  };
}

// GET /api/case-studies (PUBLIC)
router.get("/case-studies", async (_req, res): Promise<void> => {
  const studies = await db
    .select()
    .from(caseStudiesTable)
    .orderBy(desc(caseStudiesTable.publishedAt));

  const enriched = await Promise.all(studies.map(buildCaseStudyPayload));
  res.json(enriched);
});

// GET /api/projects/:id/case-study (PUBLIC)
router.get("/projects/:id/case-study", async (req, res): Promise<void> => {
  const projectId = Number(req.params.id);
  if (!Number.isFinite(projectId)) {
    res.status(400).json({ error: "Invalid project id." });
    return;
  }
  const [study] = await db
    .select()
    .from(caseStudiesTable)
    .where(eq(caseStudiesTable.projectId, projectId))
    .limit(1);

  if (!study) {
    res.status(404).json({ error: "No case study published for this project yet." });
    return;
  }
  res.json(await buildCaseStudyPayload(study));
});

// POST /api/projects/:id/case-study (owner or judge only)
router.post("/projects/:id/case-study", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(403).json({ error: "Sign in as the project owner to publish a case study." });
    return;
  }
  const projectId = Number(req.params.id);
  if (!Number.isFinite(projectId)) {
    res.status(400).json({ error: "Invalid project id." });
    return;
  }
  const [project] = await db
    .select()
    .from(projectsTable)
    .where(eq(projectsTable.id, projectId))
    .limit(1);
  if (!project) {
    res.status(404).json({ error: "Project not found." });
    return;
  }

  if (project.memberId !== member.id && !isJudgeMember(member.email)) {
    res.status(403).json({ error: "Only the project owner can publish a case study." });
    return;
  }

  const schema = z.object({
    problem: z.string().trim().min(10).max(3000),
    mainIssue: z.string().trim().min(10).max(2000),
    approach: z.string().trim().min(10).max(3000),
    toolsUsed: z.array(z.string().trim().min(1)).default([]),
    outcome: z.string().trim().min(10).max(3000),
    lessonsLearned: z.string().trim().min(10).max(2500),
    communityImpact: z.string().trim().min(10).max(2500),
    teamSummary: z.string().trim().min(3).max(1500),
    timelineSummary: z.string().trim().min(3).max(1500),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Please complete all case study sections." });
    return;
  }

  const now = new Date();
  const [saved] = await db
    .insert(caseStudiesTable)
    .values({
      projectId: project.id,
      ...parsed.data,
      isDemo: member.isDemo,
      publishedAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: caseStudiesTable.projectId,
      set: {
        ...parsed.data,
        updatedAt: now,
      },
    })
    .returning();

  await db
    .update(projectsTable)
    .set({ status: "completed", progress: 100 })
    .where(eq(projectsTable.id, project.id));

  await db.insert(activityEventsTable).values({
    type: "case_study_published",
    actorMemberId: member.id,
    targetType: "project",
    targetId: project.id,
    message: `Case study published for ${project.title}`,
    isPublic: true,
  });

  res.status(201).json(await buildCaseStudyPayload(saved));
});

export default router;
