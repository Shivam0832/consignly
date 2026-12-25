// Build step on Vercel: creates the tables and demo data before the site is built.
// Until every setting is in place it does nothing and the site stays in "paused" mode.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { apiOnVercel, missingApiSettings } from "./vercel-env.mjs";

if (apiOnVercel()) {
  console.log("Setting up the database...");
  const seed = fileURLToPath(new URL("../../backend/src/seed/seed.js", import.meta.url));
  const { status } = spawnSync(process.execPath, [seed], { stdio: "inherit" });
  if (status !== 0) process.exit(status ?? 1);
} else if (process.env.VERCEL_ENV === "production") {
  console.log("The demo stays paused. Still needed in the project settings:");
  for (const name of missingApiSettings()) console.log(`  - ${name}`);
} else {
  console.log("Not a production deployment: building the site in paused mode.");
}
