import { Router, type IRouter } from "express";
import { and, desc, eq, inArray, or, sql } from "drizzle-orm";
import { z } from "zod/v4";
import {
  communityMembersTable,
  db,
  expertsTable,
  helpOffersTable,
  mentorshipApplicationsTable,
  mentorshipCirclesTable,
  notificationsTable,
  problemsTable,
  problemSolversTable,
  projectMembersTable,
  projectsTable,
} from "@workspace/db";
import { currentMember } from "../lib/community-service";
import { DEMO_EMAIL } from "../lib/community-seed";
import { getDemoPersonaKey } from "../lib/demo-personas";

const router: IRouter = Router();

interface ResolvedTarget {
  title: string;
  link: string;
  ownerMemberId: number;
}

async function resolveTarget(
  targetType: "project" | "problem" | "circle",
  targetId: number,
): Promise<ResolvedTarget | null> {
  const getFallbackOwnerId = async (): Promise<number | null> => {
    const [judge] = await db
      .select({ id: communityMembersTable.id })
      .from(communityMembersTable)
      .where(eq(communityMembersTable.email, DEMO_EMAIL))
      .limit(1);
    return judge?.id ?? null;
  };

  if (targetType === "project") {
    const [project] = await db
      .select()
      .from(projectsTable)
      .where(eq(projectsTable.id, targetId))
      .limit(1);
    if (!project) return null;
    const ownerId = project.memberId ?? (await getFallbackOwnerId());
    if (!ownerId) return null;
    return {
      title: project.title,
      link: `/projects/${project.id}`,
      ownerMemberId: ownerId,
    };
  }

  if (targetType === "problem") {
    const [problem] = await db
      .select()
      .from(problemsTable)
      .where(eq(problemsTable.id, targetId))
      .limit(1);
    if (!problem) return null;
    const ownerId = problem.memberId ?? (await getFallbackOwnerId());
    if (!ownerId) return null;
    return {
      title: problem.title,
      link: "/problems",
      ownerMemberId: ownerId,
    };
  }

  const [circle] = await db
    .select()
    .from(mentorshipCirclesTable)
    .where(eq(mentorshipCirclesTable.id, targetId))
    .limit(1);
  if (!circle) return null;

  let ownerId: number | null = null;
  if (circle.mentorExpertId) {
    const [expert] = await db
      .select({ memberId: expertsTable.memberId })
      .from(expertsTable)
      .where(eq(expertsTable.id, circle.mentorExpertId))
      .limit(1);
    ownerId = expert?.memberId ?? null;
  }
  ownerId = ownerId ?? (await getFallbackOwnerId());
  if (!ownerId) return null;

  return {
    title: circle.title,
    link: "/mentorship",
    ownerMemberId: ownerId,
  };
}

// POST /api/help-offers
router.post("/help-offers", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in or try a demo account to offer help." });
    return;
  }

  const schema = z.object({
    targetType: z.enum(["project", "problem", "circle"]),
    targetId: z.coerce.number().int().positive(),
    message: z.string().trim().min(5, "Please include a short message (at least 5 characters).").max(1500),
    skills: z.string().trim().max(400).optional().default(""),
    hoursPerWeek: z.coerce.number().int().min(1).max(60).nullable().optional(),
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Please complete the offer form." });
    return;
  }

  const target = await resolveTarget(parsed.data.targetType, parsed.data.targetId);
  if (!target) {
    res.status(404).json({ error: "Target not found." });
    return;
  }

  // Prevent duplicate pending offer by same helper on same target
  const [duplicate] = await db
    .select({ id: helpOffersTable.id })
    .from(helpOffersTable)
    .where(
      and(
        eq(helpOffersTable.targetType, parsed.data.targetType),
        eq(helpOffersTable.targetId, parsed.data.targetId),
        eq(helpOffersTable.helperMemberId, member.id),
        eq(helpOffersTable.status, "pending"),
      ),
    )
    .limit(1);

  if (duplicate) {
    res.status(409).json({
      error: "You already have a pending offer on this item. Check My offers to update or withdraw it.",
    });
    return;
  }

  const [created] = await db
    .insert(helpOffersTable)
    .values({
      targetType: parsed.data.targetType,
      targetId: parsed.data.targetId,
      helperMemberId: member.id,
      ownerMemberId: target.ownerMemberId,
      message: parsed.data.message,
      skills: parsed.data.skills,
      hoursPerWeek: parsed.data.hoursPerWeek ?? null,
      status: "pending",
    })
    .returning();

  // Notify owner if different from helper
  if (target.ownerMemberId !== member.id) {
    await db.insert(notificationsTable).values({
      memberId: target.ownerMemberId,
      kind: "offer_received",
      title: `New help offer on ${target.title}`,
      body: `${member.name} offered to help: "${parsed.data.message.slice(0, 140)}"`,
      link: "/requests",
      read: false,
    });
  }

  res.status(201).json({
    ...created,
    targetTitle: target.title,
    targetLink: target.link,
  });
});

