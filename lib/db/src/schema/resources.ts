import { boolean, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const aiToolsTable = pgTable("ai_tools", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  url: text("url").notNull(),
  category: text("category").notNull(),
  description: text("description").notNull(),
  departments: text("departments").array().notNull(),
  logoSlug: text("logo_slug"),
  verifiedAt: timestamp("verified_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const directoryLinksTable = pgTable("directory_links", {
  id: serial("id").primaryKey(),
  department: text("department").notNull(),
  name: text("name").notNull(),
  url: text("url").notNull().unique(),
  description: text("description").notNull(),
  https: boolean("https").notNull().default(true),
  statusCode: integer("status_code"),
  verified: boolean("verified").notNull().default(false),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
});

export type AiTool = typeof aiToolsTable.$inferSelect;
export type InsertAiTool = typeof aiToolsTable.$inferInsert;
export type DirectoryLink = typeof directoryLinksTable.$inferSelect;
export type InsertDirectoryLink = typeof directoryLinksTable.$inferInsert;
