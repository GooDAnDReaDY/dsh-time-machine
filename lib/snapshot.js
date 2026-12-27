import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs/promises';
import { execFile as execFileCb } from 'node:child_process';
import { promisify } from 'node:util';

const execFile = promisify(execFileCb);

async function defaultExec(cmd, args, opts = {}) {
  try {
    const { stdout } = await execFile(cmd, args, { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024, ...opts });
    return { stdout: String(stdout ?? ''), stderr: '' };
  } catch (e) {
    const err = e;
    err.stdout = String(err.stdout ?? '');
    err.stderr = String(err.stderr ?? err.message ?? '');
    throw err;
  }
}

const MAX_DIFF_LENGTH = 256 * 1024; // 256 KB safety limit

// ponytail: in-memory engine, git shadow refs if repo present; O(n) scan, per-session trim
export class ShadowSnapshotEngine {
  constructor({ exec = defaultExec, maxSnapshots = 20, cwd, logger } = {}) {
    this.exec = exec;
    this.maxSnapshots = maxSnapshots;
    this.cwd = cwd;
    this.logger = logger || console;
    this.snapshots = []; // {id, label, sessionId, createdAt, commit, ref, treeHash}
    this.seq = 0;
    this._queue = Promise.resolve();
  }

  _now() { return Date.now(); }

  _enqueue(operation) {
    const next = this._queue.then(() => operation(), () => operation());
    // Keep the queue alive after a failed operation, but leave a trace: a silent
    // swallow here hides exactly the errors the caller may never await.
    this._queue = next.catch((err) => {
      this.logger?.debug?.('[dsh-time-machine] queued operation failed:', err?.message || err);
    });
    return next;
  }

  _resolveCwd(customCwd) {
    const raw = (customCwd && typeof customCwd === "object")
      ? (customCwd.cwd || customCwd.path || customCwd.workspacePath)
      : customCwd;
    const resolved = raw || this.cwd || process.cwd();
    if (raw && !this.cwd) {
      this.cwd = raw;
    }
    return resolved;
  }

  async _hasGit(targetCwd) {
    try {
      const cwd = this._resolveCwd(targetCwd);
      const { stdout } = await this.exec('git', ['rev-parse', '--is-inside-work-tree'], { cwd });
      return stdout.trim() === 'true';
    } catch (err) {
      // not a git repository or git unavailable
      return false;
    }
  }

  async cleanupOrphanedIndices(targetCwd) {
    const cwd = this._resolveCwd(targetCwd);
    if (!(await this._hasGit(cwd))) return;
    try {
      const { stdout } = await this.exec('git', ['rev-parse', '--git-dir'], { cwd });
      const gitDir = stdout.trim();
      const resolvedGitDir = path.isAbsolute(gitDir) ? gitDir : path.resolve(cwd, gitDir);
      const files = await fs.readdir(resolvedGitDir).catch(() => []);
      for (const file of files) {
        if (file.startsWith('tm_index_')) {
          await fs.unlink(path.join(resolvedGitDir, file)).catch((err) => {
            this.logger?.debug?.('[dsh-time-machine] could not remove orphaned index file:', file, err?.message || err);
          });
        }
      }
    } catch (e) {
      this.logger.warn('[dsh-time-machine] cleanupOrphanedIndices warning:', e.message || e);
    }
  }

  async _trimFor(sessionId, targetCwd) {
    const cwd = this._resolveCwd(targetCwd);
    if (!sessionId) {
      while (this.snapshots.length > this.maxSnapshots) {
        const oldest = this.snapshots.shift();
        if (oldest?.ref) {
          try {
            await this.exec('git', ['update-ref', '-d', oldest.ref], { cwd });
          } catch (e) {
            this.logger.warn('[dsh-time-machine] failed to delete evicted ref:', oldest.ref, e.message || e);
          }
        }
      }
      return;
    }
    const sessionSnaps = this.snapshots.filter(s => s.sessionId === sessionId);
    const toRemoveCount = sessionSnaps.length - this.maxSnapshots;
    if (toRemoveCount > 0) {
      const toRemove = sessionSnaps.slice(0, toRemoveCount);
      const removeIds = new Set(toRemove.map(s => s.id));
      for (const snap of toRemove) {
        if (snap.ref) {
          try {
            await this.exec('git', ['update-ref', '-d', snap.ref], { cwd });
          } catch (e) {
            this.logger.warn('[dsh-time-machine] failed to delete session ref:', snap.ref, e.message || e);
          }
        }
      }
      this.snapshots = this.snapshots.filter(s => !removeIds.has(s.id));
    }
  }

