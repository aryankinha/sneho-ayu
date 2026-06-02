const fs = require('fs');
const path = '/Users/aryankinha/Documents/AGENCY/SnehoAYU/SnehoAyu/apps/api/src/routes/auth.ts';
let content = fs.readFileSync(path, 'utf8');

content = content.replace(/parentId/g, 'userId');
content = content.replace(/prisma\.parent/g, 'prisma.user');
content = content.replace(/token:/g, 'tokenHash:');

fs.writeFileSync(path, content);
