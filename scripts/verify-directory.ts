import { seedDirectoryLinks, verifyDirectoryLinks } from "../artifacts/api-server/src/lib/resources-seed";

async function main() {
  console.log("Seeding directory links (idempotent)...");
  await seedDirectoryLinks();
  console.log("Verifying HTTPS directory links (concurrency 16, timeout 15s)...");
  const summary = await verifyDirectoryLinks({ force: true, concurrency: 16, timeoutMs: 15_000 });
  console.log(`\nVerified ${summary.verified} / ${summary.total} websites (${summary.failed} failed/unverified).\n`);
  console.log("Per-department breakdown:");
  for (const row of summary.byDepartment) {
    console.log(`  - ${row.department}: ${row.verified} / ${row.total} verified`);
  }
  process.exit(0);
}

main().catch((err) => {
  console.error("Directory verification failed:", err);
  process.exit(1);
});
