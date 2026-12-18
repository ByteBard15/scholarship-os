import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const root = fileURLToPath(new URL('../../', import.meta.url));
const state = path.join(root, '.var', 'application-browser');
await mkdir(state, { recursive: true, mode: 0o700 });

const mcpUrl = process.env.SCHOLARSHIP_MCP_URL || 'http://127.0.0.1:8931/mcp';
const host = process.env.SCHOLARSHIP_BRIDGE_HOST || '0.0.0.0';
const port = Number(process.env.SCHOLARSHIP_BRIDGE_PORT || 8942);
const token = randomBytes(32).toString('hex');
const allowed = new Set(['browser_tabs', 'browser_navigate', 'browser_snapshot', 'browser_take_screenshot']);

const client = new Client({ name: 'scholarship-agent-bridge', version: '0.1.0' });
await client.connect(new StreamableHTTPClientTransport(new URL(mcpUrl)));

const server = createServer(async (request, response) => {
  response.setHeader('Content-Type', 'application/json');
  if (request.method !== 'POST' || request.headers.authorization !== `Bearer ${token}` || request.url !== '/call') {
    response.writeHead(403).end(JSON.stringify({ error: 'forbidden' }));
    return;
  }
  try {
    let body = '';
    for await (const chunk of request) {
      body += chunk;
      if (body.length > 20000) throw new Error('request too large');
    }
    const payload = JSON.parse(body);
    if (!allowed.has(payload.tool)) throw new Error('tool is not permitted by this bridge');
    const result = await client.callTool({ name: payload.tool, arguments: payload.args || {} });
    response.writeHead(200).end(JSON.stringify(result));
  } catch (error) {
    response.writeHead(400).end(JSON.stringify({ error: error.message }));
  }
});

server.listen(port, host, async () => {
  const info = {
    host,
    port,
    endpoint: `http://${host === '0.0.0.0' ? '<your-computer-ip>' : host}:${port}/call`,
    token,
    allowedTools: [...allowed],
    note: 'Keep this token private. Stop this process when browser work is complete.',
  };
  await writeFile(path.join(state, 'agent-bridge.json'), `${JSON.stringify(info, null, 2)}\n`, { mode: 0o600 });
  console.log(JSON.stringify(info, null, 2));
});

process.on('SIGINT', () => server.close(() => process.exit(0)));
process.on('SIGTERM', () => server.close(() => process.exit(0)));