  createSnapshot(label, { sessionId = '', cwd: customCwd, skipIfNoChanges = false } = {}) {
    return this._enqueue(() => this._doCreateSnapshot(label, { sessionId, cwd: customCwd, skipIfNoChanges }));
  }

  async _doCreateSnapshot(label, { sessionId = '', cwd: customCwd, skipIfNoChanges = false } = {}) {
    const cwd = this._resolveCwd(customCwd);
    const id = `snap-${this._now()}-${crypto.randomBytes(3).toString('hex')}`;
    const cleanLabel = String(label || 'checkpoint').replace(/[\r\n]+/g, ' ').trim().slice(0, 100);
    const cleanSession = String(sessionId || '').trim();
    let commit = null;
    let ref = null;
    let treeHash = null;
    let stagedTreeHash = null;

    if (await this._hasGit(cwd)) {
      if (skipIfNoChanges) {
        const lastSnap = this.snapshots.filter(s => s.sessionId === cleanSession).slice(-1)[0];
        if (lastSnap && lastSnap.commit) {
          try {
            const { stdout: statusOut } = await this.exec('git', ['status', '--porcelain'], { cwd });
            if (!statusOut.trim()) {
              const { stdout: headOut } = await this.exec('git', ['rev-parse', '--verify', 'HEAD'], { cwd }).catch(() => ({ stdout: '' }));
              if (headOut.trim() === lastSnap.commit) {
                return lastSnap;
              }
            }
          } catch (err) { if (err) { /* best-effort */ }
            // fallback to full snapshot creation if fast status check fails
          }
        }
      }
      const gitDirRes = await this.exec('git', ['rev-parse', '--git-dir'], { cwd });
      const gitDir = gitDirRes.stdout.trim();
      const resolvedGitDir = path.isAbsolute(gitDir) ? gitDir : path.resolve(cwd, gitDir);
      const tempIndexFile = path.join(resolvedGitDir, `tm_index_${crypto.randomBytes(4).toString('hex')}`);

      const gitEnv = {
        ...process.env,
        GIT_INDEX_FILE: tempIndexFile,
        GIT_AUTHOR_NAME: 'DSH Time Machine',
        GIT_AUTHOR_EMAIL: 'time-machine@deepseek.local',
        GIT_COMMITTER_NAME: 'DSH Time Machine',
        GIT_COMMITTER_EMAIL: 'time-machine@deepseek.local',
      };

      try {
        try {
          const stagedRes = await this.exec('git', ['write-tree'], { cwd });
          stagedTreeHash = stagedRes.stdout.trim() || null;
        } catch (err) {
          // best-effort staged tree capture; index might be dirty or conflicted
          this.logger.warn('[dsh-time-machine] git write-tree failed during snapshot creation:', err.message || err);
        }

        await this.exec('git', ['add', '-A'], { cwd, env: gitEnv });
        const treeRes = await this.exec('git', ['write-tree'], { cwd, env: gitEnv });
        treeHash = treeRes.stdout.trim();

        // Check if identical to last snapshot for this session to avoid redundant commits
        const lastSnap = this.snapshots.filter(s => s.sessionId === cleanSession).slice(-1)[0];
        if (lastSnap && lastSnap.treeHash && lastSnap.treeHash === treeHash) {
          return lastSnap;
        }

        const headCommitRes = await this.exec('git', ['rev-parse', '--verify', 'HEAD'], { cwd }).catch(() => ({ stdout: '' }));
        const headCommit = headCommitRes.stdout.trim();

        const commitArgs = ['commit-tree', treeHash, '-m', `[dsh-time-machine] ${cleanLabel}`];
        if (headCommit) {
          commitArgs.push('-p', headCommit);
        }
        const commitRes = await this.exec('git', commitArgs, { cwd, env: gitEnv });
        commit = commitRes.stdout.trim();

        const refPath = cleanSession
          ? `refs/dsh-time-machine/${cleanSession}/${id}`
          : `refs/dsh-time-machine/${id}`;
        await this.exec('git', ['update-ref', refPath, commit], { cwd });
        ref = refPath;
      } catch (e) {
        this.logger.warn('[dsh-time-machine] git snapshot creation failed, falling back to memory record:', e.message || e);
      } finally {
        await fs.unlink(tempIndexFile).catch((err) => {
          this.logger?.debug?.('[dsh-time-machine] could not remove temp index:', err?.message || err);
        });
      }
    } else {
      this.logger.warn(`[dsh-time-machine] workspace "${cwd}" is not a git repository; checkpoint "${cleanLabel}" recorded in memory only (rollback unavailable)`);
    }

    const hasGit = await this._hasGit(cwd);
    if (!this.cwd && hasGit) {
      this.cwd = cwd;
    }

    const snap = {
      id,
      label: cleanLabel,
      sessionId: cleanSession,
      createdAt: this._now(),
      commit,
      ref,
      treeHash,
      stagedTreeHash,
      ...(hasGit && cwd ? { cwd } : {}),
      seq: ++this.seq,
    };
    this.snapshots.push(snap);
    await this._trimFor(cleanSession, cwd);
    return snap;
  }

