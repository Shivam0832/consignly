/** Settings the API needs on Vercel. Returns the ones still missing or too weak. */
export function missingApiSettings(env = process.env) {
  const missing = [];
  if (!env.DATABASE_URL && !env.POSTGRES_URL) missing.push("DATABASE_URL (connect a Postgres database under Storage)");
  if ((env.JWT_SECRET || "").length < 16) missing.push("JWT_SECRET (a long random string, 16+ characters)");
  if ((env.SEED_PASSWORD || "").length < 8) missing.push("SEED_PASSWORD (the demo logins' password, 8+ characters)");
  return missing;
}

/** The API is switched on only for production deployments with every setting in place. */
export function apiOnVercel(env = process.env) {
  return env.VERCEL_ENV === "production" && missingApiSettings(env).length === 0;
}
