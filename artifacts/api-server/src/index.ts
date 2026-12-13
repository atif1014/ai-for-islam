import app from "./app";
import { logger } from "./lib/logger";
import { seedCommunityData } from "./lib/community-seed";
import { seedPlatformData } from "./lib/platform-seed";
import { seedResourcesData, verifyDirectoryLinks } from "./lib/resources-seed";
import { ensureDemoDataFresh, seedDemoPersonasInitial } from "./lib/demo-personas";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

async function start(): Promise<void> {
  await seedCommunityData();
  await seedPlatformData();
  await seedResourcesData();
  await seedDemoPersonasInitial();
  app.listen(port, (err) => {
    if (err) {
      logger.error({ err }, "Error listening on port");
      process.exit(1);
    }

    logger.info({ port }, "Server listening");
    // Run directory link verification in the background at most once per 24h
    void verifyDirectoryLinks({ force: false }).catch((verifyErr: unknown) => {
      logger.warn({ err: verifyErr }, "Background directory verification encountered an error");
    });
    // Ensure demo persona walkthrough data resets at most once per 24h (non-blocking)
    void ensureDemoDataFresh().catch((demoErr: unknown) => {
      logger.warn({ err: demoErr }, "Background demo freshness check failed");
    });
  });
}

void start().catch((err: unknown) => {
  logger.error({ err }, "Failed to initialize community data");
  process.exit(1);
});
