<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Node.js runtime rule

**At most one Node.js process may be running at a time. Kill any older one before starting a new one.**

This is an explicit user instruction. Background dev servers, preview servers
and one-off `npx` wrappers must never accumulate.

### Why this matters

Verification runs in this project start a dev server (`vite dev`, usually on
port 5199) so Playwright layout checks can measure a real rendered page. Killing
the `npx` wrapper does **not** kill the child `vite.js` process — they are
separate PIDs — so each run used to leak a server that held roughly 200 MB
resident. During the Phases 7-9 audit this accumulated to 17 dev servers
(~4 GB) before it was noticed and cleared.

### How to apply

Before starting a Node process of any kind:

```powershell
# See what is already running
Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
  Select-Object ProcessId, CommandLine
```

If anything is already running, stop it first, then start the new one:

```powershell
Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force }
```

After a verification pass finishes, stop the server that pass started — do not
leave it running for "the next check".

### Safety check before any mass kill

`opencode.exe` — the agent host this session runs inside — is a standalone
binary even though it is installed under `npm\node_modules`. It is **not**
`node.exe`, so a `node.exe` sweep cannot reach it. Confirm this if in doubt:

```powershell
Get-CimInstance Win32_Process -Filter "Name='opencode.exe'" |
  Select-Object ProcessId, ExecutablePath
```

### Java

There is no Java toolchain in this project. `java.exe` / `javaw.exe` should
always report zero processes.
