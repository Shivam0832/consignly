const { Sequelize } = require("sequelize");
const path = require("path");

/**
 * DATABASE CONNECTION
 * ------------------------------------------------------------------------
 * Dev / zero-config / grading: SQLite file on disk (DB_DIALECT=sqlite, the
 * default). Production: set DB_DIALECT=postgres and DATABASE_URL to a
 * Postgres connection string — no other code changes required anywhere in
 * the app; every model/controller talks to Sequelize, never to the raw
 * driver.
 * ------------------------------------------------------------------------
 */
const onVercel = Boolean(process.env.VERCEL);
const dialect = (process.env.DB_DIALECT || (onVercel ? "postgres" : "sqlite")).toLowerCase();

// PG_SSL=true accepts any certificate (some providers use self-signed ones).
// On Vercel the connection is encrypted and the certificate is checked, unless PG_SSL=false.
function sslOptions() {
  if (process.env.PG_SSL === "true") return { ssl: { require: true, rejectUnauthorized: false } };
  if (onVercel && process.env.PG_SSL !== "false") return { ssl: { rejectUnauthorized: true } };
  return {};
}

let sequelize;
if (dialect === "postgres" || dialect === "postgresql") {
  sequelize = new Sequelize(process.env.DATABASE_URL || process.env.POSTGRES_URL, {
    dialect: "postgres",
    dialectModule: require("pg"), // named here so Vercel packs it into the function
    logging: false,
    dialectOptions: sslOptions(),
    // Several function copies can run at once, so each keeps only a few connections.
    pool: onVercel ? { max: 3, min: 0, idle: 5000, acquire: 30000 } : undefined,
  });
} else {
  const storage = process.env.SQLITE_STORAGE || path.join(__dirname, "..", "..", "dev.db");
  sequelize = new Sequelize({
    dialect: "sqlite",
    storage,
    logging: false,
  });
}

module.exports = sequelize;
