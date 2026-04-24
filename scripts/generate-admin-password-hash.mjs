import { pbkdf2Sync, randomBytes } from "crypto";

const plainPassword = process.argv[2];

if (!plainPassword) {
  console.error("Usage: npm run admin:hash -- \"YourStrongPassword\"");
  process.exit(1);
}

const iterations = 120000;
const digest = "sha256";
const salt = randomBytes(16).toString("hex");
const hash = pbkdf2Sync(plainPassword, Buffer.from(salt, "hex"), iterations, 32, digest).toString(
  "hex"
);

console.log(`ADMIN_PASSWORD_HASH=pbkdf2:${iterations}:${digest}:${salt}:${hash}`);
