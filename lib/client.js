window.__ModuleLoader__.load({
  id: '@goodandready/dsh-time-machine',
  factory: (require) => {
    var module = { exports: {} };
    const React = require('react');
    const NS = 'dsh-time-machine';
    // Plugins page row seat (DSH 0.1.6-alpha.2): key = '<package name>#<row id>'.
    const PKG = '@goodandready/dsh-time-machine';
    const ROW_ID = 'dsh-time-machine';
    const ROW_CONFIG_KEY = PKG + '#' + ROW_ID;

    const CSS = `
.tm-card{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-3);border-radius:12px;list-style:none;margin:0;padding:0;overflow:hidden;box-sizing:border-box}
.tm-head{appearance:none;width:100%;font:inherit;color:inherit;text-align:left;cursor:pointer;background:0 0;border:0;border-radius:12px;display:flex;align-items:center;gap:12px;padding:14px 16px;transition:background .15s ease}
.tm-head:hover{background:var(--dsw-alias-interactive-bg-hover, var(--dsw-alias-bg-layer-2))}
.tm-head:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:-2px}
.tm-head-text{display:flex;flex-direction:column;gap:2px;flex:1;min-width:0}
.tm-title{color:var(--dsw-alias-label-primary);font-size:15px;font-weight:600;line-height:1.4;display:flex;align-items:center;gap:8px}
.tm-sub{color:var(--dsw-alias-label-secondary);font-size:13px;line-height:1.45}
.tm-chev{margin-left:auto;flex:none;color:var(--dsw-alias-label-tertiary);transition:transform .16s}
.tm-chev-open{transform:rotate(180deg)}
.tm-body{border-top:1px solid var(--dsw-alias-border-l2);margin:0 16px;padding:12px 0 16px;display:flex;flex-direction:column;gap:14px}
.tm-field{display:flex;flex-direction:column;gap:6px;padding:8px 0}
.tm-label{color:var(--dsw-alias-label-secondary);font-size:12px;display:flex;align-items:center;gap:8px}
.tm-input{height:36px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);border-radius:8px;padding:0 12px;font-size:13px;box-sizing:border-box;transition:border-color .15s ease}
.tm-input:focus{outline:none;border-color:var(--dsw-alias-state-brand-primary, var(--dsw-alias-label-primary))}
.tm-foot{border-top:1px solid var(--dsw-alias-border-l2);display:flex;justify-content:flex-end;align-items:center;gap:8px;padding:12px 0 4px}
.tm-save{appearance:none;font:inherit;cursor:pointer;border:1px solid transparent;border-radius:8px;padding:7px 16px;font-size:13px;font-weight:500;background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-layer-3);transition:all .15s ease}
.tm-save:hover:not(:disabled){opacity:0.88}
.tm-save:disabled{opacity:.45;cursor:not-allowed}

.tm-btn{appearance:none;font:inherit;cursor:pointer;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;padding:6px 12px;font-size:12px;font-weight:500;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);display:inline-flex;align-items:center;justify-content:center;gap:5px;transition:all .15s ease}
.tm-btn:hover:not(:disabled){background:var(--dsw-alias-bg-layer-4, var(--dsw-alias-bg-layer-2));border-color:var(--dsw-alias-label-dimmed, var(--dsw-alias-border-l2))}
.tm-btn-primary{background:var(--dsw-alias-label-primary);color:var(--dsw-alias-bg-layer-3);border-color:transparent}
.tm-btn-primary:hover:not(:disabled){background:var(--dsw-alias-label-primary) !important;color:var(--dsw-alias-bg-layer-3) !important;opacity:0.88}
.tm-btn-danger{color:var(--dsw-alias-state-error-primary);border-color:var(--dsw-alias-state-error-border, var(--dsw-alias-state-error-primary))}
.tm-btn-danger:hover:not(:disabled){background:var(--dsw-alias-state-error-bg, var(--dsw-alias-bg-layer-2)) !important;border-color:var(--dsw-alias-state-error-primary)}
.tm-btn-disabled{opacity:0.5;cursor:not-allowed}

.tm-badge{font-size:11px;padding:2px 8px;border-radius:999px;border:1px solid var(--dsw-alias-border-l2);display:inline-flex;align-items:center;gap:4px;font-weight:500}
.tm-badge-ok{border-color:var(--dsw-alias-state-success-primary);color:var(--dsw-alias-state-success-primary);background:var(--dsw-alias-state-success-bg, var(--dsw-alias-bg-layer-2))}
.tm-badge-warn{border-color:var(--dsw-alias-state-warning-primary);color:var(--dsw-alias-state-warning-primary);background:var(--dsw-alias-state-warning-bg, var(--dsw-alias-bg-layer-2))}
.tm-badge-bad{border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary);background:var(--dsw-alias-state-error-bg, var(--dsw-alias-bg-layer-2))}

.tm-row{display:flex;align-items:center;gap:10px;padding:10px 14px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-layer-2);transition:background .15s ease}
.tm-row:hover{background:var(--dsw-alias-bg-layer-4, var(--dsw-alias-bg-layer-2))}
.tm-row-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:3px}
.tm-row-title{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere;display:flex;align-items:center;gap:8px}
.tm-row-meta{font-size:11px;color:var(--dsw-alias-label-secondary);display:flex;align-items:center;gap:6px}
.tm-commit-tag{font-family:monospace;font-size:10px;padding:1px 5px;border-radius:4px;background:var(--dsw-alias-bg-layer-1);border:1px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary)}

.tm-modal{position:fixed;inset:0;background:var(--dsw-alias-mask-bg, var(--dsw-alias-bg-layer-1));display:flex;align-items:center;justify-content:center;z-index:9999;padding:16px;backdrop-filter:blur(2px)}
.tm-modal-box{max-width:820px;width:100%;max-height:85vh;overflow:auto;background:var(--dsw-alias-bg-layer-3);border:1px solid var(--dsw-alias-border-l2);border-radius:12px;padding:18px;display:flex;flex-direction:column;gap:12px;box-shadow:var(--dsw-alias-shadow-l3, 0 12px 32px var(--dsw-alias-border-l2))}

.tm-diff-layout{display:flex;gap:12px;min-height:360px;max-height:65vh;overflow:hidden}
.tm-diff-sidebar{width:220px;flex:none;border-right:1px solid var(--dsw-alias-border-l2);display:flex;flex-direction:column;gap:4px;overflow-y:auto;padding-right:8px}
.tm-diff-item{padding:6px 10px;border-radius:6px;font-size:12px;cursor:pointer;display:flex;align-items:center;justify-content:space-between;color:var(--dsw-alias-label-secondary);transition:all .15s ease}
.tm-diff-item:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.tm-diff-item-active{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-weight:600}
.tm-diff-stat-add{color:var(--dsw-alias-state-success-primary);font-size:10px;font-family:monospace}
.tm-diff-stat-del{color:var(--dsw-alias-state-error-primary);font-size:10px;font-family:monospace}
.tm-diff-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:8px;overflow:hidden}
.tm-diff-header{display:flex;align-items:center;justify-content:space-between;gap:8px}

.tm-preview{padding:12px 14px;border-radius:8px;background:var(--dsw-alias-bg-layer-2);font-family:monospace;font-size:12px;white-space:pre-wrap;word-break:break-all;border:1px solid var(--dsw-alias-border-l2);max-height:60vh;overflow:auto;color:var(--dsw-alias-label-primary)}

.tm-tab{padding:14px;display:flex;flex-direction:column;gap:14px;height:100%;box-sizing:border-box;overflow:auto}
.tm-alert-err{padding:10px 14px;border-radius:8px;background:var(--dsw-alias-state-error-bg, var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-state-error-primary);font-size:13px;border:1px solid var(--dsw-alias-state-error-border, var(--dsw-alias-state-error-primary))}
`;

    function ensureStyles() {
      if (typeof document === 'undefined' || !document.head) return;
      if (typeof document.getElementById === 'function' && document.getElementById('dsh-time-machine-full-css')) return;
      if (typeof document.querySelector === 'function' && document.querySelector('style[data-dsh-plugin="' + NS + '"]')) return;
      const tag = document.createElement('style');
      tag.id = 'dsh-time-machine-full-css';
      tag.setAttribute('data-dsh-plugin', NS);
      tag.textContent = CSS;
      document.head.appendChild(tag);
    }

    const en = {
      title: 'Time Machine & Checkpoints',
      sub: 'Shadow snapshots, diff and instant rollback for agent safety.',
      loading: 'Loading…',
      create: 'Create checkpoint',
      labelPh: 'Checkpoint label',
      list: 'Timeline',
      empty: 'No checkpoints yet.',
      diff: 'Diff',
      rollback: 'Rollback',
      delete: 'Delete',
      confirmDelete: 'Delete this checkpoint?',
      confirmRollback: 'Rollback to this checkpoint? This will reset the workspace.',
      close: 'Close',
      save: 'Save',
      saved: 'Saved',
      autoSnapshot: 'Auto snapshot before file changes',
      maxSnapshots: 'Max snapshots',
      autoHeal: 'Prompt recovery on failure',
      unavailable: 'Settings unavailable',
      tabTitle: 'Time Machine',
      sidebarNotice: 'Checkpoints and timeline are available in the Time Machine sidebar tab.',
      guideTitle: 'Time Machine',
      guideDesc: 'Checkpoints, visual diffs and instant workspace rollback.',
      restoreFile: 'Restore File',
      confirmRestoreFile: 'Restore this file to checkpoint state?',
      fileRestored: 'File restored successfully.',
      filesChanged: 'Changed Files',
      allFiles: 'All Files',
      selectFile: 'Select a file to view diff',
      updaterTitle: 'Plugin Updates',
      updaterCheck: 'Check updates',
      updaterChecking: 'Checking…',
      updaterCurrent: 'Current version',
      updaterLatest: 'Latest version',
      updaterUpToDate: 'Up to date',
      updaterUpdateNow: 'Update to v{version}',
      updaterUpdating: 'Updating…',
      updaterSuccess: 'Plugin updated successfully! Please restart DSH service.',
      updaterFailed: 'Update check failed: ',
      rollbackSuccess: 'Workspace rolled back successfully.',
      preRollbackCreated: 'Pre-rollback checkpoint saved: ',
    };
    const zh = {
      title: '时光机与检查点',
      sub: '影子快照、差异对比与即时回滚，保障智能体安全。',
      loading: '加载中…',
      create: '创建检查点',
      labelPh: '检查点标签',
      list: '时间线',
      empty: '暂无检查点。',
      diff: '差异',
      rollback: '回滚',
      delete: '删除',
      confirmDelete: '确定删除此检查点？',
      confirmRollback: '确定回滚到此检查点？工作区将被重置。',
      close: '关闭',
      save: '保存',
      saved: '已保存',
      autoSnapshot: '文件变更前自动创建快照',
      maxSnapshots: '最大快照数',
      autoHeal: '命令失败时提示恢复',
      unavailable: '设置不可用',
      tabTitle: '时光机',
      sidebarNotice: '检查点时间线与管理可在侧边栏“时光机”标签页中查看。',
      guideTitle: '时光机',
      guideDesc: '快照检查点、差异对比与即时工作区回滚。',
      restoreFile: '恢复此文件',
      confirmRestoreFile: '确定将此文件恢复至快照状态？',
      fileRestored: '文件已成功恢复。',
      filesChanged: '变更文件列表',
      allFiles: '所有变更',
      selectFile: '选择文件以查看差异',
      updaterTitle: '插件更新',
      updaterCheck: '检查更新',
      updaterChecking: '正在检查…',
      updaterCurrent: '当前版本',
      updaterLatest: '最新版本',
      updaterUpToDate: '已是最新',
      updaterUpdateNow: '一键更新至 v{version}',
      updaterUpdating: '正在更新…',
      updaterSuccess: '插件更新成功！请重启 DSH 服务以生效。',
      updaterFailed: '更新检查失败：',
      rollbackSuccess: '工作区已成功回滚。',
      preRollbackCreated: '已保存回滚前快照：',
    };

    let ChevronIcon = null;
    try {
      const primitives = require('@deepseek-ai/dsh-client-ui-primitives');
      ChevronIcon = primitives && primitives.IconChevronDownOutline14;
    } catch (e) { ChevronIcon = null; }
    function FallbackChevron(props) {
      return React.createElement('svg', { width: 14, height: 14, viewBox: '0 0 14 14', fill: 'none', 'aria-hidden': 'true', ...props },
        React.createElement('path', { d: 'M11.8486 5.5L11.4238 5.92383L8.69727 8.65137C8.44157 8.90706 8.21562 9.13382 8.01172 9.29785C7.79912 9.46883 7.55595 9.61756 7.25 9.66602C7.08435 9.69222 6.91565 9.69222 6.75 9.66602C6.44405 9.61756 6.20088 9.46883 5.98828 9.29785C5.78438 9.13382 5.55843 8.90706 5.30273 8.65137L2.57617 5.92383L2.15137 5.5L3 4.65137L3.42383 5.07617L6.15137 7.80273C6.42595 8.07732 6.59876 8.24849 6.74023 8.3623C6.87291 8.46904 6.92272 8.47813 6.9375 8.48047C6.97895 8.48703 7.02105 8.48703 7.0625 8.48047C7.07728 8.47813 7.12709 8.46904 7.25977 8.3623C7.40124 8.24849 7.57405 8.07732 7.84863 7.80273L10.5762 5.07617L11 4.65137L11.8486 5.5', fill: 'currentColor' }));
    }
    const Chevron = ChevronIcon || FallbackChevron;


    function TimeMachineIcon(props) {
      const s = typeof props === "number" ? props : (props && props.size) || 16;
      const cls = (props && props.className) || "";
      return React.createElement("svg", {
        width: s,
        height: s,
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: "2",
        strokeLinecap: "round",
        strokeLinejoin: "round",
        className: cls,
        style: { width: s, height: s, display: "inline-block", flex: "none" }
      },
        React.createElement("circle", { cx: 12, cy: 12, r: 10 }),
        React.createElement("polyline", { points: "12 6 12 12 16 14" })
      );
    }
    function useLocale(ctx) {
      if (!ctx || !ctx.locale) return 'en';
      const lang = React.useSyncExternalStore(
        React.useMemo(() => (cb) => ctx.locale.subscribe ? (ctx.locale.subscribe(cb) ?? (() => {})) : (() => {}), [ctx]),
        React.useCallback(() => (ctx.locale.getSnapshot && ctx.locale.getSnapshot()?.active) || 'en', [ctx])
      );
      return lang;
    }

    function sessionIdOf(ctx) {
      try {
        if (!ctx) return '';
        if (ctx.scope) {
          if (ctx.scope.session) return String(ctx.scope.session.id || ctx.scope.session.header?.id || '');
          if (typeof ctx.scope.id === 'string') return ctx.scope.id;
        }
        if (ctx.session) return String(ctx.session.id || ctx.session.header?.id || '');
        if (ctx.get && typeof ctx.get === 'function') {
          const s = ctx.get('session');
          if (s) return String(s.id || s.header?.id || '');
        }
      } catch (err) { if (typeof console !== 'undefined' && console.debug) console.debug(err);
        // best-effort session ID detection
      }
      return '';
    }

    function Timeline({ t, ctx }) {
      const sid = sessionIdOf(ctx);
      const [snapshots, setSnapshots] = React.useState([]);
      const [loading, setLoading] = React.useState(false);
      const [label, setLabel] = React.useState('');
      const [diffData, setDiffData] = React.useState(null); // { id, diff, files }
      const [selectedFile, setSelectedFile] = React.useState(null);
      const [busy, setBusy] = React.useState(false);
      const [err, setErr] = React.useState('');
      const [infoMsg, setInfoMsg] = React.useState('');

      const fetchList = React.useCallback(() => {
        setLoading(true); setErr('');
        const q = sid ? '?sessionId=' + encodeURIComponent(sid) : '';
        fetch('/dsh-time-machine/snapshots' + q).then(r => r.json()).then(j => {
          if (j.success) setSnapshots(j.snapshots || []);
          else setErr(j.error || 'load failed');
        }).catch(e => setErr(String(e.message || e))).finally(() => setLoading(false));
      }, [sid]);

      React.useEffect(() => { fetchList(); }, [fetchList]);

      const onCreate = () => {
        if (!label.trim()) return;
        setBusy(true); setErr('');
        fetch('/dsh-time-machine/create', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ label, sessionId: sid }) })
          .then(r => r.json()).then(j => {
            if (!j.success) throw new Error(j.error || 'create failed');
            setLabel(''); fetchList();
          }).catch(e => setErr(String(e.message || e))).finally(() => setBusy(false));
      };
      const onDiff = (id) => {
        setBusy(true); setErr(''); setInfoMsg('');
        fetch('/dsh-time-machine/diff?from=' + encodeURIComponent(id) + '&format=patch').then(r => r.json()).then(j => {
          if (!j.success) throw new Error(j.error || 'diff failed');
          setDiffData({ id, diff: j.diff || '', files: j.files || [] });
          setSelectedFile(null);
        }).catch(e => setErr(String(e.message || e))).finally(() => setBusy(false));
      };
      const onRestoreFile = (id, filePath) => {
        if (!window.confirm(t.confirmRestoreFile || 'Restore this file?')) return;
        setBusy(true); setErr(''); setInfoMsg('');
        fetch('/dsh-time-machine/rollback-file', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ id, filePath, confirm: true })
        }).then(r => r.json()).then(j => {
          if (!j.success) throw new Error(j.error || 'restore failed');
          setInfoMsg(t.fileRestored || 'File restored.');
          onDiff(id);
        }).catch(e => setErr(String(e.message || e))).finally(() => setBusy(false));
      };
      const onRollback = (id) => {
        if (!window.confirm(t.confirmRollback)) return;
        setBusy(true); setErr('');
        fetch('/dsh-time-machine/rollback', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, confirm: true }) })
          .then(r => r.json()).then(j => {
            if (!j.success) throw new Error(j.error || 'rollback failed');
            if (j.preRollbackId) {
              setInfoMsg((t.rollbackSuccess || 'Workspace rolled back successfully.') + ' ' + (t.preRollbackCreated || 'Pre-rollback checkpoint saved: ') + j.preRollbackId);
            }
            fetchList();
          }).catch(e => setErr(String(e.message || e))).finally(() => setBusy(false));
      };
      const onDelete = (id) => {
        if (!window.confirm(t.confirmDelete)) return;
        setBusy(true); setErr('');
        fetch('/dsh-time-machine/delete', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id, confirm: true }) })
          .then(r => r.json()).then(j => {
            if (!j.success) throw new Error(j.error || 'delete failed');
            fetchList();
          }).catch(e => setErr(String(e.message || e))).finally(() => setBusy(false));
      };

      return React.createElement('div', { style: { display: 'flex', flexDirection: 'column', gap: 12 } },
        React.createElement('div', { style: { display: 'flex', gap: 8 } },
          React.createElement('input', {
            className: 'tm-input',
            style: { flex: 1 },
            placeholder: t.labelPh,
            value: label,
            onKeyDown: (e) => { if (e.key === 'Enter') onCreate(); },
            onChange: (e) => setLabel(e.target.value)
          }),
          React.createElement('button', { className: 'tm-btn tm-btn-primary', disabled: busy || !label.trim(), onClick: onCreate }, t.create)
        ),
        loading ? React.createElement('div', { className: 'tm-label' }, t.loading) : null,
        err ? React.createElement('div', { className: 'tm-alert-err' }, err) : null,
        snapshots.length === 0 && !loading ? React.createElement('div', { className: 'tm-label', style: { fontStyle: 'italic', padding: '8px 0' } }, t.empty) : null,
        React.createElement('div', { className: 'tm-list' },
          snapshots.map(s => React.createElement('div', { key: s.id, className: 'tm-row' },
            React.createElement('span', { className: 'tm-row-main' },
              React.createElement('span', { className: 'tm-row-title' },
                s.label,
                s.commit ? React.createElement('span', { className: 'tm-commit-tag' }, s.commit.slice(0, 7)) : null
              ),
              React.createElement('span', { className: 'tm-row-meta' },
                new Date(s.createdAt).toLocaleString(),
                React.createElement('span', { style: { opacity: 0.6 } }, '· ' + s.id)
              )
            ),
            React.createElement('button', { className: 'tm-btn', disabled: busy, onClick: () => onDiff(s.id) }, t.diff),
            React.createElement('button', { className: 'tm-btn tm-btn-danger', disabled: busy, onClick: () => onRollback(s.id) }, t.rollback),
            React.createElement('button', { className: 'tm-btn tm-btn-danger', disabled: busy, onClick: () => onDelete(s.id) }, t.delete)
          ))
        ),
        diffData !== null ? React.createElement('div', { className: 'tm-modal', onClick: () => setDiffData(null) },
          React.createElement('div', { className: 'tm-modal-box', onClick: (e) => e.stopPropagation() },
            React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--dsw-alias-border-l2)', paddingBottom: 10 } },
              React.createElement('span', { style: { fontWeight: 600, fontSize: 14, color: 'var(--dsw-alias-label-primary)' } }, 'Unified Diff ' + (diffData.files && diffData.files.length ? '(' + diffData.files.length + ' files)' : '')),
              React.createElement('button', { className: 'tm-btn', onClick: () => setDiffData(null) }, t.close)
            ),
            infoMsg ? React.createElement('div', { className: 'tm-badge tm-badge-ok', style: { padding: '6px 12px', fontSize: 12 } }, infoMsg) : null,
            React.createElement('div', { className: 'tm-diff-layout' },
              diffData.files && diffData.files.length > 0 ? React.createElement('div', { className: 'tm-diff-sidebar' },
                React.createElement('div', {
                  className: 'tm-diff-item ' + (selectedFile === null ? 'tm-diff-item-active' : ''),
                  onClick: () => setSelectedFile(null)
                }, t.allFiles || 'All Changes'),
                diffData.files.map(f => React.createElement('div', {
                  key: f.path,
                  className: 'tm-diff-item ' + (selectedFile === f.path ? 'tm-diff-item-active' : ''),
                  onClick: () => setSelectedFile(f.path)
                },
                  React.createElement('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, f.path.split('/').pop()),
                  React.createElement('span', { style: { display: 'flex', gap: 4 } },
                    f.additions ? React.createElement('span', { className: 'tm-diff-stat-add' }, '+' + f.additions) : null,
                    f.deletions ? React.createElement('span', { className: 'tm-diff-stat-del' }, '-' + f.deletions) : null
                  )
                ))
              ) : null,
              React.createElement('div', { className: 'tm-diff-main' },
                selectedFile ? React.createElement('div', { className: 'tm-diff-header' },
                  React.createElement('span', { style: { fontFamily: 'monospace', fontSize: 12, color: 'var(--dsw-alias-label-primary)' } }, selectedFile),
                  React.createElement('button', {
                    className: 'tm-btn tm-btn-primary',
                    disabled: busy,
                    onClick: () => onRestoreFile(diffData.id, selectedFile)
                  }, t.restoreFile || 'Restore File')
                ) : null,
                React.createElement('pre', { className: 'tm-preview', style: { flex: 1, margin: 0 } },
                  (() => {
                    if (!selectedFile) return diffData.diff || '(empty diff)';
                    const lines = (diffData.diff || '').split('\n');
                    let inHeader = false;
                    let fileLines = [];
                    for (let i = 0; i < lines.length; i++) {
                      const line = lines[i];
                      if (line.startsWith('diff --git ')) {
                        inHeader = line.includes(' b/' + selectedFile) || line.includes(' a/' + selectedFile);
                      }
                      if (inHeader) fileLines.push(line);
                    }
                    return fileLines.length > 0 ? fileLines.join('\n') : '(no changes for this file)';
                  })()
                )
              )
            )
          )
        ) : null
      );
    }


    function PluginUpdaterBox(props) {
      const t = props.t || {};
      const [status, setStatus] = React.useState(null);
      const [loading, setLoading] = React.useState(false);
      const [updating, setUpdating] = React.useState(false);
      const [msg, setMsg] = React.useState(null);

      const checkUpdate = React.useCallback(async () => {
        setLoading(true);
        setMsg(null);
        try {
          const res = await fetch('/api/dsh-time-machine/update', {
            headers: { accept: 'application/json' },
            cache: 'no-store',
          });
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const data = await res.json();
          setStatus(data);
        } catch (e) {
          setMsg({ ok: false, text: (t.updaterFailed || 'Update check failed: ') + ((e && e.message) || String(e)) });
        } finally {
          setLoading(false);
        }
      }, [t]);

      const onUpdateNow = async () => {
        setUpdating(true);
        setMsg(null);
        try {
          const res = await fetch('/api/dsh-time-machine/update', {
            method: 'POST',
            headers: {
              'x-dsh-plugin-update': '1',
              'content-type': 'application/json',
            },
          });
          const data = await res.json();
          if (!res.ok) throw new Error((data && data.error) || 'HTTP ' + res.status);
          setStatus(data);
          setMsg({ ok: true, text: t.updaterSuccess || 'Plugin updated successfully! Restart DSH to apply.' });
        } catch (e) {
          setMsg({ ok: false, text: (e && e.message) || String(e) });
        } finally {
          setUpdating(false);
        }
      };

      React.useEffect(() => {
        checkUpdate();
      }, [checkUpdate]);

      const currentVer = (status && status.currentVersion) || '0.1.17';
      const latestVer = status && status.latestVersion;
      const updateAvailable = Boolean(status && status.updateAvailable && latestVer && latestVer !== currentVer);

      return React.createElement('div', { className: 'tm-field', style: { borderTop: '1px solid var(--dsw-alias-border-l2)', paddingTop: 10, marginTop: 6, gap: 8 } },
        React.createElement('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 } },
          React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 8 } },
            React.createElement('span', { style: { fontSize: 13, fontWeight: 600, color: 'var(--dsw-alias-label-primary)' } }, '🔄 ' + (t.updaterTitle || 'Plugin Updates')),
            React.createElement('span', { className: 'tm-badge ' + (updateAvailable ? 'tm-badge-warn' : 'tm-badge-ok') },
              updateAvailable ? 'v' + latestVer + ' available' : 'v' + currentVer + ' (' + (t.updaterUpToDate || 'Up to date') + ')'
            )
          ),
          React.createElement('div', { style: { display: 'flex', gap: 8 } },
            updateAvailable
              ? React.createElement('button', {
                  type: 'button',
                  className: 'tm-btn tm-btn-primary',
                  onClick: onUpdateNow,
                  disabled: updating || loading,
                }, updating ? (t.updaterUpdating || 'Updating…') : (t.updaterUpdateNow || 'Update to v{version}').replace('{version}', latestVer))
              : null,
            React.createElement('button', {
              type: 'button',
              className: 'tm-btn',
              onClick: checkUpdate,
              disabled: loading || updating,
            }, loading ? (t.updaterChecking || 'Checking…') : (t.updaterCheck || 'Check updates'))
          )
        ),
        msg ? React.createElement('div', { className: msg.ok ? 'tm-badge tm-badge-ok' : 'tm-alert-err', style: { padding: '6px 10px', fontSize: 12, borderRadius: 6 } }, msg.text) : null
      );
    }

    function PluginCard(props) {
      const ctx = props.ctx;
      const page = !!(props && props.view === 'page');
      const [expanded, setExpanded] = React.useState(!!page);
      const lang = useLocale(ctx);
      const t = lang.startsWith('zh') ? zh : en;
      const [settingsStatus, setSettingsStatus] = React.useState('loading');
      const [draft, setDraft] = React.useState({ autoSnapshotEnabled: true, maxSnapshots: 20, autoHealPrompt: true });
      const [saving, setSaving] = React.useState(false);
      const [saveErr, setSaveErr] = React.useState('');

      const scope = React.useMemo(() => {
        try {
          const ss = (ctx && ctx.get && (()=>{ try{return ctx.get('settingsScope')}catch{return null} })()) || (ctx && ctx.settingsScope);
          return ss ? ss.bind({ namespace: NS }) : null;
        } catch {
          return null;
        }
      }, [ctx]);

      React.useEffect(() => { ensureStyles(); }, []);

      React.useEffect(() => {
        if (!scope) { setSettingsStatus('unavailable'); return; }
        let alive = true;
        const sync = () => {
          try {
            const snap = scope.getSnapshot ? scope.getSnapshot() : null;
            if (!snap) { if (alive) setSettingsStatus('loading'); return; }
            if (snap.status === 'loading') { if (alive) setSettingsStatus('loading'); return; }
            if (snap.status === 'unavailable') { if (alive) setSettingsStatus('unavailable'); return; }
            const val = snap.value || snap.data || {};
            if (alive) {
              setDraft({
                autoSnapshotEnabled: val.autoSnapshotEnabled ?? true,
                maxSnapshots: val.maxSnapshots ?? 20,
                autoHealPrompt: val.autoHealPrompt ?? true,
              });
              setSettingsStatus('ready');
            }
          } catch { if (alive) setSettingsStatus('unavailable'); }
        };
        sync();
        const unsub = scope.subscribe ? scope.subscribe(sync) : () => {};
        return () => { alive = false; try { unsub(); } catch (err) { if (typeof console !== 'undefined' && console.debug) console.debug(err); /* ignore unsub */ } };
      }, [scope]);

      const onSave = async () => {
        if (!scope) return;
        setSaving(true); setSaveErr('');
        try {
          const keys = ['autoSnapshotEnabled', 'maxSnapshots', 'autoHealPrompt'];
          const failures = [];
          for (const k of keys) {
            try { await scope.set(k, draft[k]); } catch (e) { failures.push(k + ': ' + String(e.message || e)); }
          }
          if (failures.length) setSaveErr(failures.join('; '));
        } catch (e) { setSaveErr(String(e.message || e)); }
        finally { setSaving(false); }
      };

      // Strict adherence to DSH Plugin Authoring: writable ONLY when ready
      const writable = settingsStatus === 'ready';

      // Row seat (plugins.row.config): the host page draws title/icon/crumb and the
      // padding, so the summary is a one-liner and the page drops our card chrome.
      if (props && props.view === 'summary') {
        return React.createElement('span', { className: 'tm-sub' }, t.subtitle || t.title)
      }

      return React.createElement(page ? 'div' : 'li', { className: page ? 'tm-page' : 'tm-card' },
        React.createElement('button', { type: 'button', className: 'tm-head', style: page ? { display: 'none' } : undefined, 'aria-expanded': page ? true : expanded, onClick: () => setExpanded(!expanded) },
          React.createElement('span', { className: 'tm-head-text' },
            React.createElement('span', { className: 'tm-title' },
              React.createElement(TimeMachineIcon, { size: 16 }),
              t.title,
              writable ? React.createElement('span', { className: 'tm-badge tm-badge-ok' }, 'Ready') : React.createElement('span', { className: 'tm-badge tm-badge-warn' }, settingsStatus)
            ),
            React.createElement('span', { className: 'tm-sub' }, t.sub)
          ),
          React.createElement(Chevron, { className: 'tm-chev' + (expanded ? ' tm-chev-open' : '') })
        ),
        expanded ? React.createElement('div', { className: 'tm-body' },
          React.createElement('div', null,
            settingsStatus === 'loading' ? React.createElement('div', { className: 'tm-label' }, t.loading) : null,
            settingsStatus === 'unavailable' ? React.createElement('div', { className: 'tm-label', style: { color: 'var(--dsw-alias-state-warning-primary)' } }, t.unavailable) : null,
            React.createElement('div', { className: 'tm-field' },
              React.createElement('label', { className: 'tm-label' },
                React.createElement('input', { type: 'checkbox', checked: !!draft.autoSnapshotEnabled, disabled: !writable, onChange: (e) => setDraft(d => ({ ...d, autoSnapshotEnabled: e.target.checked })) }), ' ' + t.autoSnapshot
              ),
              React.createElement('label', { className: 'tm-label', style: { flexDirection: 'column', alignItems: 'flex-start' } },
                React.createElement('span', null, t.maxSnapshots),
                React.createElement('input', { className: 'tm-input', type: 'number', style: { width: 120 }, value: draft.maxSnapshots, disabled: !writable, onChange: (e) => setDraft(d => ({ ...d, maxSnapshots: Number(e.target.value) || 20 })) })
              ),
              React.createElement('label', { className: 'tm-label' },
                React.createElement('input', { type: 'checkbox', checked: !!draft.autoHealPrompt, disabled: !writable, onChange: (e) => setDraft(d => ({ ...d, autoHealPrompt: e.target.checked })) }), ' ' + t.autoHeal
              )
            ),
            saveErr ? React.createElement('div', { className: 'tm-alert-err' }, saveErr) : null,
            React.createElement('div', { className: 'tm-foot' },
              React.createElement('button', { className: 'tm-btn tm-btn-primary', disabled: !writable || saving, onClick: onSave }, saving ? t.loading : t.save)
            )
          ),
          React.createElement(PluginUpdaterBox, { t }),
          React.createElement('div', { className: 'tm-field', style: { borderTop: '1px solid var(--dsw-alias-border-l2)', paddingTop: 10, marginTop: 6 } },
            React.createElement('div', { className: 'tm-label', style: { color: 'var(--dsw-alias-label-secondary)', fontStyle: 'italic' } }, t.sidebarNotice)
          )
        ) : null
      );
    }

    function TimeMachineTab(props) {
      const ctx = props.ctx;
      const lang = useLocale(ctx);
      const t = lang.startsWith('zh') ? zh : en;
      return React.createElement('div', { className: 'tm-tab' },
        React.createElement('div', { style: { fontSize: 13, fontWeight: 600, color: 'var(--dsw-alias-label-primary)' } }, t.tabTitle),
        React.createElement('div', { style: { fontSize: 12, color: 'var(--dsw-alias-label-secondary)', marginBottom: 4 } }, t.sub),
        React.createElement(Timeline, { t, ctx })
      );
    }

    module.exports.inject = ['slots', 'locale'];
    module.exports.apply = function apply(ctx) {
      ensureStyles();
      if (typeof ctx.effect === 'function') {
        ctx.effect(() => {
          if (ctx.locale && typeof ctx.locale.register === 'function') {
            ctx.locale.register(NS, { en, zh });
          }
        }, 'dsh-time-machine: dictionaries');
      } else if (ctx.locale && typeof ctx.locale.register === 'function') {
        try { ctx.locale.register(NS, { en, zh }); } catch (e) { console.error('[dsh-time-machine] locale.register failed', e); }
      }
      // declaration-safe settings registration (alpha2 SlotCore requires inject).
      // Plugin-list seat first: it is what the current core (0.1.6-alpha.2) renders as
      // the plugin's own page with its configuration. It takes an id and a static label
      // instead of a key, so it is registered on its own; the label must not read the
      // locale, because it is resolved while the page renders.
      const registeredSeats = new Set();
      const doRegisterItemSeat = () => {
        if (registeredSeats.has('plugins.item')) return;
        try {
          ctx.slots.register(
            { name: 'plugins.item', id: ROW_ID, order: 60, label: () => 'Time Machine', locale: NS, inject: () => ({ ctx }) },
            PluginCard,
          );
          registeredSeats.add('plugins.item');
        } catch (e) {
          console.error('[dsh-time-machine] plugins.item registration failed', e);
        }
      };
      // Row seat only. settings.plugin.item was retired before DSH 0.1.7-rc.2 —
      // one occurrence in the whole 0.1.7-rc.2 tree against 54 of plugins.item —
      // so listing it as a fallback only registered the card a second time on a
      // seat that no longer exists.
      const settingsSeats = [
        { name: 'plugins.row.config', key: ROW_CONFIG_KEY },
      ];
      const doRegisterSettings = (seat) => {
        if (registeredSeats.has(seat.name)) return;
        try {
          ctx.slots.register({ name: seat.name, key: seat.key, locale: NS, inject: () => ({ ctx }) }, PluginCard);
          registeredSeats.add(seat.name);
        } catch (e) {
          console.error('[dsh-time-machine] ' + seat.name + ' registration failed', e);
        }
      };
      // wait for host declaration; if inject not available, try direct (older DSH)
      if (ctx.slots && typeof ctx.slots.inject === 'function') {
        try {
          ctx.slots.inject('plugins.item', () => {
            doRegisterItemSeat();
          });
        } catch (e) {
          console.error('[dsh-time-machine] slots.inject failed for plugins.item', e);
          doRegisterItemSeat();
        }
        for (const seat of settingsSeats) {
          try {
            ctx.slots.inject(seat.name, () => {
              doRegisterSettings(seat);
            });
          } catch (e) {
            console.error('[dsh-time-machine] slots.inject failed for ' + seat.name, e);
            doRegisterSettings(seat);
          }
        }
      } else {
        doRegisterItemSeat();
        for (const seat of settingsSeats) doRegisterSettings(seat);
      }
      // Shared guard to prevent duplicate sidebar tab registration across providers
      let tabRegistered = false;

      // Native DSH Right Sidebar (DSH >= 0.1.5-alpha.1, primary)
      const doRegisterNativeSidebar = (nctx) => {
        if (tabRegistered) return;
        const reg = (nctx && nctx.sidebarRightTabs) || (nctx && nctx.get && (()=>{ try{return nctx.get('sidebarRightTabs')}catch{return null}})()) || ctx.sidebarRightTabs;
        if (!reg || typeof reg.register !== 'function') return;
        try {
          const tNative = (ctx.locale && ctx.locale.bind) ? ctx.locale.bind(NS) : (k) => k;
          const def = {
            id: NS,
            kind: 'time-machine',
            priority: 'extension',
            title: () => {
              const a = (ctx.locale && ctx.locale.getSnapshot && ctx.locale.getSnapshot().active) || 'en';
              return a.startsWith('zh') ? '时光机' : ('Time Machine');
            },
            guide: [{
              order: 35,
              title: () => {
                const a = (ctx.locale && ctx.locale.getSnapshot && ctx.locale.getSnapshot().active) || 'en';
                return a.startsWith('zh') ? '时光机' : ('Time Machine');
              },
              description: () => {
                const a = (ctx.locale && ctx.locale.getSnapshot && ctx.locale.getSnapshot().active) || 'en';
                return a.startsWith('zh') ? zh.guideDesc : en.guideDesc;
              },
              icon: TimeMachineIcon
            }]
          };

          const unregDef = reg.register(def);
          tabRegistered = true;

          // Register tab body in slot sidebar.right.pane.tab
          const doRegisterPaneTab = () => {
            try {
              ctx.slots.register({
                name: 'sidebar.right.pane.tab',
                key: NS,
                locale: NS,
                inject: () => ({ ctx })
              }, TimeMachineTab);
            } catch (e) {
              console.error('[dsh-time-machine] sidebar.right.pane.tab register failed', e);
            }
          };

          if (ctx.slots && typeof ctx.slots.inject === 'function') {
            try {
              ctx.slots.inject('sidebar.right.pane.tab', () => {
                doRegisterPaneTab();
              });
            } catch (e) {
              doRegisterPaneTab();
            }
          } else {
            doRegisterPaneTab();
          }
        } catch (e) {
          if (String(e && e.message || '').includes('already registered')) {
            tabRegistered = true;
          } else {
            console.error('[dsh-time-machine] native sidebarRightTabs register failed', e);
          }
        }
      };

      if (ctx.inject) {
        try {
          ctx.inject(['sidebarRightTabs'], (nctx) => {
            doRegisterNativeSidebar(nctx);
            return () => {};
          });
        } catch (e) {
          if (!String(e && e.message || '').includes('not declared')) {
            console.error('[dsh-time-machine] sidebarRightTabs inject failed', e);
          }
        }
      }

      // BetterSidebar: fallback path when native sidebarRightTabs is absent
      const doRegisterTab = (bctx) => {
        if (tabRegistered) return;
        const svc = (bctx && bctx.betterSidebar) || (bctx && bctx.get && (()=>{ try{return bctx.get('betterSidebar')}catch{return null}})()) || ctx.betterSidebar;
        if (!svc || typeof svc.registerTab !== 'function') return;
        try {
          svc.registerTab({
            id: 'time-machine',
            title: () => {
              const a = (ctx.locale && ctx.locale.getSnapshot && ctx.locale.getSnapshot().active) || 'en';
              return a.startsWith('zh') ? '时光机' : ('Time Machine');
            },
            order: 30,
            single: true,
            icon: TimeMachineIcon,
            component: (p) => React.createElement(TimeMachineTab, { ctx, ...p })
          });
          tabRegistered = true;
        } catch (e) {
          if (String(e && e.message || '').includes('already registered')) {
            tabRegistered = true;
          } else {
            console.error('[dsh-time-machine] betterSidebar registerTab failed', e);
          }
        }
      };
      if (ctx.inject) {
        try {
          ctx.inject(['betterSidebar'], (bctx) => {
            doRegisterTab(bctx);
            return () => {};
          });
        } catch (e) {
          if (String(e && e.message || '').includes('not declared')) {
            // service not declared in this host build - silently skip tab
          } else {
            console.error('[dsh-time-machine] betterSidebar inject failed', e);
          }
        }
      }
    };
    return module.exports;
  },
});