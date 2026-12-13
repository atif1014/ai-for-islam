declare const __BUILD_COMMIT__: string | undefined;
declare const __BUILD_COMMIT_DATE__: string | undefined;

export interface BuildInfo {
  commit: string;
  commitDate: string;
}

export function getBuildInfo(): BuildInfo {
  const commit =
    (typeof __BUILD_COMMIT__ === "string" && __BUILD_COMMIT__ !== "unknown" ? __BUILD_COMMIT__ : null) ||
    process.env.BUILD_COMMIT ||
    process.env.REPLIT_DEPLOYMENT_ID?.slice(0, 8) ||
    "unknown";

  const commitDate =
    (typeof __BUILD_COMMIT_DATE__ === "string" && __BUILD_COMMIT_DATE__ !== "unknown"
      ? __BUILD_COMMIT_DATE__
      : null) ||
    process.env.BUILD_COMMIT_DATE ||
    "unknown";

  return { commit, commitDate };
}
