import { Router, type IRouter } from "express";
import { and, asc, eq, ilike, or, sql } from "drizzle-orm";
import { aiToolsTable, db, directoryLinksTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/tools", async (req, res): Promise<void> => {
  const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const limitRaw = typeof req.query.limit === "string" ? Number(req.query.limit) : 0;

  const conditions = [];
  if (category && category.toLowerCase() !== "all") {
    conditions.push(eq(aiToolsTable.category, category));
  }
  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        ilike(aiToolsTable.name, pattern),
        ilike(aiToolsTable.description, pattern),
        ilike(aiToolsTable.category, pattern),
      ),
    );
  }

  const allTools = await db
    .select()
    .from(aiToolsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(aiToolsTable.sortOrder), asc(aiToolsTable.name));

  const tools = limitRaw > 0 && Number.isFinite(limitRaw) ? allTools.slice(0, limitRaw) : allTools;
  res.json({
    total: allTools.length,
    tools,
  });
});

router.get("/directory/stats", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      department: directoryLinksTable.department,
      verifiedCount: sql<number>`COUNT(*) FILTER (WHERE ${directoryLinksTable.verified} = true)::int`,
      totalCount: sql<number>`COUNT(*)::int`,
    })
    .from(directoryLinksTable)
    .groupBy(directoryLinksTable.department)
    .orderBy(asc(directoryLinksTable.department));

  const [totals] = await db
    .select({
      totalVerified: sql<number>`COUNT(*) FILTER (WHERE ${directoryLinksTable.verified} = true)::int`,
      totalLinks: sql<number>`COUNT(*)::int`,
      lastVerifiedAt: sql<string | null>`MAX(${directoryLinksTable.verifiedAt})`,
    })
    .from(directoryLinksTable);

  const activeDepartments = rows.filter((r) => r.verifiedCount > 0);

  res.json({
    totalVerified: totals?.totalVerified ?? 0,
    totalLinks: totals?.totalLinks ?? 0,
    departmentCount: activeDepartments.length,
    lastVerifiedAt: totals?.lastVerifiedAt ?? null,
    departments: rows,
  });
});

router.get("/directory", async (req, res): Promise<void> => {
  const department = typeof req.query.department === "string" ? req.query.department.trim() : "";
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";

  const conditions = [eq(directoryLinksTable.verified, true)];
  if (department && department.toLowerCase() !== "all") {
    conditions.push(eq(directoryLinksTable.department, department));
  }
  if (q) {
    const pattern = `%${q}%`;
    const searchCond = or(
      ilike(directoryLinksTable.name, pattern),
      ilike(directoryLinksTable.description, pattern),
      ilike(directoryLinksTable.url, pattern),
      ilike(directoryLinksTable.department, pattern),
    );
    if (searchCond) conditions.push(searchCond);
  }

  const links = await db
    .select()
    .from(directoryLinksTable)
    .where(and(...conditions))
    .orderBy(asc(directoryLinksTable.department), asc(directoryLinksTable.name));

  res.json({
    total: links.length,
    links,
  });
});

export default router;
