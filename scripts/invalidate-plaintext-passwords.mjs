import 'dotenv/config';
import mongoose from 'mongoose';
import { createInvalidatedPasswordSentinel, isHashedPassword } from '../lib/security/password.js';

/**
 * Safely invalidates any legacy plaintext passwords in MongoDB WITHOUT deleting user records.
 *
 * Usage (dry-run by default — makes NO changes):
 *   node scripts/invalidate-plaintext-passwords.mjs
 *
 * Apply changes explicitly (ONLY when you intend to run against the configured database):
 *   node scripts/invalidate-plaintext-passwords.mjs --apply
 */
const APPLY = process.argv.includes('--apply');
const uri = process.env.DataBase_URI || process.env.MONGODB_URI;

if (!uri) {
  console.error('Missing DataBase_URI or MONGODB_URI in environment.');
  process.exit(1);
}

await mongoose.connect(uri);
const db = mongoose.connection.db;
const usersCol = db.collection('users');
const sessionsCol = db.collection('sessions');

const cursor = usersCol.find({}, { projection: { _id: 1, password: 1, passwordResetRequired: 1 } });
let total = 0;
let alreadyHashed = 0;
let alreadyInvalidated = 0;
let toInvalidate = 0;

for await (const user of cursor) {
  total += 1;
  const pw = user.password;

  if (isHashedPassword(pw)) {
    alreadyHashed += 1;
    continue;
  }

  if (typeof pw === 'string' && pw.startsWith('!INVALIDATED!') && user.passwordResetRequired) {
    alreadyInvalidated += 1;
    continue;
  }

  toInvalidate += 1;
  if (APPLY) {
    await usersCol.updateOne(
      { _id: user._id },
      {
        $set: {
          password: createInvalidatedPasswordSentinel(),
          passwordResetRequired: true,
          passwordInvalidatedAt: new Date(),
        },
        $inc: { sessionVersion: 1 },
      }
    );
    await sessionsCol.updateMany(
      { userId: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    );
  }
}

console.log(
  JSON.stringify(
    {
      mode: APPLY ? 'APPLY' : 'DRY_RUN',
      totalUsers: total,
      alreadyHashed,
      alreadyInvalidated,
      plaintextFound: toInvalidate,
    },
    null,
    2
  )
);

await mongoose.disconnect();