// GET /api/help-offers
router.get("/help-offers", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to view your help offers." });
    return;
  }

  const offers = await db
    .select()
    .from(helpOffersTable)
    .where(
      or(
        eq(helpOffersTable.ownerMemberId, member.id),
        eq(helpOffersTable.helperMemberId, member.id),
      ),
    )
    .orderBy(desc(helpOffersTable.createdAt));

  const memberIds = Array.from(
    new Set(offers.flatMap((o) => [o.helperMemberId, o.ownerMemberId])),
  );

  const [members, experts, projects, problems, circles] = await Promise.all([
    memberIds.length > 0
      ? db.select().from(communityMembersTable).where(inArray(communityMembersTable.id, memberIds))
      : Promise.resolve([] as Array<typeof communityMembersTable.$inferSelect>),
    memberIds.length > 0
      ? db.select().from(expertsTable).where(inArray(expertsTable.memberId, memberIds))
      : Promise.resolve([] as Array<typeof expertsTable.$inferSelect>),
    db.select({ id: projectsTable.id, title: projectsTable.title }).from(projectsTable),
    db.select({ id: problemsTable.id, title: problemsTable.title }).from(problemsTable),
    db.select({ id: mentorshipCirclesTable.id, title: mentorshipCirclesTable.title }).from(mentorshipCirclesTable),
  ]);

  const memberMap = new Map(members.map((m) => [m.id, m]));
  const expertByMember = new Map(
    experts.filter((e) => e.memberId !== null).map((e) => [e.memberId as number, e]),
  );
  const projectMap = new Map(projects.map((p) => [p.id, p.title]));
  const problemMap = new Map(problems.map((p) => [p.id, p.title]));
  const circleMap = new Map(circles.map((c) => [c.id, c.title]));

  const enrich = (o: typeof helpOffersTable.$inferSelect) => {
    const helper = memberMap.get(o.helperMemberId);
    const owner = memberMap.get(o.ownerMemberId);
    const helperExpert = expertByMember.get(o.helperMemberId);
    let targetTitle = "Community item";
    let targetLink = "/projects";
    if (o.targetType === "project") {
      targetTitle = projectMap.get(o.targetId) ?? `Project #${o.targetId}`;
      targetLink = `/projects/${o.targetId}`;
    } else if (o.targetType === "problem") {
      targetTitle = problemMap.get(o.targetId) ?? `Problem #${o.targetId}`;
      targetLink = "/problems";
    } else if (o.targetType === "circle") {
      targetTitle = circleMap.get(o.targetId) ?? `Circle #${o.targetId}`;
      targetLink = "/mentorship";
    }

    return {
      ...o,
      targetTitle,
      targetLink,
      helperName: helper?.name ?? "Community member",
      helperIsDemo: helper?.isDemo ?? false,
      helperProfession: helperExpert?.profession ?? "Community builder",
      ownerName: owner?.name ?? "Project lead",
      ownerIsDemo: owner?.isDemo ?? false,
    };
  };

  const incoming = offers.filter((o) => o.ownerMemberId === member.id).map(enrich);
  const outgoing = offers.filter((o) => o.helperMemberId === member.id).map(enrich);
  const pendingIncomingCount = incoming.filter((o) => o.status === "pending").length;

  res.json({
    incoming,
    outgoing,
    pendingIncomingCount,
  });
});

