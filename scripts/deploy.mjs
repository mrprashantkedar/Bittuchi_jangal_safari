import { execFileSync } from 'node:child_process';

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

const origin = 'https://github.com/mrprashantkedar/Bittuchi_jangal_safari.git';
if (git('branch', '--show-current') !== 'main' || git('remote', 'get-url', '--push', 'origin') !== origin) {
  throw new Error('Check the main branch and GitHub origin before deploying.');
}

const files = ['src', 'public', 'index.html', 'package.json', 'package-lock.json',
  'vite.config.js', '.gitignore', '.env.example', 'supabase/schema.sql', 'scripts/deploy.mjs'];
git('add', '--', ...files);
const staged = git('diff', '--cached', '--name-only', '-z').split('\0').filter(Boolean);
for (const path of staged) {
  if (!files.includes(path) && !path.startsWith('src/') && !path.startsWith('public/')) {
    throw new Error('Review staged files outside the game before deploying.');
  }
  if (/(^|\/)(\.env|\.dev\.vars|credentials|secrets?)|\.(pem|key|p12|pfx)$/i.test(path)) {
    throw new Error('Potential credential file staged. Review git status.');
  }
}

const patterns = 'BEGIN .*PRIVATE KEY|sb_secret_|service_role|gh[pousr]_|github_pat_|eyJ[A-Za-z0-9_-]{15,}|AKIA[A-Z0-9]{16}|postgres(ql)?://';
if (staged.length) {
  try {
    git('grep', '--cached', '-IlE', patterns, '--', ...staged.filter(path => path !== 'scripts/deploy.mjs'));
    throw new Error('Potential credentials detected. Review staged files.');
  } catch (error) {
    if (error.status !== 1) throw error;
  }
  git('commit', '-m', process.argv[2] || 'Update jungle safari game');
}
execFileSync('git', ['push', 'origin', 'main'], { stdio: 'inherit' });
if (git('ls-remote', 'origin', 'refs/heads/main').split(/\s/)[0] !== git('rev-parse', 'HEAD')) {
  throw new Error('Could not verify GitHub main.');
}
console.log('GitHub main verified. Check the connected Pages deployment for live status.');
