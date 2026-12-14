import { eq, inArray, or, sql } from "drizzle-orm";
import {
  activityEventsTable,
  caseStudiesTable,
  communityMembersTable,
  db,
  demoMetaTable,
  engagementMeetingsTable,
  engagementsTable,
  engagementUpdatesTable,
  expertsTable,
  feedLikesTable,
  feedPostsTable,
  feedRepliesTable,
  helpOffersTable,
  mentorshipApplicationsTable,
  mentorshipCirclesTable,
  notificationsTable,
  organizationsTable,
  orgTeamMembersTable,
  problemsTable,
  problemSolversTable,
  projectMembersTable,
  projectsTable,
  volunteerApplicationsTable,
  volunteerRolesTable,
  workshopsTable,
} from "@workspace/db";
import { clerkClient, DEMO_EMAIL, DEMO_PASSWORD } from "./community-seed";
import { logger } from "./logger";

export type DemoPersonaKey = "judge" | "org" | "expert" | "developer" | "student";

export interface DemoPersonaConfig {
  key: DemoPersonaKey;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  fullName: string;
  roleLabel: string;
  memberRole: "organization" | "expert" | "student" | null;
  landingPath: string;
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
    memberRole: "expert",
    landingPath: "/dashboard",
  },
  org: {
    key: "org",
    email: "org.demo@aiforislam.com",
    password: DEMO_PASSWORD,
    firstName: "Omar",
    lastName: "Siddiqui",
    fullName: "Omar Siddiqui",
    roleLabel: "Demo · Organization (TMO)",
    memberRole: "organization",
    landingPath: "/org",
  },
  expert: {
    key: "expert",
    email: "expert.demo@aiforislam.com",
    password: DEMO_PASSWORD,
    firstName: "Sarah",
    lastName: "Mohammed",
    fullName: "Sarah Mohammed",
    roleLabel: "Demo · Expert (Sarah Mohammed)",
    memberRole: "expert",
    landingPath: "/expert",
  },
  developer: {
    key: "developer",
    email: "developer.demo@aiforislam.com",
    password: DEMO_PASSWORD,
    firstName: "Ahmed",
    lastName: "Hassan",
    fullName: "Ahmed Hassan",
    roleLabel: "Demo · Developer (Ahmed Hassan)",
    memberRole: "expert",
    landingPath: "/expert",
  },
  student: {
    key: "student",
    email: "student.demo@aiforislam.com",
    password: DEMO_PASSWORD,
    firstName: "Yusuf",
    lastName: "Ali",
    fullName: "Yusuf Ali",
    roleLabel: "Demo · Student (Yusuf Ali)",
    memberRole: "student",
    landingPath: "/community",
  },
};

export function resolveDemoPersonaKey(raw: unknown): DemoPersonaKey | null {
  if (raw === undefined || raw === null || raw === "") return "judge";
  if (typeof raw !== "string") return null;
  const normalized = raw.trim().toLowerCase();
  if (normalized === "lead") return "org";
  return normalized in DEMO_PERSONAS ? (normalized as DemoPersonaKey) : null;
}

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
  // Ensure additive columns on existing tables
  await db.execute(sql`ALTER TABLE community_experts ADD COLUMN IF NOT EXISTS city TEXT`);
  await db.execute(sql`ALTER TABLE community_experts ADD COLUMN IF NOT EXISTS country TEXT`);

  for (const tbl of ["community_projects", "community_problems"] as const) {
    await db.execute(sql.raw(`ALTER TABLE ${tbl} ADD COLUMN IF NOT EXISTS problem_summary TEXT`));
    await db.execute(sql.raw(`ALTER TABLE ${tbl} ADD COLUMN IF NOT EXISTS affected_community TEXT`));
    await db.execute(sql.raw(`ALTER TABLE ${tbl} ADD COLUMN IF NOT EXISTS people_affected_estimate INTEGER`));
    await db.execute(sql.raw(`ALTER TABLE ${tbl} ADD COLUMN IF NOT EXISTS current_status TEXT`));
    await db.execute(sql.raw(`ALTER TABLE ${tbl} ADD COLUMN IF NOT EXISTS tried_before TEXT`));
    await db.execute(sql.raw(`ALTER TABLE ${tbl} ADD COLUMN IF NOT EXISTS help_skills TEXT[]`));
    await db.execute(sql.raw(`ALTER TABLE ${tbl} ADD COLUMN IF NOT EXISTS hours_per_week INTEGER`));
    await db.execute(sql.raw(`ALTER TABLE ${tbl} ADD COLUMN IF NOT EXISTS community_benefit TEXT`));
    await db.execute(sql.raw(`ALTER TABLE ${tbl} ADD COLUMN IF NOT EXISTS city TEXT`));
    await db.execute(sql.raw(`ALTER TABLE ${tbl} ADD COLUMN IF NOT EXISTS region TEXT`));
    await db.execute(sql.raw(`ALTER TABLE ${tbl} ADD COLUMN IF NOT EXISTS country TEXT`));
    await db.execute(sql.raw(`ALTER TABLE ${tbl} ADD COLUMN IF NOT EXISTS meeting_preference TEXT`));
    await db.execute(sql.raw(`ALTER TABLE ${tbl} ADD COLUMN IF NOT EXISTS timeline_urgency TEXT`));
  }

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS help_offers (
      id SERIAL PRIMARY KEY,
      target_type TEXT NOT NULL CHECK (target_type IN ('project', 'problem', 'circle')),
      target_id INTEGER NOT NULL,
      helper_member_id INTEGER NOT NULL REFERENCES community_members(id) ON DELETE CASCADE,
      owner_member_id INTEGER NOT NULL REFERENCES community_members(id) ON DELETE CASCADE,
      direction TEXT DEFAULT 'offer',
      message TEXT NOT NULL,
      skills TEXT NOT NULL DEFAULT '',
      hours_per_week INTEGER,
      status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'declined', 'withdrawn')),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      decided_at TIMESTAMPTZ
    )
  `);
  await db.execute(sql`ALTER TABLE help_offers ADD COLUMN IF NOT EXISTS direction TEXT DEFAULT 'offer'`);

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

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS engagements (
      id SERIAL PRIMARY KEY,
      help_offer_id INTEGER REFERENCES help_offers(id) ON DELETE SET NULL,
      target_type TEXT NOT NULL,
      target_id INTEGER NOT NULL,
      owner_member_id INTEGER NOT NULL REFERENCES community_members(id) ON DELETE CASCADE,
      helper_member_id INTEGER NOT NULL REFERENCES community_members(id) ON DELETE CASCADE,
      status TEXT NOT NULL DEFAULT 'active',
      contacted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      outcome TEXT,
      outcome_reason TEXT,
      outcome_note TEXT,
      referred_member_id INTEGER REFERENCES community_members(id) ON DELETE SET NULL,
      referred_name TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      completed_at TIMESTAMPTZ
    )
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS engagement_meetings (
      id SERIAL PRIMARY KEY,
      engagement_id INTEGER NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
      proposed_by_member_id INTEGER NOT NULL REFERENCES community_members(id) ON DELETE CASCADE,
      meeting_type TEXT NOT NULL DEFAULT 'online',
      meeting_link TEXT,
      place TEXT,
      city TEXT,
      starts_at TIMESTAMPTZ NOT NULL,
      timezone TEXT NOT NULL DEFAULT 'America/Toronto',
      status TEXT NOT NULL DEFAULT 'proposed',
      confirmed_by_member_id INTEGER REFERENCES community_members(id) ON DELETE SET NULL,
      confirmed_at TIMESTAMPTZ,
      owner_held_at TIMESTAMPTZ,
      helper_held_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS engagement_updates (
      id SERIAL PRIMARY KEY,
      engagement_id INTEGER NOT NULL REFERENCES engagements(id) ON DELETE CASCADE,
      meeting_id INTEGER REFERENCES engagement_meetings(id) ON DELETE SET NULL,
      author_member_id INTEGER NOT NULL REFERENCES community_members(id) ON DELETE CASCADE,
      summary TEXT NOT NULL,
      next_step TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS activity_events (
      id SERIAL PRIMARY KEY,
      type TEXT NOT NULL,
      actor_member_id INTEGER REFERENCES community_members(id) ON DELETE SET NULL,
      target_type TEXT NOT NULL,
      target_id INTEGER NOT NULL,
      message TEXT NOT NULL,
      is_public BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS case_studies (
      id SERIAL PRIMARY KEY,
      project_id INTEGER NOT NULL UNIQUE REFERENCES community_projects(id) ON DELETE CASCADE,
      problem TEXT NOT NULL,
      main_issue TEXT NOT NULL,
      approach TEXT NOT NULL,
      tools_used JSONB NOT NULL DEFAULT '[]'::jsonb,
      outcome TEXT NOT NULL,
      lessons_learned TEXT NOT NULL,
      community_impact TEXT NOT NULL,
      team_summary TEXT NOT NULL,
      timeline_summary TEXT NOT NULL,
      is_demo BOOLEAN NOT NULL DEFAULT FALSE,
      published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`ALTER TABLE community_members ADD COLUMN IF NOT EXISTS role TEXT`);
  await db.execute(sql`ALTER TABLE community_members ADD COLUMN IF NOT EXISTS school_or_msa TEXT`);
  await db.execute(sql`ALTER TABLE community_members ADD COLUMN IF NOT EXISTS field_of_study TEXT`);
  await db.execute(sql`ALTER TABLE community_members ADD COLUMN IF NOT EXISTS interests TEXT[]`);
  await db.execute(sql`ALTER TABLE community_members ADD COLUMN IF NOT EXISTS city TEXT`);
  await db.execute(sql`ALTER TABLE community_members ADD COLUMN IF NOT EXISTS country TEXT`);
  await db.execute(sql`ALTER TABLE community_experts ADD COLUMN IF NOT EXISTS organization TEXT`);
  await db.execute(sql`ALTER TABLE community_experts ADD COLUMN IF NOT EXISTS years_experience INTEGER`);
  await db.execute(sql`ALTER TABLE community_experts ADD COLUMN IF NOT EXISTS meeting_preference TEXT`);
  await db.execute(sql`ALTER TABLE community_projects ADD COLUMN IF NOT EXISTS organization_id INTEGER`);
  await db.execute(sql`ALTER TABLE community_problems ADD COLUMN IF NOT EXISTS organization_id INTEGER`);
  await db.execute(sql`ALTER TABLE ai_tools ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()`);

  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS organizations (
      id SERIAL PRIMARY KEY,
      owner_member_id INTEGER NOT NULL REFERENCES community_members(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      org_type TEXT NOT NULL DEFAULT 'community_centre',
      city TEXT NOT NULL DEFAULT '',
      country TEXT NOT NULL DEFAULT '',
      website TEXT,
      lead_name TEXT NOT NULL DEFAULT '',
      lead_role TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      is_demo BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS org_team_members (
      id SERIAL PRIMARY KEY,
      organization_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT '',
      email TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS volunteer_roles (
      id SERIAL PRIMARY KEY,
      project_id INTEGER NOT NULL REFERENCES community_projects(id) ON DELETE CASCADE,
      posted_by_member_id INTEGER NOT NULL REFERENCES community_members(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      skills TEXT[] NOT NULL DEFAULT '{}',
      hours_per_week INTEGER NOT NULL DEFAULT 2,
      format TEXT NOT NULL DEFAULT 'online',
      city TEXT,
      status TEXT NOT NULL DEFAULT 'open',
      is_demo BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS volunteer_applications (
      id SERIAL PRIMARY KEY,
      role_id INTEGER NOT NULL REFERENCES volunteer_roles(id) ON DELETE CASCADE,
      applicant_member_id INTEGER NOT NULL REFERENCES community_members(id) ON DELETE CASCADE,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      decided_at TIMESTAMPTZ
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS feed_posts (
      id SERIAL PRIMARY KEY,
      author_member_id INTEGER NOT NULL REFERENCES community_members(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      is_demo BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS feed_likes (
      id SERIAL PRIMARY KEY,
      post_id INTEGER NOT NULL REFERENCES feed_posts(id) ON DELETE CASCADE,
      member_id INTEGER NOT NULL REFERENCES community_members(id) ON DELETE CASCADE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE(post_id, member_id)
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS feed_replies (
      id SERIAL PRIMARY KEY,
      post_id INTEGER NOT NULL REFERENCES feed_posts(id) ON DELETE CASCADE,
      author_member_id INTEGER NOT NULL REFERENCES community_members(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
  await db.execute(sql`
    CREATE TABLE IF NOT EXISTS workshops (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      provider TEXT NOT NULL,
      format TEXT NOT NULL DEFAULT 'online',
      city TEXT,
      starts_at TIMESTAMPTZ,
      self_paced BOOLEAN NOT NULL DEFAULT TRUE,
      url TEXT NOT NULL,
      description TEXT NOT NULL,
      posted_by_member_id INTEGER REFERENCES community_members(id) ON DELETE SET NULL,
      is_demo BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);
}

