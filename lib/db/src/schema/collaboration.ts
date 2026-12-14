import {
  boolean,
  check,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { communityMembersTable } from "./community";
import { projectsTable } from "./platform";

export const helpOffersTable = pgTable(
  "help_offers",
  {
    id: serial("id").primaryKey(),
    targetType: text("target_type").notNull(),
    targetId: integer("target_id").notNull(),
    helperMemberId: integer("helper_member_id")
      .notNull()
      .references(() => communityMembersTable.id, { onDelete: "cascade" }),
    ownerMemberId: integer("owner_member_id")
      .notNull()
      .references(() => communityMembersTable.id, { onDelete: "cascade" }),
    direction: text("direction").default("offer"),
    message: text("message").notNull(),
    skills: text("skills").notNull().default(""),
    hoursPerWeek: integer("hours_per_week"),
    status: text("status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    decidedAt: timestamp("decided_at", { withTimezone: true }),
  },
  (table) => [
    check(
      "help_offers_target_type_check",
      sql`${table.targetType} IN ('project', 'problem', 'circle')`,
    ),
    check(
      "help_offers_status_check",
      sql`${table.status} IN ('pending', 'accepted', 'declined', 'withdrawn')`,
    ),
    check(
      "help_offers_direction_check",
      sql`${table.direction} IS NULL OR ${table.direction} IN ('offer', 'invite')`,
    ),
  ],
);

export const notificationsTable = pgTable("notifications", {
  id: serial("id").primaryKey(),
  memberId: integer("member_id")
    .notNull()
    .references(() => communityMembersTable.id, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  title: text("title").notNull(),
  body: text("body").notNull(),
  link: text("link").notNull().default("/requests"),
  read: boolean("read").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const demoMetaTable = pgTable("demo_meta", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const engagementsTable = pgTable(
  "engagements",
  {
    id: serial("id").primaryKey(),
    helpOfferId: integer("help_offer_id").references(() => helpOffersTable.id, {
      onDelete: "set null",
    }),
    targetType: text("target_type").notNull(),
    targetId: integer("target_id").notNull(),
    ownerMemberId: integer("owner_member_id")
      .notNull()
      .references(() => communityMembersTable.id, { onDelete: "cascade" }),
    helperMemberId: integer("helper_member_id")
      .notNull()
      .references(() => communityMembersTable.id, { onDelete: "cascade" }),
    status: text("status").notNull().default("active"),
    contactedAt: timestamp("contacted_at", { withTimezone: true }).notNull().defaultNow(),
    outcome: text("outcome"),
    outcomeReason: text("outcome_reason"),
    outcomeNote: text("outcome_note"),
    referredMemberId: integer("referred_member_id").references(() => communityMembersTable.id, {
      onDelete: "set null",
    }),
    referredName: text("referred_name"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [
    check(
      "engagements_status_check",
      sql`${table.status} IN ('active', 'continuing', 'didnt_work_out', 'referred', 'completed')`,
    ),
    check(
      "engagements_outcome_reason_check",
      sql`${table.outcomeReason} IS NULL OR ${table.outcomeReason} IN ('skills_mismatch', 'timing', 'scope_changed', 'other')`,
    ),
  ],
);

export const engagementMeetingsTable = pgTable(
  "engagement_meetings",
  {
    id: serial("id").primaryKey(),
    engagementId: integer("engagement_id")
      .notNull()
      .references(() => engagementsTable.id, { onDelete: "cascade" }),
    proposedByMemberId: integer("proposed_by_member_id")
      .notNull()
      .references(() => communityMembersTable.id, { onDelete: "cascade" }),
    meetingType: text("meeting_type").notNull().default("online"),
    meetingLink: text("meeting_link"),
    place: text("place"),
    city: text("city"),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    timezone: text("timezone").notNull().default("America/Toronto"),
    status: text("status").notNull().default("proposed"),
    confirmedByMemberId: integer("confirmed_by_member_id").references(
      () => communityMembersTable.id,
      { onDelete: "set null" },
    ),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    ownerHeldAt: timestamp("owner_held_at", { withTimezone: true }),
    helperHeldAt: timestamp("helper_held_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    check(
      "engagement_meetings_type_check",
      sql`${table.meetingType} IN ('online', 'in_person')`,
    ),
    check(
      "engagement_meetings_status_check",
      sql`${table.status} IN ('proposed', 'confirmed', 'cancelled', 'held')`,
    ),
  ],
);

export const engagementUpdatesTable = pgTable("engagement_updates", {
  id: serial("id").primaryKey(),
  engagementId: integer("engagement_id")
    .notNull()
    .references(() => engagementsTable.id, { onDelete: "cascade" }),
  meetingId: integer("meeting_id").references(() => engagementMeetingsTable.id, {
    onDelete: "set null",
  }),
  authorMemberId: integer("author_member_id")
    .notNull()
    .references(() => communityMembersTable.id, { onDelete: "cascade" }),
  summary: text("summary").notNull(),
  nextStep: text("next_step").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const activityEventsTable = pgTable("activity_events", {
  id: serial("id").primaryKey(),
  type: text("type").notNull(),
  actorMemberId: integer("actor_member_id").references(() => communityMembersTable.id, {
    onDelete: "set null",
  }),
  targetType: text("target_type").notNull(),
  targetId: integer("target_id").notNull(),
  message: text("message").notNull(),
  isPublic: boolean("is_public").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const caseStudiesTable = pgTable("case_studies", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id")
    .notNull()
    .unique()
    .references(() => projectsTable.id, { onDelete: "cascade" }),
  problem: text("problem").notNull(),
  mainIssue: text("main_issue").notNull(),
  approach: text("approach").notNull(),
  toolsUsed: jsonb("tools_used").$type<string[]>().notNull().default([]),
  outcome: text("outcome").notNull(),
  lessonsLearned: text("lessons_learned").notNull(),
  communityImpact: text("community_impact").notNull(),
  teamSummary: text("team_summary").notNull(),
  timelineSummary: text("timeline_summary").notNull(),
  isDemo: boolean("is_demo").notNull().default(false),
  publishedAt: timestamp("published_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const organizationsTable = pgTable("organizations", {
  id: serial("id").primaryKey(),
  ownerMemberId: integer("owner_member_id")
    .notNull()
    .references(() => communityMembersTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  orgType: text("org_type").notNull().default("community_centre"),
  city: text("city").notNull().default(""),
  country: text("country").notNull().default(""),
  website: text("website"),
  leadName: text("lead_name").notNull().default(""),
  leadRole: text("lead_role").notNull().default(""),
  description: text("description").notNull().default(""),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const orgTeamMembersTable = pgTable("org_team_members", {
  id: serial("id").primaryKey(),
  organizationId: integer("organization_id")
    .notNull()
    .references(() => organizationsTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  role: text("role").notNull().default(""),
  email: text("email"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const volunteerRolesTable = pgTable("volunteer_roles", {
  id: serial("id").primaryKey(),
  projectId: integer("project_id")
    .notNull()
    .references(() => projectsTable.id, { onDelete: "cascade" }),
  postedByMemberId: integer("posted_by_member_id")
    .notNull()
    .references(() => communityMembersTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description").notNull(),
  skills: text("skills").array().notNull().default([]),
  hoursPerWeek: integer("hours_per_week").notNull().default(2),
  format: text("format").notNull().default("online"),
  city: text("city"),
  status: text("status").notNull().default("open"),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const volunteerApplicationsTable = pgTable("volunteer_applications", {
  id: serial("id").primaryKey(),
  roleId: integer("role_id")
    .notNull()
    .references(() => volunteerRolesTable.id, { onDelete: "cascade" }),
  applicantMemberId: integer("applicant_member_id")
    .notNull()
    .references(() => communityMembersTable.id, { onDelete: "cascade" }),
  message: text("message").notNull(),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
});

export const feedPostsTable = pgTable("feed_posts", {
  id: serial("id").primaryKey(),
  authorMemberId: integer("author_member_id")
    .notNull()
    .references(() => communityMembersTable.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const feedLikesTable = pgTable(
  "feed_likes",
  {
    id: serial("id").primaryKey(),
    postId: integer("post_id")
      .notNull()
      .references(() => feedPostsTable.id, { onDelete: "cascade" }),
    memberId: integer("member_id")
      .notNull()
      .references(() => communityMembersTable.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("feed_likes_post_member_unique").on(table.postId, table.memberId)],
);

export const feedRepliesTable = pgTable("feed_replies", {
  id: serial("id").primaryKey(),
  postId: integer("post_id")
    .notNull()
    .references(() => feedPostsTable.id, { onDelete: "cascade" }),
  authorMemberId: integer("author_member_id")
    .notNull()
    .references(() => communityMembersTable.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const workshopsTable = pgTable("workshops", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  provider: text("provider").notNull(),
  format: text("format").notNull().default("online"),
  city: text("city"),
  startsAt: timestamp("starts_at", { withTimezone: true }),
  selfPaced: boolean("self_paced").notNull().default(true),
  url: text("url").notNull(),
  description: text("description").notNull(),
  postedByMemberId: integer("posted_by_member_id").references(() => communityMembersTable.id, {
    onDelete: "set null",
  }),
  isDemo: boolean("is_demo").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type HelpOffer = typeof helpOffersTable.$inferSelect;
export type NotificationItem = typeof notificationsTable.$inferSelect;
export type Engagement = typeof engagementsTable.$inferSelect;
export type EngagementMeeting = typeof engagementMeetingsTable.$inferSelect;
export type EngagementUpdate = typeof engagementUpdatesTable.$inferSelect;
export type ActivityEvent = typeof activityEventsTable.$inferSelect;
export type CaseStudy = typeof caseStudiesTable.$inferSelect;
export type Organization = typeof organizationsTable.$inferSelect;
export type OrgTeamMember = typeof orgTeamMembersTable.$inferSelect;
export type VolunteerRole = typeof volunteerRolesTable.$inferSelect;
export type VolunteerApplication = typeof volunteerApplicationsTable.$inferSelect;
export type FeedPost = typeof feedPostsTable.$inferSelect;
export type FeedReply = typeof feedRepliesTable.$inferSelect;
export type Workshop = typeof workshopsTable.$inferSelect;
