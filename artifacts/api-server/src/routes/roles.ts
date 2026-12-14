import { Router, type IRouter } from "express";
import { and, desc, eq, inArray, or } from "drizzle-orm";
import { z } from "zod/v4";
import {
  communityMembersTable,
  db,
  engagementMeetingsTable,
  engagementsTable,
  expertsTable,
  helpOffersTable,
  organizationsTable,
  orgTeamMembersTable,
  projectMembersTable,
  projectsTable,
  volunteerRolesTable,
} from "@workspace/db";
import { currentMember, inferCategory } from "../lib/community-service";
import { getDemoPersonaKey } from "../lib/demo-personas";
import { recommendClosestMatches } from "../lib/platform-ai";

const router: IRouter = Router();

function landingPathForRole(role: string | null | undefined, isJudge: boolean): string {
  if (isJudge) return "/dashboard";
  if (role === "organization") return "/org";
  if (role === "expert") return "/expert";
  if (role === "student") return "/community";
  return "/onboarding";
}

// ==================== GET /api/me/profile ====================
router.get("/me/profile", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to continue." });
    return;
  }

  const isJudge = getDemoPersonaKey(member.email) === "judge";
  const [org] = await db
    .select()
    .from(organizationsTable)
    .where(eq(organizationsTable.ownerMemberId, member.id))
    .limit(1);

  const teamMembers = org
    ? await db
        .select()
        .from(orgTeamMembersTable)
        .where(eq(orgTeamMembersTable.organizationId, org.id))
        .orderBy(orgTeamMembersTable.id)
    : [];

  const [expert] = await db
    .select()
    .from(expertsTable)
    .where(eq(expertsTable.memberId, member.id))
    .limit(1);

  res.json({
    id: member.id,
    clerkId: member.clerkId,
    email: member.email,
    name: member.name,
    role: member.role ?? null,
    schoolOrMsa: member.schoolOrMsa ?? null,
    fieldOfStudy: member.fieldOfStudy ?? null,
    interests: member.interests ?? [],
    city: member.city ?? null,
    country: member.country ?? null,
    isDemo: member.isDemo,
    isJudge,
    needsOnboarding: !isJudge && !member.role,
    landingPath: landingPathForRole(member.role, isJudge),
    organization: org ? { ...org, teamMembers } : null,
    expertProfile: expert ?? null,
  });
});

// ==================== POST /api/onboarding ====================
const onboardingSchema = z.discriminatedUnion("role", [
  z.object({
    role: z.literal("organization"),
    orgName: z.string().min(2).max(160),
    orgType: z.enum(["community_centre", "masjid", "nonprofit", "msa", "other"]).default("community_centre"),
    city: z.string().min(1).max(100),
    country: z.string().min(1).max(100),
    website: z.string().max(300).optional().nullable(),
    leadName: z.string().min(2).max(120),
    leadRole: z.string().min(2).max(120),
    description: z.string().min(10).max(1000),
    teamMembers: z
      .array(
        z.object({
          name: z.string().min(1).max(120),
          role: z.string().max(120).default(""),
          email: z.string().max(200).optional().nullable(),
        }),
      )
      .default([]),
  }),
  z.object({
    role: z.literal("expert"),
    name: z.string().min(2).max(120),
    profession: z.string().min(2).max(160),
    organization: z.string().max(160).optional().nullable(),
    skills: z.array(z.string().min(1)).min(1),
    yearsExperience: z.coerce.number().int().min(0).max(70).optional().nullable(),
    city: z.string().min(1).max(100),
    country: z.string().min(1).max(100),
    hoursPerWeek: z.coerce.number().min(1).max(60).default(4),
    meetingPreference: z.enum(["online", "in_person", "either"]).default("either"),
    bio: z.string().min(10).max(1200),
    linkedinUrl: z.string().max(300).optional().nullable(),
  }),
  z.object({
    role: z.literal("student"),
    name: z.string().min(2).max(120),
    schoolOrMsa: z.string().max(160).optional().nullable(),
    fieldOfStudy: z.string().min(2).max(160),
    interests: z.array(z.string().min(1)).min(1),
    city: z.string().min(1).max(100),
  }),
]);

