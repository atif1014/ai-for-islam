import { Router, type IRouter, type Request } from "express";
import { clerkClient, DEMO_EMAIL, DEMO_PASSWORD } from "../lib/community-seed";
import { logger } from "../lib/logger";

const router: IRouter = Router();

const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 10;
const rateBuckets = new Map<string, number[]>();

function getClientIp(req: Request): string {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return req.ip || req.socket.remoteAddress || "unknown";
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const cutoff = now - RATE_WINDOW_MS;
  const timestamps = (rateBuckets.get(ip) ?? []).filter((ts) => ts > cutoff);
  if (timestamps.length >= RATE_MAX_REQUESTS) {
    rateBuckets.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  rateBuckets.set(ip, timestamps);
  return false;
}

router.post("/demo/judge-sign-in", async (req, res) => {
  const ip = getClientIp(req);
  if (isRateLimited(ip)) {
    res.status(429).json({
      error: "Too many judge sign-in attempts. Please wait a few minutes and try again.",
    });
    return;
  }

  try {
    const existing = await clerkClient.users.getUserList({
      emailAddress: [DEMO_EMAIL],
      limit: 1,
    });

    let user = existing.data[0];
    if (!user) {
      user = await clerkClient.users.createUser({
        emailAddress: [DEMO_EMAIL],
        password: DEMO_PASSWORD,
        firstName: "Amina",
        lastName: "Rahman",
      });
      logger.info("Created missing judge demo account during one-click sign-in");
    }

    const token = await clerkClient.signInTokens.createSignInToken({
      userId: user.id,
      expiresInSeconds: 600,
    });

    res.status(200).json({ ticket: token.token });
  } catch (err) {
    logger.error({ err }, "Failed to create judge demo sign-in token");
    res.status(500).json({
      error: "Unable to start judge demo session right now. Please try again.",
    });
  }
});

export default router;