async function backfillExpertCitiesAndCountries(): Promise<void> {
  const experts = await db.select().from(expertsTable);
  for (const exp of experts) {
    if (exp.city && exp.country) continue;
    const parts = (exp.location || "").split(",").map((p) => p.trim()).filter(Boolean);
    const city = exp.city || parts[0] || "Remote";
    const country = exp.country || (parts.length > 1 ? parts[parts.length - 1] : "Remote");
    await db
      .update(expertsTable)
      .set({ city, country })
      .where(eq(expertsTable.id, exp.id));
  }
}

const PROJECT_BRIEF_BACKFILL: Record<
  string,
  {
    problemSummary: string;
    affectedCommunity: string;
    peopleAffectedEstimate: number;
    currentStatus: "idea" | "started" | "stuck" | "needs_scaling";
    triedBefore: string;
    helpSkills: string[];
    hoursPerWeek: number;
    communityBenefit: string;
    city: string;
    region: string;
    country: string;
    meetingPreference: "online" | "in_person" | "either";
    timelineUrgency: string;
  }
> = {
  "proj-01-quran-tutor": {
    problemSummary: "Children between weekend Quran classes lose fluency and have no gentle, scholar-verified listening partner at home.",
    affectedCommunity: "Muslim families and weekend Islamic schools across the GTA",
    peopleAffectedEstimate: 1200,
    currentStatus: "started",
    triedBefore: "Recorded WhatsApp voice notes with teachers, but grading 80 weekly clips overwhelmed volunteers.",
    helpSkills: ["Education", "Technology & Design"],
    hoursPerWeek: 4,
    communityBenefit: "Gives diaspora families daily tajwid practice without long teacher waitlists.",
    city: "Mississauga",
    region: "Ontario",
    country: "Canada",
    meetingPreference: "either",
    timelineUrgency: "within 1 month",
  },
  "proj-02-halal-food-security": {
    problemSummary: "Families needing halal groceries encounter outdated pantry hours and no live inventory updates.",
    affectedCommunity: "Low-income Muslim households, refugees, and students in Toronto and Detroit",
    peopleAffectedEstimate: 2400,
    currentStatus: "needs_scaling",
    triedBefore: "Static PDF lists posted on masjid bulletin boards went stale within two weeks.",
    helpSkills: ["Technology & Design", "Planning & Environment", "Legal"],
    hoursPerWeek: 3,
    communityBenefit: "Cuts wasted trips and helps families access dignified halal food within 15 minutes.",
    city: "Toronto",
    region: "Ontario",
    country: "Canada",
    meetingPreference: "either",
    timelineUrgency: "flexible",
  },
  "proj-03-legal-aid-ai": {
    problemSummary: "Around 120 newcomer families at our centre receive dense tenancy and legal letters in English and need plain-language guidance plus an AI-powered FAQ assistant for recurring questions.",
    affectedCommunity: "Newcomer Muslim families served by Toronto Muslim Organization (TMO · Demo data)",
    peopleAffectedEstimate: 120,
    currentStatus: "started",
    triedBefore: "Staff translated letters manually in Google Docs, but legal nuance was easy to miss and families waited over a week for replies.",
    helpSkills: ["Tenancy law", "Contract review", "Plain-language summaries", "Prompt design", "Legal"],
    hoursPerWeek: 5,
    communityBenefit: "Families understand tenancy and legal notices in plain language the same day and get instant answers to common centre FAQs.",
    city: "Toronto",
    region: "Ontario",
    country: "Canada",
    meetingPreference: "either",
    timelineUrgency: "within 6 weeks",
  },
  "proj-tmo-youth-ai-saturdays": {
    problemSummary: "Muslim teens at our community centre want hands-on AI literacy beyond passive homework use, and we need an AI educator and volunteers to run weekly Saturday sessions.",
    affectedCommunity: "Muslim youth (ages 13–18) at Toronto Muslim Organization (TMO · Demo data)",
    peopleAffectedEstimate: 45,
    currentStatus: "idea",
    triedBefore: "One-off weekend talks sparked interest, but without a 6-week project curriculum teens struggled to keep building.",
    helpSkills: ["AI literacy", "Education", "Python", "Youth mentorship"],
    hoursPerWeek: 3,
    communityBenefit: "Equips 45 local teens with practical, ethical AI builder skills and real portfolio projects.",
    city: "Toronto",
    region: "Ontario",
    country: "Canada",
    meetingPreference: "in_person",
    timelineUrgency: "within 1 month",
  },
  "proj-04-masjid-energy": {
    problemSummary: "Suburban masjids overspend on HVAC between prayer times and lose thousands of liters of wudu water each Jumu'ah.",
    affectedCommunity: "Masjid boards and congregants across Ottawa and Eastern Ontario",
    peopleAffectedEstimate: 3500,
    currentStatus: "stuck",
    triedBefore: "Manual thermostat checklists taped beside furnaces were forgotten during busy Ramadan nights.",
    helpSkills: ["Planning & Environment", "Technology & Design", "Finance & Zakat"],
    hoursPerWeek: 3,
    communityBenefit: "Saves $8,000+ per masjid annually and funds youth programs while modelling earth stewardship.",
    city: "Ottawa",
    region: "Ontario",
    country: "Canada",
    meetingPreference: "in_person",
    timelineUrgency: "within 2 months",
  },
  "proj-05-anti-islamophobia": {
    problemSummary: "Community members experiencing workplace or public bias lack a private, structured way to document evidence and reach civil-rights counsel.",
    affectedCommunity: "Muslim professionals, students, and families across North America",
    peopleAffectedEstimate: 1600,
    currentStatus: "started",
    triedBefore: "Email intake forms left sensitive screenshots unencrypted and delayed legal referrals.",
    helpSkills: ["Legal", "Technology & Design", "Mental Health"],
    hoursPerWeek: 4,
    communityBenefit: "Protects evidence securely and connects affected families to vetted lawyers within 48 hours.",
    city: "Chicago",
    region: "Illinois",
    country: "USA",
    meetingPreference: "online",
    timelineUrgency: "urgent",
  },
  "proj-06-zakat-optimizer": {
    problemSummary: "Local masjid zakat committees still track emergency hardship applications in paper binders, delaying rent relief by over a week.",
    affectedCommunity: "Masjid zakat committees and recipient families in London and the UK",
    peopleAffectedEstimate: 950,
    currentStatus: "needs_scaling",
    triedBefore: "Shared spreadsheets broke privacy boundaries and made quarterly donor summaries error-prone.",
    helpSkills: ["Finance & Zakat", "Technology & Design"],
    hoursPerWeek: 2,
    communityBenefit: "Delivers dignified zakat relief in 48 hours with anonymized donor trust reports.",
    city: "London",
    region: "Greater London",
    country: "UK",
    meetingPreference: "online",
    timelineUrgency: "flexible",
  },
  "proj-07-youth-ai-studio": {
    problemSummary: "Muslim high-schoolers use AI passively for homework instead of learning to build ethical software for their neighborhoods.",
    affectedCommunity: "Muslim high school and early university students in Calgary",
    peopleAffectedEstimate: 420,
    currentStatus: "started",
    triedBefore: "One-off weekend hackathons inspired students, but without 6-week mentorship most projects stalled.",
    helpSkills: ["Education", "Technology & Design"],
    hoursPerWeek: 2,
    communityBenefit: "Equips teens with real engineering portfolios and long-term Muslim mentors.",
    city: "Calgary",
    region: "Alberta",
    country: "Canada",
    meetingPreference: "either",
    timelineUrgency: "within 1 month",
  },
  "proj-08-islamic-knowledge-graph": {
    problemSummary: "General AI chatbots hallucinate Islamic citations and misquote classical scholarship when students ask study questions.",
    affectedCommunity: "Islamic studies students, teachers, and researchers worldwide",
    peopleAffectedEstimate: 5000,
    currentStatus: "started",
    triedBefore: "Prompting off-the-shelf models with PDFs still produced fabricated page numbers and mixed rulings.",
    helpSkills: ["Technology & Design", "Education"],
    hoursPerWeek: 4,
    communityBenefit: "Provides strictly cited, scholar-reviewed research search with zero unverified quotes.",
    city: "London",
    region: "Greater London",
    country: "UK",
    meetingPreference: "online",
    timelineUrgency: "flexible",
  },
  "proj-09-masjid-newcomer-bot": {
    problemSummary: "Newcomer families arriving at local masjids struggle to find accurate info on ESL classes, halal groceries, and clinic hours in Arabic, Urdu, or Somali.",
    affectedCommunity: "Newly arrived Muslim families and masjid welcome desks in Mississauga and Toronto",
    peopleAffectedEstimate: 650,
    currentStatus: "started",
    triedBefore: "Printed welcome brochures were outdated within months and only available in English.",
    helpSkills: ["Technology & Design", "Legal", "Media & Communications"],
    hoursPerWeek: 4,
    communityBenefit: "Answers newcomer questions 24/7 in their home language and routes complex needs to live volunteers.",
    city: "Toronto",
    region: "Ontario",
    country: "Canada",
    meetingPreference: "either",
    timelineUrgency: "within 1 month",
  },
};