  listSnapshots(sessionId) {
    const sid = sessionId != null ? String(sessionId).trim() : undefined;
    const list = sid !== undefined ? this.snapshots.filter(s => String(s.sessionId) === sid) : [...this.snapshots];
    return [...list].sort((a, b) => b.createdAt - a.createdAt || b.seq - a.seq);
  }

  getSnapshot(id) {
    return this.snapshots.find(s => s.id === id) || null;
  }

  getCwdForSnapshot(id) {
    const snap = this.getSnapshot(id);
    return snap?.cwd || this.cwd || undefined;
  }

  deleteSnapshot(id, { confirm = false, cwd: customCwd } = {}) {
    return this._enqueue(async () => {
      if (!confirm) throw new Error('confirm required to delete snapshot');
      const idx = this.snapshots.findIndex(s => s.id === id);
      if (idx === -1) throw new Error(`Snapshot not found: ${id}`);
      const snap = this.snapshots[idx];
      const cwd = this._resolveCwd(customCwd || snap?.cwd);
      if (snap.ref && await this._hasGit(cwd)) {
        try {
          await this.exec('git', ['update-ref', '-d', snap.ref], { cwd });
        } catch (e) {
          this.logger.warn('[dsh-time-machine] failed to delete ref on deleteSnapshot:', snap.ref, e.message || e);
        }
      }
      this.snapshots.splice(idx, 1);
      return { deleted: true, id };
    });
  }

  pruneSnapshots(sessionId = '', keep = 3, { cwd: customCwd } = {}) {
    return this._enqueue(async () => {
      const sid = sessionId != null ? String(sessionId).trim() : '';
      const list = this.listSnapshots(sid); // newest first
      const minKeep = Math.max(0, Number.isFinite(Number(keep)) ? Number(keep) : 3);
      const toRemove = list.slice(minKeep);
      const removed = [];
      const cwd = this._resolveCwd(customCwd);
      for (const snap of toRemove) {
        const idx = this.snapshots.findIndex(s => s.id === snap.id);
        if (idx !== -1) {
          if (snap.ref && await this._hasGit(cwd)) {
            try {
              await this.exec('git', ['update-ref', '-d', snap.ref], { cwd });
            } catch (e) {
              this.logger.warn('[dsh-time-machine] failed to delete ref on pruneSnapshots:', snap.ref, e.message || e);
            }
          }
          this.snapshots.splice(idx, 1);
          removed.push(snap.id);
        }
      }
      return { removed, kept: list.length - removed.length };
    });
  }

  rollbackSnapshot(id, { confirm = false, cwd: customCwd, restoreStaging = false, createPreRollback = true } = {}) {
    return this._enqueue(() => this._doRollbackSnapshot(id, { confirm, cwd: customCwd, restoreStaging, createPreRollback }));
  }