router.post("/onboarding", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to complete onboarding." });
    return;
  }

  const parsed = onboardingSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Please complete all required fields." });
    return;
  }

  const data = parsed.data;

  if (data.role === "organization") {
    await db
      .update(communityMembersTable)
      .set({
        role: "organization",
        name: data.leadName.trim(),
        city: data.city.trim(),
        country: data.country.trim(),
      })
      .where(eq(communityMembersTable.id, member.id));

    const [existingOrg] = await db
      .select()
      .from(organizationsTable)
      .where(eq(organizationsTable.ownerMemberId, member.id))
      .limit(1);

    let orgId: number;
    if (existingOrg) {
      await db
        .update(organizationsTable)
        .set({
          name: data.orgName.trim(),
          orgType: data.orgType,
          city: data.city.trim(),
          country: data.country.trim(),
          website: data.website?.trim() || null,
          leadName: data.leadName.trim(),
          leadRole: data.leadRole.trim(),
          description: data.description.trim(),
        })
        .where(eq(organizationsTable.id, existingOrg.id));
      orgId = existingOrg.id;
    } else {
      const [created] = await db
        .insert(organizationsTable)
        .values({
          ownerMemberId: member.id,
          name: data.orgName.trim(),
          orgType: data.orgType,
          city: data.city.trim(),
          country: data.country.trim(),
          website: data.website?.trim() || null,
          leadName: data.leadName.trim(),
          leadRole: data.leadRole.trim(),
          description: data.description.trim(),
          isDemo: member.isDemo,
        })
        .returning();
      orgId = created.id;
    }

    await db.delete(orgTeamMembersTable).where(eq(orgTeamMembersTable.organizationId, orgId));
    const cleanedTeam = data.teamMembers.filter((t) => t.name.trim().length > 0);
    if (cleanedTeam.length > 0) {
      await db.insert(orgTeamMembersTable).values(
        cleanedTeam.map((t) => ({
          organizationId: orgId,
          name: t.name.trim(),
          role: t.role.trim(),
          email: t.email?.trim() || null,
        })),
      );
    }

    res.status(200).json({ ok: true, role: "organization", organizationId: orgId, landingPath: "/org" });
    return;
  }

  if (data.role === "expert") {
    await db
      .update(communityMembersTable)
      .set({
        role: "expert",
        name: data.name.trim(),
        city: data.city.trim(),
        country: data.country.trim(),
        linkedinUrl: data.linkedinUrl?.trim() || null,
      })
      .where(eq(communityMembersTable.id, member.id));

    const category = inferCategory(`${data.profession} ${data.skills.join(" ")}`);
    const location = `${data.city.trim()}, ${data.country.trim()}`;
    const availability =
      data.meetingPreference === "online"
        ? `Online, ${data.hoursPerWeek} hrs/week`
        : data.meetingPreference === "in_person"
          ? `In person, ${data.hoursPerWeek} hrs/week`
          : `Online or in person, ${data.hoursPerWeek} hrs/week`;

    const [existingExpert] = await db
      .select()
      .from(expertsTable)
      .where(eq(expertsTable.memberId, member.id))
      .limit(1);

    let expertId: number;
    if (existingExpert) {
      await db
        .update(expertsTable)
        .set({
          name: data.name.trim(),
          profession: data.profession.trim(),
          organization: data.organization?.trim() || null,
          skills: data.skills,
          yearsExperience: data.yearsExperience ?? null,
          location,
          city: data.city.trim(),
          country: data.country.trim(),
          availability,
          pledgedHours: data.hoursPerWeek,
          meetingPreference: data.meetingPreference,
          bio: data.bio.trim(),
          category,
          linkedinUrl: data.linkedinUrl?.trim() || null,
        })
        .where(eq(expertsTable.id, existingExpert.id));
      expertId = existingExpert.id;
    } else {
      const [created] = await db
        .insert(expertsTable)
        .values({
          memberId: member.id,
          name: data.name.trim(),
          profession: data.profession.trim(),
          organization: data.organization?.trim() || null,
          skills: data.skills,
          languages: ["English"],
          location,
          city: data.city.trim(),
          country: data.country.trim(),
          timezone: "America/Toronto",
          availability,
          pledgedHours: data.hoursPerWeek,
          meetingPreference: data.meetingPreference,
          yearsExperience: data.yearsExperience ?? null,
          bio: data.bio.trim(),
          category,
          linkedinUrl: data.linkedinUrl?.trim() || null,
          isDemo: member.isDemo,
        })
        .returning();
      expertId = created.id;
    }

    res.status(200).json({ ok: true, role: "expert", expertId, landingPath: "/expert" });
    return;
  }

  // Student / Volunteer
  await db
    .update(communityMembersTable)
    .set({
      role: "student",
      name: data.name.trim(),
      schoolOrMsa: data.schoolOrMsa?.trim() || null,
      fieldOfStudy: data.fieldOfStudy.trim(),
      interests: data.interests,
      city: data.city.trim(),
    })
    .where(eq(communityMembersTable.id, member.id));

  res.status(200).json({ ok: true, role: "student", landingPath: "/community" });
});

