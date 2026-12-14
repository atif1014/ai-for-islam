import { Router, type IRouter } from "express";
import { and, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod/v4";
import {
  activityEventsTable,
  communityMembersTable,
  db,
  engagementsTable,
  feedLikesTable,
  feedPostsTable,
  feedRepliesTable,
  notificationsTable,
  projectMembersTable,
  projectsTable,
  volunteerApplicationsTable,
  volunteerRolesTable,
  workshopsTable,
} from "@workspace/db";
import { currentMember } from "../lib/community-service";
import { getDemoPersonaKey } from "../lib/demo-personas";

const router: IRouter = Router();

function roleBadgeFor(role: string | null | undefined): string {
  if (role === "organization") return "Community centres & organizations";
  if (role === "expert") return "Experts";
  if (role === "student") return "Students & volunteers";
  return "Builder";
}

// ==================== COMMUNITY FEED ====================
router.get("/feed", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  const [posts, likes, replies] = await Promise.all([
    db.select().from(feedPostsTable).orderBy(desc(feedPostsTable.createdAt)).limit(50),
    db.select().from(feedLikesTable),
    db.select().from(feedRepliesTable).orderBy(feedRepliesTable.createdAt),
  ]);

  const memberIds = [
    ...new Set([
      ...posts.map((p) => p.authorMemberId),
      ...replies.map((r) => r.authorMemberId),
    ]),
  ];
  const members =
    memberIds.length > 0
      ? await db.select().from(communityMembersTable).where(inArray(communityMembersTable.id, memberIds))
      : [];
  const memberMap = new Map(members.map((m) => [m.id, m]));

  res.json(
    posts.map((p) => {
      const author = memberMap.get(p.authorMemberId);
      const postLikes = likes.filter((l) => l.postId === p.id);
      const postReplies = replies
        .filter((r) => r.postId === p.id)
        .map((r) => {
          const ra = memberMap.get(r.authorMemberId);
          return {
            id: r.id,
            postId: r.postId,
            body: r.body,
            createdAt: r.createdAt,
            authorName: ra?.name ?? "Community member",
            authorRole: roleBadgeFor(ra?.role),
            authorIsDemo: Boolean(ra?.isDemo),
          };
        });

      return {
        id: p.id,
        body: p.body,
        isDemo: p.isDemo,
        createdAt: p.createdAt,
        authorName: author?.name ?? "Community member",
        authorRole: roleBadgeFor(author?.role),
        authorIsDemo: Boolean(author?.isDemo),
        likesCount: postLikes.length,
        likedByMe: member ? postLikes.some((l) => l.memberId === member.id) : false,
        replies: postReplies,
      };
    }),
  );
});

router.post("/feed", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to post in the community feed." });
    return;
  }
  const parsed = z.object({ body: z.string().trim().min(1).max(500) }).safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Post must be between 1 and 500 characters." });
    return;
  }
  const [created] = await db
    .insert(feedPostsTable)
    .values({
      authorMemberId: member.id,
      body: parsed.data.body,
      isDemo: member.isDemo,
    })
    .returning();

  res.status(201).json({
    ...created,
    authorName: member.name,
    authorRole: roleBadgeFor(member.role),
    authorIsDemo: member.isDemo,
    likesCount: 0,
    likedByMe: false,
    replies: [],
  });
});

router.post("/feed/:id/like", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to like posts." });
    return;
  }
  const postId = Number(req.params.id);
  if (Number.isNaN(postId)) {
    res.status(400).json({ error: "Invalid post id." });
    return;
  }

  const [existing] = await db
    .select()
    .from(feedLikesTable)
    .where(and(eq(feedLikesTable.postId, postId), eq(feedLikesTable.memberId, member.id)))
    .limit(1);

  let liked: boolean;
  if (existing) {
    await db.delete(feedLikesTable).where(eq(feedLikesTable.id, existing.id));
    liked = false;
  } else {
    await db.insert(feedLikesTable).values({ postId, memberId: member.id }).onConflictDoNothing();
    liked = true;
  }

  const allLikes = await db.select().from(feedLikesTable).where(eq(feedLikesTable.postId, postId));
  res.json({ liked, likesCount: allLikes.length });
});

router.post("/feed/:id/replies", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to reply." });
    return;
  }
  const postId = Number(req.params.id);
  const parsed = z.object({ body: z.string().trim().min(1).max(500) }).safeParse(req.body);
  if (Number.isNaN(postId) || !parsed.success) {
    res.status(400).json({ error: "Reply must be between 1 and 500 characters." });
    return;
  }

  const [created] = await db
    .insert(feedRepliesTable)
    .values({
      postId,
      authorMemberId: member.id,
      body: parsed.data.body,
    })
    .returning();

  res.status(201).json({
    ...created,
    authorName: member.name,
    authorRole: roleBadgeFor(member.role),
    authorIsDemo: member.isDemo,
  });
});