  async _doRollbackSnapshot(id, { confirm = false, cwd: customCwd, restoreStaging = false, createPreRollback = true } = {}) {
    if (!confirm) throw new Error('confirm required for rollback');
    const snap = this.getSnapshot(id);
    if (!snap) throw new Error(`Snapshot not found: ${id}`);
    if (customCwd && snap?.cwd && path.resolve(customCwd) !== path.resolve(snap.cwd)) {
      throw new Error(`Target workspace mismatch: requested ${customCwd} does not match snapshot workspace ${snap.cwd}`);
    }
    const cwd = this._resolveCwd(snap?.cwd || customCwd);
    if (!snap.commit) {
      throw new Error(`Snapshot ${id} does not have an associated git commit for rollback`);
    }
    if (!(await this._hasGit(cwd))) {
      throw new Error('Workspace is not a git repository for rollback');
    }

    let preRollbackSnapshot = null;
    if (createPreRollback) {
      try {
        preRollbackSnapshot = await this._doCreateSnapshot(`pre-rollback: ${snap.label || id}`, {
          sessionId: snap.sessionId,
          cwd,
        });
      } catch (err) {
        this.logger.warn('[dsh-time-machine] pre-rollback snapshot creation failed:', err.message || err);
      }
    }

    const targetCommit = snap.commit;
    const targetStagedTreeHash = snap.stagedTreeHash;

    if (targetCommit && await this._hasGit(cwd)) {
      try {
        await this.exec('git', ['read-tree', targetCommit], { cwd });
        await this.exec('git', ['checkout-index', '-a', '-f'], { cwd });
        await this.exec('git', ['clean', '-fd'], { cwd });
        if (restoreStaging && targetStagedTreeHash) {
          try {
            await this.exec('git', ['read-tree', targetStagedTreeHash], { cwd });
          } catch (err) {
            this.logger.error('[dsh-time-machine] failed to restore staged tree:', err.message || err);
            throw new Error('Failed to restore staging area: ' + (err.message || err));
          }
        }
      } catch (e) {
        this.logger.warn('[dsh-time-machine] rollback error:', e.message || e);
        throw new Error(`Rollback execution failed: ${e.message || e}`);
      }
    }
    const result = {
      rolledBack: true,
      id,
      commit: targetCommit,
    };
    if (preRollbackSnapshot) {
      result.preRollbackId = preRollbackSnapshot.id;
      result.preRollbackSnapshot = {
        id: preRollbackSnapshot.id,
        label: preRollbackSnapshot.label || '',
      };
    }
    return result;
  }

  rollbackFile(id, filePath, { confirm = false, cwd: customCwd } = {}) {
    return this._enqueue(() => this._doRollbackFile(id, filePath, { confirm, cwd: customCwd }));
  }