// ==================== GET /api/org/home ====================
router.get("/org/home", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to view your organization home." });
    return;
  }

  const isJudge = getDemoPersonaKey(member.email) === "judge";
  let [org] = await db
    .select()
    .from(organizationsTable)
    .where(eq(organizationsTable.ownerMemberId, member.id))
    .limit(1);

  if (!org && isJudge) {
    [org] = await db
      .select()
      .from(organizationsTable)
      .orderBy(organizationsTable.id)
      .limit(1);
  }

  const ownerId = org?.ownerMemberId ?? member.id;
  const [teamMembers, allExperts, projects, offers, engagements] = await Promise.all([
    org
      ? db
          .select()
          .from(orgTeamMembersTable)
          .where(eq(orgTeamMembersTable.organizationId, org.id))
          .orderBy(orgTeamMembersTable.id)
      : Promise.resolve([]),
    db.select().from(expertsTable),
    org
      ? db
          .select()
          .from(projectsTable)
          .where(or(eq(projectsTable.organizationId, org.id), eq(projectsTable.memberId, ownerId)))
          .orderBy(desc(projectsTable.createdAt))
      : db
          .select()
          .from(projectsTable)
          .where(eq(projectsTable.memberId, ownerId))
          .orderBy(desc(projectsTable.createdAt)),
    db
      .select()
      .from(helpOffersTable)
      .where(eq(helpOffersTable.ownerMemberId, ownerId))
      .orderBy(desc(helpOffersTable.createdAt)),
    db
      .select()
      .from(engagementsTable)
      .where(eq(engagementsTable.ownerMemberId, ownerId))
      .orderBy(desc(engagementsTable.updatedAt)),
  ]);

  const engIds = engagements.map((e) => e.id);
  const meetings =
    engIds.length > 0
      ? await db
          .select()
          .from(engagementMeetingsTable)
          .where(inArray(engagementMeetingsTable.engagementId, engIds))
      : [];

  const helperIds = [...new Set([...offers.map((o) => o.helperMemberId), ...engagements.map((e) => e.helperMemberId)])];
  const helperRows =
    helperIds.length > 0
      ? await db.select().from(communityMembersTable).where(inArray(communityMembersTable.id, helperIds))
      : [];
  const helperMap = new Map(helperRows.map((m) => [m.id, m]));

  const needsWithMatches = projects.map((p) => {
    const pEngs = engagements.filter((e) => e.targetType === "project" && e.targetId === p.id);
    const pOffers = offers.filter((o) => o.targetType === "project" && o.targetId === p.id);
    const publicStatus =
      p.status === "completed" || pEngs.some((e) => e.status === "completed")
        ? "completed"
        : pEngs.some((e) => e.status === "active" || e.status === "continuing")
          ? "matched_in_progress"
          : "open";

    const topMatches = recommendClosestMatches(
      allExperts,
      `${p.category} ${p.title} ${p.problemSummary || p.problemSolved}`,
      p.helpSkills && p.helpSkills.length > 0 ? p.helpSkills : p.needs,
      {
        problemCategory: p.category,
        projectCity: p.city,
        projectCountry: p.country,
        meetingPreference: p.meetingPreference,
        limit: 3,
      },
    ).map((m) => {
      const pendingInvite = pOffers.find(
        (o) => o.direction === "invite" && o.status === "pending" && helperMap.get(o.helperMemberId)?.name === m.name,
      );
      return {
        ...m,
        pendingInviteId: pendingInvite?.id ?? null,
      };
    });

    return {
      ...p,
      publicStatus,
      topMatches,
      pendingOffersCount: pOffers.filter((o) => o.status === "pending").length,
      engagementsCount: pEngs.length,
    };
  });

  const upcomingMeetings = meetings
    .filter((m) => m.status === "confirmed" && new Date(m.startsAt).getTime() >= Date.now() - 3600_000)
    .map((m) => {
      const eng = engagements.find((e) => e.id === m.engagementId);
      const proj = projects.find((p) => p.id === eng?.targetId);
      return {
        ...m,
        projectTitle: proj?.title ?? "Project",
        projectId: proj?.id ?? null,
        helperName: eng ? helperMap.get(eng.helperMemberId)?.name ?? "Helper" : "Helper",
      };
    });

  res.json({
    organization: org ? { ...org, teamMembers } : null,
    projects: needsWithMatches,
    upcomingMeetings,
    pendingRequestsCount: offers.filter((o) => o.status === "pending" && o.direction !== "invite").length,
    pendingInvitesCount: offers.filter((o) => o.status === "pending" && o.direction === "invite").length,
    activeEngagementsCount: engagements.filter((e) => e.status === "active" || e.status === "continuing").length,
  });
});

