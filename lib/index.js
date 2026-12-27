import { registerPluginUpdater } from './updater.js';
import Schema from '@deepseek-ai/schemastery';
import { ShadowSnapshotEngine } from './snapshot.js';
import { writeJson, readBody, isTrustedSettingsRequest, assertTrustedSettingsRequest } from './http.js';

export const name = '@goodandready/dsh-time-machine';
export const inject = ['tools', 'settings', 'webServer'];

export const Config = Schema.object({
  autoSnapshotEnabled: Schema.boolean().default(true).volatile().description('Take automatic checkpoints before file changes'),
  maxSnapshots: Schema.number().default(20).volatile().description('Maximum snapshots in session history'),
  autoHealPrompt: Schema.boolean().default(true).volatile().description('Prompt recovery on command failure'),
  workspacePath: Schema.string().default('').volatile().description('Explicit repository directory path (leave empty to auto-detect workspace)'),
});

const NS = 'dsh-time-machine';

// DSH serves a namespace's settings form from the volatile fields of its profile
// entry schema, and a volatile field holds a Volatile box rather than its value.
// Unwrap before any caller reads one, and read lazily: the Loader mutates the
// boxes in place and re-announces them with loader/volatile-update.
export function plainConfig(value) {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map(plainConfig);
  if (typeof value.get === 'function') return plainConfig(value.get());
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, plainConfig(v)]));
}

export function cwdOf(execution, ctx, customPath) {
  try {
    if (customPath && typeof customPath === 'object' && typeof customPath.get === 'function') {
      try { customPath = customPath.get(); } catch (err) { if (err) { /* best-effort */ } /* ignore volatile get error */ }
    }
    if (customPath && typeof customPath === 'string' && customPath.trim()) {
      return customPath.trim();
    }
    if (typeof execution === 'string' && execution.trim()) {
      return execution.trim();
    }
    if (execution && typeof execution === 'object') {
      const cand = execution.cwd
        || execution.path
        || execution.workspacePath
        || execution.workspace?.path
        || execution.workspace?.cwd
        || execution.agent?.session?.workspace?.path
        || execution.agent?.session?.workspace?.cwd
        || execution.agent?.session?.workspacePath
        || execution.agent?.session?.header?.cwd
        || execution.agent?.session?.header?.workspacePath
        || execution.agent?.session?.cwd
        || execution.agent?.workspace?.path
        || execution.agent?.workspace?.cwd
        || execution.agent?.workspacePath
        || execution.agent?.cwd
        || execution.session?.workspace?.path
        || execution.session?.workspace?.cwd
        || execution.session?.workspacePath
        || execution.session?.cwd
        || execution.session?.header?.cwd
        || execution.session?.header?.workspacePath
        || execution.header?.cwd
        || execution.header?.workspacePath
        || execution.data?.cwd
        || execution.data?.workspacePath
        || execution.data?.workspace?.path
        || execution.data?.workspace?.cwd
        || execution.data?.session?.workspace?.path
        || execution.data?.session?.workspace?.cwd
        || execution.data?.session?.cwd;
      if (cand) return String(cand);

      const wsId = execution.workspaceId
        || execution.session?.workspaceId
        || execution.agent?.session?.workspaceId
        || execution.agent?.workspaceId
        || execution.data?.workspaceId
        || execution.data?.session?.workspaceId;
      if (wsId && ctx) {
        try {
          const wsReg = ctx.workspaceRegistry || (typeof ctx.get === 'function' ? ctx.get('workspaceRegistry') : null);
          const ws = wsReg?.get?.(wsId);
          if (ws?.path) return String(ws.path);
          if (ws?.cwd) return String(ws.cwd);
        } catch (err) { if (err) { /* best-effort */ } /* ignore optional workspace lookup error */ }
      }
    }

    if (ctx && typeof ctx === 'object') {
      if (ctx.workspace?.path) return String(ctx.workspace.path);
      if (ctx.workspace?.cwd) return String(ctx.workspace.cwd);
      if (ctx.workspacePath) return String(ctx.workspacePath);

      if (typeof ctx.get === 'function') {
        try {
          const ws = ctx.get('workspace');
          if (ws?.path) return String(ws.path);
          if (ws?.cwd) return String(ws.cwd);
          if (typeof ws?.getPath === 'function') return String(ws.getPath());
          if (typeof ws?.getCwd === 'function') return String(ws.getCwd());
        } catch (err) { if (err) { /* best-effort */ } /* ignore optional workspace lookup error */ }
      }

      try {
        const wsReg = ctx.workspaceRegistry || (typeof ctx.get === 'function' ? ctx.get('workspaceRegistry') : null);
        if (wsReg) {
          if (wsReg.current?.path) return String(wsReg.current.path);
          if (wsReg.current?.cwd) return String(wsReg.current.cwd);
          if (wsReg.active?.path) return String(wsReg.active.path);
          if (wsReg.active?.cwd) return String(wsReg.active.cwd);
          if (typeof wsReg.getActive === 'function') {
            const act = wsReg.getActive();
            if (act?.path) return String(act.path);
            if (act?.cwd) return String(act.cwd);
          }
          if (typeof wsReg.list === 'function') {
            const list = wsReg.list();
            if (Array.isArray(list) && list.length > 0) {
              const sid = sessionIdOf(execution, ctx);
              if (sid) {
                const matched = list.find(w => w?.sessionIds?.includes?.(sid) || (w?.sessionIds instanceof Set && w.sessionIds.has(sid)));
                if (matched?.path) return String(matched.path);
                if (matched?.cwd) return String(matched.cwd);
              }
              const first = list[0];
              if (first?.path) return String(first.path);
              if (first?.cwd) return String(first.cwd);
            }
          }
        }
      } catch (err) { if (err) { /* best-effort */ } /* ignore optional workspace lookup error */ }

      if (ctx.session?.workspace?.path) return String(ctx.session.workspace.path);
      if (ctx.session?.workspace?.cwd) return String(ctx.session.workspace.cwd);
      if (ctx.session?.workspacePath) return String(ctx.session.workspacePath);
      if (ctx.session?.cwd) return String(ctx.session.cwd);
      if (ctx.session?.header?.cwd) return String(ctx.session.header.cwd);
    }
  } catch (err) { if (err) { /* best-effort */ }
    // best-effort workspace resolution
  }
  return undefined;
}

