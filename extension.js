/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

const vscode = require('vscode');
const path = require('path');
const { WorkspaceIndexer } = require('./src/workspace/indexer');
const { RuntimeMonitor } = require('./src/workspace/runtimeMonitor');
const { isDframeworkProject, invalidateProjectCache, shouldProcessDocument } = require('./src/workspace/detector');
const { DframeworkCompletionProvider } = require('./src/providers/completionProvider');
const { DframeworkSignatureHelpProvider } = require('./src/providers/signatureHelpProvider');
const { DframeworkHoverProvider } = require('./src/providers/hoverProvider');
const { DframeworkDefinitionProvider } = require('./src/providers/definitionProvider');
const { DframeworkDiagnosticsProvider } = require('./src/providers/diagnosticsProvider');
const { DframeworkQuickFixProvider } = require('./src/providers/quickFixProvider');
const { DframeworkActionsProvider } = require('./src/features/actionsProvider');
const { DframeworkDiagnosticsTreeProvider } = require('./src/features/diagnosticsTreeProvider');
const { DframeworkRoutesExplorerProvider } = require('./src/features/routesExplorer');
const { DframeworkOverviewProvider } = require('./src/features/overviewProvider');
const { DframeworkRuntimeMonitorProvider } = require('./src/features/runtimeMonitorProvider');
const { DocService } = require('./src/features/docService');

const LANG_DSTRN = 'dstrn';
const LANG_JS = 'javascript';

let diagnosticsProvider = null;
let runtimeMonitor = null;