const PROBLEM_BRIEF_BACKFILL: Record<
  string,
  {
    affectedCommunity: string;
    peopleAffectedEstimate: number;
    currentStatus: "idea" | "started" | "stuck" | "needs_scaling";
    triedBefore: string;
    helpSkills: string[];
    hoursPerWeek: number;
    communityBenefit: string;
    city: string;
    region: string;
    country: string;
    meetingPreference: "online" | "in_person" | "either";
    timelineUrgency: string;
  }
> = {
  "prob-01-center-ai": {
    affectedCommunity: "Community center staff and 14 weekly program groups",
    peopleAffectedEstimate: 900,
    currentStatus: "started",
    triedBefore: "Shared WhatsApp chats and manual Excel sheets led to missed volunteer shifts.",
    helpSkills: ["Technology & Design", "Finance & Zakat"],
    hoursPerWeek: 3,
    communityBenefit: "Frees 10+ staff hours weekly for direct family support.",
    city: "Mississauga",
    region: "Ontario",
    country: "Canada",
    meetingPreference: "either",
    timelineUrgency: "urgent",
  },
  "prob-02-mosque-zoning": {
    affectedCommunity: "Eastview Islamic Society youth classrooms and families",
    peopleAffectedEstimate: 1400,
    currentStatus: "stuck",
    triedBefore: "Submitted standard architectural drawings without a formal equal-treatment legal memo.",
    helpSkills: ["Legal", "Planning & Environment"],
    hoursPerWeek: 4,
    communityBenefit: "Secures classroom space for 220 weekend school students.",
    city: "Ottawa",
    region: "Ontario",
    country: "Canada",
    meetingPreference: "either",
    timelineUrgency: "urgent",
  },
  "prob-03-immigration-aid": {
    affectedCommunity: "Refugee and newcomer Muslim tenants in Toronto",
    peopleAffectedEstimate: 600,
    currentStatus: "started",
    triedBefore: "Ad-hoc phone referrals left families waiting 3 weeks for initial intake.",
    helpSkills: ["Legal", "Mental Health"],
    hoursPerWeek: 3,
    communityBenefit: "Prevents unlawful evictions and missed permit deadlines.",
    city: "Toronto",
    region: "Ontario",
    country: "Canada",
    meetingPreference: "either",
    timelineUrgency: "urgent",
  },
  "prob-04-mental-health": {
    affectedCommunity: "Muslim university students across campus MSAs",
    peopleAffectedEstimate: 750,
    currentStatus: "idea",
    triedBefore: "Single guest lectures raised awareness but offered no structured follow-up.",
    helpSkills: ["Mental Health", "Education"],
    hoursPerWeek: 2,
    communityBenefit: "Lowers stigma and connects students to faith-affirming clinicians.",
    city: "Calgary",
    region: "Alberta",
    country: "Canada",
    meetingPreference: "online",
    timelineUrgency: "within 1 month",
  },
  "prob-05-zakat-audit": {
    affectedCommunity: "Local zakat committee and recipient households",
    peopleAffectedEstimate: 480,
    currentStatus: "needs_scaling",
    triedBefore: "Paper binders delayed urgent rent assistance.",
    helpSkills: ["Finance & Zakat", "Technology & Design"],
    hoursPerWeek: 3,
    communityBenefit: "Faster, dignified relief with anonymized congregation transparency.",
    city: "London",
    region: "Greater London",
    country: "UK",
    meetingPreference: "online",
    timelineUrgency: "flexible",
  },
  "prob-06-masjid-solar": {
    affectedCommunity: "Three suburban masjids and their utility budgets",
    peopleAffectedEstimate: 2800,
    currentStatus: "started",
    triedBefore: "Replaced bulbs with LEDs, but HVAC and wudu water usage remain high.",
    helpSkills: ["Planning & Environment", "Finance & Zakat"],
    hoursPerWeek: 2,
    communityBenefit: "Cuts monthly utility bills by 30% and unlocks municipal green rebates.",
    city: "Chicago",
    region: "Illinois",
    country: "USA",
    meetingPreference: "in_person",
    timelineUrgency: "flexible",
  },
  "prob-07-school-ai-literacy": {
    affectedCommunity: "Middle and high school students at Al-Huda Islamic Academy",
    peopleAffectedEstimate: 310,
    currentStatus: "idea",
    triedBefore: "Teachers drafted an AI ban policy, which did not teach ethical building.",
    helpSkills: ["Education", "Technology & Design"],
    hoursPerWeek: 2,
    communityBenefit: "Turns students into ethical AI builders with guided labs.",
    city: "Mississauga",
    region: "Ontario",
    country: "Canada",
    meetingPreference: "either",
    timelineUrgency: "within 1 month",
  },
  "prob-08-workplace-discrimination": {
    affectedCommunity: "Young Muslim healthcare, tech, and retail workers",
    peopleAffectedEstimate: 1100,
    currentStatus: "idea",
    triedBefore: "Informal advice in group chats lacked legally vetted templates.",
    helpSkills: ["Legal", "Media & Communications"],
    hoursPerWeek: 2,
    communityBenefit: "Equips workers with calm, legally sound accommodation letters.",
    city: "Minneapolis",
    region: "Minnesota",
    country: "USA",
    meetingPreference: "online",
    timelineUrgency: "within 1 month",
  },
  "prob-09-media-narrative": {
    affectedCommunity: "Muslim youth creators and local charity boards",
    peopleAffectedEstimate: 2000,
    currentStatus: "idea",
    triedBefore: "Occasional social posts with no press kit or verification workflow.",
    helpSkills: ["Media & Communications", "Education"],
    hoursPerWeek: 2,
    communityBenefit: "Shares verified stories of local masjid service with local press.",
    city: "London",
    region: "Greater London",
    country: "UK",
    meetingPreference: "online",
    timelineUrgency: "flexible",
  },
  "prob-10-free-clinic-triage": {
    affectedCommunity: "Uninsured weekend clinic patients and volunteer nurses",
    peopleAffectedEstimate: 650,
    currentStatus: "needs_scaling",
    triedBefore: "Manual Saturday phone calls missed 40% of lab follow-ups.",
    helpSkills: ["Health & Medical", "Technology & Design"],
    hoursPerWeek: 3,
    communityBenefit: "Ensures timely lab follow-up and insulin assistance.",
    city: "Chicago",
    region: "Illinois",
    country: "USA",
    meetingPreference: "either",
    timelineUrgency: "urgent",
  },
  "prob-11-youth-career-bridge": {
    affectedCommunity: "First-generation Muslim high school students",
    peopleAffectedEstimate: 180,
    currentStatus: "started",
    triedBefore: "Annual career panels gave inspiration but no sustained 1:1 follow-up.",
    helpSkills: ["Education", "Technology & Design", "Health & Medical"],
    hoursPerWeek: 1,
    communityBenefit: "Matches 25 teens with Muslim professionals for a 6-week portfolio sprint.",
    city: "Toronto",
    region: "Ontario",
    country: "Canada",
    meetingPreference: "either",
    timelineUrgency: "within 1 month",
  },
  "prob-12-food-waste-redistribution": {
    affectedCommunity: "Local masjids, halal caterers, and neighborhood shelters",
    peopleAffectedEstimate: 1500,
    currentStatus: "needs_scaling",
    triedBefore: "Last-minute text messages left surplus trays uncollected after tarawih.",
    helpSkills: ["Planning & Environment", "Technology & Design"],
    hoursPerWeek: 3,
    communityBenefit: "Rescues hundreds of halal meals every weekend during Ramadan.",
    city: "Toronto",
    region: "Ontario",
    country: "Canada",
    meetingPreference: "in_person",
    timelineUrgency: "urgent",
  },
};

async function backfillProjectAndProblemBriefs(): Promise<void> {
  const [projects, problems] = await Promise.all([
    db.select().from(projectsTable),
    db.select().from(problemsTable),
  ]);

  for (const proj of projects) {
    const brief = proj.seedKey ? PROJECT_BRIEF_BACKFILL[proj.seedKey] : undefined;
    if (!brief) continue;
    if (proj.city && proj.problemSummary && proj.meetingPreference) continue;
    await db
      .update(projectsTable)
      .set({
        problemSummary: proj.problemSummary ?? brief.problemSummary,
        affectedCommunity: proj.affectedCommunity ?? brief.affectedCommunity,
        peopleAffectedEstimate: proj.peopleAffectedEstimate ?? brief.peopleAffectedEstimate,
        currentStatus: proj.currentStatus ?? brief.currentStatus,
        triedBefore: proj.triedBefore ?? brief.triedBefore,
        helpSkills: proj.helpSkills ?? brief.helpSkills,
        hoursPerWeek: proj.hoursPerWeek ?? brief.hoursPerWeek,
        communityBenefit: proj.communityBenefit ?? brief.communityBenefit,
        city: proj.city ?? brief.city,
        region: proj.region ?? brief.region,
        country: proj.country ?? brief.country,
        meetingPreference: proj.meetingPreference ?? brief.meetingPreference,
        timelineUrgency: proj.timelineUrgency ?? brief.timelineUrgency,
      })
      .where(eq(projectsTable.id, proj.id));
  }

  for (const prob of problems) {
    const brief = prob.seedKey ? PROBLEM_BRIEF_BACKFILL[prob.seedKey] : undefined;
    if (!brief) continue;
    if (prob.city && prob.problemSummary && prob.meetingPreference) continue;
    await db
      .update(problemsTable)
      .set({
        problemSummary: prob.problemSummary ?? prob.summary,
        affectedCommunity: prob.affectedCommunity ?? brief.affectedCommunity,
        peopleAffectedEstimate: prob.peopleAffectedEstimate ?? brief.peopleAffectedEstimate,
        currentStatus: prob.currentStatus ?? brief.currentStatus,
        triedBefore: prob.triedBefore ?? brief.triedBefore,
        helpSkills: prob.helpSkills ?? brief.helpSkills,
        hoursPerWeek: prob.hoursPerWeek ?? brief.hoursPerWeek,
        communityBenefit: prob.communityBenefit ?? brief.communityBenefit,
        city: prob.city ?? brief.city,
        region: prob.region ?? brief.region,
        country: prob.country ?? brief.country,
        meetingPreference: prob.meetingPreference ?? brief.meetingPreference,
        timelineUrgency: prob.timelineUrgency ?? brief.timelineUrgency,
      })
      .where(eq(problemsTable.id, prob.id));
  }
}

