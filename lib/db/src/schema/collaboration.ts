import {
  boolean,
  check,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { communityMembersTable } from "./community";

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

export type HelpOffer = typeof helpOffersTable.$inferSelect;
export type NotificationItem = typeof notificationsTable.$inferSelect;