function activate(context) {
  const workspaceRoot = vscode.workspace.workspaceFolders && vscode.workspace.workspaceFolders.length > 0
    ? vscode.workspace.workspaceFolders[0].uri.fsPath
    : null;

  const indexer = new WorkspaceIndexer(workspaceRoot);
  const docService = new DocService();
  diagnosticsProvider = new DframeworkDiagnosticsProvider(indexer);
  runtimeMonitor = new RuntimeMonitor(workspaceRoot, indexer);

  const completionProvider = new DframeworkCompletionProvider(indexer);
  const signatureProvider = new DframeworkSignatureHelpProvider();
  const hoverProvider = new DframeworkHoverProvider(indexer);
  const definitionProvider = new DframeworkDefinitionProvider(indexer);
  const quickFixProvider = new DframeworkQuickFixProvider(indexer);

  const actionsProvider = new DframeworkActionsProvider();
  const diagnosticsTreeProvider = new DframeworkDiagnosticsTreeProvider(diagnosticsProvider, quickFixProvider, workspaceRoot, indexer);
  const routesTreeProvider = new DframeworkRoutesExplorerProvider(indexer);
  const overviewProvider = new DframeworkOverviewProvider(indexer);
  const runtimeProvider = new DframeworkRuntimeMonitorProvider(runtimeMonitor, workspaceRoot);
  const isProject = Boolean(workspaceRoot && isDframeworkProject(workspaceRoot));
  const statusBarItem = isProject ? createStatusBar(context) : null;

  const updateStatusBar = () => {
    if (!statusBarItem) return;
    refreshStatusBar(statusBarItem, indexer, runtimeMonitor, diagnosticsTreeProvider);
  };
  indexer.onChange(updateStatusBar);
  runtimeMonitor.onChange(updateStatusBar);

  if (isProject) {
    runtimeMonitor.refresh();
    updateStatusBar();
    indexer.index().then(() => {
      diagnosticsProvider.scanWorkspace(workspaceRoot);
      diagnosticsTreeProvider.refresh();
      updateStatusBar();
    }).catch(err => {
      console.error('[dframework] initial index failed:', err);
    });
    setupFileWatchers(context, indexer, runtimeMonitor, workspaceRoot, diagnosticsTreeProvider, updateStatusBar);
  }

  context.subscriptions.push(
    vscode.window.registerTreeDataProvider('dframework-actions', actionsProvider),
    vscode.window.registerTreeDataProvider('dframework-diagnostics', diagnosticsTreeProvider),
    vscode.window.registerTreeDataProvider('dframework-routes', routesTreeProvider),
    vscode.window.registerTreeDataProvider('dframework-overview', overviewProvider),
    vscode.window.registerTreeDataProvider('dframework-runtime', runtimeProvider),

    vscode.commands.registerCommand('dframework.startServer', () => {
      DframeworkActionsProvider.executeCommandInTerminal('dstrn serve', 'dframework dev', workspaceRoot);
    }),
    vscode.commands.registerCommand('dframework.startQueueWorker', () => {
      DframeworkActionsProvider.executeCommandInTerminal('dstrn queue:work', 'dframework queue', workspaceRoot);
    }),
    vscode.commands.registerCommand('dframework.runTinker', () => {
      DframeworkActionsProvider.executeCommandInTerminal('dstrn tinker', 'dframework tinker', workspaceRoot);
    }),
    vscode.commands.registerCommand('dframework.runArchitecture', () => {
      DframeworkActionsProvider.executeCommandInTerminal('dstrn architecture', 'dframework architecture', workspaceRoot);
    }),
    vscode.commands.registerCommand('dframework.runDoctor', () => {
      DframeworkActionsProvider.executeCommandInTerminal('dstrn doctor', 'dframework doctor', workspaceRoot);
    }),
    vscode.commands.registerCommand('dframework.runLangLint', () => {
      DframeworkActionsProvider.executeCommandInTerminal('dstrn lang:lint', 'dframework quality', workspaceRoot);
    }),
    vscode.commands.registerCommand('dframework.generateKey', () => {
      DframeworkActionsProvider.executeCommandInTerminal('dstrn key:generate', 'dframework key', workspaceRoot);
    }),
    vscode.commands.registerCommand('dframework.clearLogs', () => {
      DframeworkActionsProvider.executeCommandInTerminal('dstrn logs:clear', 'dframework logs', workspaceRoot);
    }),

    vscode.commands.registerCommand('dframework.applyQuickFix', async (item) => {
      await diagnosticsTreeProvider.applyQuickFix(item);
      updateStatusBar();
    }),
    vscode.commands.registerCommand('dframework.fixAllIssues', async () => {
      await diagnosticsTreeProvider.fixAllIssues();
      updateStatusBar();
    }),
    vscode.commands.registerCommand('dframework.refreshDiagnostics', () => {
      if (workspaceRoot) diagnosticsProvider.scanWorkspace(workspaceRoot);
      diagnosticsTreeProvider.refresh();
      updateStatusBar();
    }),
    vscode.commands.registerCommand('dframework.refreshOverview', () => indexer.index()),
    vscode.commands.registerCommand('dframework.refreshRuntime', () => {
      runtimeMonitor.refresh();
      runtimeProvider.refresh();
      updateStatusBar();
    }),
    vscode.commands.registerCommand('dframework.refreshRoutes', async () => {
      await indexer.index();
      if (workspaceRoot) diagnosticsProvider.scanWorkspace(workspaceRoot);
      diagnosticsTreeProvider.refresh();
      updateStatusBar();
      vscode.window.showInformationMessage('dframework data refreshed');
    }),

    vscode.commands.registerCommand('dframework.searchDocs', () => docService.searchDocs()),
    vscode.commands.registerCommand('dframework.openDocs', () => docService.openDocs()),

    vscode.languages.registerCompletionItemProvider(LANG_DSTRN, completionProvider, '@', '{', '<', ' ', "'", '"'),
    vscode.languages.registerCompletionItemProvider(LANG_JS, completionProvider, '(', "'", '"', ' ', '.', '{'),
    vscode.languages.registerSignatureHelpProvider([LANG_JS, LANG_DSTRN], signatureProvider, '(', ','),
    vscode.languages.registerHoverProvider([LANG_DSTRN, LANG_JS], hoverProvider),
    vscode.languages.registerDefinitionProvider([LANG_JS, LANG_DSTRN], definitionProvider),
    vscode.languages.registerCodeActionsProvider([LANG_JS, LANG_DSTRN], quickFixProvider, {
      providedCodeActionKinds: [vscode.CodeActionKind.QuickFix]
    })
  );

  setupDiagnostics(context, workspaceRoot, diagnosticsTreeProvider, updateStatusBar);
}