function extractErrorDetails(err: unknown): Record<string, unknown> {
  if (!err || typeof err !== "object") return { message: String(err) };
  const e = err as Record<string, unknown>;
  const cause = e.cause && typeof e.cause === "object" ? (e.cause as Record<string, unknown>) : null;
  const clerkErrors = Array.isArray(e.errors)
    ? e.errors.map((item: unknown) => {
        if (!item || typeof item !== "object") return item;
        const ce = item as Record<string, unknown>;
        return { code: ce.code, message: ce.message, longMessage: ce.longMessage };
      })
    : undefined;
  return {
    message: e.message,
    status: e.status ?? e.statusCode,
    clerkTraceId: e.clerkTraceId,
    clerkErrors,
    dbCode: e.code ?? cause?.code,
    dbConstraint: e.constraint ?? cause?.constraint,
  };
}

async function upsertMemberByEmail(params: {
  clerkId: string;
  email: string;
  name: string;
  isDemo: boolean;
  role?: string | null;
}) {
  return db.transaction(async (tx) => {
    const [byClerk] = await tx
      .select()
      .from(communityMembersTable)
      .where(eq(communityMembersTable.clerkId, params.clerkId))
      .limit(1);

    const [byEmail] = await tx
      .select()
      .from(communityMembersTable)
      .where(eq(communityMembersTable.email, params.email))
      .limit(1);

    // If a row already holds this clerkId, update THAT row directly so we never violate community_members_clerk_id_unique.
    if (byClerk) {
      const [updated] = await tx
        .update(communityMembersTable)
        .set({
          email: params.email,
          name: params.name,
          isDemo: params.isDemo,
          ...(params.role ? { role: params.role } : {}),
        })
        .where(eq(communityMembersTable.id, byClerk.id))
        .returning();
      return updated;
    }

    // No row holds params.clerkId yet. If a row matches by email, safely attach params.clerkId to it.
    if (byEmail) {
      const [updated] = await tx
        .update(communityMembersTable)
        .set({
          clerkId: params.clerkId,
          name: params.name,
          isDemo: params.isDemo,
          ...(params.role ? { role: params.role } : {}),
        })
        .where(eq(communityMembersTable.id, byEmail.id))
        .returning();
      return updated;
    }

    const [inserted] = await tx
      .insert(communityMembersTable)
      .values({
        clerkId: params.clerkId,
        email: params.email,
        name: params.name,
        isDemo: params.isDemo,
        role: params.role ?? null,
      })
      .onConflictDoUpdate({
        target: communityMembersTable.clerkId,
        set: {
          email: params.email,
          name: params.name,
          isDemo: params.isDemo,
          ...(params.role ? { role: params.role } : {}),
        },
      })
      .returning();
    return inserted;
  });
}

export async function ensureDemoPersonaClerkUser(key: DemoPersonaKey): Promise<{
  clerkUserId: string;
  member: typeof communityMembersTable.$inferSelect;
}> {
  const config = DEMO_PERSONAS[key];
  let user: { id: string } | undefined;

  try {
    const existing = await clerkClient.users.getUserList({
      emailAddress: [config.email],
      limit: 1,
    });
    user = existing.data[0];

    if (!user) {
      try {
        user = await clerkClient.users.createUser({
          emailAddress: [config.email],
          password: config.password,
          skipPasswordChecks: true,
          firstName: config.firstName,
          lastName: config.lastName,
        });
        logger.info({ persona: key, email: config.email }, "Created demo persona Clerk user");
      } catch (createErr) {
        logger.warn(
          { persona: key, email: config.email, details: extractErrorDetails(createErr) },
          "Clerk createUser with password failed; retrying without password for ticket flow",
        );
        // Check again in case of race/existing email, else create passwordless
        const retryExisting = await clerkClient.users.getUserList({
          emailAddress: [config.email],
          limit: 1,
        });
        user = retryExisting.data[0];
        if (!user) {
          user = await clerkClient.users.createUser({
            emailAddress: [config.email],
            skipPasswordRequirement: true,
            firstName: config.firstName,
            lastName: config.lastName,
          });
          logger.info(
            { persona: key, email: config.email },
            "Created passwordless demo persona Clerk user",
          );
        }
      }
    }
  } catch (clerkErr) {
    logger.error(
      { persona: key, email: config.email, details: extractErrorDetails(clerkErr) },
      "Clerk demo persona lookup/creation failed",
    );
    throw clerkErr;
  }

  let member: typeof communityMembersTable.$inferSelect;
  try {
    member = await upsertMemberByEmail({
      clerkId: user.id,
      email: config.email,
      name: config.fullName,
      isDemo: true,
      role: config.memberRole,
    });
  } catch (dbErr) {
    logger.error(
      { persona: key, email: config.email, clerkUserId: user.id, details: extractErrorDetails(dbErr) },
      "DB upsert for demo persona failed",
    );
    throw dbErr;
  }

  await syncDemoPersonaProfile(key, member.id);

  return { clerkUserId: user.id, member };
}

async function syncDemoPersonaProfile(key: DemoPersonaKey, memberId: number): Promise<void> {
  if (key === "expert") {
    await db
      .update(expertsTable)
      .set({
        memberId,
        name: "Sarah Mohammed",
        profession: "Legal assistant & paralegal with AI skills",
        skills: [
          "Tenancy law",
          "Contract review",
          "Plain-language summaries",
          "Prompt design",
          "Legal research",
        ],
        languages: ["English", "Arabic"],
        location: "Toronto, Canada",
        city: "Toronto",
        country: "Canada",
        timezone: "America/Toronto",
        availability: "Online or in person, 5 hrs/week",
        pledgedHours: 5,
        meetingPreference: "either",
        yearsExperience: 6,
        organization: "Community Legal Clinic (Demo)",
        bio: "Muslim legal assistant and paralegal in Toronto with AI skills in tenancy & contract document review, plain-language summaries, and prompt design for community legal triage.",
        category: "Legal & Advocacy",
        isDemo: true,
      })
      .where(eq(expertsTable.seedKey, "expert-06"));
  } else if (key === "developer") {
    const [existingDev] = await db
      .select()
      .from(expertsTable)
      .where(eq(expertsTable.seedKey, "expert-demo-dev"))
      .limit(1);

    const devValues = {
      memberId,
      seedKey: "expert-demo-dev",
      name: "Ahmed Hassan",
      profession: "Full-stack developer (React, Node, LLM apps)",
      skills: ["React", "Node.js", "LLM apps", "TypeScript", "AI chatbots"],
      languages: ["English", "Arabic"],
      location: "Mississauga, Canada",
      city: "Mississauga",
      country: "Canada",
      timezone: "America/Toronto",
      availability: "Online, weeknights & weekends",
      pledgedHours: 6,
      meetingPreference: "online",
      yearsExperience: 5,
      organization: "Independent Builder (Demo)",
      bio: "Full-stack developer in Mississauga building accessible React, Node.js, and LLM applications for Muslim community centres and nonprofits.",
      category: "Design & Technology",
      isDemo: true,
    };

    if (existingDev) {
      await db.update(expertsTable).set(devValues).where(eq(expertsTable.id, existingDev.id));
    } else {
      await db.insert(expertsTable).values(devValues).onConflictDoNothing();
    }
  } else if (key === "student") {
    await db
      .update(communityMembersTable)
      .set({
        role: "student",
        schoolOrMsa: "University MSA",
        fieldOfStudy: "Computer Science",
        interests: ["AI", "Community tech", "Web development"],
        city: "Toronto",
        country: "Canada",
      })
      .where(eq(communityMembersTable.id, memberId));
  } else if (key === "org") {
    await db
      .update(communityMembersTable)
      .set({
        role: "organization",
        city: "Toronto",
        country: "Canada",
      })
      .where(eq(communityMembersTable.id, memberId));
  }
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
        role: config.memberRole,
      });
      await syncDemoPersonaProfile(key, personaMembers[key].id);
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

