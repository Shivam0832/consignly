const EXAMPLE_SECRET = "change-this-to-a-long-random-string";
const MIN_LENGTH = 16;

/** True when JWT_SECRET is missing, the example value or too short to trust. */
function isWeakJwtSecret(secret = process.env.JWT_SECRET || "") {
  return secret === EXAMPLE_SECRET || secret.length < MIN_LENGTH;
}

module.exports = { isWeakJwtSecret };