// ==================== ORG TEAM MEMBERS CRUD ====================
router.post("/org/team-members", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in required." });
    return;
  }
  const [org] = await db
    .select()
    .from(organizationsTable)
    .where(eq(organizationsTable.ownerMemberId, member.id))
    .limit(1);
  if (!org) {
    res.status(404).json({ error: "Complete organization onboarding first." });
    return;
  }
  const parsed = z
    .object({
      name: z.string().min(1).max(120),
      role: z.string().max(120).default(""),
      email: z.string().max(200).optional().nullable(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || "Invalid team member." });
    return;
  }
  const [created] = await db
    .insert(orgTeamMembersTable)
    .values({
      organizationId: org.id,
      name: parsed.data.name.trim(),
      role: parsed.data.role.trim(),
      email: parsed.data.email?.trim() || null,
    })
    .returning();
  res.status(201).json(created);
});

router.delete("/org/team-members/:id", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in required." });
    return;
  }
  const id = Number(req.params.id);
  const [org] = await db
    .select()
    .from(organizationsTable)
    .where(eq(organizationsTable.ownerMemberId, member.id))
    .limit(1);
  if (!org || Number.isNaN(id)) {
    res.status(404).json({ error: "Team member not found." });
    return;
  }
  await db
    .delete(orgTeamMembersTable)
    .where(and(eq(orgTeamMembersTable.id, id), eq(orgTeamMembersTable.organizationId, org.id)));
  res.json({ ok: true });
});