async function ensureDemoOrganizationAndProjects(orgMemberId: number): Promise<number> {
  // Ensure TMO demo organization (labeled Demo data)
  const [existingOrg] = await db
    .select()
    .from(organizationsTable)
    .where(eq(organizationsTable.ownerMemberId, orgMemberId))
    .limit(1);

  let orgId: number;
  if (existingOrg) {
    await db
      .update(organizationsTable)
      .set({
        name: "Toronto Muslim Organization (TMO)",
        orgType: "community_centre",
        city: "Toronto",
        country: "Canada",
        leadName: "Omar Siddiqui",
        leadRole: "Community Programs Lead",
        description:
          "Demo data — Fictional Toronto community centre supporting newcomer families, youth AI education, and volunteer programs.",
        isDemo: true,
      })
      .where(eq(organizationsTable.id, existingOrg.id));
    orgId = existingOrg.id;
  } else {
    const [created] = await db
      .insert(organizationsTable)
      .values({
        ownerMemberId: orgMemberId,
        name: "Toronto Muslim Organization (TMO)",
        orgType: "community_centre",
        city: "Toronto",
        country: "Canada",
        leadName: "Omar Siddiqui",
        leadRole: "Community Programs Lead",
        description:
          "Demo data — Fictional Toronto community centre supporting newcomer families, youth AI education, and volunteer programs.",
        isDemo: true,
      })
      .returning();
    orgId = created.id;
  }

  // Restore TMO team members
  await db.delete(orgTeamMembersTable).where(eq(orgTeamMembersTable.organizationId, orgId));
  await db.insert(orgTeamMembersTable).values([
    { organizationId: orgId, name: "Fatima Khan", role: "Volunteer Coordinator", email: null },
    { organizationId: orgId, name: "Bilal Rahman", role: "Operations", email: null },
    { organizationId: orgId, name: "Hiba Yusuf", role: "Youth Programs", email: null },
  ]);

  // Remap proj-03-legal-aid-ai to TMO main need
  await db
    .update(projectsTable)
    .set({
      memberId: orgMemberId,
      organizationId: orgId,
      title: "Newcomer Tenancy Help & AI FAQ Assistant",
      tagline:
        "Plain-language tenancy & legal letter help plus an AI-powered FAQ assistant for ~120 newcomer families (Demo data).",
      problemSolved:
        "Newcomer families at Toronto Muslim Organization (TMO · Demo data) receive dense English tenancy and legal letters and need plain-language triage plus an AI FAQ assistant for common centre questions.",
      teamName: "Toronto Muslim Organization (TMO) · Demo data",
      teamMembers: ["Omar Siddiqui", "Fatima Khan", "Bilal Rahman"],
      currentMilestone:
        "Reviewing sample tenancy notices and scoping the multilingual AI FAQ assistant with legal & engineering helpers.",
      techStack: ["TypeScript", "LLM Prompt Design", "PostgreSQL", "Plain-language RAG"],
      needs: ["Tenancy law", "Contract review", "Plain-language summaries", "Prompt design"],
      category: "Legal & Advocacy",
      problemSummary:
        "Around 120 newcomer families at our centre receive dense tenancy and legal letters in English and need plain-language guidance plus an AI-powered FAQ assistant for recurring questions.",
      affectedCommunity: "Newcomer Muslim families served by Toronto Muslim Organization (TMO · Demo data)",
      peopleAffectedEstimate: 120,
      currentStatus: "started",
      triedBefore:
        "Staff translated letters manually in Google Docs, but legal nuance was easy to miss and families waited over a week for replies.",
      helpSkills: ["Tenancy law", "Contract review", "Plain-language summaries", "Prompt design", "Legal"],
      hoursPerWeek: 5,
      communityBenefit:
        "Families understand tenancy and legal notices in plain language the same day and get instant answers to common centre FAQs.",
      city: "Toronto",
      region: "Ontario",
      country: "Canada",
      meetingPreference: "either",
      timelineUrgency: "within 6 weeks",
      status: "active",
      progress: 40,
    })
    .where(eq(projectsTable.seedKey, "proj-03-legal-aid-ai"));

  // Ensure TMO's 2nd project: Youth AI Skills Saturdays (Open, no engagement yet)
  const [existingYouth] = await db
    .select()
    .from(projectsTable)
    .where(eq(projectsTable.seedKey, "proj-tmo-youth-ai-saturdays"))
    .limit(1);

  const youthValues = {
    seedKey: "proj-tmo-youth-ai-saturdays",
    memberId: orgMemberId,
    organizationId: orgId,
    title: "Youth AI Skills Saturdays",
    tagline:
      "Weekly hands-on AI literacy sessions for Muslim teens at the community centre (Demo data).",
    problemSolved:
      "Muslim teens at Toronto Muslim Organization (TMO · Demo data) want practical AI builder workshops rather than passive homework shortcuts, and the centre needs an AI educator and volunteers.",
    teamName: "Toronto Muslim Organization (TMO) · Demo data",
    teamMembers: ["Omar Siddiqui", "Hiba Yusuf"],
    currentMilestone: "Recruiting a lead AI educator and 3 Saturday volunteers for the 6-week spring cohort.",
    techStack: ["Python", "Prompt Design", "AI Literacy"],
    progress: 15,
    needs: ["AI educator", "Python", "Youth mentorship", "Volunteers"],
    category: "Education & Mentorship",
    followersCount: 19,
    status: "active",
    problemSummary:
      "Muslim teens at our community centre want hands-on AI literacy beyond passive homework use, and we need an AI educator and volunteers to run weekly Saturday sessions.",
    affectedCommunity: "Muslim youth (ages 13–18) at Toronto Muslim Organization (TMO · Demo data)",
    peopleAffectedEstimate: 45,
    currentStatus: "idea",
    triedBefore:
      "One-off weekend talks sparked interest, but without a 6-week project curriculum teens struggled to keep building.",
    helpSkills: ["AI literacy", "Education", "Python", "Youth mentorship"],
    hoursPerWeek: 3,
    communityBenefit:
      "Equips 45 local teens with practical, ethical AI builder skills and real portfolio projects.",
    city: "Toronto",
    region: "Ontario",
    country: "Canada",
    meetingPreference: "in_person",
    timelineUrgency: "within 1 month",
  };

  if (existingYouth) {
    await db.update(projectsTable).set(youthValues).where(eq(projectsTable.id, existingYouth.id));
  } else {
    await db.insert(projectsTable).values(youthValues).onConflictDoNothing({ target: projectsTable.seedKey });
  }

  // Keep SalamDesk seeded project alive (owned by judge so Sarah's prior history sits cleanly on another project)
  await db
    .insert(projectsTable)
    .values({
      seedKey: "proj-09-masjid-newcomer-bot",
      memberId: orgMemberId,
      title: "SalamDesk — Masjid Newcomer-Help AI Chatbot",
      tagline: "Multilingual AI welcome desk answering newcomer questions on prayer times, ESL, housing, and masjid services.",
      problemSolved:
        "Newcomer families arriving at local masjids struggle to find accurate info on halal groceries, ESL classes, clinic hours, and volunteer support in Arabic, Urdu, or Somali.",
      teamName: "Masjid Welcome Lab",
      teamMembers: ["Omar Siddiqui", "Bilal Mansoor"],
      currentMilestone: "Testing WhatsApp & web welcome flows in English, Arabic, and Urdu with 2 suburban masjids.",
      techStack: ["TypeScript", "RAG Pipeline", "PostgreSQL", "WhatsApp Cloud API"],
      progress: 45,
      needs: ["Full-Stack Engineer", "Arabic/Urdu Reviewer", "Masjid Outreach Lead"],
      category: "Faith & Community",
      followersCount: 41,
      status: "active",
    })
    .onConflictDoNothing({ target: projectsTable.seedKey });

  await db
    .update(projectsTable)
    .set({ teamMembers: ["Omar Siddiqui", "Bilal Mansoor"] })
    .where(eq(projectsTable.seedKey, "proj-09-masjid-newcomer-bot"));

  await db
    .update(problemsTable)
    .set({ memberId: orgMemberId, organizationId: orgId })
    .where(eq(problemsTable.seedKey, "prob-03-immigration-aid"));

  return orgId;
}

