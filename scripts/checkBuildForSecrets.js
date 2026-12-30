/**
 * Fails the build if a secret ended up in the public site.
 * Reports file and secret name only, never the value.
 *
 * Usage: node scripts/checkBuildForSecrets.js [build directory]
 */
const fs = require('fs');
const path = require('path');

const SECRET_VARS = [
  'GOOGLE_DRIVE_API_KEY',
  'REACT_APP_GOOGLE_DRIVE_API_KEY',
  'SIGNAGE_TOKEN',
  'REACT_APP_SIGNAGE_TOKEN',
  'GEMINI_API_KEY',
  'REACT_APP_GEMINI_API_KEY',
  'CLOUDFLARE_API_TOKEN',
];
const GOOGLE_KEY = /AIza[0-9A-Za-z_-]{35}/;

function listFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? listFiles(full) : [full];
  });
}

function findSecrets(dir, env = process.env) {
  const secrets = SECRET_VARS.map((name) => [name, (env[name] || '').trim()]).filter(([, value]) => value);
  const problems = [];
  for (const file of listFiles(dir)) {
    if (!/\.(js|css|html|json|map|txt)$/.test(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    if (GOOGLE_KEY.test(text)) problems.push(`${file}: contains a Google API key`);
    for (const [name, value] of secrets) {
      if (text.includes(value)) problems.push(`${file}: contains the value of ${name}`);
    }
  }
  return problems;
}

module.exports = { findSecrets };

if (require.main === module) {
  // Local builds keep their settings in .env files, which Vite reads but Node does not.
  const { loadEnv } = require('vite');
  const problems = findSecrets(process.argv[2] || 'build', loadEnv('production', process.cwd(), ''));
  if (problems.length > 0) {
    console.error(`Secrets found in the build. Do not deploy it.\n${problems.join('\n')}`);
    process.exit(1);
  }
  console.log('No secrets found in the build.');
}