// ==================== VOLUNTEER ROLES & APPLICATIONS ====================
async function canManageProjectRoles(memberId: number, isJudge: boolean, projectId: number): Promise<boolean> {
  if (isJudge) return true;
  const [proj] = await db.select().from(projectsTable).where(eq(projectsTable.id, projectId)).limit(1);
  if (proj?.memberId === memberId) return true;
  const [eng] = await db
    .select({ id: engagementsTable.id })
    .from(engagementsTable)
    .where(
      and(
        eq(engagementsTable.targetType, "project"),
        eq(engagementsTable.targetId, projectId),
        eq(engagementsTable.helperMemberId, memberId),
      ),
    )
    .limit(1);
  return Boolean(eng);
}

router.get("/volunteer-roles", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  const isJudge = member ? getDemoPersonaKey(member.email) === "judge" : false;
  const projectIdFilter = req.query.projectId ? Number(req.query.projectId) : null;

  const [roles, projects, apps] = await Promise.all([
    projectIdFilter && !Number.isNaN(projectIdFilter)
      ? db
          .select()
          .from(volunteerRolesTable)
          .where(eq(volunteerRolesTable.projectId, projectIdFilter))
          .orderBy(desc(volunteerRolesTable.createdAt))
      : db.select().from(volunteerRolesTable).orderBy(desc(volunteerRolesTable.createdAt)),
    db.select().from(projectsTable),
    db.select().from(volunteerApplicationsTable).orderBy(desc(volunteerApplicationsTable.createdAt)),
  ]);

  const memberIds = [
    ...new Set([
      ...roles.map((r) => r.postedByMemberId),
      ...apps.map((a) => a.applicantMemberId),
    ]),
  ];
  const members =
    memberIds.length > 0
      ? await db.select().from(communityMembersTable).where(inArray(communityMembersTable.id, memberIds))
      : [];
  const memberMap = new Map(members.map((m) => [m.id, m]));
  const projectMap = new Map(projects.map((p) => [p.id, p]));

  const enriched = await Promise.all(
    roles.map(async (role) => {
      const proj = projectMap.get(role.projectId);
      const poster = memberMap.get(role.postedByMemberId);
      const roleApps = apps.filter((a) => a.roleId === role.id);
      const canManage = member
        ? role.postedByMemberId === member.id ||
          (await canManageProjectRoles(member.id, isJudge, role.projectId))
        : false;

      const myApplication = member
        ? roleApps.find((a) => a.applicantMemberId === member.id) ?? null
        : null;

      return {
        ...role,
        projectTitle: proj?.title ?? "Community Project",
        posterName: poster?.name ?? "Project Lead",
        applicationsCount: roleApps.length,
        myApplication,
        canManage,
        applications: canManage
          ? roleApps.map((a) => {
              const appMember = memberMap.get(a.applicantMemberId);
              return {
                ...a,
                applicantName: appMember?.name ?? "Student",
                applicantSchool: appMember?.schoolOrMsa ?? null,
                applicantField: appMember?.fieldOfStudy ?? null,
              };
            })
          : [],
      };
    }),
  );

  res.json(enriched);
});

router.post("/volunteer-roles", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to post a volunteer role." });
    return;
  }
  const parsed = z
    .object({
      projectId: z.coerce.number().int().positive(),
      title: z.string().trim().min(3).max(160),
      description: z.string().trim().min(10).max(1000),
      skills: z.array(z.string().min(1)).default([]),
      hoursPerWeek: z.coerce.number().int().min(1).max(30).default(2),
      format: z.enum(["online", "in_person", "either"]).default("online"),
      city: z.string().max(100).optional().nullable(),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Please complete all fields." });
    return;
  }

  const isJudge = getDemoPersonaKey(member.email) === "judge";
  const allowed = await canManageProjectRoles(member.id, isJudge, parsed.data.projectId);
  if (!allowed) {
    res.status(403).json({ error: "Only the project owner or accepted project lead can post volunteer roles." });
    return;
  }

  const [created] = await db
    .insert(volunteerRolesTable)
    .values({
      projectId: parsed.data.projectId,
      postedByMemberId: member.id,
      title: parsed.data.title,
      description: parsed.data.description,
      skills: parsed.data.skills,
      hoursPerWeek: parsed.data.hoursPerWeek,
      format: parsed.data.format,
      city: parsed.data.city?.trim() || null,
      status: "open",
      isDemo: member.isDemo,
    })
    .returning();

  res.status(201).json(created);
});