// ==================== GET /api/expert/home ====================
router.get("/expert/home", async (req, res): Promise<void> => {
  const member = await currentMember(req);
  if (!member) {
    res.status(401).json({ error: "Sign in to view your expert home." });
    return;
  }

  const [expert] = await db
    .select()
    .from(expertsTable)
    .where(eq(expertsTable.memberId, member.id))
    .limit(1);

  const [allProjects, myOffers, myEngagements] = await Promise.all([
    db.select().from(projectsTable).orderBy(desc(projectsTable.createdAt)),
    db
      .select()
      .from(helpOffersTable)
      .where(or(eq(helpOffersTable.helperMemberId, member.id), eq(helpOffersTable.ownerMemberId, member.id)))
      .orderBy(desc(helpOffersTable.createdAt)),
    db
      .select()
      .from(engagementsTable)
      .where(or(eq(engagementsTable.helperMemberId, member.id), eq(engagementsTable.ownerMemberId, member.id)))
      .orderBy(desc(engagementsTable.updatedAt)),
  ]);

  const projMap = new Map(allProjects.map((p) => [p.id, p]));
  const engIds = myEngagements.map((e) => e.id);
  const meetings =
    engIds.length > 0
      ? await db
          .select()
          .from(engagementMeetingsTable)
          .where(inArray(engagementMeetingsTable.engagementId, engIds))
      : [];

  // Rank open/active projects for this expert
  const matchedNeeds = expert
    ? allProjects
        .filter((p) => p.status !== "completed")
        .map((p) => {
          const matches = recommendClosestMatches(
            [expert],
            `${p.category} ${p.title} ${p.problemSummary || p.problemSolved}`,
            p.helpSkills && p.helpSkills.length > 0 ? p.helpSkills : p.needs,
            {
              problemCategory: p.category,
              projectCity: p.city,
              projectCountry: p.country,
              meetingPreference: p.meetingPreference,
              limit: 1,
            },
          );
          const match = matches[0];
          return {
            id: p.id,
            title: p.title,
            tagline: p.tagline,
            category: p.category,
            teamName: p.teamName,
            city: p.city,
            country: p.country,
            hoursPerWeek: p.hoursPerWeek,
            score: match?.score ?? 0,
            whyMatch: match?.whyMatch ?? [],
          };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, 6)
    : [];

  // Projects this expert leads via accepted engagement
  const ledProjectIds = [
    ...new Set(
      myEngagements
        .filter((e) => e.targetType === "project" && e.helperMemberId === member.id && e.status !== "didnt_work_out")
        .map((e) => e.targetId),
    ),
  ];

  const [teamRows, volRoles] =
    ledProjectIds.length > 0
      ? await Promise.all([
          db.select().from(projectMembersTable).where(inArray(projectMembersTable.projectId, ledProjectIds)),
          db.select().from(volunteerRolesTable).where(inArray(volunteerRolesTable.projectId, ledProjectIds)),
        ])
      : [[], []];

  const ledProjects = ledProjectIds
    .map((pid) => {
      const p = projMap.get(pid);
      if (!p) return null;
      return {
        id: p.id,
        title: p.title,
        teamName: p.teamName,
        status: p.status,
        contributors: teamRows.filter((r) => r.projectId === pid),
        volunteerRoles: volRoles.filter((v) => v.projectId === pid),
      };
    })
    .filter(Boolean);

  const pendingInvites = myOffers
    .filter((o) => o.direction === "invite" && o.helperMemberId === member.id && o.status === "pending")
    .map((o) => ({
      ...o,
      targetTitle: o.targetType === "project" ? projMap.get(o.targetId)?.title ?? "Project" : "Need",
    }));

  const upcomingMeetings = meetings
    .filter((m) => m.status === "confirmed" && new Date(m.startsAt).getTime() >= Date.now() - 3600_000)
    .map((m) => {
      const eng = myEngagements.find((e) => e.id === m.engagementId);
      const proj = eng ? projMap.get(eng.targetId) : undefined;
      return { ...m, projectTitle: proj?.title ?? "Project", projectId: proj?.id ?? null };
    });

  res.json({
    expertProfile: expert ?? null,
    matchedNeeds,
    pendingInvites,
    myOffersCount: myOffers.filter((o) => o.helperMemberId === member.id && o.direction !== "invite").length,
    engagementsCount: myEngagements.length,
    upcomingMeetings,
    ledProjects,
  });
});

export default router;
