/**
 * Entry point when the API runs as a Vercel Function (see frontend/api/index.js).
 * There is no listen() and no table setup here: tables and demo data are
 * created during the build by frontend/scripts/vercel-setup.mjs.
 */
const { isWeakJwtSecret } = require("./utils/jwtSecret");

const hasDatabase = Boolean(process.env.DATABASE_URL || process.env.POSTGRES_URL);

if (!hasDatabase || isWeakJwtSecret()) {
  // Fail closed: never sign logins with a missing or guessable secret.
  module.exports = (req, res) => {
    res.statusCode = 503;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: "The API is not set up yet" }));
  };
} else {
  module.exports = require("./app");
}
