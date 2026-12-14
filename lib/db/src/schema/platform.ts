import { boolean, integer, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { communityMembersTable, expertsTable } from "./community";

export const problemsTable = pgTable("community_problems", {
  id: serial("id").primaryKey(),
  memberId: integer("member_id").references(() => communityMembersTable.id, { onDelete: "set null" }),
  seedKey: text("seed_key").unique(),
  authorName: text("author_name").notNull(),
  organization: text("organization").notNull(),
  category: text("category").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  summary: text("summary").notNull(),
  rootCauses: text("root_causes").array().notNull(),
  solutionPlan: text("solution_plan").array().notNull(),
  skillsNeeded: text("skills_needed").array().notNull(),
  urgency: text("urgency").notNull().default("soon"),
  status: text("status").notNull().default("open"),
  problemSummary: text("problem_summary"),
  affectedCommunity: text("affected_community"),
  peopleAffectedEstimate: integer("people_affected_estimate"),
  currentStatus: text("current_status"),
  triedBefore: text("tried_before"),
  helpSkills: text("help_skills").array(),
  hoursPerWeek: integer("hours_per_week"),
  communityBenefit: text("community_benefit"),
  city: text("city"),
  region: text("region"),
  country: text("country"),
  meetingPreference: text("meeting_preference"),
  timelineUrgency: text("timeline_urgency"),
  organizationId: integer("organization_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const problemSolversTable = pgTable(
  "community_problem_solvers",
  {
    id: serial("id").primaryKey(),
    problemId: integer("problem_id").notNull().references(() => problemsTable.id, { onDelete: "cascade" }),
    memberId: integer("member_id").references(() => communityMembersTable.id, { onDelete: "set null" }),
    solverName: text("solver_name").notNull(),
    note: text("note").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("problem_solver_unique").on(table.problemId, table.solverName)],
);

export const projectsTable = pgTable("community_projects", {
  id: serial("id").primaryKey(),
  memberId: integer("member_id").references(() => communityMembersTable.id, { onDelete: "set null" }),
  seedKey: text("seed_key").unique(),
  title: text("title").notNull(),
  tagline: text("tagline").notNull(),
  problemSolved: text("problem_solved").notNull(),
  teamName: text("team_name").notNull(),
  teamMembers: text("team_members").array().notNull(),
  currentMilestone: text("current_milestone").notNull(),
  techStack: text("tech_stack").array().notNull(),
  progress: integer("progress").notNull().default(25),
  needs: text("needs").array().notNull(),
  category: text("category").notNull(),
  followersCount: integer("followers_count").notNull().default(12),
  status: text("status").notNull().default("active"),
  problemSummary: text("problem_summary"),
  affectedCommunity: text("affected_community"),
  peopleAffectedEstimate: integer("people_affected_estimate"),
  currentStatus: text("current_status"),
  triedBefore: text("tried_before"),
  helpSkills: text("help_skills").array(),
  hoursPerWeek: integer("hours_per_week"),
  communityBenefit: text("community_benefit"),
  city: text("city"),
  region: text("region"),
  country: text("country"),
  meetingPreference: text("meeting_preference"),
  timelineUrgency: text("timeline_urgency"),
  organizationId: integer("organization_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const projectMembersTable = pgTable(
  "community_project_members",
  {
    id: serial("id").primaryKey(),
    projectId: integer("project_id").notNull().references(() => projectsTable.id, { onDelete: "cascade" }),
    memberId: integer("member_id").references(() => communityMembersTable.id, { onDelete: "set null" }),
    memberName: text("member_name").notNull(),
    role: text("role").notNull().default("helper"),
    note: text("note").notNull().default(""),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("project_member_role_unique").on(table.projectId, table.memberName, table.role)],
);

export const mentorshipCirclesTable = pgTable("mentorship_circles", {
  id: serial("id").primaryKey(),
  seedKey: text("seed_key").unique(),
  title: text("title").notNull(),
  track: text("track").notNull(),
  mentorExpertId: integer("mentor_expert_id").references(() => expertsTable.id, { onDelete: "set null" }),
  mentorName: text("mentor_name").notNull(),
  mentorProfession: text("mentor_profession").notNull(),
  description: text("description").notNull(),
  schedule: text("schedule").notNull(),
  capacity: integer("capacity").notNull().default(12),
  enrolledCount: integer("enrolled_count").notNull().default(5),
  skills: text("skills").array().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const mentorshipApplicationsTable = pgTable("mentorship_applications", {
  id: serial("id").primaryKey(),
  memberId: integer("member_id").references(() => communityMembersTable.id, { onDelete: "set null" }),
  circleId: integer("circle_id").references(() => mentorshipCirclesTable.id, { onDelete: "set null" }),
  applicantName: text("applicant_name").notNull(),
  applicantRole: text("applicant_role").notNull(),
  track: text("track").notNull(),
  goals: text("goals").notNull(),
  matchedMentorName: text("matched_mentor_name").notNull(),
  matchedExpertId: integer("matched_expert_id").references(() => expertsTable.id, { onDelete: "set null" }),
  matchScore: integer("match_score").notNull().default(90),
  matchReason: text("match_reason").notNull(),
  sessionRequested: boolean("session_requested").notNull().default(false),
  status: text("status").notNull().default("matched"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Problem = typeof problemsTable.$inferSelect;
export type ProblemSolver = typeof problemSolversTable.$inferSelect;
export type Project = typeof projectsTable.$inferSelect;
export type ProjectMember = typeof projectMembersTable.$inferSelect;
export type MentorshipCircle = typeof mentorshipCirclesTable.$inferSelect;
export type MentorshipApplication = typeof mentorshipApplicationsTable.$inferSelect;