  async _doRollbackFile(id, filePath, { confirm = false, cwd: customCwd } = {}) {
    if (!confirm) throw new Error('confirm required for rollback');
    if (!filePath || typeof filePath !== 'string') throw new Error('filePath required for selective rollback');
    const rawPath = filePath.trim();
    if (!rawPath) throw new Error('Invalid filePath');
    if (path.isAbsolute(rawPath)) {
      throw new Error('Absolute paths are not allowed for selective rollback');
    }

    const snap = this.getSnapshot(id);
    if (!snap) throw new Error('Snapshot not found: ' + id);
    if (customCwd && snap?.cwd && path.resolve(customCwd) !== path.resolve(snap.cwd)) {
      throw new Error(`Target workspace mismatch: requested ${customCwd} does not match snapshot workspace ${snap.cwd}`);
    }

    const cwd = this._resolveCwd(snap?.cwd || customCwd);
    const resolvedPath = path.resolve(cwd, rawPath);
    const rel = path.relative(cwd, resolvedPath);
    if (rel === '' || rel.startsWith('..') || path.isAbsolute(rel)) {
      throw new Error('Path traversal detected: filePath must be inside workspace');
    }

    // Check symlink escapes: resolvedPath and its existing ancestors must be inside realCwd
    const realCwd = await fs.realpath(cwd).catch(() => path.resolve(cwd));
    try {
      const realTarget = await fs.realpath(resolvedPath);
      const relReal = path.relative(realCwd, realTarget);
      if (relReal.startsWith('..') || path.isAbsolute(relReal)) {
        throw new Error('Symlink traversal detected: resolved path is outside workspace');
      }
    } catch (err) {
      if (err.code !== 'ENOENT') throw err;
      let dir = path.dirname(resolvedPath);
      while (dir && dir !== path.dirname(dir)) {
        try {
          const realDir = await fs.realpath(dir);
          const relDir = path.relative(realCwd, realDir);
          if (relDir.startsWith('..') || path.isAbsolute(relDir)) {
            throw new Error('Symlink traversal detected: parent directory is outside workspace');
          }
          break;
        } catch (e) {
          if (e.code === 'ENOENT') {
            dir = path.dirname(dir);
            continue;
          }
          throw e;
        }
      }
    }

    const cleanPath = rel.replace(/\\/g, '/');

    if (!snap.commit) {
      throw new Error(`Snapshot ${id} does not have an associated git commit for file rollback`);
    }
    if (!(await this._hasGit(cwd))) {
      throw new Error('Workspace is not a git repository for file rollback');
    }
    if (snap.commit && await this._hasGit(cwd)) {
      try {
        // Never treat a failing `ls-tree` as "the file was absent in the snapshot":
        // that would delete a working file on a repository error. Only a successful
        // empty listing means absent.
        const checkRes = await this.exec('git', ['ls-tree', snap.commit, cleanPath], { cwd });
        if (checkRes.stdout.trim()) {
          await this.exec('git', ['checkout', snap.commit, '--', cleanPath], { cwd });
          // A failing index reset leaves the working file restored but the index
          // dirty, i.e. a partial rollback. Surface it instead of reporting success.
          await this.exec('git', ['reset', 'HEAD', '--', cleanPath], { cwd });
        } else {
          await fs.unlink(resolvedPath).catch((err) => {
            if (err.code !== 'ENOENT') throw err;
          });
          await this.exec('git', ['rm', '--cached', '--ignore-unmatch', cleanPath], { cwd });
        }
      } catch (e) {
        this.logger.warn('[dsh-time-machine] file rollback error:', e.message || e);
        throw new Error('Selective rollback failed: ' + (e.message || e));
      }
    }
    return { rolledBack: true, id, file: cleanPath };
  }

  async diff(fromId, toId = undefined, { cwd: customCwd, format = 'patch' } = {}) {
    const snapFrom = this.getSnapshot(fromId);
    if (!snapFrom) throw new Error(`Snapshot not found: ${fromId}`);
    const snapTo = toId ? this.getSnapshot(toId) : null;
    if (toId && !snapTo) throw new Error(`Target snapshot not found: ${toId}`);

    const cwd = this._resolveCwd(customCwd || snapFrom?.cwd || snapTo?.cwd);
    if (!(await this._hasGit(cwd)) || !snapFrom.commit) {
      const toLabel = snapTo ? snapTo.label : "current";
      return { files: [], from: fromId, to: toId || "HEAD", diff: `diff ${snapFrom.label} -> ${toLabel} (no git repo)`, format };
    }

    try {
      const fromRef = snapFrom.commit || snapFrom.ref;
      let diffArgs = ['diff'];
      if (format === 'stat') {
        diffArgs.push('--stat');
      }

      if (snapTo) {
        const toRef = snapTo.commit || snapTo.ref;
        diffArgs.push(fromRef, toRef);
      } else {
        diffArgs.push(fromRef);
      }

      const { stdout } = await this.exec('git', diffArgs, { cwd });
      let diffOutput = stdout;
      let truncated = false;
      if (diffOutput.length > MAX_DIFF_LENGTH) {
        diffOutput = diffOutput.slice(0, MAX_DIFF_LENGTH) + '\n\n... [diff truncated: output exceeded limit]';
        truncated = true;
      }
            let files = [];
      try {
        const numstatArgs = ['diff', '--numstat', fromRef];
        if (snapTo) numstatArgs.push(snapTo.commit || snapTo.ref);
        const { stdout: numstatOut } = await this.exec('git', numstatArgs, { cwd });
        files = numstatOut.trim().split('\n').filter(Boolean).map(line => {
          const [adds, dels, fpath] = line.split('\t');
          return {
            path: fpath,
            additions: adds === '-' ? 0 : parseInt(adds, 10) || 0,
            deletions: dels === '-' ? 0 : parseInt(dels, 10) || 0,
            binary: adds === '-' && dels === '-',
          };
        });
      } catch (err) {
        // best-effort numstat parsing; fallback to raw diff
        this.logger.warn('[dsh-time-machine] diff numstat parsing error:', err.message || err);
      }

      return { diff: diffOutput, files, from: fromId, to: toId || 'HEAD', format, truncated };
    } catch (e) {
      this.logger.warn('[dsh-time-machine] diff computation error:', e.message || e);
      return { files: [], diff: `[diff error: ${e.message || e}]`, from: fromId, to: toId || 'HEAD', format };
    }
  }

