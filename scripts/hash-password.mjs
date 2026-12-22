// Usage: npm run admin:hash -- "your strong password"
// Prints a password hash for ADMIN_LOGINS to put in your environment variables.
import crypto from "node:crypto";

const pw = process.argv[2];
if (!pw || pw.length < 12) {
  console.error('Give a password of at least 12 characters:  npm run admin:hash -- "my long passphrase"');
  process.exit(1);
}
const salt = crypto.randomBytes(16).toString("hex");
const hash = crypto.scryptSync(pw, salt, 64).toString("hex");
console.log(`Hash: ${salt}:${hash}`);
console.log("Add it to ADMIN_LOGINS as  email=<hash>  (several logins separated by ;)");
console.log(`SESSION_SECRET=${crypto.randomBytes(32).toString("base64url")}  (generate once, keep private)`);
