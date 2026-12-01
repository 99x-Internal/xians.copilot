// Fails if the repository holds text that must not be published: names of private projects or clients,
// secrets, or internal links. Run before every release and in CI.
//
//   node scripts/check-clean.mjs
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

// Names of private projects are kept out of this file too: each word is matched by the first 12 hex digits of its
// SHA-256. Add more with CHECK_CLEAN_HASHES=hash1,hash2.
import { createHash } from 'node:crypto';
const BLOCKED_HASHES = new Set(['9c29aa77c9a9', 'd497e0271f62', '174d92115522', ...(process.env.CHECK_CLEAN_HASHES ?? '').split(',').filter(Boolean)]);

const PATTERNS = [
  [/sk-ant-[A-Za-z0-9_-]{20,}/, 'an Anthropic API key'],
  [/AKIA[0-9A-Z]{16}/, 'an AWS access key'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'a private key'],
  [/gh[pousr]_[A-Za-z0-9]{30,}/, 'a GitHub token'],
  [/(password|pwd)\s*[=:]\s*['"][^'"\s]{6,}['"]/i, 'a hard-coded password'],
  [/https?:\/\/[^\s)'"]*\.(internal|corp|local)\b/i, 'an internal link'],
];

const files = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8' })
  .split('\n')
  .filter((f) => f && !/(^|\/)(package-lock\.json|LICENSE)$/.test(f) && !/\.(png|jpg|gif|ico|db)$/.test(f));

const problems = [];
for (const file of files) {
  let text;
  try { text = readFileSync(file, 'utf8'); } catch { continue; }
  text.split('\n').forEach((line, i) => {
    for (const [re, what] of PATTERNS) if (re.test(line)) problems.push(`${file}:${i + 1}: ${what}`);
    if (BLOCKED_HASHES.size) {
      for (const word of line.toLowerCase().match(/[a-z0-9æøå]{4,}/g) ?? []) {
        if (BLOCKED_HASHES.has(createHash('sha256').update(word).digest('hex').slice(0, 12))) problems.push(`${file}:${i + 1}: a blocked name`);
      }
    }
  });
}

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} problem(s). Remove them before publishing.`);
  process.exit(1);
}
console.log(`${files.length} files checked, nothing to remove.`);
