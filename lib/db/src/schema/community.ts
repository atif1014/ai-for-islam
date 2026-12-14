import { createInsertSchema } from "drizzle-zod";
import { boolean, integer, pgTable, real, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export const communityMembersTable = pgTable(
  "community_members",
  {
    id: serial("id").primaryKey(),
    clerkId: text("clerk_id").notNull().unique(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    linkedinUrl: text("linkedin_url"),
    websiteUrl: text("website_url"),
    contactEmail: text("contact_email"),
    role: text("role"),
    schoolOrMsa: text("school_or_msa"),
    fieldOfStudy: text("field_of_study"),
    interests: text("interests").array(),
    city: text("city"),
    country: text("country"),
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
);

export const expertsTable = pgTable(
  "community_experts",
  {
    id: serial("id").primaryKey(),
    memberId: integer("member_id").references(() => communityMembersTable.id, { onDelete: "set null" }),
    seedKey: text("seed_key").unique(),
    name: text("name").notNull(),
    profession: text("profession").notNull(),
    skills: text("skills").array().notNull(),
    languages: text("languages").array().notNull(),
    location: text("location").notNull(),
    city: text("city"),
    country: text("country"),
    timezone: text("timezone").notNull(),
    availability: text("availability").notNull(),
    pledgedHours: real("pledged_hours").notNull(),
    bio: text("bio").notNull(),
    category: text("category").notNull(),
    linkedinUrl: text("linkedin_url"),
    websiteUrl: text("website_url"),
    contactEmail: text("contact_email"),
    organization: text("organization"),
    yearsExperience: integer("years_experience"),
    meetingPreference: text("meeting_preference"),
    isDemo: boolean("is_demo").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("community_experts_member_id_unique").on(table.memberId)],
);

export const needsTable = pgTable("community_needs", {
  id: serial("id").primaryKey(),
  memberId: integer("member_id").references(() => communityMembersTable.id, { onDelete: "set null" }),
  seedKey: text("seed_key").unique(),
  requesterName: text("requester_name").notNull(),
  organization: text("organization").notNull(),
  description: text("description").notNull(),
  title: text("title").notNull(),
  category: text("category").notNull(),
  skillsRequired: text("skills_required").array().notNull(),
  urgency: text("urgency").notNull(),
  estimatedHours: real("estimated_hours").notNull(),
  firstStep: text("first_step").notNull(),
  status: text("status").notNull().default("open"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const matchesTable = pgTable(
  "community_matches",
  {
    id: serial("id").primaryKey(),
    needId: integer("need_id").notNull().references(() => needsTable.id, { onDelete: "cascade" }),
    expertId: integer("expert_id").notNull().references(() => expertsTable.id, { onDelete: "cascade" }),
    score: integer("score").notNull().default(0),
    reason: text("reason").notNull(),
    status: text("status").notNull().default("suggested"),
    hoursGiven: real("hours_given").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("community_matches_need_expert_unique").on(table.needId, table.expertId)],
);

export const hoursEntriesTable = pgTable("community_hours_entries", {
  id: serial("id").primaryKey(),
  matchId: integer("match_id").notNull().references(() => matchesTable.id, { onDelete: "cascade" }),
  memberId: integer("member_id").references(() => communityMembersTable.id, { onDelete: "set null" }),
  hours: real("hours").notNull(),
  note: text("note").notNull(),
  loggedAt: timestamp("logged_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertCommunityMemberSchema = createInsertSchema(communityMembersTable).omit({
  id: true,
  createdAt: true,
});
export const insertExpertSchema = createInsertSchema(expertsTable).omit({
  id: true,
  createdAt: true,
});
export const insertNeedSchema = createInsertSchema(needsTable).omit({
  id: true,
  createdAt: true,
});
export const insertMatchSchema = createInsertSchema(matchesTable).omit({
  id: true,
  createdAt: true,
});
export const insertHoursEntrySchema = createInsertSchema(hoursEntriesTable).omit({
  id: true,
  loggedAt: true,
});

export type CommunityMember = typeof communityMembersTable.$inferSelect;
export type Expert = typeof expertsTable.$inferSelect;
export type Need = typeof needsTable.$inferSelect;
export type CommunityMatch = typeof matchesTable.$inferSelect;
export type HoursEntry = typeof hoursEntriesTable.$inferSelect;
export type InsertExpert = z.infer<typeof insertExpertSchema>;
