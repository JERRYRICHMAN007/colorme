// Usage: npm run admin:hash -- "your strong password"
// Prints the ADMIN_PASSWORD_HASH value to put in your environment variables.
import crypto from "node:crypto";

const pw = process.argv[2];
if (!pw || pw.length < 12) {
  console.error('Give a password of at least 12 characters:  npm run admin:hash -- "my long passphrase"');
  process.exit(1);
}
const salt = crypto.randomBytes(16).toString("hex");
const hash = crypto.scryptSync(pw, salt, 64).toString("hex");
console.log(`ADMIN_PASSWORD_HASH=${salt}:${hash}`);
console.log(`SESSION_SECRET=${crypto.randomBytes(32).toString("base64url")}  (generate once, keep private)`);
