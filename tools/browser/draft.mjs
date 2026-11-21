// Applicant-authorized draft interactions. No arbitrary code, submission or credentials.
import { readFile } from 'node:fs/promises';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
const [tool = 'list', json = '{}', tabIndex] = process.argv.slice(2);
const permitted = new Set(['browser_navigate', 'browser_click', 'browser_type', 'browser_press_key', 'browser_fill_form', 'browser_select_option', 'browser_snapshot', 'browser_tabs', 'browser_handle_dialog', 'browser_file_upload', 'browser_click_upload', 'browser_attach_document']);
if (tool !== 'list' && !permitted.has(tool)) throw new Error('Unsupported draft interaction');
const args = JSON.parse(json.startsWith('@') ? await readFile(json.slice(1), 'utf8') : json);
if (tool === 'browser_tabs' && args.action && !['list', 'select', 'new', 'close'].includes(args.action)) throw new Error('Unsupported tab action');
if (tool === 'browser_fill_form' && (args.fields ?? []).some((field) => /password|verification code|one.time|otp/i.test(field.name ?? ''))) throw new Error('Applicant must enter credentials and verification codes directly');
const reviewNavigation = args.target === 'role=button[name="Review and Submit Application"]';
const portalNavigation = args.element === 'Copenhagen Submit your application portal link';
if (tool === 'browser_click' && !reviewNavigation && !portalNavigation && /\b(?:submit|pay|payment|declaration|certify|sign in|delete)\b/i.test(args.element ?? '')) throw new Error('This action requires an applicant handoff');
const client = new Client({ name: 'scholarship-draft-assistance', version: '0.1.0' });
try {
 await client.connect(new StreamableHTTPClientTransport(new URL('http://127.0.0.1:8931/mcp')));
 if (tabIndex !== undefined) {
  if (!/^\d+$/.test(tabIndex)) throw new Error('Tab index must be a nonnegative integer');
  await client.callTool({ name: 'browser_tabs', arguments: { action: 'list' } });
  const selected = await client.callTool({ name: 'browser_tabs', arguments: { action: 'select', index: Number(tabIndex) } });
  if (selected.isError && tool !== 'browser_handle_dialog') throw new Error(JSON.stringify(selected.content));
 }
 let result;
 if (tool === 'list') {
  result = { tools: (await client.listTools()).tools.filter((entry) => permitted.has(entry.name)) };
 } else if (tool === 'browser_click_upload') {
  const click = await client.callTool({ name: 'browser_click', arguments: { target: args.target, element: args.element } });
  if (click.isError) result = click;
  else result = await client.callTool({ name: 'browser_file_upload', arguments: { paths: args.paths } });
 } else if (tool === 'browser_attach_document') {
  const fill = await client.callTool({ name: 'browser_type', arguments: { target: args.descriptionTarget, element: 'Document description', text: args.description } });
  if (fill.isError) result = fill;
  else {
   const click = await client.callTool({ name: 'browser_click', arguments: { target: args.fileTarget, element: args.fileElement } });
   if (click.isError) result = click;
   else {
    const upload = await client.callTool({ name: 'browser_file_upload', arguments: { paths: [args.path] } });
    if (upload.isError) result = upload;
    else result = await client.callTool({ name: 'browser_click', arguments: { target: args.uploadTarget, element: 'Upload attached document' } });
   }
  }
 } else {
  result = await client.callTool({ name: tool, arguments: args });
 }
 if (result.tools) console.log(JSON.stringify(result.tools, null, 2));
 for (const item of result.content ?? []) if (item.type === 'text') console.log(item.text);
 if (result.isError) process.exitCode = 1;
} finally { await client.close(); }