// PATCH /api/help-offers/:id
router.patch("/help-offers/:id", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to update this offer." });
    return;
  }

  const offerId = Number(req.params.id);
  if (!Number.isFinite(offerId)) {
    res.status(400).json({ error: "Invalid offer id." });
    return;
  }

  const schema = z.object({
    status: z.enum(["accepted", "declined", "withdrawn"]),
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Status must be accepted, declined, or withdrawn." });
    return;
  }

  const [offer] = await db
    .select()
    .from(helpOffersTable)
    .where(eq(helpOffersTable.id, offerId))
    .limit(1);

  if (!offer) {
    res.status(404).json({ error: "Help offer not found." });
    return;
  }

  if (offer.status !== "pending") {
    res.status(409).json({ error: "This offer has already been decided." });
    return;
  }

  const nextStatus = parsed.data.status;
  const isJudge = getDemoPersonaKey(member.email) === "judge";

  if (nextStatus === "withdrawn") {
    if (offer.helperMemberId !== member.id) {
      res.status(403).json({ error: "Only the person who sent this offer can withdraw it." });
      return;
    }
  } else {
    if (offer.ownerMemberId !== member.id && !isJudge) {
      res.status(403).json({ error: "Only the project or circle owner can accept or decline this offer." });
      return;
    }
  }

  const decidedAt = new Date();
  const [updated] = await db
    .update(helpOffersTable)
    .set({ status: nextStatus, decidedAt })
    .where(eq(helpOffersTable.id, offer.id))
    .returning();

  const [helper] = await db
    .select()
    .from(communityMembersTable)
    .where(eq(communityMembersTable.id, offer.helperMemberId))
    .limit(1);

  const target = await resolveTarget(
    offer.targetType as "project" | "problem" | "circle",
    offer.targetId,
  );
  const targetTitle = target?.title ?? "this initiative";
  const targetLink = target?.link ?? "/projects";

  if (nextStatus === "accepted" && helper) {
    if (offer.targetType === "project") {
      await db
        .insert(projectMembersTable)
        .values({
          projectId: offer.targetId,
          memberId: helper.id,
          memberName: helper.name,
          role: "helper",
          note: offer.skills || offer.message.slice(0, 160),
        })
        .onConflictDoNothing();
    } else if (offer.targetType === "problem") {
      await db
        .insert(problemSolversTable)
        .values({
          problemId: offer.targetId,
          memberId: helper.id,
          solverName: helper.name,
          note: offer.message.slice(0, 200),
        })
        .onConflictDoNothing();

      await db
        .update(problemsTable)
        .set({ status: "in_progress" })
        .where(and(eq(problemsTable.id, offer.targetId), eq(problemsTable.status, "open")));
    } else if (offer.targetType === "circle") {
      const [circle] = await db
        .select()
        .from(mentorshipCirclesTable)
        .where(eq(mentorshipCirclesTable.id, offer.targetId))
        .limit(1);
      if (circle) {
        await db.insert(mentorshipApplicationsTable).values({
          memberId: helper.id,
          circleId: circle.id,
          applicantName: helper.name,
          applicantRole: "Community Member",
          track: circle.track,
          goals: offer.message,
          matchedMentorName: circle.mentorName,
          matchedExpertId: circle.mentorExpertId ?? null,
          matchScore: 95,
          matchReason: "Accepted into the mentorship circle by the mentor.",
          sessionRequested: false,
          status: "accepted",
        });
        if (circle.enrolledCount < circle.capacity) {
          await db
            .update(mentorshipCirclesTable)
            .set({ enrolledCount: sql`${mentorshipCirclesTable.enrolledCount} + 1` })
            .where(eq(mentorshipCirclesTable.id, circle.id));
        }
      }
    }

    await db.insert(notificationsTable).values({
      memberId: helper.id,
      kind: "offer_accepted",
      title: `Your offer to help ${targetTitle} was accepted`,
      body: `${member.name} accepted your offer and added you to the team.`,
      link: targetLink,
      read: false,
    });
  } else if (nextStatus === "declined" && helper) {
    await db.insert(notificationsTable).values({
      memberId: helper.id,
      kind: "offer_declined",
      title: `Update on your offer to help ${targetTitle}`,
      body: `${member.name} declined this offer for now. Thank you for offering your skills.`,
      link: "/requests",
      read: false,
    });
  }

  res.json({
    ...updated,
    targetTitle,
    targetLink,
  });
});

// GET /api/notifications
router.get("/notifications", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to view notifications." });
    return;
  }

  const notifications = await db
    .select()
    .from(notificationsTable)
    .where(eq(notificationsTable.memberId, member.id))
    .orderBy(desc(notificationsTable.createdAt))
    .limit(30);

  const unreadCount = notifications.filter((n) => !n.read).length;
  res.json({ unreadCount, notifications });
});

// PATCH /api/notifications/:id/read
router.patch("/notifications/:id/read", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to update notifications." });
    return;
  }

  const notifId = Number(req.params.id);
  if (!Number.isFinite(notifId)) {
    res.status(400).json({ error: "Invalid notification id." });
    return;
  }

  const [updated] = await db
    .update(notificationsTable)
    .set({ read: true })
    .where(and(eq(notificationsTable.id, notifId), eq(notificationsTable.memberId, member.id)))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Notification not found." });
    return;
  }

  res.json(updated);
});

// POST /api/notifications/read-all
router.post("/notifications/read-all", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to update notifications." });
    return;
  }

  await db
    .update(notificationsTable)
    .set({ read: true })
    .where(and(eq(notificationsTable.memberId, member.id), eq(notificationsTable.read, false)));

  res.json({ ok: true });
});

export default router;
