import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const state = path.join(root, '.var', 'application-browser');
const sessionPath = path.join(state, 'session.json');
const launcher = fileURLToPath(new URL('./start.mjs', import.meta.url));

await mkdir(state, { recursive: true, mode: 0o700 });

async function running(pid) {
  if (!pid) return false;
  try {
    process.kill(Number(pid), 0);
    return true;
  } catch {
    return false;
  }
}

let existing;
try {
  existing = JSON.parse(await readFile(sessionPath, 'utf8'));
} catch {
  existing = undefined;
}

if (!existing || !(await running(existing.launcherPid))) {
  const child = spawn(process.execPath, [launcher], {
    cwd: root,
    detached: true,
    stdio: 'ignore',
  });
  child.unref();
  existing = {
    launcherPid: child.pid,
    mcpUrl: 'http://127.0.0.1:8931/mcp',
    inspectionUrl: 'http://127.0.0.1:8932/inspect',
    tokenFile: path.join(state, 'bridge-token'),
    profileDirectory: path.join(state, 'profile'),
    createdAt: new Date().toISOString(),
  };
  await writeFile(sessionPath, `${JSON.stringify(existing, null, 2)}\n`, { mode: 0o600 });
}

console.log(JSON.stringify({ sessionFile: sessionPath, ...existing }, null, 2));
