export const REPO_URL = "https://github.com/Shivam0832/consignly";

/**
 * The hosted demo's API runs on a free tier with a monthly hour limit. While
 * it is off, production builds show the home page and an honest "paused"
 * screen instead of forms that can only fail.
 *
 * To bring the full app back: set VITE_BACKEND_ONLINE=true (and VITE_API_URL)
 * in the frontend host's environment variables, then redeploy.
 * Local development always runs the full app.
 */
export const DEMO_PAUSED = import.meta.env.PROD && import.meta.env.VITE_BACKEND_ONLINE !== "true";
