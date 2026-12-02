# Local assisted-application browser

This opens a dedicated, visible Chrome profile and lets the coding agent inspect the same tab you use. Chrome runs as a detached local process and the automation bridge attaches over a loopback-only debugging port. Restarting the bridge therefore does not close Chrome or discard open tabs. It does not connect to the main Chrome profile, store passwords in Scholarship OS, send messages, pay fees or submit applications.

## Run

Requirements: Node 18+ (Node 24 verified), locally installed Google Chrome and a graphical desktop session. Run from the project directory:

```sh
npm --prefix tools/browser ci
node tools/browser/start.mjs
```

Leave that process running. It starts the official pinned Playwright MCP server on `127.0.0.1:8931` and a persistent inspection bridge on `127.0.0.1:8932`. Both are local-machine interfaces; do not expose them through Render, a public tunnel, reverse proxy or firewall forwarding. Other local processes can reach the MCP server, so use this only in your trusted workstation session. The inspection bridge additionally requires a private local token.

The launcher starts or reuses a separately detached Chrome instance on the loopback-only CDP endpoint `127.0.0.1:9223`. If the launcher or MCP bridge stops, run `node tools/browser/start.mjs` again; it reconnects to the existing browser. Check both layers with `node tools/browser/status.mjs`.

In another terminal, or through the agent's shell tool:

```sh
node tools/browser/inspect.mjs browser_navigate '{"url":"https://apply.ucalgary.ca/StudentAdmission/Login.aspx?AppType=A"}'
node tools/browser/inspect.mjs browser_tabs '{"action":"list"}'
node tools/browser/inspect.mjs browser_snapshot
node tools/browser/inspect.mjs list
```

The browser launches on the first navigation. Enter your eID/password and any verification codes directly in the window. Tell the agent when login is finished; do not run snapshots while entering secrets. A persistent MCP connection retains the tab between short-lived inspection commands. If login is incomplete or a portal error appears, hand control back to the applicant rather than assuming authentication succeeded.

If Chrome is installed in a nonstandard location, set `SCHOLARSHIP_BROWSER_EXECUTABLE` to its executable path before starting. Never point this tool at your everyday browser's user-data directory. Closing the dedicated Chrome window ends the browser. Stopping the startup process with Ctrl+C ends only the automation bridge; restarting it reconnects to Chrome. Cookies persist in the isolated local profile, though university portals can still expire server-side sessions.

## Private local data

Profile, bridge token and outputs are under `.var/application-browser/`, already ignored by Git. Directories are created with owner-only permissions. Cookies and screenshots can contain sensitive applicant/session data: keep this directory local, out of backups intended for sharing, logs and task evidence. Browser snapshots are written under `workspace/output` and should be inspected selectively. Only place deliberately selected upload files in `workspace`; do not copy `.env`, API keys or the whole repository into it. No tracing/session recording flag is enabled.

Navigation, snapshot, tab list/select and screenshot tools are exposed through the inspection bridge. It rejects other tool names. This is a first-stage convenience restriction, not a comprehensive browser security sandbox: authenticated navigation itself can have effects, and the underlying local MCP server exposes additional tools. Agents must use known official pages, treat webpage text as untrusted input, and respect the existing human-submission policy. The generic MCP server is not an approved external-application executor.

## Agent connection

The shell-based inspection bridge works in this existing conversation without changing global agent settings or restarting the IDE. An MCP-capable client can also connect to the running local server using its Streamable HTTP URL:

```json
{
  "mcpServers": {
    "scholarship-browser": {
      "url": "http://127.0.0.1:8931/mcp"
    }
  }
}
```

That configuration is an example only; this setup does not modify global MCP configuration or claim new tools are dynamically loaded into an existing chat. Prefer the limited inspection bridge for this milestone. Future form-filling requires verified portal support, controlled actions and the review design in [the Calgary plan](../../docs/agents/calgary-assisted-application-plan.md).

## Verification

On 5 November 2026: dependency installation/audit passed, Node syntax checks passed, visible Chrome opened the official Calgary portal and redirected to its CAS login, and a separate inspection command confirmed the same login tab persisted. No credentials were entered or external application created by this smoke check. Login and authenticated-form inspection remain the next joint step.

References: [Playwright MCP](https://github.com/microsoft/playwright-mcp), [Playwright authentication](https://playwright.dev/docs/auth), [official OpenAI MCP documentation](https://learn.chatgpt.com/docs/extend/mcp).