router.post("/volunteer-roles/:id/apply", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to apply for volunteer roles." });
    return;
  }
  const roleId = Number(req.params.id);
  const parsed = z.object({ message: z.string().trim().min(5).max(800) }).safeParse(req.body);
  if (Number.isNaN(roleId) || !parsed.success) {
    res.status(400).json({ error: "Please include a short message about how you can help." });
    return;
  }

  const [role] = await db.select().from(volunteerRolesTable).where(eq(volunteerRolesTable.id, roleId)).limit(1);
  if (!role) {
    res.status(404).json({ error: "Volunteer role not found." });
    return;
  }

  const [dup] = await db
    .select()
    .from(volunteerApplicationsTable)
    .where(and(eq(volunteerApplicationsTable.roleId, roleId), eq(volunteerApplicationsTable.applicantMemberId, member.id)))
    .limit(1);
  if (dup) {
    res.status(409).json({ error: "You have already applied to this volunteer role." });
    return;
  }

  const [created] = await db
    .insert(volunteerApplicationsTable)
    .values({
      roleId,
      applicantMemberId: member.id,
      message: parsed.data.message,
      status: "pending",
    })
    .returning();

  await db.insert(notificationsTable).values({
    memberId: role.postedByMemberId,
    kind: "volunteer_applied",
    title: `${member.name} applied for ${role.title}`,
    body: parsed.data.message.slice(0, 160),
    link: `/projects/${role.projectId}`,
    read: false,
  });

  res.status(201).json(created);
});

router.patch("/volunteer-applications/:id", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in required." });
    return;
  }
  const appId = Number(req.params.id);
  const parsed = z.object({ status: z.enum(["accepted", "declined"]) }).safeParse(req.body);
  if (Number.isNaN(appId) || !parsed.success) {
    res.status(400).json({ error: "Invalid application update." });
    return;
  }

  const [app] = await db
    .select()
    .from(volunteerApplicationsTable)
    .where(eq(volunteerApplicationsTable.id, appId))
    .limit(1);
  if (!app) {
    res.status(404).json({ error: "Application not found." });
    return;
  }

  const [role] = await db.select().from(volunteerRolesTable).where(eq(volunteerRolesTable.id, app.roleId)).limit(1);
  if (!role) {
    res.status(404).json({ error: "Volunteer role not found." });
    return;
  }

  const isJudge = getDemoPersonaKey(member.email) === "judge";
  const allowed =
    role.postedByMemberId === member.id ||
    (await canManageProjectRoles(member.id, isJudge, role.projectId));
  if (!allowed) {
    res.status(403).json({ error: "Only the role poster or project lead can decide applications." });
    return;
  }

  const [updated] = await db
    .update(volunteerApplicationsTable)
    .set({ status: parsed.data.status, decidedAt: new Date() })
    .where(eq(volunteerApplicationsTable.id, appId))
    .returning();

  const [applicant] = await db
    .select()
    .from(communityMembersTable)
    .where(eq(communityMembersTable.id, app.applicantMemberId))
    .limit(1);
  const [proj] = await db.select().from(projectsTable).where(eq(projectsTable.id, role.projectId)).limit(1);

  if (parsed.data.status === "accepted" && applicant) {
    await db
      .insert(projectMembersTable)
      .values({
        projectId: role.projectId,
        memberId: applicant.id,
        memberName: applicant.name,
        role: "volunteer",
        note: role.title,
      })
      .onConflictDoNothing();

    await db.insert(notificationsTable).values({
      memberId: applicant.id,
      kind: "volunteer_accepted",
      title: `You were accepted for ${role.title}`,
      body: `${member.name} added you to the team on ${proj?.title ?? "the project"}.`,
      link: `/projects/${role.projectId}`,
      read: false,
    });

    await db.insert(activityEventsTable).values({
      type: "offer_accepted",
      actorMemberId: member.id,
      targetType: "project",
      targetId: role.projectId,
      message: `${applicant.name} joined ${proj?.title ?? "a project"} as volunteer (${role.title})`,
      isPublic: true,
    });
  }

  res.json(updated);
});

// ==================== WORKSHOPS & EVENTS ====================
router.get("/workshops", async (_req, res): Promise<void> => {
  const rows = await db
    .select()
    .from(workshopsTable)
    .orderBy(workshopsTable.selfPaced, workshopsTable.id);
  res.json(rows);
});

router.post("/workshops", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to post a workshop." });
    return;
  }
  const isJudge = getDemoPersonaKey(member.email) === "judge";
  if (!isJudge && member.role !== "organization" && member.role !== "expert") {
    res.status(403).json({ error: "Only organizations and experts can post workshops or events." });
    return;
  }

  const parsed = z
    .object({
      title: z.string().trim().min(3).max(180),
      provider: z.string().trim().min(2).max(140),
      format: z.enum(["online", "in_person"]).default("online"),
      city: z.string().max(100).optional().nullable(),
      startsAt: z.string().optional().nullable(),
      selfPaced: z.boolean().default(false),
      url: z.string().url(),
      description: z.string().trim().min(10).max(1000),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Please complete all workshop fields." });
    return;
  }

  const [created] = await db
    .insert(workshopsTable)
    .values({
      title: parsed.data.title,
      provider: parsed.data.provider,
      format: parsed.data.format,
      city: parsed.data.city?.trim() || null,
      startsAt: parsed.data.startsAt ? new Date(parsed.data.startsAt) : null,
      selfPaced: parsed.data.selfPaced,
      url: parsed.data.url,
      description: parsed.data.description,
      postedByMemberId: member.id,
      isDemo: member.isDemo,
    })
    .returning();

  res.status(201).json(created);
});

export default router;
