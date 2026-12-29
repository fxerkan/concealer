# Changelog

All notable changes to `concealer` are documented here.

Format follows [Keep a Changelog](https://keepachangelog.com/). concealer reached
its first public release at **`1.0.0`** (alongside the mobile app) and follows
[semver](https://semver.org/) from there; the desktop tool and mobile app share
the same version line. Dates are UTC.

## [Unreleased]

### Added

- **First-run setup in the browser.** When there is no vault yet, the web page asks for a new master password
  (at least 10 characters) and shows the recovery codes once, so a home-server install (FygoOS, CasaOS, Unraid)
  needs no terminal. Over the LAN it works only when `CONCEALER_WEB_SETUP=1` is set (the container image sets it),
  only through an IP address or a local name, and never once a vault exists.

### Fixed

- The container image gets a version tag on every release (`ghcr.io/fxerkan/concealer:<version>`). Tags made by the
  release workflow did not start the image build.

## [1.2.4] - 2026-12-16

### Changed
- Favourites are marked with a gold star (★) instead of a heart, in the web UI, the extension and
  the mobile app.

## [1.2.3] - 2026-12-15

### Added

- **Passkeys.** concealer can now hold passkeys and sign in with them. When a site adds a passkey, the
  extension asks whether to save it in concealer or leave it to the browser or device. When a site asks
  for one, it lists the matching passkeys from the vault (favourites first). The extension worker signs
  with WebCrypto and the private key never reaches the page. Supports ES256 (P-256), which nearly every
  site accepts. New `passkey` record type.
- **Passkeys on the phone.** The mobile app is a passkey provider too: iOS 17+ (Settings › General ›
  AutoFill & Passwords › concealer) and Android 14+ (Settings › Passwords, passkeys & accounts ›
  concealer). Sites and apps can save a new passkey in concealer and sign in with one. You unlock with
  the master password or Face ID / fingerprint, and the app signs with the same code as the extension.
  Passkeys made on the phone reach the desktop vault with the next sync.
- Passkey import from a FIDO Credential Exchange (CXF) or Bitwarden JSON export: web UI › 🔑 Import
  passkeys, or `cer import-passkeys <file>`. Chrome and LastPass can't export passkeys to a file. On
  those sites, add a new passkey with concealer instead.
- **Favourites (♥).** Mark a sign-in as a favourite in the editor, the extension popup or the mobile
  app. Favourites come first in the popup's fill list, the page's fill menu and the app's own matching.
- Extension popup: a ✏️ button on every secret and fill row opens that record in the web UI's editor.
- Extension popup: up to 10 fill buttons for the current site (was 4).

### Changed

- Secret editor (web UI and mobile): the values themselves (username, password, token, custom fields)
  now come right after Name and Type. Scope, URL, tags, notes, collection and rotation follow.
- Extension popup: the fill buttons are left-aligned and striped in two shades so accounts are easy to
  tell apart. The secret list is striped too.

- iOS: **password autofill**. concealer shows up under Passwords in Safari's and other apps' sign-in
  fields. You unlock with the master password or Face ID / Touch ID, pick the sign-in (this site's come
  first), and it's filled in. Turn it on in Settings › Password autofill. The fill screen is the app's
  own UI running in an AutoFill extension; it reads the same encrypted vault the app keeps, shared
  through an App Group.

### Fixed

- Secret editor: a click outside the dialog, Esc or Back no longer throws away what you typed. With
  unsaved changes the dialog stays open, and ✕ / Cancel asks before discarding. The mobile app asks the
  same on Back.
- Extension popup: no more scrollbar on the popup itself. The header stays put and only the secret list
  scrolls.

- Extension: the autofill menu no longer pops up over search boxes and other unrelated fields
  (Outlook's search bar, for one). It opens by itself only on password, email, username, account or
  tenant fields; anywhere else, right-click › Fill with concealer still opens it. The locked menu also
  stopped pulling the cursor into its master-password box, so what you type stays in the field you
  clicked.
- Extension: the autofill menu closes as soon as you click, tab or scroll elsewhere, or press Esc
  (also from the master-password box). The unlock box is one line tall now, so it no longer covers the
  page.
- Extension: when the vault is locked, the menu still lists the sign-ins this site matched while it
  was last open (names and usernames only, kept in memory until the browser quits). Pick one and it
  asks for the master password, then fills it. Sites with nothing known yet show a single "Unlock to
  fill…" line instead of a password box.
- Extension: nothing of the extension's shows up on concealer's own web UI any more: no autofill
  menu, no save prompt, no approval banner.

### Fixed

- `cer run` accepts `--name` more than once (`--name A --name B cmd`) and injects only those secrets;
  before, the second `--name` was taken as the command to run.

## [1.2.2] — 2026-11-18

### Added

- Mobile: a Lock button sits next to the auto-lock countdown on the secrets list.
- Mobile: a dice button on password and other secret fields generates a strong 20-character password (it's left off TOTP seeds).
- **A short film for every interface** — Chrome extension, CLI, Web UI, TUI, MCP and mobile — on
  each one's page of the website, plus a "What's new" section and a changelog page with
  screenshots of the new features.
- The Chrome extension offers to **save sign-ins** you type, password-manager style: after you
  sign in, a prompt asks to save the site (or to update the password when it changed). Extra
  fields on the page, such as the AWS console's account ID, come along, and you can add more
  before saving. Multi-step sign-ins (account → username → password) are merged into one record.
  "Never for this site" stops the prompt for that site.
- Filling a sign-in now fills every field of the record: each saved field name is looked up on
  the page (label, name or id) and that field gets the value, so region, account ID or any other
  extra field you saved comes back. The password only ever goes into the password box.
- **Unlock with a passkey: Touch ID, Windows Hello, a security key, or an Apple Watch where
  macOS allows it.** Add one in Settings → Security & lock (master password once), then use
  "Unlock with passkey / Touch ID" on the unlock screen or 👆 in the extension. The passkey is one
  more key slot, like an agent token: after the fingerprint the authenticator produces a secret
  (WebAuthn PRF) that unwraps the vault key; the secret is never stored and the master password
  keeps working. Passkeys belong to `http://localhost`, so the page switches there when opened on
  127.0.0.1. Needs a browser with PRF support (current Chrome, Edge, Safari).
- Mobile app: **unlock with Face ID, Touch ID or fingerprint.** Turn it on in Settings →
  Security & lock; the app then asks for your face or finger at launch and when you come back to
  it. The master password is kept in the phone's secure hardware (iOS Keychain / Android Keystore)
  and released only after a match; enrolling a new face or finger turns it off. The cursor goes
  straight to the master password box, Enter unlocks, and Settings is grouped into Security & lock,
  Sync, Appearance and About like the web UI.
- Android app: **concealer as the system password autofill service.** Turn it on in Settings →
  Password autofill. Sign-in fields in other apps and browsers then offer "Fill with concealer": you
  unlock (fingerprint works), pick the sign-in (the site's or app's own come first) and it's filled.
  After you sign in somewhere new, Android offers to save it to concealer, or to update the password
  of the saved one.
- The extension can join a vault that is already unlocked in the browser (used after a passkey
  unlock), so it doesn't ask for the master password a second time.
- **Saving a sign-in never asks for the master password.** While the vault is locked, the sign-in
  is encrypted to the vault's public key (no unlock needed, nothing in plaintext on disk) and
  waits in `keys/pending/`; the next unlock adds every waiting sign-in and says how many. If the
  vault is open in the web UI, it is saved straight away. Only the extension can do this (the
  request must come from a trusted extension ID, which a web page can't fake), and it returns no
  vault data.
- **Save a sign-in by hand**: right-click any page → "Save sign-in to concealer", or 💾 in the
  extension. It takes what is typed on the page right now, and every field stays editable.
- AWS's new sign-in host (`*.signin.aws`) matches records saved for the older
  `signin.aws.amazon.com` host, and the other way round.
- `./dev.sh` (or `npm run dev`) runs this checkout as a separate development instance: port 18787,
  its own vault in `~/.concealer-dev` with sample data, master password `demo`. The extension's ⚙
  menu has an **App port** setting to point it at that instance.
- A **Created** column in the secrets list, shown by default next to Updated and sortable.
  The app's sort menu gains "Created" too.

### Changed

- Mobile: no pinch or double-tap zoom anymore; the app behaves like an app, not a web page.
- Passkey / Touch ID / Face ID unlock buttons use theme-colored fingerprint and face icons instead of
  the 👆 emoji (web UI, Chrome extension, mobile).
- **Faster opening on a big vault.** The web UI and the extension popup now open almost
  instantly on a vault with hundreds of secrets (the requests fired on open went from ~1 s to
  ~20 ms on 480 records). While the vault is unlocked in the web app, the decrypted vault stays
  in its memory until the file changes, so each open no longer decrypts it again; locking or the
  idle lock drops it. The last-access column no longer re-reads the whole audit log on every list.
- The extension popup opens on your **20 most used secrets** (recent and frequent use ranked
  together) instead of the first 50 by name; typing searches the whole vault as before.

- **Settings** is reorganised into sections with a side menu: Security & lock, Appearance, AI
  agents (MCP), Browser extension, Integrations, Sync, Portability, Backup and About. Auto-lock is
  now a list of durations (or a custom number of seconds). The MCP access limits moved here from
  the Policy tab. Two options that were CLI-only can now be set here too: the audit log anchor and
  whether deletions from synced devices are applied. Theme and language can be changed here as
  well as from the header.
- The mobile app's auto-lock list gains 15 minutes, 30 minutes and 1 hour.
- The extension's on-page autofill menu shows the concealer logo instead of the lock emoji.

### Fixed

- Mobile: the footer shows the installed app's real version instead of a fixed v1.0.0.
- iOS: "Rate concealer" now opens the App Store's review page directly. Before, it went through Safari, which couldn't open it.
- Mobile: the concealer logo and name stay pinned at the top, below the Dynamic Island / notch,
  even while the keyboard is open. The app now resizes above the keyboard instead of sliding the page up.
- `cer run [scope] -- <cmd>` treated the `--` separator as the command to run.
- Sorting the secrets list by a date column (Updated, Last access) did nothing: every row
  compared equal. Dates now sort in order.
- The filter dropdowns (Type, Collection, …) are no longer covered by the list's table header.
- The extension no longer opens its autofill menu on concealer's own unlock page.
- After a successful fill the extension no longer warns that the password was "copied into another
  field" when that field is one concealer filled itself (a username equal to the password). Success
  messages are green and errors red.
- Right-click → "Fill with concealer" now works anywhere on the page, not only on an input field.
- The extension's master password boxes (popup and the on-page unlock) get the cursor as soon as
  they appear, and the on-page unlock no longer sits on "unlocking…" after a successful unlock.
- When a site has no saved sign-in, the extension's on-page menu says so and offers to save one.
- Sites on `localhost` or an IP address are matched by their full host (an IP used to be cut to
  its last two numbers, e.g. "0.1").
- The extension's helper no longer stops a newer concealer, or one on another port, that happens
  to be running: it only replaces an older copy of itself on the default port.
- Sign-in matching no longer treats every `.com.tr` site (or every `*.herokuapp.com`,
  `*.github.io`, `*.vercel.app` … app) as the same site. Two-label suffixes and shared hosts
  now count one more label, in the app and the extension alike.
- Records saved with the service URL now match the company's separate sign-in host: Office 365
  (`login.microsoftonline.com`), ChatGPT (`auth.openai.com`), Gmail (`accounts.google.com`),
  iCloud, Proton.
- Multi-step sign-ins whose password step moves to a sibling host of the same company
  (`login.microsoftonline.com` → `login.microsoft.com`) now get the password filled too.
- The on-page menu was slow or missing after the app had been idle for 15 minutes: the
  background service now brings the web instance back within ~5 s instead of up to 60 s, and
  the menu starts the app itself (then retries) when it finds it down. The in-page unlock no
  longer spawns the native helper when the app is already running.
- The in-page unlock box no longer logs a "Blocked autofocusing" error on the extensions page.
- An agent's `request_web_login` could drop the connection ("app isn't reachable") when one
  browser session had locked while another was still open: the request now uses a live
  session's key and never exits the handler on a decrypt error.
- The page menu no longer opens on ordinary inputs (search bars, a share dialog's "add user or
  email" box). Without a password box on the page, a field must declare itself a credential
  through its own name, id or autocomplete (user, email, login, account, tenant, alias); search
  fields never count.
- An approved agent fill is claimed exactly once (it could be delivered twice when two polls
  raced).
- After you approve an agent's sign-in request, the fill now starts right away instead of
  waiting up to 30 s for the next background poll.
- The page menu no longer asks for the master password again while the vault is still
  unlocked. The popup's short countdown used to lock the menu too (and the popup re-locked the
  vault when reopened after it ran out); now only the app's own idle-lock ends the session.
- If the extension auto-locks between opening the menu and picking an entry, the menu reopens
  with the unlock box instead of failing silently.
- The in-page unlock box was blank on most sites: its frame was declared with a per-session
  dynamic URL, which Chrome refuses to load from the extension's regular URL.

## [1.2.1] — 2026-11-17

### Fixed

- Web UI: the secrets table header no longer paints over the open filter dropdowns
  (Type, Collection, Tenant, …), which blocked their search box and options.

## [1.2.0] — 2026-11-16

### Added

- Chrome extension: sign-in menu on the page. Click or focus a login field on a site the vault
  has credentials for and a concealer menu opens under it (name, account, username). One click
  fills the form. The password is only fetched after that click and goes straight into the
  form. If the vault is locked, you unlock it right in the menu and the entries appear; no
  other tab opens. The master password box sits in an extension frame, so the site can't read
  or keylog it.
- Right-click any input → "Autofill with concealer" opens the same menu.
- AWS console sign-in: the account ID or alias is filled together with the IAM username and
  password. For the root flow (e-mail page, then password page) the password is held in memory
  for two minutes and filled on the next page by itself. The same goes for the IAM chooser page,
  where AWS reuses one box for the account ID: the username and password follow on the next page.
- Any record with a password and a URL can drive a sign-in, not only `website`/`login`. Custom
  records with fields like `account_id`, `iam_user`, `console_password` or a record-level URL
  now match too. A 12-digit AWS account ID is read from `https://<id>.signin.aws.amazon.com` URLs.
- Several accounts for the same site: the one matching the account on the page comes first,
  then the last one you picked. That choice is kept per Chrome profile, so each profile
  defaults to its own account.
- `request_web_login` (MCP) fills the account ID too and handles multi-step forms. Its
  description now tells agents to pass the exact secret `name` when several accounts match.

### Changed

- The popup's "Fill" button uses the same matching and lists up to four matching accounts.
- A named fill request is refused when the secret has no URL, since the site can't be verified.
- "filled" shows in green. The ⚠ warning is now only for a value copied into another field;
  pages that mirror the password into its own box (React forms such as AWS sign-in) no longer
  trigger it.
- The on-page menu follows the extension's auto-lock setting, same as the popup.
- When several tabs share the site (an open AWS console next to the sign-in page), an agent's
  fill tries each one until it finds the login form. `request_web_login` reports why a fill failed.

## [1.1.1] — 2026-11-16

### Added

- Chrome extension: address-bar shortcut. Type `cer`, press Tab, then Enter to open the web UI.
  The server is started first if it isn't running, so there's no IP or port to remember.
- The web UI also answers on `http://concealer.localhost:8787` (browsers map `*.localhost` to loopback).

### Fixed

- Extension popup opens much faster: it checks the local server first and only launches the
  native helper when the server is down or on another version.
- `http://127.0.0.1:8787` no longer goes dead after the on-demand server's 15 min idle exit while
  `concealer service` is installed. The background service now restarts the web instance when it
  goes away, and never opens a browser tab when doing so.
- Version-mismatch warning now says which side to update (extension or app). Extension version
  is back on the app's version line.

## [1.1.0] — 2026-11-11

### Added

- **Machine‑to‑machine sync** — `concealer pair <ssh-host>` (one time, both master passwords)
  and `concealer sync <host> [--dry] [--via HOST]` (unattended, token‑driven, cron/launchd‑friendly).
  Records cross ssh only as ciphertext addressed to the receiving vault; merge is last‑write‑wins with
  tombstones; each sync is audited on both sides (counts only). `pair --list` / `pair --revoke <host>`
  manage pairings; revoking also kills the remote sync token.
- `concealer agent register <name> --sync-only` — a token that can run `sync` and nothing else (cron/launchd).

### Security

- Sync hardening: strict record schema + timestamp checks (no future‑dated tombstones), mass‑deletion guard
  (`--allow-deletes`), encrypted pre‑sync snapshots, vault file lock for mutating CLI commands, deterministic
  tie‑break on equal timestamps, ssh option‑injection checks, pending revoke retry.
- Agent tokens can't run `pair`/`sync`; machine‑sync tokens can't unlock the vault; `run`/`run_with_secrets`
  children no longer inherit `CONCEALER_TOKEN`/`CONCEALER_HOME`.
- `key_from_master` no longer writes the decrypted vault key to a temp file (Unix).
- Vault file lock (re‑entrant, `keys/vault.lock`) now covers every writer: CLI, web, MCP `set_secret`, scan
  import, bundle import, mobile `/api/sync` and machine sync. Mobile `/api/sync` records get the same
  schema/timestamp checks. Pre‑sync snapshots are kept by age (14 days); pre‑deletion copies are never pruned.
- `agent register … --sync-only --write-token-file` writes the cron token to `keys/<name>.token` (0600).

### Changed

- **`run` / MCP `run_with_secrets` children no longer inherit `CONCEALER_TOKEN`, `CONCEALER_HOME`,
  `CONCEALER_FILE`, `CONCEALER_KEY`.** A script that called `concealer` from inside `concealer run` must now
  get its own token/home (e.g. pass them explicitly).
- `concealer config <key> <value>` no longer drops the agent limits / policies saved from the web Settings page.

## [1.0.1] — 2026-10-21

### Fixed
- `run` / `run_with_secrets` injected a deleted record's (tombstone's) empty value instead of the
  live secret when both shared a name and scope; injection and import now skip tombstones.

## [1.0.0] — 2026-09-27

First public release. The desktop tool and the iOS/Android mobile app ship on the
same `1.0.0` version line.

### Added

- **Mobile app (iOS + Android)** — a Capacitor companion app that **opens the vault
  offline** with your master password, works standalone, and **syncs bidirectionally**
  with the host (`POST /api/sync`, timestamp last‑write‑wins with deletion tombstones).
  All crypto runs on‑device (`age-encryption`); only master‑password‑encrypted bundles
  cross the wire. Includes an offline **demo mode** (no host needed).
- **Automated AI‑agent registration** — `concealer agent install [--all]` detects the AI
  agents on your machine (Claude Code, Cursor, Windsurf, Gemini CLI, Claude Desktop, Codex),
  registers a per‑agent token, writes the MCP config non‑destructively, and installs the
  concealer skill where supported.
- **Auto‑start service** — `concealer service install|uninstall|status` runs the `lan`
  bridge at login as a per‑user background service (macOS launchd, Linux systemd `--user`,
  Windows Scheduled Task) so phones can always reach and auto‑discover the vault.
- **LAN discovery** — `concealer lan` advertises the vault over mDNS/Bonjour
  (`_concealer._tcp`) with a **stable vault id**, so a phone picks *the vault* by identity
  rather than by ip/host/port (survives DHCP changes and multiple vaults).
- **Chrome extension** — copy secrets per‑field straight from the toolbar; talks only to the
  local `127.0.0.1` server via a built‑in native host (`concealer native-host`), starts the
  web server on demand and self‑exits after idle.

## [0.9.29] — 2026-09-26

### Added

- **Demo mode** — a friction-free way to explore concealer with sample data, no real vault
  or host needed. `concealer demo [port]` spins up an isolated throwaway vault (temp dir,
  master password `demo1234`), seeds six dummy secrets, and serves the web UI with a DEMO
  banner. The mobile app gains a matching **"Try the demo — no host needed"** button on the
  setup screen that loads the same sample set offline (a DEMO badge shows in the header; sync
  is disabled). All demo values are dummy (`DEMO`/`sk_test_…`).

## [0.9.28] — 2026-09-23

### Added

- **Auto-start service** — `concealer service install|uninstall|status` runs the `lan` bridge
  automatically at login as a per-user background service (macOS launchd, Linux systemd `--user`,
  Windows Scheduled Task), so phones can always reach and **auto-discover** the vault with no
  manual `concealer lan`. Prefers the globally installed `concealer` so it opens the real vault.
- **LAN discovery** — `lan` now advertises the vault over mDNS/Bonjour (`_concealer._tcp`, via
  `dns-sd`/`avahi-publish-service`, best-effort) with a **stable vault id** so a phone can pick
  *the vault* by identity rather than by ip/host/port (handles DHCP changes and multiple vaults
  on one network). New unauthenticated `GET /api/serverinfo` returns `{id, name, version}` (no
  secret) for labeling discovered servers and validating a manually entered address. The id is
  minted once and stored in `keys/serverinfo.json` (git-ignored).
- **Mobile app (iOS + Android)** — a new `mobile/` Capacitor app that opens the vault
  **offline** with the master password, imports the whole vault from the host on first
  connect, lets you add/edit/delete secrets on the phone offline, and syncs bidirectionally
  when online. All crypto runs on‑device via the `age-encryption` JS library (same age
  passphrase format as concealer bundles — no sops/age binary on the phone). At rest the
  phone stores only the master‑password‑encrypted bundle. See `mobile/README.md`.
- **Bidirectional device sync** — foundation for the mobile app. A new authenticated
  `POST /api/sync` endpoint exchanges an encrypted vault bundle both ways in one call:
  the peer uploads its bundle (encrypted with the master password), the host does a
  last-write-wins merge (newer `updated` timestamp wins), saves, and returns the full
  merged set (bundle) so the peer converges to the same state. Secret values never cross
  the wire in plaintext — the sync payload uses the same portable bundle encryption as
  export. Requires the master password (human-owner operation), audited as `sync`.
- **Deletion sync via tombstones** — deletes are now soft: a deleted record keeps its id,
  name and scope (all secret values dropped) and is marked with a `deleted` timestamp so
  the deletion can propagate to other devices. Tombstones never appear in lists, search,
  get, the web UI, MCP enumeration, or human backups/exports — only in device sync.

### Fixed

- **`rm --name X` could delete the wrong record(s)** on a vault with two or more live
  records. The scope selector was rebuilt inside a matching loop and the builder mutates
  its argument list, so after the first row the selector became empty and matched every
  remaining record (e.g. `rm --name gamma` reporting "2 records matched"). The selector is
  now computed once.

## [0.9.27] — 2026-09-23

### Added

- **`concealer agent install [--all|--mcp-only|--skill-only] [ids]`** — auto-detects the
  AI agents installed on this machine (Claude Code, Cursor, Windsurf, Gemini CLI, Claude
  Desktop, Codex), lets you pick which to set up interactively (or by id / `--all`), then
  wires concealer's MCP server into each one's config with a fresh per-agent token and
  installs the concealer skill where supported (Claude Code). Replaces the manual
  `agent register` + `claude mcp add` two-step. Config merges are non-destructive (existing
  MCP servers preserved) and idempotent. Tokens stay client-side; revoke with
  `concealer agent revoke <id>`.

## [0.9.26] — 2026-09-21

### Added

- **`concealer lan [lan_port [web_port]]`** — reach the web UI from a phone (or any
  device) on the **same local network**. `web` binds loopback only and rejects
  non-loopback Host/Origin (anti-DNS-rebinding), so it is unreachable from a phone by
  design. `lan` runs a thin reverse proxy that accepts **only private/loopback/link-local
  clients**, rewrites Host/Origin back to loopback, and forwards to a local `web`
  instance (auto-started if not already running, using the installed vault). The master
  password stays the only gate; the proxy holds no vault state or key. Phone URL is
  `http://<host>.local:<lan_port>` (default 8788 → web 8787) — resolvable over Bonjour/mDNS
  with no extra DNS setup. Intended for a trusted LAN (plain HTTP).

## [0.9.25] — 2026-09-15

### Changed

- **Default CLI unlock-token lifetime is now 1h** (was 8h), overridable with
  `CONCEALER_TOKEN_TTL` (seconds). Shorter default = smaller window if a shell holding the
  token is exposed. `unlock` now also exports `CONCEALER_TOKEN_EXP` (expiry epoch) so a
  shell hook can auto-`unset` the token string once the server-side TTL lapses (the token is
  already rejected after expiry — a child process cannot unset a var in its parent shell).

### Security

- **The TUI now always requires the master password.** It previously honored a
  `CONCEALER_TOKEN` in the environment and would open — and reveal secrets — with no
  prompt, so any shell holding an unlock token could browse the vault. The TUI now ignores
  the token and unlocks from the master password on the terminal, matching the web UI's
  per-session unlock. (Token-driven `get`/`list`/MCP are unchanged.)

### Fixed

- **`run_with_secrets` / `run` now inject *usable* env vars for secrets whose name isn't a
  valid shell identifier.** A secret named `grafana-prod` previously emitted
  `grafana-prod_PASSWORD` — not referenceable by the child (`$grafana-prod_PASSWORD`
  doesn't parse, `compgen -e` won't list it), so `website`/`login` and other hyphenated
  secrets looked "not injected". Names are now sanitized to valid identifiers
  (`grafana-prod` → `GRAFANA_PROD_PASSWORD`). Colliding names fail loudly instead of
  silently clobbering.

### Added

- **`CONCEALER_INJECTED`** — injected into the child env as a comma-separated list of the
  injected identifier names (names only, never values), and shown on an `injected:` line
  in the `run_with_secrets` MCP result, so a script/agent can discover what was injected
  without guessing.
- **`env_alias`** on a record — pin a stable env-injection base for scripts that reference fixed variable names. Settable via `set_secret`.
- **Secure Agentic Autofill (fill-without-reveal).** A new MCP tool `request_web_login`
  lets a browser-driving agent sign in to a site with a stored `website`/`login` secret
  **without the value ever entering the agent/LLM context**. The agent only asks; a human
  approves in the concealer web UI (approve once / for this task / deny, with an
  anti-phishing domain match); the concealer browser extension injects the credentials
  into the page's login form and the value flows app → extension → DOM only. Every step is
  audited (`web_autofill_request/approve/deny/fill/exposed`) and the agent receives only a
  status string. The extension gains a background service worker + content script (form
  detection, native-setter fill with `input`/`change` events, and a post-fill DOM exposure
  scan). Loopback endpoints `/api/autofill/{request,pending,jobs,approve,deny,claim,result,status}`
  carry the handshake; the MCP process reaches the web server on `CONCEALER_WEB_PORT`
  (default `8787`).

## [0.9.24] — 2026-09-09

### Fixed

- **Web UI showed a blank “webui.html not found” page after an in-place upgrade.** A `concealer web`
  server started before the upgrade keeps running from its versioned install dir, which the package
  manager deletes — so it can no longer read its own `webui.html`. The server now falls back to the
  current install’s copy (resolved via the `concealer`/`cer` on `PATH`) and, if truly gone, shows an
  actionable “quit and run `cer web` again” message instead of a blank page. (Existing stale servers
  from before this version must still be quit once — this heals the *next* upgrade.)

### Changed

- **Chrome extension no longer stalls on open with a large vault.** The popup rendered a DOM row for
  every secret at once, which felt like a hang. It now renders the first 50 matches and shows
  “showing 50 of N — type to filter”; the search box still filters the whole vault instantly.

## [0.9.23] — 2026-09-08

### Fixed

- **Settings page lost the auto-backup config (and HIBP key status) on every refresh.**
  The i18n pass set `textContent` on every `[data-i18n]` element, which wiped the dynamic
  `<span>` children living inside labelled nodes (`#hibp_set`, `#bk_pw_set`, `#pol_badge`).
  With `#hibp_set` gone, `loadSettings()` threw before it reached `loadBackup()`, so the
  backup fields were never populated and looked empty/unsaved even though the config was on
  disk. The translation now updates only the leading text node when an element has child
  elements, preserving those spans.

### Added

- The **Settings page footer** now shows the brand + version + GitHub link, matching the login screen.
- Clicking the **concealer logo/name** (top-left) returns to the Secrets home view.
- **Landing page:** the “concealer” wordmark is marked `translate="no"` so a browser’s built-in
  page-translation leaves the brand intact instead of mangling it (e.g. into “gizlemeker” in Turkish).
  The brand stays “concealer” in every language.

### Fixed

- **Chrome extension stuck on the old version / "webui.html not found" after an upgrade.**
  A `concealer web` server started before the upgrade keeps running from the now-deleted
  install directory, so it can no longer find its own `webui.html`. The extension's native
  host saw the port already open and blindly reused that dead server. The native host now
  checks the running server's version (new `version` field in `/api/session`); if it does
  not match, it asks the old server to stop (new `/api/shutdown`) and launches the current
  one. Upgrades from this version on heal automatically; a server already running from a
  pre-0.9.22 install must be quit once (or reboot) — the popup now says so instead of
  showing a blank page.

### Added

- The extension shows a **version-mismatch banner** when its version differs from the running
  app, with a reminder to update concealer (brew/scoop/pip) and reload the extension.
- `concealer version --check` — opt-in, on-demand check for a newer release. concealer makes
  **no** network calls unless you run this; there is no automatic/background update polling.

## [0.9.21] — 2026-09-08

### Fixed

- **Chrome extension stopped working after upgrading concealer** ("Couldn't reach the
  concealer server (Native host has exited.)"). The registered native-host launcher
  recorded the *resolved* script path, which package managers place under a versioned
  directory (`…/Cellar/<ver>/libexec/concealer`, scoop's `app/<ver>`); the next upgrade
  deletes that directory, so the helper died the instant Chrome launched it — and with
  the helper dead the popup never reached the master-password step either. The launcher
  now records the stable command on `PATH` (which package managers re-point on upgrade)
  and re-resolves at run time if that is gone.
- `concealer web` now repairs a launcher left dangling by an earlier upgrade, so an
  affected install heals itself on the next run.
- The extension popup shows the setup card (with the `cer chrome-extension` command)
  for **any** native-host failure, not just an unregistered host — previously a broken
  helper produced only a raw Chrome error with no hint of the fix.

## [0.9.20] — 2026-09-08

### Fixed

- **Import in the web UI did nothing when clicked.** The file was base64-encoded
  with `btoa(String.fromCharCode(...new Uint8Array(buf)))`, which blows the JS call
  stack for any file over ~100 KB — a real `.cerbak` is far bigger, so the reader
  callback threw before the password prompt could open and the click looked inert.
  Encoding is now chunked (`b64enc()`), and read/encode failures surface a toast
  instead of dying silently.
- Import now asks for **"password of the file (backup / export password)"** rather
  than "master password" — a `.cerbak` is opened with the password it was written
  with, which is usually not this machine's master password.
- **`concealer init` could overwrite a hardened vault.** The "already set up" guard only
  checked `keys/age-key.txt`, which hardening deliberately removes — so on a hardened vault
  `init` sailed past the guard and generated a fresh keypair, orphaning every secret. It now
  also checks the encrypted key backup.
- **Login background: redaction bars no longer draw a line through themselves.**
  Each redacted fragment painted a solid bar (`.rx::after`) *and* a second
  strike-through rule (`.rx::before`, `rxstrike`) across its middle, so a covered
  secret read as struck-out rather than concealed. The strike layer is gone — a
  redaction is now just the bar. Same fix in the docs landing page, which carries
  a copy of the animation.

### Changed

- **No user-facing surface names the underlying crypto tools any more.** The CLI banner,
  `--help` header, TUI splash, `init`/`harden` output, dependency-missing message, web UI
  warnings and every error string now say "vault key" / "encryption engine" instead of
  naming SOPS or age. Subprocess stderr is passed through a new `scrub()` at each boundary
  that reaches a user (CLI exits, web `/api/*` errors, MCP tool errors, TUI status line), so
  a leaking tool error can't reintroduce the names. Implementation is unchanged — encryption
  is still delegated, and internal paths, env vars and argv keep their real names.
- **One extension everywhere: `.cerbak`.** Export no longer writes `.age` — the web
  and CLI both produce `concealer-export-YYYY-MM-DD.cerbak`, in the same opaque
  container as backups. Buttons, hints, file picker and `--help` follow. Existing
  `.age` / `.cer` files still import unchanged (the reader auto-detects the format).

## [0.9.19] — 2026-09-02

### Changed

- **Secrets table columns no longer auto-flood.** Custom-field columns now use an
  allowlist (`sc_col_shown`, default = base columns only), so newly-appearing
  field columns stay hidden until the user opts them in — instead of dozens of
  columns sliding in on every load.
- **Columns picker** moved from the table header ⚙ into a toolbar button next to
  New Secret / Scan folder / Generate. The modal gained Select all / Default /
  None buttons, per-type template presets (pick a type → show its standard
  fields), and a live search box.
- **Risks → Exposure (online leak check)** now requires narrowing: at least one
  filter (scope/collection/tag) must be selected before any record list is shown,
  and **Scan leaks** stays disabled until at least one record is picked — no more
  implicit "none picked = scan everything".
- **Secrets table is now a proper frozen-column grid.** Columns size to their
  content instead of crushing into the viewport (which word-wrapped headers/values
  into an ugly stack). Horizontal scrolling is contained inside the table — the page
  no longer shifts sideways — with the NAME column frozen on the left, ACTIONS frozen
  on the right, and everything between scrolling. NAME is never auto-truncated.
- **Audit Logs columns picker** moved from the table-header ⚙ into a toolbar button
  (next to Verify chain / CSV / JSON), matching the Secrets page. The audit grid now
  auto-sizes columns to their content (was fixed-width), so TIME no longer word-wraps.

### Security

- **Secret field values are fully masked (`••••••••`) in the secrets list**, instead
  of the partial `sk-D…xy` mask that leaked the first/last characters. The partial
  mask still appears in detail/risk views where identifying the value is the point.

## [0.9.18] — 2026-09-01

### Security

- **Hardened the web UI against XSS (OWASP audit F1/F5).** A secret's `url` field is now passed through a
  scheme allow-list (`safeUrl` → only `http`/`https`/`mailto`) before it can become a clickable link, so a
  stored `javascript:`/`data:` URI (e.g. planted via the MCP `set_secret` `url` arg) can no longer execute
  when the owner clicks it. `esc()` now also escapes `'` and backtick, and the copy-value button builds its
  handler argument via `JSON.stringify` instead of hand-rolled quote-escaping (fixes a backslash/newline
  breakout). `rel="noopener"` added to the remaining `target="_blank"` links.
- **Content-Security-Policy + security response headers (F2/F3).** The web server now sends `Content-Security-Policy`
  (`default-src 'none'`, `connect-src 'self'`, `frame-ancestors 'none'`, …; `script-src`/`style-src` keep
  `'unsafe-inline'` until the inline handlers are refactored), plus `X-Content-Type-Options: nosniff`,
  `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, and `Cache-Control: no-store` on every response.
  A matching CSP `<meta>` is embedded in `webui.html` as a fallback.
- **Anti-DNS-rebinding guard (F4).** The localhost API now rejects requests whose `Host` is not
  `127.0.0.1`/`localhost` and whose `Origin` (when present) is neither loopback nor a `chrome-extension://`
  page, returning `403`. Blocks a malicious web page / DNS-rebinding attack from driving the API in the
  victim's browser.
- **Stronger master-password KDF (F6).** The `master.json` verifier now uses scrypt `N=2^17` (was `2^14`),
  matching current OWASP guidance; `maxmem` scales with the cost factor. High-entropy token/recovery hashes
  keep the cheaper factor. Existing vaults are **lazy-upgraded** to the stronger `N` on the next successful
  master-password check — no user action needed.

## [0.9.17] — 2026-08-30

### Added

- **Login brute-force throttle** — after 5 consecutive wrong master passwords the web login locks
  for 5 minutes (per client IP, in-memory); the UI shows a live countdown and disables the field.
  Audited as `unlock_blocked`.
- **Backup schedule units** — the auto-backup interval now takes a number **+ unit** (hours / days /
  weeks / months) instead of raw hours; **Destination folder** gets a native **Browse** picker.

### Changed

- **Filters panels start collapsed** on every page (Secrets / Audit / Stats) — open them explicitly.
- **Stats charts** — Platform/Tags and Interface (source) bars now use the same accent color as the
  other charts (no rainbow palette).
- **Login slogan** → "The local-only secret manager for the AI-coding era." (web login + hero image).
- **`.cerbak` backups are masked at rest** — the file no longer shows `age-encryption.org` / `scrypt`
  markers on a raw `cat`; the bytes are XOR-masked with a fixed public seed. Cosmetic only — the real
  encryption is unchanged (age + backup password). Old raw-age `.cer`/`.age` bundles still import.

## [0.9.16] — 2026-08-27

### Added

- **Chrome extension** (`extension/`) — open the vault and copy secret values from the toolbar,
  without typing `cer web`. The popup starts `concealer web` **on demand** via a native-messaging
  host **built into concealer** (macOS/Linux/Windows) and the server **self-exits after 15 min
  idle**, so nothing lingers. One-time OS setup is a single command — **`cer chrome-extension`**
  (registers the host; `--add-id <id>` authorizes dev builds, `--list`, `--uninstall`); the popup
  shows a setup card with that command until it's registered. `extension/build.py` packages a
  Chrome Web Store zip (self-signed `key` stripped); `.github/workflows/publish-extension.yml`
  automates the upload. Features:
  - **Per-field copy** — multi-field secrets expand into child rows (secret + non-secret), each
    with its own copy button and a reveal (eye) for secret fields; single-field secrets one-click copy.
  - **Auto-lock countdown** in the header that locks the popup when the server's idle-lock expires.
  - **Generate** (🎲) — client-side password/hex/base64url/UUID generator, copy to clipboard.
  - **Settings** (⚙) — clipboard auto-clear seconds, server/vault info, link to full web settings.
  - Globe button and the brand name both open the full web UI.
  - **Settings → Developer** shows this build's extension ID + the `--add-id` command to authorize it.

### Changed

- **Web server: header-token auth for the extension.** `/api/*` now accepts `X-Concealer-Token`
  in addition to the SPA's HttpOnly cookie (which can't ride cross-origin fetches from an
  extension page). `/api/unlock` returns the token in the body **only** when the caller sends
  `X-Concealer-Client: ext` — the browser SPA never sets it, so its token stays HttpOnly.
- **Web server: opt-in idle self-exit.** `CONCEALER_WEB_IDLE_EXIT=<sec>` makes `cer web` shut its
  process down after N idle seconds. Unset for a normal `cer web` (unchanged behavior); the
  extension's native host sets it to 900.
- **`cer web` no longer crashes when a server is already running.** On `EADDRINUSE` it opens the
  existing `http://127.0.0.1:<port>` in the browser instead of dumping a traceback.

## [0.9.15] — 2026-08-27

### Added

- **Least-privilege injection** — `run_with_secrets` (MCP) and `concealer run` (CLI) accept a
  name filter so a command gets **only the secrets it names**, not every secret in the scope.
  MCP: `names: ["A", "B"]`. CLI: `concealer run --project p --name A <cmd>`. Default is unchanged
  (whole scope) for backward compatibility, but agents should name what they need — this shrinks
  the injected env and the audit `inject` line to just the required keys.
- **Managed MCP policy** — the secrets policy (redaction + least-privilege + narrow scoping) is now
  returned in the MCP `initialize` `instructions`, so it reaches **every** connecting agent, not just
  a Claude Code that reads a local `CONCEALER.md`. Advisory by protocol; the code guards
  (registered-agent gate, `rate_gate`, redaction) remain the non-bypassable enforcement.

## [0.9.14] — 2026-08-27

### Changed

- **PyPI page: dropped the redundant top logo** — the hero banner already shows the logo, so the
  extra logo above it is gone.
- **Scoop bucket published** (`fxerkan/scoop-bucket`): `scoop bucket add fxerkan https://github.com/fxerkan/scoop-bucket && scoop install concealer`. The in-repo `packaging/scoop/concealer.json` tracks the live PyPI wheel url/hash.

## [0.9.13] — 2026-08-27

### Changed

- **PyPI page polish** (metadata is fixed at upload time, so this needed a new release): the
  package `description` is now the tagline *"The local-only secret manager for the AI-coding era"*
  (with the docs link); **Project links** point Homepage → the docs site and Documentation →
  `/getting-started`. README images now use **absolute `raw.githubusercontent.com` URLs** so they
  render on PyPI (they were relative and showed as broken images).

## [0.9.12] — 2026-08-26

### Added

- **Native Windows support** (no WSL required). `age` reads the console rather than stdin, which the
  Unix build drives with `expect`; Windows has neither `expect` nor `/dev/tty`, so a new Windows-only
  helper (`concealer_win.py`) gives `age` a real ConPTY via **pywinpty** and types the passphrase into
  it — the same interaction, through the Windows console API. The Unix `expect` path is **unchanged**;
  `_age_pw` just takes an early Windows branch. The TUI works on Windows via **windows-curses**, and
  clipboard copy uses `clip` + PowerShell auto-clear. See `docs/WINDOWS.md` for setup and the security
  caveats (Windows `chmod` only flips the read-only bit — the vault relies on `icacls`/NTFS ACLs, and
  concealer best-effort-locks its `keys/` files to the current user).
- **Published to PyPI — `pipx install concealer`** now works on all platforms
  ([pypi.org/project/concealer](https://pypi.org/project/concealer/)). PyPI packaging
  (`pyproject.toml`, hatchling) ships the flat script as the `concealer` package with `webui.html`
  bundled and `pywinpty`/`windows-curses` as Windows-only deps. `sops`/`age` remain external binaries
  (install via scoop/winget/brew/apt). A **Scoop** manifest (real PyPI wheel url/hash) and **winget**
  notes live under `packaging/`.
- **Windows portability fixes found by the CI smoke test** (`packaging/ci/win_smoke.py`,
  run on `windows-latest`): (a) force UTF-8 on `stdout`/`stderr` — a redirected Windows
  stream defaults to cp1252, so printing `→`/box-drawing raised `UnicodeEncodeError` in
  pipes/CI; (b) `save()` can't use `/dev/stdin` on Windows, so it now writes the plaintext
  to an ACL-locked temp file in `keys/` and deletes it immediately (documented at-rest
  caveat in `docs/WINDOWS.md`). Both are Windows-only branches; Unix is byte-for-byte unchanged.
- **Verified green on a real `windows-latest` runner:** all five interfaces pass end-to-end —
  `age/pty` (pywinpty round-trip), `CLI` (init + agent register + set/get/list, masking),
  `web` (`/api/unlock` → age decrypt in-process, masked `/api/secrets`), `MCP`
  (`tools/list` + `list_secrets`, value never leaked), and `TUI` (windows-curses render + quit).

## [0.9.11] — 2026-08-26

### Changed

- **On lock, drop the in-memory key and run `gc.collect()`** (idle auto-lock and `POST /api/lock`
  both go through a shared `_lock_clear()`). This reclaims freed key/secret copies sooner.
- **Documented the in-memory-secrets ceiling honestly** (`docs/security.md`, `docs/web-ui.md`, TR
  mirrors). CPython does **not** zeroize memory: `str`/`bytes` are immutable and plaintext flows
  through unavoidable copies (`sops` output, `json.loads`, the age key passed to `sops` via the
  `SOPS_AGE_KEY` env var, `getpass`), so key/secret bytes may linger in the process heap, swap, or a
  core dump until overwritten. Lock reduces the reachable-copy window — it is **not** secure erasure.

## [0.9.10] — 2026-08-26

### Changed

- **Backup files now use the `.cerbak` extension** (was `.cer`). Manual downloads, auto-backups,
  rotation, and the web/CLI wording all emit `.cerbak`. Existing `.cer` backups still restore
  (import is extension-agnostic) and are still recognized by rotation, so nothing breaks.

### Added

- **Restore conflict handling.** `import` / restore now takes a conflict mode chosen up front:
  `overwrite` (default — update the matching record, prior behavior), `skip` (leave existing
  records untouched), or `duplicate` (always add incoming records as fresh copies with new ids).
  CLI: `concealer import <file> --mode=overwrite|skip|duplicate`; web: a select next to the
  Import button; API: `mode` in the `/api/import` body. Result now also reports `skipped`.

## [0.9.9] — 2026-08-26

### Changed

- **Per-field secret toggle for custom secrets in the web editor.** Each custom field row
  now has a 🔒/🔓 flag: flagged fields are masked (password + reveal), un-flagged fields show
  their value in plaintext in both the edit and view screens. Defaults from the field-name
  heuristic; the choice persists as a `field_meta.secret` override so non-secret values like
  `REGION=eu-central-1` no longer render as `••••••`.

### Fixed

- **Exposure record-picker header now stays pinned.** The table lives in its own scroll
  container, but the page-level `#view-leaks thead th` rule pinned headers at
  `top:calc(--hh + --sh)` (the app header/subbar offset), so inside the container the header
  floated mid-list over the rows. A more specific `#view-leaks .exgrid thead th` rule pins it
  to `top:0` of its own scroll box. It keeps the global opaque `--th-bg` header colour (an
  earlier attempt overrode it to `--panel`, making the header blend into the rows and letting
  values show through), and an `inset 0 -2px 0 var(--line2)` bottom line rides with the
  header so the separator no longer scrolls away.

## [0.9.8] — 2026-08-26

### Changed

- **Online leak check: record picker is now a table, not a dropdown.** The secret picker
  is a Secrets-grid-style table (checkbox · Name · Type · Collection · Scope · Tags ·
  Updated) with a left multi-select column and **Select all / Clear** at the top (plus a
  header checkbox). Wider and easier to scan; each row is a distinct record so same-named
  secrets in different scopes are picked individually. The scope/collection/tag filter row
  narrows which rows appear; header checkbox reflects "all in-scope selected".
- **Scan leaks shows live progress.** Clicking Scan opens a modal with a **determinate
  progress bar** ("Checking N / total") that advances as records are checked in small
  batches, so it's clear the work is running in the background. The modal is **cancellable**
  (partial results are still shown), and it reiterates that only a SHA-1 prefix is sent.

## [0.9.7] — 2026-08-26

### Fixed

- **Online leak check now targets exact records, not names.** The secret picker keyed on
  **name**, so two records sharing a name across different scopes/collections/tags/repos
  collapsed into one option — picking it silently checked *all* of them. The picker now
  lists **distinct records by id**, each labelled with its scope/collection/tags so
  duplicates are told apart, and `POST /api/exposure` accepts an `ids` list
  (`exposure_scan(ids=…)`) that checks only those records.

### Added

- **Target-narrowing filters before picking.** A row of multi-select dropdowns
  (tenant / project / environment / repo / collection / tag) above the secret picker
  narrows which records are listed; an empty picker selection then means "all records in
  the current scope" (count shown inline). The shared `msel` search now also matches an
  option's display label, so you can search the record picker by name even though options
  are id-valued.

## [0.9.6] — 2026-08-26

### Changed

- **Exposure tab now drives off the vault, not free text.** The **Online leak check** picks
  the secrets to check from a filterable/multi-select dropdown (the shared `msel` component)
  of secret names — empty selection = all. The **Email breach check** picks from a dropdown
  of email addresses **extracted from the vault** (only from non-secret fields — `url`,
  `notes`, and plaintext fields like `username`; masked secret values are never scanned) and
  checks each selected email, showing per-email results. No more hand-typing.
- **Remediation guide is now rendered, not raw.** The cleanup-guide modal renders the
  markdown (headings, blockquote, lists, bold, inline code) with a dependency-free
  shell/PowerShell **syntax highlighter** (comments, strings, flags, commands). **Each code
  block has its own copy button**, plus a **Copy all** in the footer. Highlighter is a
  single-pass tokenizer (no CDN/lib), and all code content is HTML-escaped (XSS-safe).

## [0.9.5] — 2026-08-26

### Added

- **Risks → "Exposure" tab — online leak research + git/log scanning.** A new tab that
  answers "is this secret leaked / reused anywhere" **without ever sending the secret
  value online**:
  - **Online leak check (`pwned_count`, `exposure_scan`, `POST /api/exposure`, CLI
    `expose`).** Checks each high-entropy secret value against HIBP Pwned Passwords using
    **k-anonymity** — only the first 5 hex of the value's SHA-1 leaves the machine; the
    full-hash comparison happens locally. **The value and its full hash never leave the
    box** (verified by test). Scope it to one secret, a project/repo/environment, or all.
    Results show breach count, severity, **CWE** references (798/259/321/…), and a
    keyhacks-style validate hint per token type. Click a row to open its editor.
  - **Email breach check (`hibp_breaches`, `POST /api/breach`).** HIBP account breach
    lookup for a user-supplied email (needs the user's own HIBP API key — set in Settings
    → HIBP API key, stored in the 0600 config, never returned; only the email is sent).
    Without a key it links to the manual HIBP page.
  - **Git / log / .gitignore scan (`git_scan`, `log_scan`, `gitignore_gaps`,
    `POST /api/gitscan`, CLI `gitscan`).** Finds secrets **committed in git history**
    (pickaxe `git log -S` on vault values — precise, local), present in **tracked files**
    (`git grep` token patterns), or in **log files**, plus secret-bearing files **missing
    from .gitignore/.claudeignore**. All read-only.
  - **History cleanup guide (`git_remediation`, `POST /api/gitremedy`).** A remediation
    document tailored to the repo/files/secrets (rotate-first, `git rm --cached`,
    `git filter-repo`/BFG, force-push coordination, pre-commit scanners). **concealer
    never runs history-rewriting commands** — it only generates the steps for you to run.
- **Scan folder button** now keeps its 🔎 icon (was overwritten by the i18n label).

### Security

- The online leak check is **opt-in** (only runs when you click Scan / run `expose`) and
  transmits only a SHA-1 prefix — a deliberate k-anonymity design so a full secret value
  is never exposed to a third party. CWE-798 (hard-coded credentials) and related CWEs are
  surfaced as reference links on findings.

## [0.9.4] — 2026-08-26

### Added

- **Environment / global variable scan.** `env_scan()` inspects the local machine's live
  environment (`os.environ`) plus shell profile files (`~/.bashrc`, `~/.zshrc`, `~/.zshenv`,
  `~/.profile`, `~/.config/fish/config.fish`, `/etc/environment`, …) for secret-looking
  `KEY=VALUE` / `set -x` assignments, reusing the same detection heuristics as the folder
  scan. Values never leave the server (masked). Wired into Scan folder (new **"also scan
  environment/global variables"** checkbox — path is now optional when history/env is
  selected) and the CLI (`scan --envvars`). macOS + Linux; Windows system/user env
  (registry) is deferred. Our own `SOPS_AGE_KEY*` / `CONCEALER_TOKEN` and noisy vars
  (`PATH`, `LS_COLORS`, …) are skipped.
- **Policy page — user-defined reminder rules + notifications.** A new **Policy** tab where
  you add/edit/delete rules (`GET/POST /api/policies`, `DELETE /api/policies/<id>`;
  `policy_eval()`), toggle each on/off and its notification bell, and see the secrets that
  **violate** each rule — click a row to open that secret's editor, or **bulk-edit** all
  violators at once (add tags / set rotation interval / set collection). Rule kinds:
  `rotation` (max interval / overdue / missing policy), `expiry` (expired / expiring within
  N days / missing expiry field), `reuse` (shared value), `naming` (name regex), `tagging`
  (required tags). Each policy carries an **audience** (`user`/`agent`/`cli`/`web`/`tui`/
  `mcp`/`all`) so different rules can target different consumers. Notify-enabled violations
  surface as a badge on the Policy tab and (with permission) a browser notification on
  unlock. CLI: `policy list` and `policy check` (exits non-zero if any violation —
  cron-friendly). The **MCP access limits (anti-bulk-exfiltration)** editor moved from
  Settings to the Policy page (same `CFG["limits"]` backing + `rate_gate`; unchanged
  semantics) as the built-in agent-access policy.

### Fixed

- **Web UI: browser Back/Forward no longer exits the app.** The SPA now keeps its active
  tab in history (`?v=<tab>` via `pushState`); Back/Forward moves between the last visited
  tabs instead of leaving the page, and Back on an open dialog just closes it. Restoring a
  view **never auto-reveals a secret** — values are only fetched on an explicit reveal, the
  detail modal is destroyed on Back, and Forward never re-opens it.

## [0.9.3] — 2026-08-26

### Added

- **Risks page — "Overview" tab.** A per-secret risk dashboard fed by a new read-only
  `GET /api/health` endpoint (`health_scan()`). Groups secrets into: ❌ expired,
  ⏰ expiring soon (≤30 days), 🔄 rotation overdue, ⚠️ high-risk reuse, and 🔥 most-used.
  A filter box narrows by project / repo / name / tag. **Clicking any row opens that
  secret's edit form directly.** Expiry is read from an `expires`-like field
  (`expires`/`expiry`/`expires_at`/`expiration`/`valid_until`/`not_after`), parsed as
  ISO date/datetime or unix epoch; usage counts + last-use come from the audit log
  (`access_stats()`), reuse severity from `leak_scan()`. Web-only (human owner); no
  secret values leave the server. The existing **Shell history** scan remains its own
  tab on the same page.

## [0.9.2] — 2026-08-26

### Security

- **`run_with_secrets` (MCP inject) is now rate-gated.** Injection passes `rate_gate`
  in a new all-or-nothing `atomic` mode: the distinct secret names a scope would inject
  count against the agent's rolling `window_quota` (already-disclosed names re-inject
  free; `window_quota=0` = full block). Exceeding the quota **refuses the whole call**
  (no partial env) and audits `inject_denied`. Closes the gap where one scope-wide inject
  bypassed the anti-bulk-exfiltration quota that already covered `list`/`search`.
- **Inject audit now records the executed command.** The `inject` audit `detail` appends
  the `run_with_secrets`/`run` shell command (run through `redact()` so no secret value
  leaks), so the log shows *what ran*, not just which secret names were injected.

### Fixed

- **Audit Logs table:** sticky column headers now stay pinned on scroll (previously only
  the Secrets table had sticky headers). Column widths no longer break when a KEY cell is
  very long — the audit grid uses `table-layout:fixed` with sensible default widths and
  persists manual column resizes.

## [0.9.1] — 2026-08-26

### Changed

- **Dark-theme accent recolored amber → redaction red (`#ff4d4d`).** The old amber-on-black
  wordmark (black `conceal` + amber-boxed `er`) read too close to an unrelated adult-site logo.
  The dark palette now uses a "classified redaction" red across the web UI, TUI (ANSI `203`),
  and the GitHub Pages docs. **Light theme and the matrix theme are unchanged.** Regenerated the
  logo (`logo-512/1024.png`, `logo.svg`), the og-image/hero (`hero.png`), the favicon, and the
  README/docs badges to match.

## [0.9.0] — 2026-08-20

### Added

- **Collections.** An optional free‑form `collection` field on every record — a user‑defined
  grouping axis independent of scope (`tenant/project/env/repo`) and tags. Nesting is a plain path
  string (`backend/payments`); no separate folder model. Filtering matches a collection and its
  sub‑paths. Available everywhere: CLI (`list --collection`, `mv`/`cp --to-collection`, `set --collection`, `dims`), TUI (Collection facet + `M` move / `C` copy keys + editable in the edit
  form), web (filter facet, Collection column, an in‑app collection **picker** — a `<select>` of
  existing collections with a `＋` button to type a new one — in both the editor and the per‑row
  **Move** dialog, plus a per‑row **Duplicate** action), and MCP (`list_secrets`/`set_secret` accept
  `collection`). See `docs/feature-plan.md` for the scope‑vs‑collection‑vs‑tag distinction.
- **Rotation policy.** An optional per‑record `rotation` policy (`every_days` + `mode: generate|manual`). `concealer rotate --due [--dry]` rotates every overdue record whose mode is
  `generate` and has a `value` field, and only *flags* `manual`/multi‑field records so it never
  breaks a provider‑bound credential. Overdue records are badged in `list` and the web grid. Set a
  policy with `set --rotate-days N [--rotate-mode manual]` or the web editor. **This rotates the
  value in the vault only** — rotate it at the provider yourself (or consume the generated value via
  `run_with_secrets`); it is not a provider integration. Run `rotate --due` from cron for
  "automatic" rotation.
- **Off‑machine audit anchor.** `concealer audit anchor [--file F] [--syslog] [--webhook U]` pushes
  the current audit head (`{ts, seq, hash}` — no secret material) to an append‑only, off‑machine
  sink. `audit verify` now compares the local chain against the last external anchor and reports
  `reason: "external_anchor"` if they diverge — catching a full chain re‑forge that the on‑disk
  `audit.key` otherwise permits. Configure once (persisted) and call from cron. New `COMPLIANCE.md`
  maps concealer to the SOC 2 Trust Services Criteria and is explicit that certification is
  organizational, not a tool feature.
- **Guided `init`.** `init` now shows the concealer ASCII banner (accent‑colored on a TTY) and lays
  its output out as numbered onboarding steps (set master password → save recovery codes → next
  steps: token, web, first secret, agent registration, backup).

### Changed

- **CLI/MCP output is now English-only.** All user-facing messages — CLI prompts, errors, `init`
  onboarding, `unlock`/`agent`/`harden`/`recover` output, rate-limit notices, MCP tool descriptions
  and responses, and web API error strings — were translated from Turkish to English. Turkish source
  comments are unchanged. The **TUI and web UI stay bilingual** (TR/EN) — their error/info messages
  follow the active language via `L()` / the `I18N` dict; the import "corrupt file" error is now a
  localized code (`imp_corrupt`) instead of raw text.

## [0.8.1] — 2026-08-19

### Fixed

- **Audit Logs: long values no longer break the table.** A single very long
  cell value (e.g. an `inject` record whose `key` is the comma-joined list of
  every injected secret name) forced the table wider than the viewport, which
  scrolled the whole page — including the fixed header. Cells now wrap
  (`overflow-wrap:anywhere`) and the **Key**/**Detail** columns clamp to 255
  chars with a `… ▾` expand toggle.

### Added

- **Audit Logs: Detail filter.** New multiselect filter on the Detail column
  (alongside Source/Action/Actor/Key).
- The **Key** filter dropdown now lists individual secret names (comma-joined
  `inject` keys are split), and filtering matches rows by membership.

### Changed

- **Audit Logs: date filtering consolidated.** The separate quick-period row
  and the two From/To inputs are merged into a single **Date range** dropdown
  placed first in the filter panel (presets + custom From/To in one popup),
  freeing horizontal room for the Key/Detail filters.

## [0.8.0] — 2026-08-18

### Added

- **Encrypted vault backups (`.cer`).** Settings → **Backup** can now write the
  whole vault to an opaque `.cer` file — the entire secret DB `age`-encrypted with
  a **dedicated backup password that must differ from the master password** (min 8
  chars, enforced). The file is binary `age` ciphertext: opening it reveals nothing.
  Restore through the existing **Import** (it accepts `.age` and `.cer`), or from the
  CLI. Two modes:
  - **Backup now** — enter a backup password (twice) and download a `.cer`.
  - **Automatic backups** — enable + set an interval, destination folder, and how
    many files to keep. The backup password is wrapped to the vault's `age` public
    key (`keys/backup.json`, git-ignored) so the **plaintext backup password is
    never stored**; only the vault's `age` private key (in memory while unlocked)
    can unwrap it. A due backup is written on unlock once the interval has elapsed,
    and old files are rotated to the `keep` count.
  - New `concealer backup [--dir D]` CLI writes a `.cer` using the configured
    backup password + folder — schedule it with `cron`/`launchd` for unattended,
    always-on periodic backups. `keys/backup.json` is added to the vault
    `.gitignore` (init + `harden`).

### Security

- **The MCP anti-bulk-exfiltration control point now also covers the CLI.** AI
  agents can drive the `concealer` CLI directly, so `list`, `search`, and `get`
  now pass through the same `rate_gate` as MCP — `per_call` + rolling
  `window_quota` on distinct secret names, keyed by the token label (`cli` for a
  human/CLI token, or the agent label). A looped `concealer get` across names is
  blocked once the window quota is spent (`get_denied` audit). The limit note
  goes to **stderr** so it can't corrupt piped stdout. **Web and TUI are left
  unrestricted** on purpose — that's the human owner, unlocked by master password.
- **Settings → MCP access limits now shows a hardening warning.** `GET /api/settings` returns `hardened` (true when no plaintext `keys/age-key.txt` is
  on disk). If the vault is **not** hardened, the panel warns that MCP/CLI can
  read secrets *without a token or registration* (the legacy plaintext-key
  fallback bypasses tokens entirely) and shows the fix: `concealer harden` →
  `concealer agent register <name>` → set `CONCEALER_TOKEN` in the agent's MCP env
  → restart. Fixes the confusing "No registered agents" state on a non-hardened
  vault, where agents were reading secrets through the key file rather than a
  registered token. The "no agents" hint also stopped swallowing `<name>` as HTML.

## [0.7.0] — 2026-08-18

### Security

- **MCP anti-bulk-exfiltration control point.** An AI agent (or a stolen token)
  can no longer dump the whole vault through MCP `list_secrets`/`search_secrets`.
  Two limits now apply per agent:
  - **`per_call`** — a single response returns at most N rows (default 10), so
    "list everything" can never return ~150 secrets at once.
  - **`window_quota`** — an agent may reveal at most N *distinct* secret names
    within a rolling `window_sec` (default 25 / 3600 s), across **both** list and
    search combined. Repeated/rapid queries can't reassemble the full list — once
    the quota is spent the agent is told to narrow (`project`/`tag`/`type`) or
    wait. Already-seen names re-list for free (idempotent) so honest re-queries
    don't burn quota; `window_quota: 0` fully blocks an agent.
    State is per-agent in `keys/ratestate.json` (git-ignored; holds only names +
    timestamps, never values) so it survives an MCP process restart.
- **Registration is now mandatory for MCP secret access.** Every MCP tool call
  requires a **registered agent token** (`concealer agent register <name>` →
  `source=agent`). A raw CLI/human token, or no token, is refused (fail-closed) —
  so no unregistered agent (codex, deepseek, opencode, ChatGPT, …) can reach
  secrets. The resolved agent label is now recorded as the `actor` on every
  MCP `list`/`search`/`inject` audit line.

### Added

- **Per-agent limits managed in the web Settings page.** A new "MCP access limits"
  panel edits the default limits and per-agent overrides (each registered agent is
  listed); saving requires the master password. `GET/POST /api/settings` carry
  `limits` + the registered `agents` list.

## [0.6.10] — 2026-08-18

### Security

- **Custom field *names* that look like secret values are now blocked and hidden.**
  A leaked credential/token/URL accidentally entered as a *field name* (e.g. an
  Atlassian `ATATT…` token, a base64 blob, or a `https://…` URL) no longer:
  (a) can be **stored** — CLI `set`, web create/update, MCP `set_secret`, and the
  TUI add flow reject such names (error/warning shows only a **masked** form), and
  (b) can be **displayed** — `entry_public()` drops them, so they never reach the
  web UI (Columns picker, tables) or MCP output. Rule (`_bad_field_name`): a field
  name must be a short identifier (≤40 chars, `[A-Za-z0-9 _.-]` only); names
  matching a token pattern or containing a separator-free 20+ char mixed
  alphanumeric run are treated as leaked values. Legit names like
  `CLOUDFLARE_R2_ACCESS_KEY_ID`, `client_secret`, `api-version` still pass.
  Already-stored bad names (from older versions) are hidden on read and cleaned
  out the next time the record is saved.

## [0.6.9] — 2026-08-18

### Fixed

- **Shell-history inline `KEY=VALUE` false positives.** The command-line inline
  rule is far noisier than the `.env`-file rule it borrowed (`--file=path`,
  `--tag-value=…`, `--parent=//…`). It now requires **both** a strongly
  secret-looking key name (`secret|token|passw|credential|api_key|access_key| private_key|bearer|pat` — no longer the broad `value|key|id`) **and** a
  high-entropy value. File paths, URLs, and tag values no longer show as leaks;
  real assignments like `AWS_BEARER_TOKEN_BEDROCK=…` / `PASSWORD=…` still do.

## [0.6.8] — 2026-08-18

### Changed

- **Risks tab split into sub-tabs.** "Reused values" and "Shell history" are now
  two sub-tabs inside Risks (the history section was easy to miss at the bottom
  of the page). The history table now uses the same responsive `.cards` grid.

### Fixed

- **Shell-history scan false positives.** Vault-value matching now only fires on
  **high-entropy** stored values (`len ≥ 12`, mixed alnum) and only on a full
  token boundary — so a short label stored in a secret field (a project code,
  tenant, hostname fragment) no longer matches as a substring across every
  `cd`/`docker`/`git` command. Short/dictionary-like values are ignored.
- **zsh timestamp noise.** The displayed command strips zsh's `EXTENDED_HISTORY`
  metadata prefix (`: <ts>:<dur>;`) so the row shows the actual command, not the
  `: 1772292826:0;` bookkeeping.

## [0.6.7] — 2026-08-18

### Changed

- **Risks (leaks) table now matches the Secrets/Audit grid.** Converted the leak-group table to the same model-driven grid: sortable columns, drag-to-resize handles, per-column show/hide + reorder, and the `⚙` column menu now sits on the last header cell (was a `⋮` button floating in the toolbar above the table). Added responsive `.cards` layout parity.
- Secrets header columns are now resizable (drag handle), matching Audit/Risks.
- Audit header cells now show the pointer cursor on hover (added the `sortable` class), matching Secrets.
- Removed the now-unused generic DOM-grid subsystem (`regrid`/`gridApply`/`gridColsMenu`) — all three tables use the model-driven pattern.

## [0.6.6] — 2026-08-18

### Changed

- **Login CLI hint fits one line.** The command teaser dropped the repeated
  `$ cer` prefixes (which wrapped to two lines) for a single, readable
  `$ cer web · tui · mcp` — `cer` accented, modes in text colour, `·` separators
  muted; pinned to one line (`white-space:nowrap`).

## [0.6.5] — 2026-08-18

### Added

- **Shell history leak scan + purge.** New `concealer history [--purge]` command
  and a **Shell history leaks** section in the Risks tab. Scans `~/.zsh_history`,
  `~/.bash_history` (and `.histfile`/`.sh_history`/`.ksh_history`) for secret
  values typed straight into the shell — matched three ways: **vault value**
  (a stored secret's value appears verbatim in a command = confirmed leak),
  **token patterns** (AWS/OpenAI/GitHub/Slack/etc. via the scan-folder regexes),
  and **inline `KEY=VALUE`** env assignments that look secret. Values never leak:
  the command line is returned masked. Purge (CLI `--purge`, or per-row select in
  the web UI) removes the flagged lines after a `*.concealer.bak` backup, and
  re-checks each line still contains a secret before deleting (won't nuke the
  wrong line if history shifted). Audited as `history_scan` / `history_purge`.
  API: `GET /api/history`, `POST /api/history/purge`.

## [0.6.4] — 2026-08-18

### Changed

- **TUI shortcuts follow the function's first letter.** Copy is now **`c`**
  (was `p`) and search is **`s`** (the old `/` still works — `s` is friendlier on
  a Turkish keyboard). Help bar and help window updated.

### Added

- **TUI language toggle (TR / EN).** Press **`L`** to switch the whole TUI
  between Turkish and English; the choice persists in `keys/config.json`
  (`lang`). Default is taken from the OS locale (`LANG=tr*` → Turkish, else
  English). All chrome, prompts, messages, and the help window are translated via
  a curses-specific `_TUI_TR` table + `L()` helper.

## [0.6.3] — 2026-08-18

### Security

- **TUI wipes the terminal scrollback on exit.** The TUI already runs in the
  alternate screen buffer, but terminals like iTerm2 (with *"Save lines to
  scrollback in alternate screen mode"* enabled) copy the alt-screen frames into
  the real scrollback — so after quitting `cer` you could scroll up and still see
  the whole screen, including (masked) secret values. `cer` now clears the screen
  **and** the scrollback (`ESC[2J ESC[3J`) on teardown, so nothing survives
  regardless of terminal settings. Fires on both quit and crash.

## [0.6.2] — 2026-08-18

### Changed

- **Login redaction is now a continuous streaming animation.** Each dummy secret
  runs a full lifecycle on its own slow (8–15 s) loop — rises in, shows plaintext,
  gets redacted (amber bar + strike-through), fades out, then **reappears at a new
  random spot** — so the effect keeps flowing without a page refresh. Fragments
  start mid-cycle (negative delays) so the stream is alive on load; repositioning
  happens on the invisible frame boundary (`animationiteration`), so there are no
  visible jumps. GPU-only (`transform`/`opacity`). Under `prefers-reduced-motion`
  it **degrades to a calm opacity-only cross-fade** (no rise/scale motion) instead
  of freezing — so the show/hide stream still plays for users who have Reduce
  Motion on (which previously left the background static).

## [0.6.1] — 2026-08-18

Complete the Turkish translation of the web UI.

### Fixed

- **Missing Turkish strings.** Tab labels (Sırlar / Denetim Kayıtları / Riskler),
  the scope-dimension filter & form labels (Tenant/Proje/Ortam/Repo), column
  headers (Ad/Tip/Anahtar), the auto-lock countdown (oto-kilit), and the
  export/import buttons now render in Turkish. Balanced `tr`/`en` key sets.
- **Operation/action names** (create/update/delete/export/import/settings/…)
  now show translated labels in the Settings confirm-ops list, the Audit Logs
  Action column + detail, the Stats "by action" chart, and the action filter —
  via a display-only `actLabel()` map (raw values kept for data/filtering).

## [0.6.0] — 2026-08-18

Audit grid parity, a Stats dashboard, themes, and a redaction login animation.

### Added

- **Stats dashboard** (new tab). Interactive, dependency-free charts (hand-rolled
  HTML bars + inline SVG trend line) over secrets and the audit log: activity
  trend, and top type / platform-tag / interface(source) / action / actor /
  most-accessed-secret / project / tenant / environment / repo. KPI cards, a
  period quick-select and source/actor/type/project multi-select filter panel.
  All bars carry value labels; every series has a hover tooltip.
- **Audit Logs grid parity with Secrets.** Client-side quick search, multi-select
  filters (source / action / actor / key) with a show/hide filter panel, per-column
  click-to-sort, drag-to-resize, reorder + hide (⚙), and client pagination with a
  page-size selector. Column order/visibility persist in `localStorage`.
- **Fast period selection** (30 min / 1 h / 6 h / 1 day / 1 week / 30 days / All)
  on both Audit and Stats, alongside the existing from/to datetime range.
- **Themes.** Besides the default Covert (Dark), a **White** and a **Matrix**
  (phosphor-green mono) theme, switchable from the header and persisted.
- **Login redaction animation.** Dummy secrets/API keys/tokens (all `…DUMMY…`)
  scroll in the background and get "concealed" — an amber redaction bar wipes over
  each value with a strike-through, on a loop. Respects `prefers-reduced-motion`.
- **Per-field secrecy overrides (`field_meta`).** Every field can be marked
  secret/plain with a mask style (partial `sk-D…xy` or full `••••••••`),
  independent of the type template — set in the TUI add/edit flow. Resolved by
  `rec_field_secret()`/`rec_mask()` (per-field override → type template → name
  heuristic → **value heuristic**) and honoured consistently across the web
  (`entry_public()`), the TUI, MCP `run_with_secrets` **redaction**, and
  reuse/leak detection — so a field marked secret can't leak through any path.
- **Connection strings masked by default.** `database.jdbc_url` is now a secret
  field, and any value with embedded credentials `[user]:pass@` (jdbc/dsn/conn
  strings, incl. password-only `redis://:pw@host`) is masked even in a "plain"
  field — and redacted from MCP child-process output — so credentials in URLs
  never show on sight. `host:port/path` (no credentials) stays visible.

### Changed

- **TUI Details panel is now interactive.** Focus it (`3`/Tab) and move a cursor
  over each key/value with `↑↓`/`j`/`k`; `Enter` or `m` reveals **just the
  selected field** (per-field, not all-at-once); `p` copies the selected field.
  `m` from the Secrets panel still reveals/hides the whole record. Long records
  auto-scroll to keep the cursor visible.
- **Every TUI secret access is audited** (`source=tui`): revealing a masked field
  (or reveal-all) records a `get` with the field name, alongside the existing
  copy/create/update/delete/rotate events.
- **TUI modals are opaque.** The `?` keymap and all prompts/pickers paint a solid
  background instead of showing the vault behind them.

### Fixed

- **TUI now renders in the VS Code integrated terminal** (borders/panels were
  invisible there). VS Code's terminal (xterm.js) drops the Unicode box-drawing
  glyphs (`┌ │ ─`) this UI draws with. The TUI now detects VS Code
  (`TERM_PROGRAM=vscode`) and renders an all-ASCII glyph set (`+ - |`, `>`, `*`),
  with a single transliteration choke-point in `put()` so no stray Unicode leaks
  through; `CONCEALER_TUI_ASCII=1|0` forces the mode either way. Other terminals
  (iTerm2, etc.) keep the Unicode box-drawing. Also: force a UTF-8 locale before
  curses starts (belt-and-suspenders for text encoding), `KEY_RESIZE` handling
  (refresh geometry + full repaint), and `put()` swallows encoding errors.

## [0.5.1] — 2026-08-18

Secrets grid: custom-field columns, reorder, native folder picker.

### Added

- **Custom fields as table columns.** The column picker now lists every field
  found across secrets (e.g. `web_url`, `host`, `username`) — toggle any on as
  its own column. Plain fields show their value; secret fields stay masked.
- **Column reordering** (▲▼ in the column picker) and per-column click-to-sort;
  order/visibility persist in `localStorage`. Secrets grid is now model-driven.
- **Native OS folder picker** in Scan folder (`/api/pickdir` → Finder /
  Explorer / zenity / kdialog), falling back to the in-app browser only when no
  native tool exists.
- README: type-aware entry screenshots per secret type + Audit/Risks/Scan
  screens; secret-types table refreshed.

### Changed

- Scan folder: **Import selected** stays disabled until a scan finds candidates;
  **Scan** is now the amber (primary) button, Import is a distinct green.
- Header logo enlarged, vertically centered with the wordmark, brighter glow.
- Tags filter matching is **OR** (any selected tag matches) — a record with any
  of the chosen tags shows.

## [0.5.0] — 2026-08-18

Terminal UI + English help.

### Added

- **`concealer tui`** — a full-screen curses vault browser (btop / Keeper-
  Supershell style) mirroring the web app, in the Covert amber palette. Three
  focusable panels — **Filters** (facets with live counts, multi-select),
  **Secrets** (list) and **Details** — plus a top status bar, a live search
  line and a help bar. Keyboard-driven: `Tab`/`1`/`2`/`3`/`h`/`l` switch panels;
  `j`/`k`/arrows + `g`/`G` + PgUp/Dn + Ctrl-D/U navigate; `/` live search;
  `Space` toggle a facet, `x` clear filters; `m` reveal/hide; `a`/`e`/`d`/`r`
  add/edit/delete/rotate; `p`/`u`/`w` copy value/username/url (clipboard
  auto-clears after 45 s); `?` keymap, `Ctrl-L` redraw, `q` quit. **Secrets are
  masked by default** and revealed only on `m`. ASCII logo splash on launch;
  unlocks once on the TTY (master pw / `CONCEALER_TOKEN`) before curses starts;
  every mutation/copy is audited with `source=tui`. Stdlib `curses` only
  (Unix/macOS).

### Changed

- **`help` / `--help` is now fully English** and column-aligned (built via a row
  formatter so synopsis/description columns stay flush). Added the `tui` entry.

## [0.4.1] — 2026-08-18

Secrets-page follow-ups: privacy, tag filtering, and a real folder picker.

### Removed

- **PII-bearing secret types** (`credit_card`, `bank_account`, `passport`,
  `id_card`) — these must never live in this vault. Remaining everyday types:
  `pin`, `wifi`, `membership`, `secure_note`.

### Added

- **Tags** multi-select in the filter panel (`filt()` tag matching accepts
  comma-joined values, any-match).
- **Folder picker** in Scan folder: a server-side directory browser
  (`/api/browse`) to navigate and pick a path, alongside typing it directly.
- **Scanning progress bar** (indeterminate) while a scan runs.
- Imported secrets are tagged by origin: `scan-folder` vs `scan-history`; the
  scan candidate list shows a 📁/📜 badge per source.
- **Glow/halo** around the header logo (matches the feature-graphic).

## [0.4.0] — 2026-08-18

Web UI overhaul: responsive/mobile layout and per-secret deploy.

### Added

- **11 new secret types** beyond api_key/database/website/custom — developer:
  `access_token`, `oauth`, `jwt`, `ssh_key`, `certificate`, `server`, `login`;
  everyday: `pin` (phone/door/card), `wifi`, `credit_card`, `bank_account`,
  `passport`, `id_card`, `membership`, `secure_note` — each with typed,
  correctly-masked fields.
- **Per-secret Deploy.** Deploy moved from a global toolbar button to a row
  action; it always renders the CLI command/manifest for that one secret to the
  chosen target (`export`/`dotenv`/`docker`/`json`/`k8s`/`aws-secrets`/`aws-ssm`/`github`).
  New `/api/deploy` `id` field + `deploy_render_one()`.
- **Searchable, multi-select filter dropdowns** for type/tenant/project/
  environment/repo, each with its own label and an **All** row to clear the
  selection; collapsible under a Filters toggle (auto-collapsed on mobile).
  `matches()`/`filt()` accept comma-joined multi values.
- **Client-side pagination** (single bottom pager) with a **rows-per-page**
  selector (10/25/50/100, remembered).

### Changed

- Secrets row actions reduced to **View + a kebab menu** (Edit / Deploy /
  Delete). Column-picker moved to a gear in the Actions header.
- **Sticky** search/filter bar and table header (removed the `overflow`
  scroll-container that broke `position:sticky`); zebra-striped rows; distinct
  header background; table uses full browser width and reflows to cards on
  phones/tablets with a hamburger menu.
- Action buttons (New Secret / Scan folder / Generate) moved left, each with
  its own colour; Generate moved out of the header.
- Tab labels pluralised (Audit Logs, Risks); Settings icon removed; header logo
  given a chip so it reads on the dark bar; auto-lock countdown sits next to
  Lock with the language switch at the far right, turns red in the last 10s,
  and stays visible on mobile.

### Fixed

- Auto-lock now closes any open modal (Edit/Deploy) when it locks, so the
  login screen is no longer hidden behind a stale popup.

## [0.3.0] — 2026-08-18

Distribution release: installable via Homebrew, with a detailed CLI help.

### Added

- **Homebrew packaging.** `Formula/concealer.rb` + `PACKAGING.md`. Users install
  with `brew install fxerkan/tap/concealer`, which pulls in `sops`, `age`, and
  `expect` automatically — no manual dependency setup.
- **Detailed `--help`.** `concealer help` (also `-h`, `--help`, and no-arg) now
  prints a full command reference, scope/type notes, worked examples, and the
  environment variables.
- **Dependency preflight.** Vault commands fail fast with a clear message and an
  install hint when `sops`/`age`/`expect` are missing, instead of a cryptic error.

### Changed

- **Default vault home.** When run from a package install (no vault next to the
  script), `CONCEALER_HOME` now defaults to `~/.concealer` so the vault lives in a
  writable per-user dir. Repo checkouts with an existing vault keep using the
  script directory unchanged.

## [0.2.0][0.2.0] — 2026-08-18

Security hardening release: tamper-evident audit, encrypted key-at-rest,
unlock tokens for agents, and master-password recovery.

### Added

- **Recovery codes.** `init` now generates 8 one-time recovery codes (shown
  **once**, only their scrypt hash + a code-wrapped copy of the age key are
  stored — never the plaintext code).
  - `concealer recover` — recover the vault with any code if the master
    password is forgotten, then set a new one.
  - `concealer recovery` — regenerate the code set (requires the master
    password).
- **`passwd` two-factor.** Changing the master password now requires **both**
  the current password **and** a valid recovery code (consumed on use), so a
  stolen master password alone can't rotate the key and take over.
- **Key-at-rest.** The age private key is no longer stored in plaintext on new
  vaults. `init` removes `keys/age-key.txt` after writing the master-password-
  encrypted backup; the key is handed to `sops` in memory via `SOPS_AGE_KEY`.
  A copied vault directory is useless without the master password or a token.
- **Unlock tokens / agent registration.** `keys/agents.json` stores, per token,
  a scrypt hash + a token-wrapped copy of the key. The token value lives only in
  the client environment (`CONCEALER_TOKEN`), never on disk.
  - `concealer unlock` — mint a TTL-bound token for humans (prints
    `export CONCEALER_TOKEN=…`; use `eval "$(concealer unlock)"`).
  - `concealer agent register <name>` — mint a long-lived, revocable token for
    an AI agent / MCP server so it never prompts for a password.
  - `concealer agent list` / `concealer agent revoke <name|all>`.
  - `concealer harden` — migrate an existing plaintext-key vault to key-at-rest.
- **Audit tail-truncation detection.** Each audit line now carries a monotonic
  `seq`, and a `keys/audit.head` anchor records the last line; `audit verify`
  fails if the tail was silently deleted (previously undetectable).
- `concealer version` / `--version`.

### Changed

- `_age_pw` now matches the `passphrase` substring instead of `passphrase:`.
  age's encryption prompt ends in `…one): `, so the old pattern never matched
  and every age call hung for 30 s.
- Web unlock decrypts the backup into memory per session (`_SESS_KEY`) instead
  of relying on a plaintext key file; idle auto-lock clears the in-memory key.
- MCP server unlocks once per process via `CONCEALER_TOKEN`; without a valid
  token on a hardened vault it fails closed (no secret leaks).
- `.gitignore` written by `init` now also covers `keys/audit.head`,
  `keys/recovery.json`, and `keys/agents.json`.

### Security

- Audit chain is now resistant to insertion, reordering, and tail-truncation.
  Known ceiling: `keys/audit.key` is on disk, so a full filesystem-root attacker
  can still re-forge the chain — documented in `audit_verify`. True immutability
  needs an off-machine key/anchor.
- Recovery codes and the master password are shown once and never persisted in
  plaintext.

### Backward compatibility

- Existing vaults with a plaintext `age-key.txt` keep working with no token
  (legacy path); run `concealer harden` to opt into key-at-rest.

## [0.1.0][0.1.0]

Initial baseline: single-file local secret manager over SOPS + age.

### Added

- Typed secrets (`api_key` / `database` / `website` / `custom`) with
  `tenant / project / environment / repo` scoping, tags, url, notes, full CRUD.
- CLI, localhost web UI (bilingual TR/EN), and MCP stdio server
  (`list_secrets`, `search_secrets`, `run_with_secrets` — values never exposed).
- HMAC-SHA256-chained audit log; scrypt master-password verifier; passphrase-
  wrapped portable key backup; idle auto-lock; leak scan; folder import; deploy
  renderers.
