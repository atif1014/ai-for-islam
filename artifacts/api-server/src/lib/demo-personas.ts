import { eq, inArray, or, sql } from "drizzle-orm";
import {
  communityMembersTable,
  db,
  demoMetaTable,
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
import { clerkClient, DEMO_EMAIL, DEMO_PASSWORD } from "./community-seed";
import { logger } from "./logger";

export type DemoPersonaKey = "judge" | "lead" | "expert" | "student";

export interface DemoPersonaConfig {
  key: DemoPersonaKey;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  fullName: string;
  roleLabel: string;
}

export const DEMO_PERSONAS: Record<DemoPersonaKey, DemoPersonaConfig> = {
  judge: {
    key: "judge",
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
    firstName: "Amina",
    lastName: "Rahman",
    fullName: "Amina Rahman",
    roleLabel: "Demo · Judge",
  },
  lead: {
    key: "lead",
    email: "lead.demo@aiforislam.com",
    password: DEMO_PASSWORD,
    firstName: "Sara",
    lastName: "Ahmed",
    fullName: "Sara Ahmed",
    roleLabel: "Demo · Project Lead",
  },
  expert: {
    key: "expert",
    email: "expert.demo@aiforislam.com",
    password: DEMO_PASSWORD,
    firstName: "Zainab",
    lastName: "Ahmed",
    fullName: "Zainab Ahmed",
    roleLabel: "Demo · Expert Helper",
  },
  student: {
    key: "student",
    email: "student.demo@aiforislam.com",
    password: DEMO_PASSWORD,
    firstName: "Yusuf",
    lastName: "Ali",
    fullName: "Yusuf Ali",
    roleLabel: "Demo · Student",
  },
};

const SEEDED_SUPPORT_MEMBERS = [
  {
    seedClerkId: "seed-expert-yusuf-khan",
    email: "yusuf.khan.seed@aiforislam.com",
    name: "Yusuf Khan",
    expertSeedKey: "expert-02",
  },
  {
    seedClerkId: "seed-expert-omar-elsayed",
    email: "omar.elsayed.seed@aiforislam.com",
    name: "Omar El-Sayed",
    expertSeedKey: "expert-04",
  },
  {
    seedClerkId: "seed-expert-layla-hassan",
    email: "layla.hassan.seed@aiforislam.com",
    name: "Dr. Layla Hassan",
    expertSeedKey: "expert-08",
  },
];

export function isDemoEmail(email: string): boolean {
  const normalized = email.toLowerCase();
  return Object.values(DEMO_PERSONAS).some((p) => p.email.toLowerCase() === normalized);
}

export function getDemoPersonaKey(email: string): DemoPersonaKey | null {
  const normalized = email.toLowerCase();
  const found = Object.values(DEMO_PERSONAS).find((p) => p.email.toLowerCase() === normalized);
  return found?.key ?? null;
}

async function ensureCollaborationTables(): Promise<void> {
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS help_offers (
      id SERIAL PRIMARY KEY,
      target_type TEXT NOT NULL CHECK (target_type IN ('project', 'problem', 'circle')),
      target_id INTEGER NOT NULL,
      helper_member_id INTEGER NOT NULL REFERENCES community_members(id) ON DELETE CASCADE,
      owner_member_id INTEGER NOT NULL REFERENCES community_members(id) ON DELETE CASCADE,
      message TEXT NOT NULL,
      skills TEXT NOT NULL DEFAULT '',
      hours_per_week INTEGER,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'withdrawn')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      decided_at TIMESTAMPTZ
    )
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS notifications (
      id SERIAL PRIMARY KEY,
      member_id INTEGER NOT NULL REFERENCES community_members(id) ON DELETE CASCADE,
      kind TEXT NOT NULL,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      link TEXT NOT NULL DEFAULT '/requests',
      read BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS demo_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

async function upsertMemberByEmail(params: {
  clerkId: string;
  email: string;
  name: string;
  isDemo: boolean;
}) {
  const [byEmail] = await db
    .select()
    .from(communityMembersTable)
    .where(eq(communityMembersTable.email, params.email))
    .limit(1);

  if (byEmail) {
    if (
      byEmail.clerkId !== params.clerkId ||
      byEmail.name !== params.name ||
      byEmail.isDemo !== params.isDemo
    ) {
      const [updated] = await db
        .update(communityMembersTable)
        .set({
          clerkId: params.clerkId,
          name: params.name,
          isDemo: params.isDemo,
        })
        .where(eq(communityMembersTable.id, byEmail.id))
        .returning();
      return updated;
    }
    return byEmail;
  }

  const [inserted] = await db
    .insert(communityMembersTable)
    .values({
      clerkId: params.clerkId,
      email: params.email,
      name: params.name,
      isDemo: params.isDemo,
    })
    .onConflictDoUpdate({
      target: communityMembersTable.clerkId,
      set: { email: params.email, name: params.name, isDemo: params.isDemo },
    })
    .returning();
  return inserted;
}

export async function ensureDemoPersonaClerkUser(key: DemoPersonaKey): Promise<{
  clerkUserId: string;
  member: typeof communityMembersTable.$inferSelect;
}> {
  const config = DEMO_PERSONAS[key];
  const existing = await clerkClient.users.getUserList({
    emailAddress: [config.email],
    limit: 1,
  });

  let user = existing.data[0];
  if (!user) {
    user = await clerkClient.users.createUser({
      emailAddress: [config.email],
      password: config.password,
      firstName: config.firstName,
      lastName: config.lastName,
    });
    logger.info({ persona: key, email: config.email }, "Created demo persona Clerk user");
  }

  const member = await upsertMemberByEmail({
    clerkId: user.id,
    email: config.email,
    name: config.fullName,
    isDemo: true,
  });

  if (key === "expert") {
    await db
      .update(expertsTable)
      .set({ memberId: member.id, isDemo: true })
      .where(eq(expertsTable.seedKey, "expert-06"));
  }

  return { clerkUserId: user.id, member };
}

async function ensureAllDemoAndSupportMembers() {
  const personaMembers: Record<DemoPersonaKey, typeof communityMembersTable.$inferSelect> = {} as Record<
    DemoPersonaKey,
    typeof communityMembersTable.$inferSelect
  >;

  for (const key of Object.keys(DEMO_PERSONAS) as DemoPersonaKey[]) {
    const config = DEMO_PERSONAS[key];
    try {
      const { member } = await ensureDemoPersonaClerkUser(key);
      personaMembers[key] = member;
    } catch (err) {
      logger.warn({ err, persona: key }, "Could not reach Clerk for persona during startup; using local member record");
      personaMembers[key] = await upsertMemberByEmail({
        clerkId: `seed-demo-${key}`,
        email: config.email,
        name: config.fullName,
        isDemo: true,
      });
      if (key === "expert") {
        await db
          .update(expertsTable)
          .set({ memberId: personaMembers[key].id, isDemo: true })
          .where(eq(expertsTable.seedKey, "expert-06"));
      }
    }
  }

  const supportMembers: Record<string, typeof communityMembersTable.$inferSelect> = {};
  for (const sup of SEEDED_SUPPORT_MEMBERS) {
    const member = await upsertMemberByEmail({
      clerkId: sup.seedClerkId,
      email: sup.email,
      name: sup.name,
      isDemo: true,
    });
    supportMembers[sup.expertSeedKey] = member;
    await db
      .update(expertsTable)
      .set({ memberId: member.id })
      .where(eq(expertsTable.seedKey, sup.expertSeedKey));
  }

  return { personaMembers, supportMembers };
}

async function ensureLeadProjectsAndOwnership(leadMemberId: number) {
  // Ensure the additive masjid newcomer-help chatbot project exists
  await db
    .insert(projectsTable)
    .values({
      seedKey: "proj-09-masjid-newcomer-bot",
      memberId: leadMemberId,
      title: "SalamDesk — Masjid Newcomer-Help AI Chatbot",
      tagline: "Multilingual AI welcome desk answering newcomer questions on prayer times, ESL, housing, and masjid services.",
      problemSolved:
        "Newcomer families arriving at local masjids struggle to find accurate info on halal groceries, ESL classes, clinic hours, and volunteer support in Arabic, Urdu, or Somali.",
      teamName: "Masjid Welcome Lab",
      teamMembers: ["Sara Ahmed", "Bilal Mansoor"],
      currentMilestone: "Testing WhatsApp & web welcome flows in English, Arabic, and Urdu with 2 suburban masjids.",
      techStack: ["TypeScript", "RAG Pipeline", "PostgreSQL", "WhatsApp Cloud API"],
      progress: 45,
      needs: ["Full-Stack Engineer", "Arabic/Urdu Reviewer", "Masjid Outreach Lead"],
      category: "Faith & Community",
      followersCount: 41,
      status: "active",
    })
    .onConflictDoNothing({ target: projectsTable.seedKey });

  // Assign ownership of the 2 projects + 1 problem to Demo Project Lead (Sara Ahmed)
  await db
    .update(projectsTable)
    .set({ memberId: leadMemberId })
    .where(inArray(projectsTable.seedKey, ["proj-03-legal-aid-ai", "proj-09-masjid-newcomer-bot"]));

  await db
    .update(problemsTable)
    .set({ memberId: leadMemberId })
    .where(eq(problemsTable.seedKey, "prob-03-immigration-aid"));
}

async function applyDemoPersonaActivitySeed(): Promise<void> {
  const { personaMembers, supportMembers } = await ensureAllDemoAndSupportMembers();
  const judge = personaMembers.judge;
  const lead = personaMembers.lead;
  const expert = personaMembers.expert;
  const student = personaMembers.student;
  const yusufKhan = supportMembers["expert-02"];
  const omarElSayed = supportMembers["expert-04"];
  const laylaHassan = supportMembers["expert-08"];

  await ensureLeadProjectsAndOwnership(lead.id);

  const [projects, problems, circles] = await Promise.all([
    db.select().from(projectsTable),
    db.select().from(problemsTable),
    db.select().from(mentorshipCirclesTable),
  ]);

  const byProj = (key: string) => projects.find((p) => p.seedKey === key);
  const byProb = (key: string) => problems.find((p) => p.seedKey === key);
  const byCircle = (key: string) => circles.find((c) => c.seedKey === key);

  const mizan = byProj("proj-03-legal-aid-ai");
  const salamDesk = byProj("proj-09-masjid-newcomer-bot");
  const barakahMap = byProj("proj-02-halal-food-security");
  const amanahWatch = byProj("proj-05-anti-islamophobia");
  const khilafahGrid = byProj("proj-04-masjid-energy");
  const quranTutor = byProj("proj-01-quran-tutor");
  const sadaqahLens = byProj("proj-06-zakat-optimizer");
  const immigrationProb = byProb("prob-03-immigration-aid");
  const aiCircle = byCircle("circle-ai-ml");

  const decidedNow = new Date(Date.now() - 1000 * 60 * 60 * 6);

  const offersToInsert: Array<typeof helpOffersTable.$inferInsert> = [];

  // 3 PENDING offers waiting for Demo Project Lead (Sara Ahmed)
  if (salamDesk && yusufKhan) {
    offersToInsert.push({
      targetType: "project",
      targetId: salamDesk.id,
      helperMemberId: yusufKhan.id,
      ownerMemberId: lead.id,
      message:
        "I can help wire up the accessible web widget and WhatsApp webhook for SalamDesk this week.",
      skills: "Web development, Node.js, Accessibility",
      hoursPerWeek: 4,
      status: "pending",
    });
  }
  if (mizan && omarElSayed) {
    offersToInsert.push({
      targetType: "project",
      targetId: mizan.id,
      helperMemberId: omarElSayed.id,
      ownerMemberId: lead.id,
      message:
        "Happy to help Mizan prepare a clean seed-grant budget and nonprofit governance checklist.",
      skills: "Grant budgets, Financial planning, Nonprofit finance",
      hoursPerWeek: 3,
      status: "pending",
    });
  }
  if (immigrationProb && laylaHassan) {
    offersToInsert.push({
      targetType: "problem",
      targetId: immigrationProb.id,
      helperMemberId: laylaHassan.id,
      ownerMemberId: lead.id,
      message:
        "I can review the newcomer intake script so volunteer triage feels trauma-informed and calm.",
      skills: "Trauma-informed care, Youth wellbeing, Workshop design",
      hoursPerWeek: 2,
      status: "pending",
    });
  }

  // Expert Helper (Zainab Ahmed): 1 pending offer (on AmanahWatch) + 1 accepted offer (on BarakahMap)
  if (amanahWatch) {
    offersToInsert.push({
      targetType: "project",
      targetId: amanahWatch.id,
      helperMemberId: expert.id,
      ownerMemberId: judge.id,
      message:
        "I can review the civil-rights incident intake fields and help refine the legal referral export.",
      skills: "Employment law, Policy writing, Legal research",
      hoursPerWeek: 3,
      status: "pending",
    });
  }
  if (barakahMap) {
    offersToInsert.push({
      targetType: "project",
      targetId: barakahMap.id,
      helperMemberId: expert.id,
      ownerMemberId: judge.id,
      message:
        "Happy to draft simple food-pantry volunteer liability and privacy guidelines for partner masjids.",
      skills: "Contract review, Policy writing",
      hoursPerWeek: 2,
      status: "accepted",
      decidedAt: decidedNow,
    });
  }

  // Additional realistic offers across states (accepted + declined)
  if (sadaqahLens && omarElSayed) {
    offersToInsert.push({
      targetType: "project",
      targetId: sadaqahLens.id,
      helperMemberId: omarElSayed.id,
      ownerMemberId: judge.id,
      message:
        "I can audit the anonymized quarterly donor report template for local masjid zakat committees.",
      skills: "Bookkeeping, Grant budgets, Nonprofit finance",
      hoursPerWeek: 3,
      status: "accepted",
      decidedAt: decidedNow,
    });
  }
  if (khilafahGrid && omarElSayed) {
    offersToInsert.push({
      targetType: "project",
      targetId: khilafahGrid.id,
      helperMemberId: omarElSayed.id,
      ownerMemberId: judge.id,
      message:
        "Can help structure municipal green-rebate grant accounting if needed this month.",
      skills: "Financial planning, Grant budgets",
      hoursPerWeek: 2,
      status: "declined",
      decidedAt: decidedNow,
    });
  }

  // Student (Yusuf Ali): accepted circle membership in AI & ML circle
  if (aiCircle) {
    offersToInsert.push({
      targetType: "circle",
      targetId: aiCircle.id,
      helperMemberId: student.id,
      ownerMemberId: yusufKhan?.id ?? judge.id,
      message:
        "CS sophomore excited to learn RAG evaluation and ship a small masjid volunteer tool with the cohort.",
      skills: "Python, TypeScript, Student builder",
      hoursPerWeek: 4,
      status: "accepted",
      decidedAt: decidedNow,
    });
  }

  if (offersToInsert.length > 0) {
    await db.insert(helpOffersTable).values(offersToInsert);
  }

  // Team / contributor rows for accepted offers & student follower
  const teamRows: Array<typeof projectMembersTable.$inferInsert> = [];
  if (barakahMap) {
    teamRows.push({
      projectId: barakahMap.id,
      memberId: expert.id,
      memberName: expert.name,
      role: "helper",
      note: "Volunteer policy & masjid partner guidelines",
    });
  }
  if (sadaqahLens && omarElSayed) {
    teamRows.push({
      projectId: sadaqahLens.id,
      memberId: omarElSayed.id,
      memberName: omarElSayed.name,
      role: "helper",
      note: "Nonprofit zakat reporting & audit trails",
    });
  }
  if (quranTutor) {
    teamRows.push({
      projectId: quranTutor.id,
      memberId: judge.id,
      memberName: judge.name,
      role: "helper",
      note: "Child-friendly pronunciation feedback UX",
    });
  }
  if (mizan) {
    teamRows.push({
      projectId: mizan.id,
      memberId: student.id,
      memberName: student.name,
      role: "follower",
      note: "Following Mizan milestones",
    });
  }

  for (const row of teamRows) {
    await db.insert(projectMembersTable).values(row).onConflictDoNothing();
  }

  // Seed realistic notifications for every demo persona
  const notifs: Array<typeof notificationsTable.$inferInsert> = [];
  if (salamDesk) {
    notifs.push({
      memberId: lead.id,
      kind: "offer_received",
      title: `New help offer on ${salamDesk.title}`,
      body: "Yusuf Khan (Full-stack software engineer) offered 4 hrs/wk to help build the welcome widget.",
      link: "/requests",
      read: false,
    });
  }
  if (mizan) {
    notifs.push({
      memberId: lead.id,
      kind: "offer_received",
      title: `New help offer on ${mizan.title}`,
      body: "Omar El-Sayed (Nonprofit finance director) offered to help with your seed-grant budget.",
      link: "/requests",
      read: false,
    });
  }
  if (immigrationProb) {
    notifs.push({
      memberId: lead.id,
      kind: "offer_received",
      title: "New help offer on Newcomer legal intake",
      body: "Dr. Layla Hassan offered trauma-informed review for the intake script.",
      link: "/requests",
      read: false,
    });
  }
  if (barakahMap) {
    notifs.push({
      memberId: expert.id,
      kind: "offer_accepted",
      title: `Your offer to help ${barakahMap.title} was accepted`,
      body: "Amina Rahman accepted your offer and added you to the BarakahMap team.",
      link: `/projects/${barakahMap.id}`,
      read: false,
    });
  }
  if (aiCircle) {
    notifs.push({
      memberId: student.id,
      kind: "offer_accepted",
      title: `You joined ${aiCircle.title}`,
      body: "Yusuf Khan accepted your request to join the weekly Applied AI builder cohort.",
      link: "/mentorship",
      read: false,
    });
  }
  if (amanahWatch) {
    notifs.push({
      memberId: judge.id,
      kind: "offer_received",
      title: `New help offer on ${amanahWatch.title}`,
      body: "Zainab Ahmed (Employment lawyer) offered legal intake review.",
      link: "/requests",
      read: false,
    });
  }

  if (notifs.length > 0) {
    await db.insert(notificationsTable).values(notifs);
  }
}

export async function seedDemoPersonasInitial(): Promise<void> {
  try {
    await ensureCollaborationTables();
    const existingOffers = await db
      .select({ count: sql<number>`COUNT(*)::int` })
      .from(helpOffersTable);

    if ((existingOffers[0]?.count ?? 0) === 0) {
      await applyDemoPersonaActivitySeed();
      await db
        .insert(demoMetaTable)
        .values({
          key: "last_demo_reset_at",
          value: new Date().toISOString(),
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: demoMetaTable.key,
          set: { value: new Date().toISOString(), updatedAt: new Date() },
        });
      logger.info("Initial demo personas & help-offer activity seeded");
    } else {
      // Always ensure persona members & project ownership are intact
      const { personaMembers } = await ensureAllDemoAndSupportMembers();
      await ensureLeadProjectsAndOwnership(personaMembers.lead.id);
    }
  } catch (err) {
    logger.error({ err }, "Failed during initial demo persona seed");
  }
}

export async function resetDemoData(): Promise<{ resetAt: string }> {
  await ensureCollaborationTables();
  const { personaMembers, supportMembers } = await ensureAllDemoAndSupportMembers();

  const demoMemberIds = [
    ...Object.values(personaMembers).map((m) => m.id),
    ...Object.values(supportMembers).map((m) => m.id),
  ];

  if (demoMemberIds.length > 0) {
    await db
      .delete(helpOffersTable)
      .where(
        or(
          inArray(helpOffersTable.helperMemberId, demoMemberIds),
          inArray(helpOffersTable.ownerMemberId, demoMemberIds),
        ),
      );

    await db
      .delete(notificationsTable)
      .where(inArray(notificationsTable.memberId, demoMemberIds));

    await db
      .delete(projectMembersTable)
      .where(inArray(projectMembersTable.memberId, demoMemberIds));

    await db
      .delete(problemSolversTable)
      .where(inArray(problemSolversTable.memberId, demoMemberIds));

    await db
      .delete(mentorshipApplicationsTable)
      .where(
        inArray(
          mentorshipApplicationsTable.memberId,
          [personaMembers.lead.id, personaMembers.expert.id, personaMembers.student.id],
        ),
      );
  }

  await applyDemoPersonaActivitySeed();

  const resetAt = new Date().toISOString();
  await db
    .insert(demoMetaTable)
    .values({ key: "last_demo_reset_at", value: resetAt, updatedAt: new Date() })
    .onConflictDoUpdate({
      target: demoMetaTable.key,
      set: { value: resetAt, updatedAt: new Date() },
    });

  logger.info({ resetAt }, "Demo persona data reset completed");
  return { resetAt };
}

export async function ensureDemoDataFresh(): Promise<void> {
  try {
    await ensureCollaborationTables();
    const [row] = await db
      .select()
      .from(demoMetaTable)
      .where(eq(demoMetaTable.key, "last_demo_reset_at"))
      .limit(1);

    const lastResetMs = row ? Date.parse(row.value) : 0;
    const ageMs = Date.now() - (Number.isNaN(lastResetMs) ? 0 : lastResetMs);
    if (!row || ageMs > 24 * 60 * 60 * 1000) {
      await resetDemoData();
    }
  } catch (err) {
    logger.warn({ err }, "Background demo freshness check encountered an error");
  }
}
