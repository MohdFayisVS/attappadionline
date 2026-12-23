import { makeAdminHash } from '../api/localAdminAuth.js';
const parts:Buffer[]=[];
for await(const chunk of process.stdin) parts.push(Buffer.isBuffer(chunk)?chunk:Buffer.from(chunk));
const password=Buffer.concat(parts).toString('utf8').replace(/\r?\n$/,'');
try { console.log(await makeAdminHash(password)); } catch { console.error('Password must contain at least 14 characters and at most 1024 bytes.'); process.exitCode=1; }