function createStatusBar(context) {
  const item = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 50);
  item.command = 'dframework-runtime.focus';
  item.text = '$(server-process) dframework';
  item.show();
  context.subscriptions.push(item);
  return item;
}

function refreshStatusBar(item, indexer, monitor, diagnosticsTreeProvider) {
  const q = monitor.state.queue;
  const s = monitor.state.schedule;
  const env = indexer.envInfo || {};
  const issues = diagnosticsTreeProvider.getIssueCount();

  const liveActive = q.running || s.active;
  const icon = liveActive ? '$(pulse)' : '$(circle-outline)';
  const parts = [`${icon} dframework`];

  if (q.running) {
    parts.push(`${q.activeWorkers}/${q.maxWorkers}w`);
  }
  if (env.trackingMode && env.trackingMode !== 'off') {
    parts.push(`track:${env.trackingMode}`);
  }
  if (issues > 0) {
    parts.push(`${issues} ${issues === 1 ? 'issue' : 'issues'}`);
  }

  item.text = parts.join(' | ');
  item.tooltip = [
    `environment: ${env.appEnv || 'production'}`,
    `tracking: ${env.trackingMode || 'off'}`,
    `shield csrf: ${env.shieldEnabled ? 'active' : 'inactive'}`,
    `queue worker: ${q.running ? `running (pid ${q.pid}, ${q.driver})` : 'offline'}`,
    `scheduler: ${s.active ? `active (${s.tasks.length} tasks)` : `offline (${s.tasks.length} tasks)`}`,
    `issues: ${issues}`
  ].join('\n');
}

function resolveScopesForPath(fsPath, workspaceRoot) {
  if (!fsPath || !workspaceRoot) return [];
  const rel = path.relative(workspaceRoot, fsPath).replace(/\\/g, '/');
  if (rel === '.env' || rel.startsWith('config/')) return ['config'];
  if (rel === 'package.json') return ['package'];
  if (rel === 'console/Schedule.js') return ['schedule'];
  if (rel.startsWith('views/')) return ['views'];
  if (rel.startsWith('routes/')) return ['routes'];
  if (rel.startsWith('controllers/')) return ['controllers'];
  if (rel.startsWith('middlewares/')) return ['middlewares'];
  if (rel.startsWith('models/')) return ['models'];
  if (rel.startsWith('jobs/')) return ['jobs'];
  if (rel.startsWith('lang/')) return ['locales'];
  return [];
}

