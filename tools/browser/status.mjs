const checks = [
  ['Dedicated Chrome', 'http://127.0.0.1:9223/json/version'],
  ['Playwright MCP', 'http://127.0.0.1:8931/mcp'],
];
let failed = false;
for (const [name, url] of checks) {
  try {
    const response = await fetch(url);
    const available = name === 'Playwright MCP' ? response.status > 0 : response.ok;
    console.log(`${name}: ${available ? 'available' : `HTTP ${response.status}`}`);
    failed ||= !available;
  } catch (error) {
    console.log(`${name}: unavailable (${error.cause?.code ?? error.message})`);
    failed = true;
  }
}
process.exitCode = failed ? 1 : 0;
