import { Router, type IRouter, type Request, type Response } from "express";
import { clerkClient } from "../lib/community-seed";
import {
  DEMO_PERSONAS,
  ensureDemoPersonaClerkUser,
  resetDemoData,
  resolveDemoPersonaKey,
  type DemoPersonaKey,
} from "../lib/demo-personas";
import { logger } from "../lib/logger";

const router: IRouter = Router();

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 40;
const RESET_MAX_REQUESTS = 10;
const rateBuckets = new Map<string, number[]>();
const resetBuckets = new Map<string, number[]>();

function getClientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return req.ip || req.socket.remoteAddress || "unknown";
}

function isRateLimited(bucket: Map<string, number[]>, ip: string, limit: number): boolean {
  const now = Date.now();
  const cutoff = now - RATE_WINDOW_MS;
  const timestamps = (bucket.get(ip) ?? []).filter((ts) => ts > cutoff);
  if (timestamps.length >= limit) {
    bucket.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  bucket.set(ip, timestamps);
  return false;
}

function parsePersona(raw: unknown): DemoPersonaKey | null {
  if (raw === undefined || raw === null || raw === "") return "judge";
  if (typeof raw !== "string") return null;
  const normalized = raw.trim().toLowerCase() as DemoPersonaKey;
  return normalized in DEMO_PERSONAS ? normalized : null;
}

async function handleDemoSignIn(req: Request, res: Response, forcedPersona?: DemoPersonaKey) {
  const ip = getClientIp(req);
  if (isRateLimited(rateBuckets, ip, RATE_MAX_REQUESTS)) {
    res.status(429).json({
      error: "Too many demo sign-in attempts. Please wait a few minutes and try again.",
    });
    return;
  }

  const persona = forcedPersona ?? resolveDemoPersonaKey(req.query.persona ?? req.body?.persona);
  if (!persona) {
    res.status(400).json({
      error: "Unknown demo persona. Use org, lead, expert, developer, student, or judge.",
    });
    return;
  }

  try {
    const { clerkUserId, member } = await ensureDemoPersonaClerkUser(persona);
    const token = await clerkClient.signInTokens.createSignInToken({
      userId: clerkUserId,
      expiresInSeconds: 600,
    });

    res.status(200).json({
      ticket: token.token,
      persona,
      name: member.name,
      email: member.email,
      role: member.role ?? DEMO_PERSONAS[persona].memberRole,
      roleLabel: DEMO_PERSONAS[persona].roleLabel,
      landingPath: DEMO_PERSONAS[persona].landingPath,
    });
  } catch (err) {
    const e = err && typeof err === "object" ? (err as Record<string, unknown>) : null;
    const status = typeof e?.status === "number" ? e.status : undefined;
    if (status === 429) {
      res.status(429).json({
        error: "Too many demo sign-in attempts right now. Please wait a minute and try again.",
      });
      return;
    }
    const cause = e?.cause && typeof e.cause === "object" ? (e.cause as Record<string, unknown>) : null;
    logger.error(
      {
        err,
        persona,
        clerkStatus: status,
        clerkErrors: e?.errors,
        dbCode: e?.code ?? cause?.code,
        dbConstraint: e?.constraint ?? cause?.constraint,
      },
      "Failed to create demo sign-in token",
    );
    res.status(500).json({
      error: "Unable to start demo session right now. Please try again.",
    });
  }
}

router.post("/demo/sign-in", async (req, res) => {
  await handleDemoSignIn(req, res);
});

router.post("/demo/judge-sign-in", async (req, res) => {
  await handleDemoSignIn(req, res, "judge");
});

router.post("/demo/reset", async (req, res) => {
  const ip = getClientIp(req);
  if (isRateLimited(resetBuckets, ip, RESET_MAX_REQUESTS)) {
    res.status(429).json({
      error: "Demo data was reset recently. Please wait a few minutes before resetting again.",
    });
    return;
  }

  try {
    const result = await resetDemoData();
    res.status(200).json({ ok: true, resetAt: result.resetAt });
  } catch (err) {
    logger.error({ err }, "Failed to reset demo data");
    res.status(500).json({ error: "Could not reset demo data right now." });
  }
});

export default router;