  async loadFromRefs(targetCwd) {
    const cwd = this._resolveCwd(targetCwd);
    if (!(await this._hasGit(cwd))) return 0;
    let refs = [];
    try {
      // Support both single-batch with committerdate/subject and basic for-each-ref
      const { stdout } = await this.exec('git', [
        'for-each-ref',
        '--format=%(refname)%00%(objectname)%00%(committerdate:raw)%00%(contents:subject)',
        'refs/dsh-time-machine'
      ], { cwd });
      refs = String(stdout ?? '').trim().split('\n').filter(Boolean);
    } catch (err) {
      // best-effort ref listing
      return 0;
    }

    let restoredCount = 0;
    for (const line of refs) {
      const parts = line.split('\0');
      const ref = parts[0]?.trim();
      const commit = parts[1]?.trim();
      if (!ref || !commit) continue;
      if (this.snapshots.some(s => s.ref === ref)) continue;

      let createdAt = 0;
      let label = ref.split('/').pop();

      // If parts has date and subject from single-batch
      if (parts.length >= 4 && parts[2] && parts[3] !== undefined) {
        const timestampSeconds = parseInt(parts[2].split(' ')[0], 10);
        if (!isNaN(timestampSeconds)) createdAt = timestampSeconds * 1000;
        const sub = parts[3].trim().replace(/^\[dsh-time-machine\]\s*/, '');
        if (sub) label = sub;
      } else {
        // Fallback for tests or git versions returning minimal for-each-ref
        try {
          const { stdout } = await this.exec('git', ['log', '-1', '--format=%ct%00%s', ref], { cwd });
          const [ct, msg] = String(stdout ?? '').split('\0');
          createdAt = Number(ct) * 1000 || 0;
          if (msg && String(msg).trim()) label = String(msg).trim();
        } catch (err) { if (err) { /* best-effort */ }
          // best-effort git log info extraction for ref metadata
        }
      }

      const short = ref.replace(/^refs\/dsh-time-machine\//, '');
      const slash = short.indexOf('/');
      const sessionId = slash === -1 ? '' : short.slice(0, slash);
      const id = slash === -1 ? short : short.slice(slash + 1);

      this.snapshots.push({
        id: id || short,
        label,
        sessionId,
        createdAt,
        commit,
        ref,
        seq: ++this.seq,
      });
      restoredCount++;
    }

    this.snapshots.sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0) || a.seq - b.seq);
    const sessions = [...new Set(this.snapshots.map(s => s.sessionId))];
    for (const sid of sessions) await this._trimFor(sid, cwd);
    if (sessions.length === 0) await this._trimFor('', cwd);
    return restoredCount;
  }

  setMax(maxSnapshots, targetCwd) {
    this.maxSnapshots = Math.max(1, Number(maxSnapshots) || 20);
    const sessions = [...new Set(this.snapshots.map(s => s.sessionId))];
    return this._enqueue(async () => {
      for (const sid of sessions) await this._trimFor(sid, targetCwd);
      if (sessions.length === 0) await this._trimFor('', targetCwd);
    }).catch((error) => {
      this.logger.warn('[dsh-time-machine] setMax trim failed:', error?.message || error);
    });
  }
}