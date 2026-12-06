// Builds the company CRM (apps/crm) into dist/crm/ after the Astro build, so the deploy uploads it at /crm/.
// noindex: robots meta in apps/crm/index.html + "Disallow: /crm/" in public/robots.txt. Login required (Supabase).
import { execSync } from 'node:child_process';
import { existsSync, cpSync, rmSync } from 'node:fs';

const app = 'apps/crm';
if (!existsSync(`${app}/package.json`)) process.exit(0);
const run = (cmd) => execSync(cmd, { cwd: app, stdio: 'inherit' });
if (!existsSync(`${app}/node_modules`)) run('npm ci --no-audit --no-fund');
run('npm run build');
rmSync('dist/crm', { recursive: true, force: true });
cpSync(`${app}/dist`, 'dist/crm', { recursive: true });
console.log('CRM built → dist/crm/');