function setupFileWatchers(context, indexer, monitor, workspaceRoot, diagnosticsTreeProvider, updateStatusBar) {
  const projectWatcher = vscode.workspace.createFileSystemWatcher(
    new vscode.RelativePattern(workspaceRoot, '{routes,views,controllers,models,middlewares,public,lang,jobs,config}/**/*.{js,d,json}')
  );
  const rootFilesWatcher = vscode.workspace.createFileSystemWatcher(
    new vscode.RelativePattern(workspaceRoot, '{.env,package.json,console/Schedule.js}')
  );
  const runtimeWatcher = vscode.workspace.createFileSystemWatcher(
    new vscode.RelativePattern(workspaceRoot, 'storage/framework/{queue-status,schedule-status}.json')
  );

  let debounceTimer = null;
  let needsWorkspaceScan = false;
  const pendingScopes = new Set();
  const pendingDiagnostics = new Set();

  const scheduleReindex = (uri, diagnoseFile = true, scanAllCrossRefs = false) => {
    const fsPath = uri ? uri.fsPath : '';
    if (fsPath.endsWith('package.json') || fsPath.endsWith('web.js')) {
      invalidateProjectCache(workspaceRoot);
    }

    const scopes = resolveScopesForPath(fsPath, workspaceRoot);
    for (const scope of scopes) {
      pendingScopes.add(scope);
    }
    if (scopes.includes('routes') || (scanAllCrossRefs && scopes.includes('views'))) {
      needsWorkspaceScan = true;
    }
    if (diagnoseFile && fsPath && (fsPath.endsWith('.js') || fsPath.endsWith('.d'))) {
      pendingDiagnostics.add(fsPath);
    }

    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      const runFullScan = needsWorkspaceScan;
      const scopesToRun = Array.from(pendingScopes);
      const files = Array.from(pendingDiagnostics);
      needsWorkspaceScan = false;
      pendingScopes.clear();
      pendingDiagnostics.clear();
      flushWatcherReindex(scopesToRun, files, runFullScan);
    }, 350);
  };

  const flushWatcherReindex = async (scopesToRun, files, runFullScan) => {
    try {
      if (scopesToRun.length > 0) await indexer.index(scopesToRun);
      if (runFullScan) rescanWorkspaceDiagnostics(workspaceRoot);
      else reDiagnosePendingFiles(files);
      diagnosticsTreeProvider.refresh();
      updateStatusBar();
    } catch (err) {
      console.error('[dframework] watcher reindex failed:', err);
    }
  };

  const rescanWorkspaceDiagnostics = (root) => {
    diagnosticsProvider.scanWorkspace(root);
    for (const doc of vscode.workspace.textDocuments || []) {
      if (doc.isDirty && shouldProcessDocument(doc, root)) {
        diagnosticsProvider.updateDiagnostics(doc);
      }
    }
  };

  const reDiagnosePendingFiles = (files) => {
    const openDocsByPath = new Map(
      (vscode.workspace.textDocuments || []).map(doc => [doc.uri.fsPath, doc])
    );
    for (const file of files) {
      const openDoc = openDocsByPath.get(file);
      if (openDoc) {
        if (!openDoc.isDirty) diagnosticsProvider.updateDiagnostics(openDoc);
        continue;
      }
      diagnosticsProvider.diagnoseFileFromDisk(file);
    }
  };

  const handleDelete = (uri) => {
    diagnosticsProvider.collection.delete(uri);
    scheduleReindex(uri, false, true);
  };

  projectWatcher.onDidCreate(uri => scheduleReindex(uri, true, true));
  projectWatcher.onDidChange(uri => scheduleReindex(uri));
  projectWatcher.onDidDelete(handleDelete);

  rootFilesWatcher.onDidCreate(uri => scheduleReindex(uri, false));
  rootFilesWatcher.onDidChange(uri => scheduleReindex(uri, false));
  rootFilesWatcher.onDidDelete(uri => scheduleReindex(uri, false));

  const onRuntimeSnapshot = () => {
    monitor.refresh();
    updateStatusBar();
  };
  runtimeWatcher.onDidCreate(onRuntimeSnapshot);
  runtimeWatcher.onDidChange(onRuntimeSnapshot);
  runtimeWatcher.onDidDelete(onRuntimeSnapshot);

  context.subscriptions.push(projectWatcher, rootFilesWatcher, runtimeWatcher, {
    dispose: () => {
      if (debounceTimer) clearTimeout(debounceTimer);
    }
  });
}

function setupDiagnostics(context, workspaceRoot, diagnosticsTreeProvider, updateStatusBar) {
  const runDiagnosticsImmediate = (doc) => {
    if (!shouldProcessDocument(doc, workspaceRoot)) return;
    diagnosticsProvider.updateDiagnostics(doc);
    diagnosticsTreeProvider.refresh();
    updateStatusBar();
  };

  const runDiagnosticsDebounced = (doc) => {
    if (!shouldProcessDocument(doc, workspaceRoot)) return;
    diagnosticsProvider.updateDiagnosticsDebounced(doc, 250, () => {
      diagnosticsTreeProvider.refresh();
      updateStatusBar();
    });
  };

  if (vscode.window.activeTextEditor) {
    runDiagnosticsImmediate(vscode.window.activeTextEditor.document);
  }

  context.subscriptions.push(
    vscode.workspace.onDidOpenTextDocument(runDiagnosticsImmediate),
    vscode.workspace.onDidChangeTextDocument(e => runDiagnosticsDebounced(e.document)),
    vscode.workspace.onDidSaveTextDocument(runDiagnosticsImmediate)
  );
}

function deactivate() {
  if (diagnosticsProvider) {
    diagnosticsProvider.dispose();
  }
  if (runtimeMonitor) {
    runtimeMonitor.dispose();
  }
}

module.exports = { activate, deactivate };
