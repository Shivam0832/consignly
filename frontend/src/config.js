export const REPO_URL = "https://github.com/Shivam0832/consignly";

/** The API runs as a Vercel Function on the same address as this site. */
export const API_ON_VERCEL = __API_ON_VERCEL__;

/**
 * Without a working API, production builds show the home page and an honest
 * "paused" screen instead of forms that can only fail.
 *
 * On Vercel the full app switches on by itself once the database and secrets
 * are set (see README). With the API hosted elsewhere, set
 * VITE_BACKEND_ONLINE=true and VITE_API_URL. Local development always runs
 * the full app.
 */
export const DEMO_PAUSED =
  import.meta.env.PROD && !API_ON_VERCEL && import.meta.env.VITE_BACKEND_ONLINE !== "true";
