import { spawnSync } from 'node:child_process';

const LIVE_URL = 'https://bittuchi-jangal-safari.pages.dev/';
const EXPECTED_ORIGIN = 'https://github.com/mrprashantkedar/Bittuchi_jangal_safari.git';

function run(command, args, { capture = false } = {}) {
  const runNpmOnWindows = process.platform === 'win32' && command === 'npm';
  const executable = runNpmOnWindows ? (process.env.ComSpec || 'cmd.exe') : command;
  const executableArgs = runNpmOnWindows
    ? ['/d', '/s', '/c', [command, ...args].join(' ')]
    : args;
  const result = spawnSync(executable, executableArgs, {
    cwd: process.cwd(),
    encoding: 'utf8',
    stdio: capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
    windowsHide: true,
  });

  if (result.error) throw result.error;
  if (result.status !== 0) {
    if (capture && result.stderr) process.stderr.write(result.stderr);
    throw new Error(`${command} ${args.join(' ')} failed with exit code ${result.status}`);
  }
  return capture ? result.stdout.trim() : '';
}

function fail(message) {
  console.error(`Publish stopped: ${message}`);
  process.exit(1);
}

try {
  const branch = run('git', ['branch', '--show-current'], { capture: true });
  if (branch !== 'main') fail(`current branch is '${branch || '(detached)'}'; switch to main before publishing.`);

  const origin = run('git', ['remote', 'get-url', 'origin'], { capture: true });
  if (origin !== EXPECTED_ORIGIN) fail(`origin does not match the configured GitHub repository: ${origin}`);

  const ignored = spawnSync('git', ['check-ignore', '-q', '.env'], {
    cwd: process.cwd(),
    stdio: 'ignore',
    windowsHide: true,
  });
  if (ignored.status !== 0) fail('.env is not ignored by Git. Fix .gitignore before publishing.');

  run('npm', ['run', 'build']);
  run('git', ['add', '--all']);

  const staged = run('git', ['diff', '--cached', '--name-only'], { capture: true })
    .split(/\r?\n/)
    .filter(Boolean);
  const secretEnvFiles = staged.filter((file) => /(^|\/)\.env(?:$|\.)/i.test(file) && !/(^|\/)\.env\.example$/i.test(file));
  if (secretEnvFiles.length) {
    run('git', ['reset', '--', ...secretEnvFiles]);
    fail('an .env file was staged; it has been unstaged. Check .gitignore and keep credentials local.');
  }

  if (staged.length) {
    run('git', ['commit', '-m', 'Deploy game update']);
  } else {
    console.log('No file changes to commit; checking the main branch push.');
  }

  run('git', ['push', 'origin', 'main']);
  console.log(`Push succeeded. Cloudflare Pages will deploy from main: ${LIVE_URL}`);
} catch (error) {
  fail(error.message);
}
