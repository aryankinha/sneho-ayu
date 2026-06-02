const fs = require('fs');
const path = '/Users/aryankinha/Documents/AGENCY/SnehoAYU/SnehoAyu/apps/api/src/routes/auth.ts';
let content = fs.readFileSync(path, 'utf8');

// 1. Fix signTokens signature and usage
content = content.replace(
  /function signTokens\(user: \{ id: string; email: string \| null; name: string; relation: Relation \}\)/g,
  'function signTokens(user: { id: string; email: string | null; role: string })'
);

// Fix calls to signTokens
// They look like: signTokens(user) but previously expected user to have name, relation
// Actually, I can just let it pass user, since user now has id, email, role. But TS was complaining because user was missing name, relation. By changing the signature, it should fix the calls.

// 2. Fix the payload inside signTokens
content = content.replace(
  /const payload: AuthPayload = \{\n\s+userId: user\.id,\n\s+email: user\.email \|\| '',\n\s+role: 'parent',\n\s+\}/g,
  "const payload: AuthPayload = {\n    userId: user.id,\n    email: user.email || '',\n    role: user.role,\n  }"
);

// 3. Remove name, surname, relation from user creation
// The original code was like:
// create: { name, surname, email, password: passwordHash, phone, relation, ... }
content = content.replace(/name,\n\s*surname,\n/g, '');
content = content.replace(/relation,\n/g, '');
content = content.replace(/password: passwordHash/g, 'passwordHash');
content = content.replace(/password: hashedPassword/g, 'passwordHash: hashedPassword');

// 4. Update RefreshToken tokenHash queries
content = content.replace(/findUnique\(\{\n\s*where: \{ tokenHash: /g, 'findFirst({\n      where: { tokenHash: ');
content = content.replace(/delete\(\{\n\s*where: \{ tokenHash:/g, 'deleteMany({\n      where: { tokenHash:');

// Remove import of Relation from enums (it was deleted)
content = content.replace(/import \{ Relation \} from '\.\.\/generated\/prisma\/enums\.js'\n/g, '');

// Also fix any `user.name` or `user.relation` accesses in the response
content = content.replace(/name: user\.name,\n/g, '');
content = content.replace(/relation: user\.relation,\n/g, '');
content = content.replace(/name: user\.name,/g, '');
content = content.replace(/relation: user\.relation,/g, '');

// The frontend register endpoint might still be parsing these. That's fine, we just ignore them for the DB.
// Let's also fix password checks
content = content.replace(/!user\.password/g, '!user.passwordHash');
content = content.replace(/user\.password/g, 'user.passwordHash');
content = content.replace(/passwordHashHash/g, 'passwordHash'); // in case of double replacement

// Also need to supply a 'role' when creating a user, since role is required in the new schema.
// Let's default role to 'parent' or something for the generic routes.
// Look for `create: {` inside user creation.
content = content.replace(/create: \{/g, "create: {\n          role: 'parent',");

fs.writeFileSync(path, content);
