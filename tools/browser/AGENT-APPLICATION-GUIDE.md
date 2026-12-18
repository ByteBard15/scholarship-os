# Resume a university application in the dedicated browser

Run commands from the Scholarship OS repository root. This workflow uses a visible Chrome window and an isolated, persistent profile under `.var/application-browser/profile`. The applicant and agent work in the same browser.

## Start or reconnect

1. Run `node tools/browser/status.mjs`. If Chrome and Playwright MCP are available, reuse them. If either is unavailable, run `node tools/browser/start.mjs`. Install the pinned dependencies with `npm --prefix tools/browser ci` only if missing.
2. Start the launcher through the normal shell tool with `yield_time_ms=10000` and leave its session running. In a restricted Codex shell, request escalation for GUI launch or loopback access when required. `EPERM` can indicate sandbox restrictions. `ECONNREFUSED` after an escalated check usually means the corresponding service is down.
3. If the bridge stops, check status and rerun the launcher. It can reconnect to detached Chrome using the same profile. If a port is already in use, check status and reuse the healthy bridge. Keep the profile directory intact. A portal can still expire its login even when the browser profile survives.

## Open the right tab

```sh
node tools/browser/draft.mjs browser_tabs '{"action":"list"}'
node tools/browser/draft.mjs browser_tabs '{"action":"new","url":"https://join.aub.edu.lb/apply/"}'
node tools/browser/draft.mjs browser_snapshot '{"depth":10}' 0
```

Replace the example URL with the verified official portal and `0` with the current index of the intended tab. If the tab is already open, reuse it. The last argument selects a tab for that command. Re-list tabs after popups, previews or navigation and verify the page title and URL before editing. Use `inspect.mjs` for read-only inspection or `draft.mjs` for applicant-authorized draft work. Run `node tools/browser/draft.mjs list` to inspect permitted actions and their inputs.

Have the applicant sign in directly and enter any password or verification code. Wait until they say they are done before inspecting the page again. If redirected, read the portal message and verify the correct student login route. For Études en France, use the [student login](https://etudesenfrance.diplomatie.gouv.fr/connexion). Its legacy sign-in can redirect student profiles back to the public homepage.

## Continue and verify the draft

- Use supported applicant information. Read the live form before reusing a prior selector, inferred value or portal-specific answer. The private applicant reference lives at `tmp/personal-information/applicant-details.md`.
- For a file upload, stage only the selected file under `.var/application-browser/workspace/`. Use `browser_click_upload` with the visible file chooser trigger and an absolute staged path. Some portals open an upload dialog first. Click the attachment control, inspect the dialog, then invoke the actual file chooser.
- Confirm saves by checking the saved record, populated field, or attachment filename and status. A closed dialog or a move to the next page can occur without the previous record being visible in the table. Reopen the record to verify when needed. If duplicate dialogs appear, identify the active one before editing.
- If a browser command returns a running shell session, collect its output with `write_stdin` before retrying. Avoid concurrent actions on the same browser because tab selection and dialogs are shared.
- Leave declarations, final submission and payments to the applicant. Report what was saved and what still needs action. Keep browser profile data, upload staging and snapshots local. Never expose debugging ports, passwords, tokens or verification codes.

See the [browser README](README.md) for ports, setup and troubleshooting.
