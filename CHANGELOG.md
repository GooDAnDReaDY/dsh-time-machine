## 0.1.39 (2026-12-27)

### Compatibility
- DSH `0.4.0-rc.1`: `engines.dsh` and DSH `@deepseek-ai/dsh-*` peer ranges extended with `>=0.4.0-rc.1 <0.5.0-0` while preserving 0.2/0.3 support (#116).
- Verified DSH 0.4 runtime/UI contracts and added semver regression coverage.

## 0.1.38 (2026-12-24)

### Added
- Vendored internal dsh-plugin-kit 0.2.0 into lib/kit/ (no runtime package dependency).
- Standard files and scripts/dsh-plugin-check.mjs; npm run check:self.

## 0.1.37 (2026-12-19)

- DSH 0.3 Desktop (#111): one-click updater honors the admitted owner Peer from the DSH 0.3 WebServer for shell-forwarded requests without Origin/Referer/Sec-Fetch-Site; legacy loopback/LAN/token checks remain.
- Tests: added Desktop peer cases.

## 0.1.36 (2026-12-14)

- Fix (compat): peer-диапазоны `dsh-host-webserver`, `dsh-settings`, `dsh-tools` получили явный arm `>=0.3.0-alpha.1 <0.4.0-0`; `engines.dsh` уже покрывал 0.3.
- Test: `test/core-range.test.mjs` требует 0.3-arm в engine и каждом DSH-пире.

# Changelog
## 0.1.35 (2026-12-12)

- Fix:  теперь покрывает предрелизы 0.3 явно (`>=0.2.1-rc.2 <0.4.0-0 || >=0.3.0-alpha.1 <0.4.0-0`). Прежний диапазон не включал `0.3.0-rc.1` по правилам semver для prerelease, из-за чего загрузчик dsh 0.3.0-rc.1 отсекал бандл.

## 0.1.34 (2026-12-12)

- Fix:  теперь покрывает предрелизы 0.3 явно (`>=0.2.1-rc.2 <0.4.0-0 || >=0.3.0-alpha.1 <0.4.0-0`). Прежний диапазон не включал `0.3.0-rc.1` по правилам semver для prerelease, из-за чего загрузчик dsh 0.3.0-rc.1 отсекал бандл.

## 0.1.33

### Fixed
- Selective file rollback no longer reports success when the index reset fails: `git reset HEAD --` and `git rm --cached` failures now surface as `Selective rollback failed` instead of being swallowed (#106).
- A failing `git ls-tree` no longer counts as "file absent in snapshot"; a repository error cannot delete the working file any more (#106).
- Queue, temp-index and orphan-index cleanup failures are logged at debug instead of disappearing; the fire-and-forget `loadFromRefs`/`cleanupOrphanedIndices`/`pruneSnapshots` calls use a logging `bestEffort` helper (#106).

### Tests
- Added `test/rollback-errors-106.test.mjs`: partial rollback surfaces, `ls-tree` failure keeps the file, queue survives a rejected operation.

## 0.1.32

### Quality & Tooling
- **Release artifact hygiene and pack size check** (#101): Added `scripts/pack-check.mjs` enforcing clean working trees free of release tarballs and verifying that no single file exceeds the 256 KiB DSH Store budget. Removed stray tarballs from checkout.
- **Repository governance & deployment entry points** (#102): Added standard project navigation files `AGENTS.md`, `index.md`, and canonical `deploy.sh` script. Configured `.gitattributes` with `export-ignore`, ensuring internal governance documents remain strictly excluded from npm packages and public GitHub mirrors.
- **Static code analysis** (#103): Integrated ESLint 9 with flat configuration (`eslint.config.js`) enforcing `no-undef: error` across server, client, test, and script sources. Added `npm run lint` to test and deployment preflight gates.
- **Dependency audit resolution** (#104): Resolved moderate and high transitive vulnerabilities (`zod`, `fast-uri`) via package overrides, achieving 0 vulnerabilities on `npm audit --omit=dev`.

## 0.1.31

### Security
- **Canonical DSH session authentication & fail-closed LAN guard** (#99): Integrated `getConnection(ctx)` and delegated request verification to DSH core service `connection.requestRejection(request)` across all 7 HTTP web routes (`/snapshots`, `/diff`, `/create`, `/delete`, `/prune`, `/rollback`, `/rollback-file`) and the plugin updater (`lib/updater.js`). Unauthenticated LAN clients and reverse-proxy requests lacking DSH session authentication are rejected with HTTP 401 Unauthorized / 403 Forbidden fail-closed, preventing unauthorized remote execution of snapshot rollback, deletion, pruning, creation, and inspection.
- **Fail-closed network boundary when auth service is absent** (#99): In environments where the DSH connection service is not registered, all non-loopback requests from LAN or WAN are rejected with HTTP 401 Unauthorized, eliminating the possibility of spoofing `Origin`, `Host`, or `Sec-Fetch-Site` headers to bypass guards.

### Added
- **Authentication & session verification test suite** (#99): Added comprehensive test coverage in `test/http-updater-routes.test.mjs` verifying `getConnection(ctx)` context resolution, `assertTrustedSettingsRequest` auth status matrix (401/403/fail-closed/admitted), mutating route protection against unauthenticated LAN callers, and updater rejection gating. Total test count expanded to 82 passing tests.

## 0.1.30

### Fixed
- **Lossless JSON compliance in non-git workspaces** (#96): Fixed an issue where `time_machine_*` tools (`time_machine_checkpoint_create`, `time_machine_checkpoint_list`, etc.) failed with `value is not lossless JSON` when executed in a workspace without an initialized Git repository. In `ShadowSnapshotEngine` (`lib/snapshot.js`), `cwd` property is now omitted when `hasGit` is false instead of being assigned `undefined`.
- **Eliminated explicit undefined in rollback results** (#96): In `_doRollbackSnapshot`, `preRollbackId` and `preRollbackSnapshot` are now conditionally attached only when a pre-rollback checkpoint actually exists, preventing `undefined` property values from breaking lossless JSON serialization.

### Added
- **Comprehensive lossless JSON regression tests** (#96): Added unit test suite in `test/dsh-time-machine.test.mjs` verifying strict lossless JSON round-tripping for non-git checkpoint creation, list operations, and selective rollbacks, expanding the test suite to 78 passing tests.

## 0.1.29

### Security
- **Strict rollback workspace validation** (#93): `rollbackSnapshot` and `rollbackFile` in `ShadowSnapshotEngine` now strictly validate any caller-supplied `cwd` against the snapshot's recorded workspace (`snap.cwd`). If a foreign or mismatched directory is supplied, the operation immediately aborts with `Target workspace mismatch`, preventing execution of `git read-tree`, `checkout-index`, and `git clean -fd` in arbitrary repositories on disk.
- **Enforce private network subnet check on Origin auth** (#93): `isTrustedSettingsRequest` now explicitly verifies that the remote client connection originates from loopback (`127.0.0.1`, `::1`) or private RFC1918 subnets (`192.168.0.0/16`, `10.0.0.0/8`, `172.16.0.0/12`). Inbound requests from public WAN addresses are rejected with `403 Forbidden` even if `Host` and `Origin` headers match.

### Added
- **Regression test coverage** (#93): Added unit tests for foreign `cwd` rejection in `test/dsh-time-machine.test.mjs` and WAN IP rejection in `test/http-updater-routes.test.mjs`, expanding the test suite to 77 passing tests.

### Changed
- **Pinned npm registry in publishConfig** (#93): Explicitly configured `registry: "https://registry.npmjs.org/"` in `package.json` publishConfig.

## 0.1.28

### Security
- **Sanitize HTTP Host header and reject header spoofing** (#82): `isTrustedSettingsRequest` strictly inspects the verified `Host` header, eliminating trust in spoofable `X-Forwarded-Host`. Requests without origin/referer headers are now strictly restricted to loopback addresses, preventing LAN clients from bypassing CSRF protection.

### Added
- **Automatic pre-rollback snapshot protection** (#81): `rollbackSnapshot` now automatically creates a `pre-rollback` checkpoint before executing destructive `git clean -fd` and index resets. Both modified and untracked files are preserved, returning `preRollbackId` in the response and surfacing recovery notices in the web interface.
- **Comprehensive test suite** (#84): Added `test/http-updater-routes.test.mjs` providing exhaustive coverage for `writeJson`, `readBody`, the complete CSRF vector matrix, updater semver/security validation, and mutating web routes (`405 Method Not Allowed`, `403 Forbidden`, `400 Bad Request`). Total test count expanded to 76 tests.

### Changed
- **Unified plugin logging** (#77): Passed `ctx.logger` into `ShadowSnapshotEngine` and migrated all 18 host-side diagnostic warnings and errors from raw `console.*` to structured plugin logging.
- **Package distribution files** (#83): Added localized `README.zh.md` and `README.ru.md` documentation files to the npm package `files` declaration.
- **Repository cleanup** (#85): Removed extraneous `=` artifact file from the Git repository root.

## 0.1.27

### Fixed
- **Tool calls omitting `cwd` or `sessionId` resolve correctly** (GitHub #7, #86): `time_machine_checkpoint_create`, `time_machine_file_rollback`, and other manual tool operations now resolve session and workspace context via `execution.agent.session`, falling back to the active session workspace (`sessionCwdMap` / `lastActiveCwd`) instead of failing or defaulting to process root.
- **Selective rollback and diff track snapshot workspace**: Each snapshot record now retains its originating repository path (`snap.cwd`), allowing `time_machine_file_rollback`, `rollbackSnapshot`, and `diff` to target the correct workspace even when `cwd` is omitted in the tool call.
- **Explicit warning when checkpoint degrades to memory-only**: `time_machine_checkpoint_create` now includes an explicit `warning` field when a checkpoint cannot produce a Git commit because the workspace is not a Git repository.
- **Boot-time unwrap of volatile settings** (#80): `plainConfig` now unwraps volatile accessor boxes on the initial resolve, ensuring configured `workspacePath` is respected from startup.

## 0.1.26

### Fixed
- **Silent degradation to memory-only snapshots on DSH 0.2.0-rc.2** (GitHub #7, #76): `cwdOf()` now resolves workspaces across kernel variations by checking `ctx.workspaceRegistry` (`.current`, `.active`, `.list`), `session.workspace.path`, and `execution.path`/`execution.workspacePath`.
- **Explicit warning when snapshot target is not a Git repository**: Prevents silent degradation to memory-only snapshots without diagnostic feedback when auto-snapshots run outside a Git workspace.
- **Rollback file index cleanup**: Added explicit Git staging index reset (`git reset HEAD -- <path>`) following file rollbacks so files do not remain staged in the index.

## 0.1.25

### Fixed
- **Crash on startup and first turn on DSH 0.1.7+/0.2.0 due to DataCloneError** (GitHub #6, #73): volatile schema fields in `config` are passed as accessor objects with `get()` functions. Calling `structuredClone(config)` threw `DataCloneError`, preventing `engine.setMax` from applying and terminating the host turn on the first turn. Volatile accessors are now safely unwrapped with `plainConfig` before schema evaluation.

## 0.1.24

### Fixed
- **Peer gate on DSH 0.2.0-rc.1** (#58): the bundle was skipped at profile startup because its `peerDependencies` excluded the running version.
- **Settings card served no form**: `NS` was the package name rather than the profile entry id, `Config` declared no `.volatile()` field, and `getConfig` handed out `Volatile` boxes. Both 0.1.7-rc.2 and 0.2.0 now serve and read the form.
- **A saved setting never took effect**: the host applied changes through `settings.register` and `scope.watch`, neither of which exists in either release. Changes are applied on `loader/volatile-update` now.
- **`settings.plugin.item` registration removed**: retired before DSH 0.1.7-rc.2, so it only registered the card a second time on a seat that no longer exists.

## 0.1.23

### Fixed
- **Peer gate on DSH 0.2.0-rc.1** (#58): DSH skips a profile bundle whose `peerDependencies` exclude the running version, so this plugin was absent from the profile with no error in the UI. Every `@deepseek-ai/dsh-*` peer now names both the 0.1.7-rc.2 and 0.2.0-rc.1 lines, because semver does not admit a prerelease of the next minor into a range that does not name it.

Notable changes to `@goodandready/dsh-time-machine`.

## 0.1.22

### Security
- **Strict path traversal and symlink escape protection in selective rollback**: `rollbackFile`
  now strictly rejects absolute paths, `..` directory traversal attempts, and symlink escapes
  outside the repository workspace before invoking Git checkout or unlinking files (#65).
- **Hardened HTTP trust validation against same-site requests**: `isTrustedSettingsRequest`
  now categorically rejects `sec-fetch-site: same-site` requests, enforces verified `Origin`
  or `Referer` headers matching the server Host for all non-loopback clients, and restricts
  unauthenticated requests strictly to local loopback (#38).

## 0.1.21

### Security
- **Hardened HTTP settings & web routes validation**: improved `isTrustedSettingsRequest`
  to reject `Sec-Fetch-Site: cross-site`, validated `Origin`/`Referer` headers against `Host` and
  `X-Forwarded-Host`, and removed unverified token fallbacks. Added `isTrustedSettingsRequest`
  protection to `GET /dsh-time-machine/snapshots` and `GET /dsh-time-machine/diff` (#59, #60).

### Fixed
- **Cleanup orphaned indices in non-git directories**: `cleanupOrphanedIndices` now safely verifies
  whether the working directory is a git repository before invoking `git rev-parse --git-dir`,
  preventing fatal git errors during startup in non-git directories (#57, #61).
- **Descriptive rollback errors without git commit**: `rollbackSnapshot` and `rollbackFile` now fail
  with an explicit error if a target snapshot lacks an associated git commit, avoiding false success (#58).
- **Session snapshot limits on turn end**: event listener for `turn/end` now respects the configured
  `maxSnapshots` limit instead of truncating history to 3 snapshots (#56).

### Performance
- **Optimized snapshot creation**: added `skipIfNoChanges` fast check using `git status --porcelain`
  and HEAD verification to avoid redundant `git add -A` and object writes on clean trees, plus label
  newline sanitization (#55).

### Release
- **Canonical GitHub mirror publishing script**: added executable `scripts/publish-github.sh` with
  `--check` dry-run and sanitized tree packaging for mirror synchronization (#53).

## 0.1.20

### Fixed
- **Settings reachable again on the plugin's own page**: the current DSH core
  (0.1.6-alpha.2) renders a plugin's configuration page only for entries registered
  in the plugin-list seat `plugins.item`. It takes an `id` and a static label instead
  of a `key`, so it is registered on its own alongside the existing seat list; the row
  seat and the legacy `settings.plugin.item` card stay as fallbacks.

## 0.1.19

### Fixed
- **Settings reachable again**: the card registered into `settings.plugin.item`, a
  slot the current DSH core (0.1.6-alpha.2) no longer renders, so the plugin's
  settings were unreachable. The surface now registers into the Plugins page row
  seat `plugins.row.config` first, keyed
  `@goodandready/dsh-time-machine#dsh-time-machine` (`rowConfigKey(package, rowId)`):
  the plugin's row gains a configure control whose page is the settings form
  (`view: 'page'`, expanded and without our card chrome — the host page draws the
  title, icon, crumb and padding) plus a one-line state for `view: 'summary'`. The
  legacy seat stays registered as a fallback, and both go through `slots.inject`,
  which alpha2 SlotCore requires.

### Added
- This changelog.