export function sessionIdOf(execution, ctx) {
  try {
    if (execution?.sessionId) return String(execution.sessionId);
    if (execution?.session?.id) return String(execution.session.id);
    if (execution?.agent?.session?.id) return String(execution.agent.session.id);
    if (execution?.agent?.sessionId) return String(execution.agent.sessionId);
    if (execution?.data?.sessionId) return String(execution.data.sessionId);
    if (ctx?.session?.id) return String(ctx.session.id);
  } catch (err) { if (err) { /* best-effort */ }
    // best-effort session ID extraction
  }
  return '';
}

export function apply(ctx, config) {
  const logger = ctx?.logger || console;
  let getConfig = () => plainConfig(config);
  let lastActiveSessionId = '';
  let lastActiveCwd = '';
  const sessionCwdMap = new Map();

  const resolveCwd = (target) => {
    const configured = getConfig?.()?.workspacePath;
    const direct = cwdOf(target, ctx, configured);
    if (direct) {
      lastActiveCwd = direct;
      if (engine && !engine.cwd) engine.cwd = direct;
      return direct;
    }
    const sid = sessionIdOf(target, ctx) || lastActiveSessionId;
    if (sid && sessionCwdMap.has(sid)) {
      return sessionCwdMap.get(sid);
    }
    if (lastActiveCwd) return lastActiveCwd;
    if (engine?.cwd) return engine.cwd;
    return undefined;
  };
  let engine = null;
  const bestEffort = (label, task) => Promise.resolve(task).catch((err) => {
    logger?.debug?.(`[dsh-time-machine] ${label} failed: ${err?.message || err}`);
  });
  const initialCwd = resolveCwd(null);
  engine = new ShadowSnapshotEngine({ maxSnapshots: config?.maxSnapshots ?? 20, cwd: initialCwd, logger });
  bestEffort('loadFromRefs', engine.loadFromRefs({ cwd: initialCwd }));
  bestEffort('cleanupOrphanedIndices', engine.cleanupOrphanedIndices({ cwd: initialCwd }));

  // DSH 0.1.7-rc.2 and 0.2.0 share this: the Loader re-merges volatile profile
  // entries in place and announces it with loader/volatile-update. The card's
  // writes land in those boxes, so re-reading on that event is what makes a save
  // take effect on maxSnapshots. settings.register exists in neither release, so
  // the scope it used to hand back was never a fallback path.
  const applySettings = () => {
    getConfig = () => plainConfig(Config(plainConfig(config)));
    const currentCwd = resolveCwd(null);
    if (currentCwd) {
      engine.cwd = currentCwd;
    }
    try {
      engine.setMax(getConfig().maxSnapshots ?? 20, currentCwd);
    } catch (err) {
      ctx.logger?.warn?.('[dsh-time-machine] failed to apply maxSnapshots: ' + (err?.message || err));
    }
  };
  applySettings();

  if (typeof ctx.on === 'function') {
    try {
      ctx.on('loader/volatile-update', applySettings);
    } catch (err) {
      ctx.logger?.warn?.('[dsh-time-machine] volatile-update subscription failed: ' + (err?.message || err));
    }
  }

  // auto-snapshot on turn/start and approval/asked (session-scoped)
  const autoSnap = async (label, sessId, customCwd) => {
    if (!getConfig().autoSnapshotEnabled) return;
    try {
      const sid = String(sessId || '').trim();
      if (sid) lastActiveSessionId = sid;
      const targetCwd = customCwd || resolveCwd(null);
      if (targetCwd) {
        lastActiveCwd = targetCwd;
        if (sid) sessionCwdMap.set(sid, targetCwd);
        if (!engine.cwd) engine.cwd = targetCwd;
      }
      await engine.createSnapshot(label, { sessionId: sid, cwd: targetCwd, skipIfNoChanges: true });
    } catch (err) {
      logger.warn('[dsh-time-machine] auto-snapshot failed:', err.message || err);
    }
  };

  // 1. Native DSH session/event bus (Cordis standard in DSH)
  // When native session/event bus is present, use it exclusively to prevent double-fire.
  const hasNativeEvents = typeof ctx.on === 'function';

  if (hasNativeEvents) {
    ctx.effect(() => {
      const off = ctx.on('session/event', (session, event) => {
        const sid = (session && session.id) || sessionIdOf(event, ctx);
        const sessionCwd = session?.workspace?.path
          || session?.workspace?.cwd
          || session?.workspacePath
          || session?.cwd
          || session?.header?.cwd
          || resolveCwd(event)
          || resolveCwd(session);
        if (sid) lastActiveSessionId = sid;
        if (sessionCwd) {
          lastActiveCwd = sessionCwd;
          if (sid) sessionCwdMap.set(sid, sessionCwd);
          if (!engine.cwd) engine.cwd = sessionCwd;
        }
        const type = event && event.type;
        if (type === 'turn/start') {
          const turnId = event.turnId || event.data?.turnId || Date.now();
          autoSnap(`auto:turn:${turnId}`, sid, sessionCwd);
        } else if (type === 'approval/asked') {
          const tool = event.tool || event.data?.toolName || event.data?.tool || 'approval';
          autoSnap(`auto:approval:${tool}`, sid, sessionCwd);
        } else if (type === 'tool/before_execute' || type === 'tool/execute' || type === 'tool/call') {
          const tool = String(event.tool || event.data?.toolName || event.name || event.data?.name || '');
          const risky = ['execute_command', 'bash', 'apply_patch', 'edit_file', 'write_file', 'delete_file'];
          if (risky.some(r => tool.toLowerCase().includes(r))) {
            autoSnap(`auto:pre-tool:${tool || 'tool'}`, sid, sessionCwd);
          }
        } else if (type === 'turn/end') {
          if (!getConfig().autoSnapshotEnabled) return;
          const outcome = String((event && (event.outcome || event.data?.outcome || event.result?.outcome || event.result?.status)) || '');
          if (!sid) return;
          if (outcome === 'success' || outcome === 'ok' || outcome === 'done') {
            bestEffort('pruneSnapshots', engine.pruneSnapshots(sid, getConfig().maxSnapshots ?? 20, { cwd: sessionCwd }));
          }
        } else if (type === 'tool/error' || type === 'command/error') {
          if (getConfig().autoHealPrompt) {
            const tool = event.tool || event.data?.toolName || 'command';
            autoSnap(`auto:error:${tool}`, sid, sessionCwd);
          }
        }
      });
      return () => { try { typeof off === 'function' && off(); } catch (err) { if (err) { /* best-effort */ } /* ignore unbind */ } };
    }, 'dsh-time-machine: native session events');
  } else {
    // 2. Legacy/mock events bus fallback (for unit tests and non-standard environments without ctx.on)
    try {
      if (ctx.events && typeof ctx.events.on === 'function') {
        ctx.effect(() => {
          const offs = [];
          try {
            offs.push(ctx.events.on('turn/start', (ev) => {
              const sid = sessionIdOf(ev, ctx);
              autoSnap(`auto:turn:${ev?.turnId || Date.now()}`, sid);
            }));
          } catch (err) { if (err) { /* best-effort */ } /* ignore event hook error */ }
          try {
            offs.push(ctx.events.on('approval/asked', (ev) => {
              const sid = sessionIdOf(ev, ctx);
              const tool = ev?.tool || ev?.name || 'approval';
              autoSnap(`auto:approval:${tool}`, sid);
            }));
          } catch (err) { if (err) { /* best-effort */ } /* ignore event hook error */ }
          try {
            offs.push(ctx.events.on('tool/call', (ev) => {
              const sid = sessionIdOf(ev, ctx);
              const tool = String(ev?.tool || ev?.name || '');
              const risky = ['execute_command', 'bash', 'apply_patch', 'edit_file', 'write_file', 'delete_file'];
              if (risky.some(r => tool.toLowerCase().includes(r))) {
                autoSnap(`auto:pre-tool:${tool || 'tool'}`, sid);
              }
            }));
          } catch (err) { if (err) { /* best-effort */ } /* ignore event hook error */ }
          try {
            offs.push(ctx.events.on('turn/end', (ev) => {
              if (!getConfig().autoSnapshotEnabled) return;
              const outcome = String((ev && (ev.outcome || ev.result?.outcome || ev.result?.status)) || '');
              const sid = sessionIdOf(ev, ctx);
              if (!sid) return;
              if (outcome === 'success' || outcome === 'ok' || outcome === 'done') {
                bestEffort('pruneSnapshots', engine.pruneSnapshots(sid, getConfig().maxSnapshots ?? 20));
              }
            }));
          } catch (err) { if (err) { /* best-effort */ } /* ignore event hook error */ }
          try {
            offs.push(ctx.events.on('tool/error', (ev) => {
              if (getConfig().autoHealPrompt) {
                const sid = sessionIdOf(ev, ctx);
                const tool = ev?.tool || ev?.name || 'command';
                autoSnap(`auto:error:${tool}`, sid);
              }
            }));
          } catch (err) { if (err) { /* best-effort */ } /* ignore event hook error */ }
          try {
            offs.push(ctx.events.on('command/error', (ev) => {
              if (getConfig().autoHealPrompt) {
                const sid = sessionIdOf(ev, ctx);
                const tool = ev?.tool || ev?.name || 'command';
                autoSnap(`auto:error:${tool}`, sid);
              }
            }));
          } catch (err) { if (err) { /* best-effort */ } /* ignore event hook error */ }
          return () => { for (const off of offs) try { typeof off === 'function' && off(); } catch (err) { if (err) { /* best-effort */ } /* ignore */ } };
        }, 'dsh-time-machine: auto snapshot events fallback');
      }
    } catch (err) { if (err) { /* best-effort */ } /* fallback events unavailable */ }
  }

  // tools (session-aware and cwd-aware)
  const TM_OUTPUT = {
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
      },
    },
    render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
  };

  const registerTools = (tctx) => {
    tctx.tools.register({
      name: 'time_machine_checkpoint_create',
      output: TM_OUTPUT,
      description: 'Create a workspace checkpoint (shadow git snapshot) before risky changes. Returns id and label. Auto-creates per session if autoSnapshotEnabled.',
      parameters: {
        type: 'object',
        properties: {
          label: { type: 'string', description: 'Human label for checkpoint' },
          sessionId: { type: 'string', description: 'Session id to scope checkpoint (auto-detected if omitted)' },
          cwd: { type: 'string', description: 'Target workspace directory (auto-detected if omitted)' },
        },
      },
      execute: async (args = {}, execution) => {
        const sid = String(args.sessionId || sessionIdOf(execution, tctx) || lastActiveSessionId || '').trim();
        const targetCwd = args.cwd ? String(args.cwd) : resolveCwd(execution);
        const snap = await engine.createSnapshot(args.label, { sessionId: sid, cwd: targetCwd });
        const result = { success: true, snapshot: snap };
        if (!snap.commit) {
          result.warning = `Workspace "${targetCwd || 'unknown'}" is not a git repository; checkpoint recorded in memory only (rollback unavailable)`;
        }
        return result;
      },
    });

    tctx.tools.register({
      name: 'time_machine_checkpoint_list',
      output: TM_OUTPUT,
      description: 'List recent workspace checkpoints newest first. Filter by sessionId if given.',
      parameters: {
        type: 'object',
        properties: {
          sessionId: { type: 'string', description: 'Filter by session id' },
        },
      },
      execute: async (args = {}, execution) => {
        const sid = args.sessionId != null ? String(args.sessionId).trim() : (sessionIdOf(execution, tctx) ? String(sessionIdOf(execution, tctx)).trim() : (lastActiveSessionId || undefined));
        const finalList = (args.sessionId == null && sid !== undefined && sid !== '') ? engine.listSnapshots(sid) : (args.sessionId != null ? engine.listSnapshots(String(args.sessionId)) : engine.listSnapshots());
        return { success: true, snapshots: finalList, sessionId: sid || '' };
      },
    });

    tctx.tools.register({
      name: 'time_machine_checkpoint_rollback',
      output: TM_OUTPUT,
      description: 'Rollback workspace to a checkpoint. Requires confirm:true.',
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Snapshot id to rollback to' },
          confirm: { type: 'boolean', description: 'Must be true to confirm destructive rollback' },
          cwd: { type: 'string', description: 'Target workspace directory' },
        },
        required: ['id', 'confirm'],
      },
      execute: async ({ id, confirm, cwd } = {}, execution) => {
        const targetCwd = cwd ? String(cwd) : undefined;
        const res = await engine.rollbackSnapshot(String(id ?? ''), { confirm, cwd: targetCwd });
        return { success: true, ...res };
      },
    });

    tctx.tools.register({
      name: 'time_machine_file_rollback',
      output: TM_OUTPUT,
      description: 'Restore a specific file from a checkpoint without resetting the entire workspace. Requires confirm:true.',
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Snapshot id to restore file from' },
          filePath: { type: 'string', description: 'Relative path of the file to restore' },
          confirm: { type: 'boolean', description: 'Must be true to confirm restoration' },
          cwd: { type: 'string', description: 'Target workspace directory' },
        },
        required: ['id', 'filePath', 'confirm'],
      },
      execute: async ({ id, filePath, confirm, cwd } = {}, execution) => {
        const targetCwd = cwd ? String(cwd) : undefined;
        const res = await engine.rollbackFile(String(id ?? ''), String(filePath ?? ''), { confirm, cwd: targetCwd });
        return { success: true, ...res };
      },
    });

    tctx.tools.register({
      name: 'time_machine_diff',
      output: TM_OUTPUT,
      description: 'Show unified diff or stat between checkpoint and current or another checkpoint.',
      parameters: {
        type: 'object',
        properties: {
          from: { type: 'string', description: 'Source snapshot id' },
          to: { type: 'string', description: 'Target snapshot id (default HEAD)' },
          format: { type: 'string', enum: ['patch', 'stat'], description: 'Format of diff: patch (unified diff) or stat (summary)' },
          cwd: { type: 'string', description: 'Target workspace directory' },
        },
        required: ['from'],
      },
      execute: async ({ from, to, format, cwd } = {}, execution) => {
        const targetCwd = cwd ? String(cwd) : (resolveCwd(execution) || engine.getCwdForSnapshot(String(from ?? '')));
        const res = await engine.diff(String(from ?? ''), to ? String(to) : undefined, {
          cwd: targetCwd,
          format: format === 'stat' ? 'stat' : 'patch',
        });
        return { success: true, ...res };
      },
    });

    tctx.tools.register({
      name: 'time_machine_checkpoint_delete',
      output: TM_OUTPUT,
      description: 'Delete a single checkpoint. Requires confirm:true.',
      parameters: {
        type: 'object',
        properties: {
          id: { type: 'string', description: 'Snapshot id to delete' },
          confirm: { type: 'boolean', description: 'Must be true to confirm deletion' },
          cwd: { type: 'string', description: 'Target workspace directory' },
        },
        required: ['id', 'confirm'],
      },
      execute: async ({ id, confirm, cwd } = {}, execution) => {
        const targetCwd = cwd ? String(cwd) : (resolveCwd(execution) || engine.getCwdForSnapshot(String(id ?? '')));
        const res = await engine.deleteSnapshot(String(id ?? ''), { confirm, cwd: targetCwd });
        return { success: true, ...res };
      },
    });

    tctx.tools.register({
      name: 'time_machine_checkpoint_prune',
      output: TM_OUTPUT,
      description: 'Prune session checkpoints, keeping only the newest N (default 3).',
      parameters: {
        type: 'object',
        properties: {
          sessionId: { type: 'string', description: 'Session id to prune (default current session)' },
          keep: { type: 'number', description: 'How many newest checkpoints to keep (default 3)' },
          cwd: { type: 'string', description: 'Target workspace directory' },
        },
      },
      execute: async (args = {}, execution) => {
        const sid = String(args.sessionId || sessionIdOf(execution, tctx) || lastActiveSessionId || '').trim();
        const targetCwd = args.cwd ? String(args.cwd) : (resolveCwd(execution) || (sid ? sessionCwdMap.get(sid) : undefined));
        const out = await engine.pruneSnapshots(sid, args.keep, { cwd: targetCwd });
        return { success: true, sessionId: sid, ...out };
      },
    });
  };

  try {
    if (ctx.tools) registerTools(ctx);
    else ctx.inject(['tools'], (tctx) => registerTools(tctx));
  } catch (err) {
    logger.warn('[dsh-time-machine] tools service injection failed:', err.message || err);
  }

  // web routes for UI (session-aware via ?sessionId= and ?format=, CSRF-protected)
  ctx.effect(() => {
    const disposals = [];
    try {
      disposals.push(ctx.webServer.register({
        kind: 'exact',
        path: '/dsh-time-machine/snapshots',
        handler: (req, res) => {
          if (req.method !== 'GET') {
            writeJson(res, 405, { success: false, error: 'Method Not Allowed. GET required.' });
            return;
          }
          if (!isTrustedSettingsRequest(req)) {
            writeJson(res, 403, { success: false, error: 'cross-site requests forbidden' });
            return;
          }
          if (!assertTrustedSettingsRequest(req, res, ctx)) return;
          const url = new URL(req.url, 'http://localhost');
          const sid = url.searchParams.get('sessionId');
          const list = sid != null ? engine.listSnapshots(String(sid)) : engine.listSnapshots();
          writeJson(res, 200, { success: true, snapshots: list });
        },
      }));

      disposals.push(ctx.webServer.register({
        kind: 'exact',
        path: '/dsh-time-machine/diff',
        handler: async (req, res) => {
          if (req.method !== 'GET') {
            writeJson(res, 405, { success: false, error: 'Method Not Allowed. GET required.' });
            return;
          }
          if (!isTrustedSettingsRequest(req)) {
            writeJson(res, 403, { success: false, error: 'cross-site requests forbidden' });
            return;
          }
          if (!assertTrustedSettingsRequest(req, res, ctx)) return;
          const url = new URL(req.url, 'http://localhost');
          const from = url.searchParams.get('from') || '';
          const to = url.searchParams.get('to') || undefined;
          const format = url.searchParams.get('format') || 'patch';
          try {
            const out = await engine.diff(String(from), to ? String(to) : undefined, {
              cwd: resolveCwd(null),
              format: format === 'stat' ? 'stat' : 'patch',
            });
            writeJson(res, 200, { success: true, ...out });
          } catch (e) {
            writeJson(res, 400, { success: false, error: String(e.message || e) });
          }
        },
      }));

      disposals.push(ctx.webServer.register({
        kind: 'exact',
        path: '/dsh-time-machine/create',
        handler: async (req, res) => {
          if (req.method !== 'POST') {
            writeJson(res, 405, { success: false, error: 'Method Not Allowed. POST required.' });
            return;
          }
          if (!isTrustedSettingsRequest(req)) {
            writeJson(res, 403, { success: false, error: 'cross-site requests forbidden' });
            return;
          }
          if (!assertTrustedSettingsRequest(req, res, ctx)) return;
          try {
            const parsed = await readBody(req);
            const sid = String(parsed.sessionId || new URL(req.url, 'http://localhost').searchParams.get('sessionId') || '').trim();
            const targetCwd = parsed.cwd ? String(parsed.cwd) : resolveCwd(null);
            const snap = await engine.createSnapshot(parsed.label, { sessionId: sid, cwd: targetCwd });
            writeJson(res, 200, { success: true, snapshot: snap });
          } catch (e) {
            const status = e.statusCode || 400;
            writeJson(res, status, { success: false, error: String(e.message || e) });
          }
        },
      }));

      disposals.push(ctx.webServer.register({
        kind: 'exact',
        path: '/dsh-time-machine/delete',
        handler: async (req, res) => {
          if (req.method !== 'POST') {
            writeJson(res, 405, { success: false, error: 'Method Not Allowed. POST required.' });
            return;
          }
          if (!isTrustedSettingsRequest(req)) {
            writeJson(res, 403, { success: false, error: 'cross-site requests forbidden' });
            return;
          }
          if (!assertTrustedSettingsRequest(req, res, ctx)) return;
          try {
            const parsed = await readBody(req);
            const targetCwd = parsed.cwd ? String(parsed.cwd) : resolveCwd(null);
            const out = await engine.deleteSnapshot(String(parsed.id || ''), { confirm: parsed.confirm, cwd: targetCwd });
            writeJson(res, 200, { success: true, ...out });
          } catch (e) {
            const status = e.statusCode || 400;
            writeJson(res, status, { success: false, error: String(e.message || e), code: e.code || '' });
          }
        },
      }));

      disposals.push(ctx.webServer.register({
        kind: 'exact',
        path: '/dsh-time-machine/prune',
        handler: async (req, res) => {
          if (req.method !== 'POST') {
            writeJson(res, 405, { success: false, error: 'Method Not Allowed. POST required.' });
            return;
          }
          if (!isTrustedSettingsRequest(req)) {
            writeJson(res, 403, { success: false, error: 'cross-site requests forbidden' });
            return;
          }
          if (!assertTrustedSettingsRequest(req, res, ctx)) return;
          try {
            const parsed = await readBody(req);
            const sid = String(parsed.sessionId || new URL(req.url, 'http://localhost').searchParams.get('sessionId') || '');
            const targetCwd = parsed.cwd ? String(parsed.cwd) : resolveCwd(null);
            const out = await engine.pruneSnapshots(sid, parsed.keep, { cwd: targetCwd });
            writeJson(res, 200, { success: true, sessionId: sid, ...out });
          } catch (e) {
            const status = e.statusCode || 400;
            writeJson(res, status, { success: false, error: String(e.message || e) });
          }
        },
      }));

      disposals.push(ctx.webServer.register({
        kind: 'exact',
        path: '/dsh-time-machine/rollback',
        handler: async (req, res) => {
          if (req.method !== 'POST') {
            writeJson(res, 405, { success: false, error: 'Method Not Allowed. POST required.' });
            return;
          }
          if (!isTrustedSettingsRequest(req)) {
            writeJson(res, 403, { success: false, error: 'cross-site requests forbidden' });
            return;
          }
          if (!assertTrustedSettingsRequest(req, res, ctx)) return;
          try {
            const parsed = await readBody(req);
            const targetCwd = parsed.cwd ? String(parsed.cwd) : undefined;
            const out = await engine.rollbackSnapshot(String(parsed.id || ''), { confirm: parsed.confirm, cwd: targetCwd });
            writeJson(res, 200, { success: true, ...out });
          } catch (e) {
            const status = e.statusCode || 400;
            writeJson(res, status, { success: false, error: String(e.message || e), code: e.code || '' });
          }
        },
      }));

      disposals.push(ctx.webServer.register({
        kind: 'exact',
        path: '/dsh-time-machine/rollback-file',
        handler: async (req, res) => {
          if (req.method !== 'POST') {
            writeJson(res, 405, { success: false, error: 'Method Not Allowed. POST required.' });
            return;
          }
          if (!isTrustedSettingsRequest(req)) {
            writeJson(res, 403, { success: false, error: 'cross-site requests forbidden' });
            return;
          }
          if (!assertTrustedSettingsRequest(req, res, ctx)) return;
          try {
            const parsed = await readBody(req);
            const targetCwd = parsed.cwd ? String(parsed.cwd) : undefined;
            const out = await engine.rollbackFile(String(parsed.id || ''), String(parsed.filePath || ''), { confirm: parsed.confirm, cwd: targetCwd });
            writeJson(res, 200, { success: true, ...out });
          } catch (e) {
            const status = e.statusCode || 400;
            writeJson(res, status, { success: false, error: String(e.message || e) });
          }
        },
      }));
    } catch (err) {
      logger.warn('[dsh-time-machine] web routes registration failed:', err.message || err);
    }
    return () => { for (const d of disposals) try { typeof d === 'function' && d(); } catch (err) { if (err) { /* best-effort */ } /* ignore route cleanup */ } };
  }, 'dsh-time-machine: web routes');

  
  // One-click plugin updater route per DSH standard
  ctx.effect(() => {
    return registerPluginUpdater(ctx, {
      endpoint: '/api/dsh-time-machine/update',
      packageName: '@goodandready/dsh-time-machine',
      manifestUrl: new URL('../package.json', import.meta.url),
    });
  }, 'dsh-time-machine: plugin updater route');

  ctx.provide?.('timeMachineEngine', engine);
}