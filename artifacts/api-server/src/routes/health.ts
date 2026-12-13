import { Router, type IRouter } from "express";
import { sql } from "drizzle-orm";
import { HealthCheckResponse } from "@workspace/api-zod";
import {
  aiToolsTable,
  db,
  directoryLinksTable,
  expertsTable,
  helpOffersTable,
  mentorshipCirclesTable,
  problemsTable,
  projectsTable,
} from "@workspace/db";
import { getBuildInfo } from "../lib/build-info";

const router: IRouter = Router();

router.get("/healthz", (_req, res) => {
  const data = HealthCheckResponse.parse({ status: "ok" });
  res.json(data);
});

router.get("/health", async (_req, res): Promise<void> => {
  const { commit, commitDate } = getBuildInfo();
  let dbStatus: "connected" | "error" = "connected";
  try {
    await db.execute(sql`SELECT 1`);
  } catch {
    dbStatus = "error";
  }

  res.status(dbStatus === "connected" ? 200 : 503).json({
    status: "ok",
    db: dbStatus,
    time: new Date().toISOString(),
    commit,
    commitDate,
    uptimeSeconds: Math.floor(process.uptime()),
  });
});

router.get("/status", async (_req, res): Promise<void> => {
  const { commit, commitDate } = getBuildInfo();
  try {
    await db.execute(sql`SELECT 1`);

    const [
      [expertsCount],
      [problemsCount],
      [projectsCount],
      [circlesCount],
      [toolsCount],
      [dirCounts],
      [acceptedOffersRow],
    ] = await Promise.all([
      db.select({ count: sql<number>`COUNT(*)::int` }).from(expertsTable),
      db.select({ count: sql<number>`COUNT(*)::int` }).from(problemsTable),
      db.select({ count: sql<number>`COUNT(*)::int` }).from(projectsTable),
      db.select({ count: sql<number>`COUNT(*)::int` }).from(mentorshipCirclesTable),
      db.select({ count: sql<number>`COUNT(*)::int` }).from(aiToolsTable),
      db
        .select({
          verified: sql<number>`COUNT(*) FILTER (WHERE ${directoryLinksTable.verified} = true)::int`,
          total: sql<number>`COUNT(*)::int`,
          lastVerified: sql<string | null>`MAX(${directoryLinksTable.verifiedAt})`,
        })
        .from(directoryLinksTable),
      db
        .select({
          accepted: sql<number>`COUNT(*) FILTER (WHERE ${helpOffersTable.status} = 'accepted')::int`,
        })
        .from(helpOffersTable),
    ]);

    res.json({
      status: "ok",
      db: "connected",
      time: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      commit,
      commitDate,
      counts: {
        experts: expertsCount?.count ?? 0,
        problems: problemsCount?.count ?? 0,
        projects: projectsCount?.count ?? 0,
        helpOffersAccepted: acceptedOffersRow?.accepted ?? 0,
        mentorshipCircles: circlesCount?.count ?? 0,
        directoryVerified: dirCounts?.verified ?? 0,
        directoryTotal: dirCounts?.total ?? 0,
        tools: toolsCount?.count ?? 0,
      },
      lastDirectoryVerification: dirCounts?.lastVerified ?? null,
    });
  } catch (err) {
    res.status(503).json({
      status: "error",
      db: "error",
      time: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      commit,
      commitDate,
      error: err instanceof Error ? err.message : "Database unavailable",
    });
  }
});

export default router;