async function applyDemoPersonaActivitySeed(): Promise<void> {
  const { personaMembers, supportMembers } = await ensureAllDemoAndSupportMembers();
  const judge = personaMembers.judge;
  const lead = personaMembers.org;
  const expert = personaMembers.expert;
  const student = personaMembers.student;
  const yusufKhan = supportMembers["expert-02"];
  const omarElSayed = supportMembers["expert-04"];
  const laylaHassan = supportMembers["expert-08"];

  await ensureDemoOrganizationAndProjects(lead.id);
  await backfillExpertCitiesAndCountries();
  await backfillProjectAndProblemBriefs();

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

  // Reset status of seeded projects so BarakahMap & SadaqahLens are completed with case studies, Mizan is active
  if (mizan) {
    await db.update(projectsTable).set({ status: "active", progress: 54 }).where(eq(projectsTable.id, mizan.id));
  }
  if (barakahMap) {
    await db.update(projectsTable).set({ status: "completed", progress: 100 }).where(eq(projectsTable.id, barakahMap.id));
  }
  if (sadaqahLens) {
    await db.update(projectsTable).set({ status: "completed", progress: 100 }).where(eq(projectsTable.id, sadaqahLens.id));
  }

  const now = Date.now();
  const sixHoursAgo = new Date(now - 1000 * 60 * 60 * 6);
  const threeDaysAgo = new Date(now - 1000 * 60 * 60 * 24 * 3);
  const fiveDaysAgo = new Date(now - 1000 * 60 * 60 * 24 * 5);
  const twoDaysAhead = new Date(now + 1000 * 60 * 60 * 24 * 2);
  twoDaysAhead.setHours(18, 30, 0, 0);

  const offersToInsert: Array<typeof helpOffersTable.$inferInsert> = [];

  // TMO has sent a PENDING INVITE to Sarah Mohammed (top match) on Newcomer Tenancy Help & AI FAQ Assistant
  if (mizan) {
    offersToInsert.push({
      targetType: "project",
      targetId: mizan.id,
      helperMemberId: expert.id,
      ownerMemberId: lead.id,
      direction: "invite",
      message:
        "Salaam Sarah — TMO (Demo data) saw your top match on our Newcomer Tenancy Help & AI FAQ Assistant brief. Would you lead our legal triage & prompt design?",
      skills: "Tenancy law, Contract review, Plain-language summaries, Prompt design",
      hoursPerWeek: 5,
      status: "pending",
    });
  }

  // Pending offers waiting for TMO (Omar Siddiqui)
  if (salamDesk && yusufKhan) {
    offersToInsert.push({
      targetType: "project",
      targetId: salamDesk.id,
      helperMemberId: yusufKhan.id,
      ownerMemberId: lead.id,
      direction: "offer",
      message: "I can help wire up the accessible web widget and WhatsApp webhook for SalamDesk this week.",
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
      direction: "offer",
      message: "Happy to help Mizan prepare a clean seed-grant budget and nonprofit governance checklist.",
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
      direction: "offer",
      message: "I can review the newcomer intake script so volunteer triage feels trauma-informed and calm.",
      skills: "Trauma-informed care, Youth wellbeing, Workshop design",
      hoursPerWeek: 2,
      status: "pending",
    });
  }

  // Accepted offer on Mizan (Lead Sara Ahmed + Yusuf Khan) -> has confirmed upcoming online meeting
  if (mizan && yusufKhan) {
    offersToInsert.push({
      targetType: "project",
      targetId: mizan.id,
      helperMemberId: yusufKhan.id,
      ownerMemberId: lead.id,
      direction: "offer",
      message: "I can help architect the multilingual document upload flow and RAG evaluation harness for Mizan.",
      skills: "Web development, TypeScript, RAG Pipeline",
      hoursPerWeek: 4,
      status: "accepted",
      decidedAt: threeDaysAgo,
    });
  }

  // Expert Helper (Zainab Ahmed): pending on AmanahWatch, accepted mid-tracker on SalamDesk, accepted+completed on BarakahMap, accepted+referred on KhilafahGrid
  if (amanahWatch) {
    offersToInsert.push({
      targetType: "project",
      targetId: amanahWatch.id,
      helperMemberId: expert.id,
      ownerMemberId: judge.id,
      direction: "offer",
      message: "I can review the civil-rights incident intake fields and help refine the legal referral export.",
      skills: "Employment law, Policy writing, Legal research",
      hoursPerWeek: 3,
      status: "pending",
    });
  }
  if (salamDesk) {
    offersToInsert.push({
      targetType: "project",
      targetId: salamDesk.id,
      helperMemberId: expert.id,
      ownerMemberId: lead.id,
      direction: "offer",
      message: "I can review newcomer privacy disclaimers and volunteer referral boundaries for SalamDesk.",
      skills: "Policy writing, Legal research, Contract review",
      hoursPerWeek: 2,
      status: "accepted",
      decidedAt: fiveDaysAgo,
    });
  }
  if (barakahMap) {
    offersToInsert.push({
      targetType: "project",
      targetId: barakahMap.id,
      helperMemberId: expert.id,
      ownerMemberId: judge.id,
      direction: "offer",
      message: "Happy to draft simple food-pantry volunteer liability and privacy guidelines for partner masjids.",
      skills: "Contract review, Policy writing",
      hoursPerWeek: 2,
      status: "accepted",
      decidedAt: fiveDaysAgo,
    });
  }
  if (sadaqahLens && omarElSayed) {
    offersToInsert.push({
      targetType: "project",
      targetId: sadaqahLens.id,
      helperMemberId: omarElSayed.id,
      ownerMemberId: judge.id,
      direction: "offer",
      message: "I can audit the anonymized quarterly donor report template for local masjid zakat committees.",
      skills: "Bookkeeping, Grant budgets, Nonprofit finance",
      hoursPerWeek: 3,
      status: "accepted",
      decidedAt: fiveDaysAgo,
    });
  }
  if (khilafahGrid && omarElSayed) {
    offersToInsert.push({
      targetType: "project",
      targetId: khilafahGrid.id,
      helperMemberId: omarElSayed.id,
      ownerMemberId: judge.id,
      direction: "offer",
      message: "Can help structure municipal green-rebate grant accounting if needed this month.",
      skills: "Financial planning, Grant budgets",
      hoursPerWeek: 2,
      status: "declined",
      decidedAt: sixHoursAgo,
    });
  }

  // Student (Yusuf Ali): accepted circle membership in AI & ML circle (NOT on Mizan team!)
  if (aiCircle) {
    offersToInsert.push({
      targetType: "circle",
      targetId: aiCircle.id,
      helperMemberId: student.id,
      ownerMemberId: yusufKhan?.id ?? judge.id,
      direction: "offer",
      message: "CS sophomore excited to learn RAG evaluation and ship a small masjid volunteer tool with the cohort.",
      skills: "Python, TypeScript, Student builder",
      hoursPerWeek: 4,
      status: "accepted",
      decidedAt: sixHoursAgo,
    });
  }

  const insertedOffers = offersToInsert.length > 0
    ? await db.insert(helpOffersTable).values(offersToInsert).returning()
    : [];

  const findOffer = (targetId: number | undefined, helperId: number) =>
    insertedOffers.find((o) => o.targetId === targetId && o.helperMemberId === helperId && o.status === "accepted");

  // Team / contributor rows (Student Yusuf Ali is ONLY a 'follower' on Mizan, NOT a helper/member!)
  const teamRows: Array<typeof projectMembersTable.$inferInsert> = [];
  if (mizan && yusufKhan) {
    teamRows.push({
      projectId: mizan.id,
      memberId: yusufKhan.id,
      memberName: yusufKhan.name,
      role: "helper",
      note: "RAG evaluation & multilingual upload architecture",
    });
  }
  if (salamDesk) {
    teamRows.push({
      projectId: salamDesk.id,
      memberId: expert.id,
      memberName: expert.name,
      role: "helper",
      note: "Newcomer privacy & volunteer disclaimer review",
    });
  }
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

  // ==================== SEED ENGAGEMENTS + MEETINGS + UPDATES ====================

  // 1) Lead Sara Ahmed on Mizan with Yusuf Khan -> CONFIRMED UPCOMING ONLINE MEETING
  if (mizan && yusufKhan) {
    const mizanOffer = findOffer(mizan.id, yusufKhan.id);
    const [mizanEng] = await db
      .insert(engagementsTable)
      .values({
        helpOfferId: mizanOffer?.id ?? null,
        targetType: "project",
        targetId: mizan.id,
        ownerMemberId: lead.id,
        helperMemberId: yusufKhan.id,
        status: "active",
        contactedAt: threeDaysAgo,
        createdAt: threeDaysAgo,
        updatedAt: sixHoursAgo,
      })
      .returning();

    await db.insert(engagementMeetingsTable).values({
      engagementId: mizanEng.id,
      proposedByMemberId: yusufKhan.id,
      meetingType: "online",
      meetingLink: "https://meet.google.com/abc-defg-hij",
      place: null,
      city: "Toronto",
      startsAt: twoDaysAhead,
      timezone: "America/Toronto",
      status: "confirmed",
      confirmedByMemberId: lead.id,
      confirmedAt: sixHoursAgo,
    });
  }

  // 2) Expert Zainab Ahmed on SalamDesk with Lead Sara Ahmed -> MID-TRACKER (meeting HELD by both + post-meeting update & next step)
  if (salamDesk) {
    const salamOffer = findOffer(salamDesk.id, expert.id);
    const [salamEng] = await db
      .insert(engagementsTable)
      .values({
        helpOfferId: salamOffer?.id ?? null,
        targetType: "project",
        targetId: salamDesk.id,
        ownerMemberId: lead.id,
        helperMemberId: expert.id,
        status: "continuing",
        contactedAt: fiveDaysAgo,
        outcome: "continuing",
        createdAt: fiveDaysAgo,
        updatedAt: sixHoursAgo,
      })
      .returning();

    const [heldMeeting] = await db
      .insert(engagementMeetingsTable)
      .values({
        engagementId: salamEng.id,
        proposedByMemberId: expert.id,
        meetingType: "online",
        meetingLink: "https://meet.google.com/demo-salam-desk",
        place: null,
        city: "Toronto",
        startsAt: threeDaysAgo,
        timezone: "America/Toronto",
        status: "held",
        confirmedByMemberId: lead.id,
        confirmedAt: fiveDaysAgo,
        ownerHeldAt: threeDaysAgo,
        helperHeldAt: threeDaysAgo,
      })
      .returning();

    await db.insert(engagementUpdatesTable).values({
      engagementId: salamEng.id,
      meetingId: heldMeeting.id,
      authorMemberId: expert.id,
      summary:
        "Reviewed the Arabic, Urdu, and English onboarding scripts and drafted a clear plain-language privacy notice so newcomer families know what the chatbot can and cannot advise on.",
      nextStep: "Sara to share the revised WhatsApp disclaimer banner by Thursday for final sign-off.",
      createdAt: sixHoursAgo,
    });
  }

  // 3) Expert Zainab Ahmed -> REFERRED engagement (referred to Omar El-Sayed with note)
  if (khilafahGrid && omarElSayed) {
    await db.insert(engagementsTable).values({
      helpOfferId: null,
      targetType: "project",
      targetId: khilafahGrid.id,
      ownerMemberId: judge.id,
      helperMemberId: expert.id,
      status: "referred",
      contactedAt: fiveDaysAgo,
      outcome: "referred",
      outcomeNote:
        "The team's immediate bottleneck is municipal clean-energy rebate accounting rather than legal review; referred them to Omar El-Sayed.",
      referredMemberId: omarElSayed.id,
      referredName: omarElSayed.name,
      createdAt: fiveDaysAgo,
      updatedAt: threeDaysAgo,
    });
  }

  // 4) One engagement with outcome DIDNT_WORK_OUT (reason: timing + note)
  if (quranTutor && laylaHassan) {
    await db.insert(engagementsTable).values({
      helpOfferId: null,
      targetType: "project",
      targetId: quranTutor.id,
      ownerMemberId: judge.id,
      helperMemberId: laylaHassan.id,
      status: "didnt_work_out",
      contactedAt: fiveDaysAgo,
      outcome: "didnt_work_out",
      outcomeReason: "timing",
      outcomeNote: "Clinical schedule overlapped with the pilot sprint window; open to reconnecting next quarter.",
      createdAt: fiveDaysAgo,
      updatedAt: threeDaysAgo,
    });
  }

  // 5) Completed engagements for BarakahMap & SadaqahLens (matching the 2 seeded Case Studies)
  if (barakahMap) {
    const barakahOffer = findOffer(barakahMap.id, expert.id);
    const [bEng] = await db
      .insert(engagementsTable)
      .values({
        helpOfferId: barakahOffer?.id ?? null,
        targetType: "project",
        targetId: barakahMap.id,
        ownerMemberId: judge.id,
        helperMemberId: expert.id,
        status: "completed",
        contactedAt: fiveDaysAgo,
        outcome: "completed",
        outcomeNote: "Published plain-language partner guidelines across 14 participating masjids.",
        createdAt: fiveDaysAgo,
        updatedAt: threeDaysAgo,
        completedAt: threeDaysAgo,
      })
      .returning();

    await db.insert(engagementMeetingsTable).values({
      engagementId: bEng.id,
      proposedByMemberId: judge.id,
      meetingType: "online",
      meetingLink: "https://meet.google.com/demo-barakah-map",
      startsAt: fiveDaysAgo,
      timezone: "America/Toronto",
      status: "held",
      confirmedByMemberId: expert.id,
      confirmedAt: fiveDaysAgo,
      ownerHeldAt: fiveDaysAgo,
      helperHeldAt: fiveDaysAgo,
    });
  }

  if (sadaqahLens && omarElSayed) {
    const sadaqahOffer = findOffer(sadaqahLens.id, omarElSayed.id);
    const [sEng] = await db
      .insert(engagementsTable)
      .values({
        helpOfferId: sadaqahOffer?.id ?? null,
        targetType: "project",
        targetId: sadaqahLens.id,
        ownerMemberId: judge.id,
        helperMemberId: omarElSayed.id,
        status: "completed",
        contactedAt: fiveDaysAgo,
        outcome: "completed",
        outcomeNote: "Delivered anonymized quarterly donor transparency templates and 8-asnaf audit checklist.",
        createdAt: fiveDaysAgo,
        updatedAt: threeDaysAgo,
        completedAt: threeDaysAgo,
      })
      .returning();

    await db.insert(engagementMeetingsTable).values({
      engagementId: sEng.id,
      proposedByMemberId: omarElSayed.id,
      meetingType: "online",
      meetingLink: "https://meet.google.com/demo-sadaqah-lens",
      startsAt: fiveDaysAgo,
      timezone: "Europe/London",
      status: "held",
      confirmedByMemberId: judge.id,
      confirmedAt: fiveDaysAgo,
      ownerHeldAt: fiveDaysAgo,
      helperHeldAt: fiveDaysAgo,
    });
  }

  // ==================== SEED 2 DEMO CASE STUDIES ====================
  if (barakahMap) {
    await db
      .insert(caseStudiesTable)
      .values({
        projectId: barakahMap.id,
        problem:
          "Low-income Muslim families, refugees, and students in Toronto and Detroit routinely arrived at general food banks only to find non-halal items or outdated operating hours posted on static masjid flyers.",
        mainIssue:
          "Masjid food pantries operated independently with no shared live inventory or standardized volunteer privacy guidelines, creating duplicate trips for families and burnout for coordinators.",
        approach:
          "The team paired a lightweight SMS inventory check-in with an OpenStreetMap halal pantry locator, while Sarah Mohammed drafted a one-page volunteer privacy and food-safety agreement that 14 masjid boards approved in two weeks.",
        toolsUsed: ["ChatGPT", "Claude", "Cursor", "PostGIS", "Twilio SMS", "OpenStreetMap"],
        outcome:
          "Launched live neighborhood pantry availability across 14 partner masjids with weekly SMS restock alerts in English, Arabic, and Urdu, reducing wasted family trips by over half during the Ramadan pilot.",
        lessonsLearned:
          "SMS updates beat complex admin dashboards for busy pantry volunteers; plain-language legal templates removed board hesitation far faster than formal multi-page contracts.",
        communityImpact:
          "Over 2,400 local residents gained reliable access to halal pantry hours and surplus iftar rescues within 15 minutes of home.",
        teamSummary: "Amina Rahman (Product Lead), Aisha Al-Sadiq (Operations), Tariq Ziad (GIS), Sarah Mohammed (Legal Policy Contributor).",
        timelineSummary: "Completed over 4 weeks across 3 team sessions, moving from pilot brief to 14 live masjid listings.",
        isDemo: true,
        publishedAt: threeDaysAgo,
        createdAt: threeDaysAgo,
        updatedAt: threeDaysAgo,
      })
      .onConflictDoUpdate({
        target: caseStudiesTable.projectId,
        set: { isDemo: true, updatedAt: threeDaysAgo },
      });
  }

  if (sadaqahLens) {
    await db
      .insert(caseStudiesTable)
      .values({
        projectId: sadaqahLens.id,
        problem:
          "Local masjid zakat committees disbursing over $180,000 annually tracked emergency hardship requests in paper binders, delaying urgent rent and utility relief by 10 or more days.",
        mainIssue:
          "Committees needed a workflow that upheld strict recipient dignity and scholar-verified 8-asnaf eligibility while still producing clear, anonymized donor trust summaries.",
        approach:
          "Working with Nonprofit Finance Director Omar El-Sayed and local scholars, the team built an encrypted intake checklist with role-based approvals and automated quarterly aggregate impact cards that never expose recipient names.",
        toolsUsed: ["Claude", "Cursor", "Perplexity", "TypeScript", "Drizzle ORM", "PostgreSQL"],
        outcome:
          "Cut average emergency relief turnaround from 10 days to 48 hours across three beta masjid committees and published the first anonymized Ramadan distribution summary.",
        lessonsLearned:
          "Involving a nonprofit CPA and a qualified scholar on week one prevented rework later and gave masjid trustees immediate confidence to adopt the workflow.",
        communityImpact:
          "950+ family members received timely, dignified zakat relief with full audit traceability for community donors.",
        teamSummary: "Yousef Abdelrahman (Lead), Farah Siddiqui (Casework UX), Imran Malik (Backend), Omar El-Sayed (Nonprofit Finance Contributor).",
        timelineSummary: "Completed over 5 weeks from initial brief to beta launch with 3 masjid zakat committees.",
        isDemo: true,
        publishedAt: threeDaysAgo,
        createdAt: threeDaysAgo,
        updatedAt: threeDaysAgo,
      })
      .onConflictDoUpdate({
        target: caseStudiesTable.projectId,
        set: { isDemo: true, updatedAt: threeDaysAgo },
      });
  }

  // ==================== SEED PUBLIC ACTIVITY EVENTS (NO PRIVATE LINKS/NOTES) ====================
  const publicEvents: Array<typeof activityEventsTable.$inferInsert> = [];
  if (mizan) {
    publicEvents.push({
      type: "offer_created",
      actorMemberId: lead.id,
      targetType: "project",
      targetId: mizan.id,
      message: "Toronto Muslim Organization (TMO · Demo) invited Sarah Mohammed to lead Newcomer Tenancy Help & AI FAQ Assistant",
      isPublic: true,
      createdAt: sixHoursAgo,
    });
    publicEvents.push({
      type: "offer_accepted",
      actorMemberId: lead.id,
      targetType: "project",
      targetId: mizan.id,
      message: "Newcomer Tenancy Help & AI FAQ Assistant matched with Yusuf Khan",
      isPublic: true,
      createdAt: threeDaysAgo,
    });
  }
  if (salamDesk) {
    publicEvents.push({
      type: "offer_accepted",
      actorMemberId: lead.id,
      targetType: "project",
      targetId: salamDesk.id,
      message: "SalamDesk — Masjid Newcomer-Help AI Chatbot matched with Sarah Mohammed",
      isPublic: true,
      createdAt: threeDaysAgo,
    });
  }
  if (barakahMap) {
    publicEvents.push({
      type: "project_completed",
      actorMemberId: judge.id,
      targetType: "project",
      targetId: barakahMap.id,
      message: "BarakahMap — Halal Food-Security & Pantry Locator completed",
      isPublic: true,
      createdAt: threeDaysAgo,
    });
    publicEvents.push({
      type: "case_study_published",
      actorMemberId: judge.id,
      targetType: "project",
      targetId: barakahMap.id,
      message: "Case study published for BarakahMap — Halal Food-Security & Pantry Locator",
      isPublic: true,
      createdAt: threeDaysAgo,
    });
  }
  if (sadaqahLens) {
    publicEvents.push({
      type: "case_study_published",
      actorMemberId: judge.id,
      targetType: "project",
      targetId: sadaqahLens.id,
      message: "Case study published for SadaqahLens — Transparent Zakat Distribution Optimizer",
      isPublic: true,
      createdAt: fiveDaysAgo,
    });
  }

  if (publicEvents.length > 0) {
    await db.insert(activityEventsTable).values(publicEvents);
  }

  // ==================== SEED NOTIFICATIONS ====================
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
    notifs.push({
      memberId: lead.id,
      kind: "meeting_confirmed",
      title: `Upcoming online meeting confirmed for ${mizan.title}`,
      body: "Your session with Yusuf Khan is confirmed. Open Dashboard or Tracker for details.",
      link: "/tracker",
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
  if (mizan) {
    notifs.push({
      memberId: expert.id,
      kind: "invite_received",
      title: `Toronto Muslim Organization (TMO) invited you to ${mizan.title}`,
      body: "Omar Siddiqui invited you as the #1 match for tenancy review & AI FAQ prompt design.",
      link: "/requests",
      read: false,
    });
  }
  if (salamDesk) {
    notifs.push({
      memberId: expert.id,
      kind: "offer_accepted",
      title: `Your offer to help ${salamDesk.title} was accepted`,
      body: "Omar Siddiqui (TMO) accepted your offer. View your active engagement in Tracker.",
      link: "/tracker",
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
      body: "Sarah Mohammed (Legal assistant & paralegal) offered legal intake review.",
      link: "/requests",
      read: false,
    });
  }

  if (notifs.length > 0) {
    await db.insert(notificationsTable).values(notifs);
  }

  // ==================== TIER 4: SEED WORKSHOPS (16 REAL FREE COURSES + 2 TMO TORONTO DEMO EVENTS) ====================
  await seedWorkshopsAndFeedAndVolunteerRoles(personaMembers, { mizan, salamDesk, barakahMap });
}

const REAL_FREE_AI_COURSES = [
  {
    title: "Elements of AI",
    provider: "University of Helsinki & MinnaLearn",
    url: "https://www.elementsofai.com/",
    description: "Free introductory online course combining theory and practical exercises on what AI is, what it can do, and how it affects everyday life.",
  },
  {
    title: "Google AI Essentials",
    provider: "Google (Grow with Google)",
    url: "https://grow.google/ai-essentials/",
    description: "Hands-on foundational course from Google teaching practical prompting, productivity workflows, and responsible AI use.",
  },
  {
    title: "DeepLearning.AI Short Courses",
    provider: "DeepLearning.AI",
    url: "https://www.deeplearning.ai/short-courses/",
    description: "Focused 1-to-2 hour practical courses on prompt engineering, RAG, AI agents, and LLM app development.",
  },
  {
    title: "AI For Everyone",
    provider: "DeepLearning.AI (Coursera)",
    url: "https://www.coursera.org/learn/ai-for-everyone",
    description: "Non-technical guide by Andrew Ng explaining AI terminology, workflow opportunities, and organizational strategy.",
  },
  {
    title: "Practical Deep Learning for Coders",
    provider: "fast.ai",
    url: "https://course.fast.ai/",
    description: "Top-down, code-first course teaching developers how to train and deploy state-of-the-art deep learning models.",
  },
  {
    title: "Microsoft Learn: AI skills",
    provider: "Microsoft",
    url: "https://learn.microsoft.com/en-us/training/browse/?terms=ai",
    description: "Free modular learning paths covering generative AI fundamentals, Azure AI services, and ethical AI engineering.",
  },
  {
    title: "AI for Beginners (24 lessons)",
    provider: "Microsoft",
    url: "https://github.com/microsoft/AI-For-Beginners",
    description: "Open-source 12-week, 24-lesson curriculum covering symbolic AI, neural networks, computer vision, and NLP.",
  },
  {
    title: "Generative AI for Beginners",
    provider: "Microsoft",
    url: "https://github.com/microsoft/generative-ai-for-beginners",
    description: "Open-source 21-lesson course on building real generative AI applications with LLMs, embeddings, and RAG.",
  },
  {
    title: "Kaggle Learn",
    provider: "Kaggle",
    url: "https://www.kaggle.com/learn",
    description: "Fast, interactive micro-courses in Python, Pandas, Intro to Machine Learning, and Deep Learning with free notebooks.",
  },
  {
    title: "Hugging Face Learn (LLM course)",
    provider: "Hugging Face",
    url: "https://huggingface.co/learn",
    description: "Free hands-on courses covering Transformers, open-source LLMs, fine-tuning, and deploying models on Spaces.",
  },
  {
    title: "CS50's Introduction to AI with Python",
    provider: "Harvard University",
    url: "https://cs50.harvard.edu/ai/",
    description: "Harvard's open course exploring search, knowledge representation, uncertainty, optimization, and neural networks in Python.",
  },
  {
    title: "Machine Learning Crash Course",
    provider: "Google for Developers",
    url: "https://developers.google.com/machine-learning/crash-course",
    description: "Self-study guide with interactive visualizations and coding exercises covering core ML concepts and LLMs.",
  },
  {
    title: "Anthropic Academy",
    provider: "Anthropic",
    url: "https://www.anthropic.com/learn",
    description: "Official free courses on Claude, prompt engineering, agentic workflows, and safe AI deployment.",
  },
  {
    title: "AI Fluency",
    provider: "Anthropic",
    url: "https://www.anthropic.com/ai-fluency",
    description: "Practical framework for collaborating effectively, critically, and responsibly with AI systems across any field.",
  },
  {
    title: "OpenAI Academy",
    provider: "OpenAI",
    url: "https://academy.openai.com/",
    description: "Free training workshops, prompt libraries, and builder guides for students, educators, and nonprofits.",
  },
  {
    title: "MIT 6.S191 Introduction to Deep Learning",
    provider: "MIT",
    url: "https://introtodeeplearning.com/",
    description: "MIT's official introductory deep learning lecture series and labs covering transformers, vision, and generative models.",
  },
];

async function seedWorkshopsAndFeedAndVolunteerRoles(
  personaMembers: Record<DemoPersonaKey, typeof communityMembersTable.$inferSelect>,
  refs: {
    mizan?: typeof projectsTable.$inferSelect;
    salamDesk?: typeof projectsTable.$inferSelect;
    barakahMap?: typeof projectsTable.$inferSelect;
  },
): Promise<void> {
  const existingWorkshops = await db.select().from(workshopsTable);
  const existingUrls = new Set(existingWorkshops.map((w) => w.url));

  for (const course of REAL_FREE_AI_COURSES) {
    if (!existingUrls.has(course.url)) {
      await db.insert(workshopsTable).values({
        title: course.title,
        provider: course.provider,
        format: "online",
        city: null,
        startsAt: null,
        selfPaced: true,
        url: course.url,
        description: course.description,
        postedByMemberId: null,
        isDemo: false,
      });
    }
  }

  // Replace demo workshops with 2 clean dated Toronto TMO Demo events
  await db.delete(workshopsTable).where(eq(workshopsTable.isDemo, true));
  const nextSat = new Date(Date.now() + 1000 * 60 * 60 * 24 * 6);
  nextSat.setHours(14, 0, 0, 0);
  const twoWeeksSat = new Date(Date.now() + 1000 * 60 * 60 * 24 * 13);
  twoWeeksSat.setHours(11, 0, 0, 0);

  await db.insert(workshopsTable).values([
    {
      title: "Practical AI for Community Centres & Newcomer Intake",
      provider: "Toronto Muslim Organization (TMO) · Demo event",
      format: "in_person",
      city: "Toronto",
      startsAt: nextSat,
      selfPaced: false,
      url: "https://aiforislam.com/workshops",
      description:
        "Demo event — In-person hands-on session in Toronto hosted by TMO showing staff and volunteers how to draft plain-language newcomer FAQs safely.",
      postedByMemberId: personaMembers.org.id,
      isDemo: true,
    },
    {
      title: "Saturday Teen AI Builder Lab: Build Your First Study Helper",
      provider: "Toronto Muslim Organization (TMO) · Demo event",
      format: "in_person",
      city: "Toronto",
      startsAt: twoWeeksSat,
      selfPaced: false,
      url: "https://aiforislam.com/workshops",
      description:
        "Demo event — Youth-friendly Toronto workshop introducing high-school and university students to prompt design, Python basics, and ethical community tech.",
      postedByMemberId: personaMembers.org.id,
      isDemo: true,
    },
  ]);

  // Seed 10 realistic Demo feed posts + replies
  await db.delete(feedPostsTable).where(eq(feedPostsTable.isDemo, true));
  const now = Date.now();
  const h = (hrs: number) => new Date(now - hrs * 3600_000);

  const seededPosts = await db
    .insert(feedPostsTable)
    .values([
      {
        authorMemberId: personaMembers.org.id,
        body: "We just posted our Newcomer Tenancy Help & AI FAQ Assistant brief for ~120 families at TMO (Demo data). Excited to collaborate with Toronto legal and AI builders!",
        isDemo: true,
        createdAt: h(3),
      },
      {
        authorMemberId: personaMembers.expert.id,
        body: "Tip for community centres using AI on tenancy notices: always strip tenant names and unit numbers first, and pair plain-language summaries with a clear disclaimer that it is not legal advice.",
        isDemo: true,
        createdAt: h(5),
      },
      {
        authorMemberId: personaMembers.student.id,
        body: "Just finished Lesson 4 of Harvard CS50 AI from the Workshops page! Looking for a Toronto or online volunteer role where I can help test an AI FAQ or build a frontend.",
        isDemo: true,
        createdAt: h(8),
      },
      {
        authorMemberId: personaMembers.developer.id,
        body: "Built a clean React + Postgres RAG prototype this weekend in Mississauga. Happy to pair with any legal or education lead who needs engineering support on a community project.",
        isDemo: true,
        createdAt: h(14),
      },
      {
        authorMemberId: personaMembers.org.id,
        body: "We are also launching Youth AI Skills Saturdays at TMO (Demo data) for 45 local teens. If you teach Python or AI literacy in the GTA, check out the open brief!",
        isDemo: true,
        createdAt: h(22),
      },
      {
        authorMemberId: personaMembers.expert.id,
        body: "Wrapped up our privacy & volunteer guidelines for the BarakahMap case study—seeing 14 masjid pantries adopt a 1-page plain-language template made all the difference.",
        isDemo: true,
        createdAt: h(30),
      },
      {
        authorMemberId: personaMembers.student.id,
        body: "Our University MSA is hosting an AI study circle next week using Elements of AI and Anthropic's AI Fluency guide. Anyone else running student study groups?",
        isDemo: true,
        createdAt: h(42),
      },
      {
        authorMemberId: personaMembers.developer.id,
        body: "Quick reminder: Ollama + LM Studio let masjid teams test small open-weight models locally on a laptop when privacy is top priority.",
        isDemo: true,
        createdAt: h(54),
      },
      {
        authorMemberId: personaMembers.judge.id,
        body: "Two full case studies (BarakahMap and SadaqahLens) are now live in /case-studies so other masjids and nonprofits can reuse what worked.",
        isDemo: true,
        createdAt: h(68),
      },
      {
        authorMemberId: personaMembers.student.id,
        body: "Grateful for a space where Muslim students, engineers, and community centres build real tools together instead of just talking about AI.",
        isDemo: true,
        createdAt: h(80),
      },
    ])
    .returning();

  if (seededPosts[0] && seededPosts[2]) {
    await db.insert(feedRepliesTable).values([
      {
        postId: seededPosts[0].id,
        authorMemberId: personaMembers.expert.id,
        body: "Looking forward to reviewing the sample tenancy letters with the TMO team this week!",
        createdAt: h(2),
      },
      {
        postId: seededPosts[2].id,
        authorMemberId: personaMembers.developer.id,
        body: "Awesome progress Yusuf—once we spin up the FAQ tester role, would love to have you help test multilingual prompts.",
        createdAt: h(6),
      },
    ]);
    await db.insert(feedLikesTable).values([
      { postId: seededPosts[0].id, memberId: personaMembers.expert.id },
      { postId: seededPosts[0].id, memberId: personaMembers.student.id },
      { postId: seededPosts[1].id, memberId: personaMembers.org.id },
      { postId: seededPosts[2].id, memberId: personaMembers.developer.id },
    ]).onConflictDoNothing();
  }

  // Seed 1 open volunteer role on SalamDesk (Yusuf has NOT applied yet)
  await db.delete(volunteerRolesTable).where(eq(volunteerRolesTable.isDemo, true));
  if (refs.salamDesk) {
    await db.insert(volunteerRolesTable).values({
      projectId: refs.salamDesk.id,
      postedByMemberId: personaMembers.expert.id,
      title: "Volunteer: FAQ content tester",
      description:
        "Help test 25 newcomer masjid FAQ prompts in English, Arabic, or Urdu, flag unclear answers, and organize clean sample questions for the welcome bot.",
      skills: ["AI testing", "Prompt design", "Community outreach"],
      hoursPerWeek: 2,
      format: "online",
      city: "Toronto",
      status: "open",
      isDemo: true,
    });
  }
}

export async function seedDemoPersonasInitial(): Promise<void> {
  try {
    await ensureCollaborationTables();
    await backfillExpertCitiesAndCountries();
    await backfillProjectAndProblemBriefs();

    const [existingEngs, existingStudies] = await Promise.all([
      db.select({ count: sql<number>`COUNT(*)::int` }).from(engagementsTable),
      db.select({ count: sql<number>`COUNT(*)::int` }).from(caseStudiesTable),
    ]);

    if ((existingEngs[0]?.count ?? 0) === 0 || (existingStudies[0]?.count ?? 0) === 0) {
      await resetDemoData();
      logger.info("Initial demo personas, engagements, briefs & case studies seeded");
    } else {
      const { personaMembers } = await ensureAllDemoAndSupportMembers();
      await ensureDemoOrganizationAndProjects(personaMembers.org.id);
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
    // Delete demo engagements (cascades engagement_meetings and engagement_updates)
    await db
      .delete(engagementsTable)
      .where(
        or(
          inArray(engagementsTable.ownerMemberId, demoMemberIds),
          inArray(engagementsTable.helperMemberId, demoMemberIds),
        ),
      );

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
      .delete(activityEventsTable)
      .where(inArray(activityEventsTable.actorMemberId, demoMemberIds));

    await db
      .delete(caseStudiesTable)
      .where(eq(caseStudiesTable.isDemo, true));

    await db
      .delete(projectMembersTable)
      .where(inArray(projectMembersTable.memberId, demoMemberIds));

    await db
      .delete(problemSolversTable)
      .where(inArray(problemSolversTable.memberId, demoMemberIds));

    await db
      .delete(mentorshipApplicationsTable)
      .where(
        inArray(mentorshipApplicationsTable.memberId, [
          personaMembers.org.id,
          personaMembers.expert.id,
          personaMembers.developer.id,
          personaMembers.student.id,
        ]),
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
