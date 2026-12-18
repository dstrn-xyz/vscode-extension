const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { describe, it } = require('node:test');
const Module = require('module');

const originalRequire = Module.prototype.require;

const vscodeMock = {
  CompletionItem: class CompletionItem {
    constructor(label, kind) {
      this.label = label;
      this.kind = kind;
    }
  },
  CompletionList: class CompletionList {
    constructor(items, isIncomplete = false) {
      this.items = items;
      this.isIncomplete = isIncomplete;
    }
  },
  CompletionItemKind: {
    Function: 2,
    Method: 1,
    Property: 9,
    Keyword: 13,
    Value: 11,
    Snippet: 14,
    File: 16,
    Reference: 17
  },
  SnippetString: class SnippetString {
    constructor(value) {
      this.value = value;
    }
  },
  MarkdownString: class MarkdownString {
    constructor(value = '') {
      this.value = value;
    }
    appendMarkdown(str) {
      this.value += str;
    }
  },
  Position: class Position {
    constructor(line, character) {
      this.line = line;
      this.character = character;
    }
  },
  Range: class Range {
    constructor(startLine, startCol, endLine, endCol) {
      this.start = { line: startLine, character: startCol };
      this.end = { line: endLine, character: endCol };
    }
  },
  TreeItem: class TreeItem {
    constructor(label, collapsibleState) {
      this.label = label;
      this.collapsibleState = collapsibleState;
    }
  },
  TreeItemCollapsibleState: {
    None: 0,
    Collapsed: 1,
    Expanded: 2
  },
  ThemeIcon: class ThemeIcon {
    constructor(id, color) {
      this.id = id;
      this.color = color;
    }
  },
  ThemeColor: class ThemeColor {
    constructor(id) {
      this.id = id;
    }
  },
  EventEmitter: class EventEmitter {
    constructor() {
      this.listeners = [];
      this.event = (fn) => {
        this.listeners.push(fn);
        return { dispose: () => {} };
      };
    }
    fire(val) {
      for (const fn of this.listeners) fn(val);
    }
  },
  Uri: {
    file: (p) => ({ fsPath: p, toString: () => `file://${p}` })
  }
};

Module.prototype.require = function (request) {
  if (request === 'vscode') {
    return vscodeMock;
  }
  return originalRequire.apply(this, arguments);
};

const { DframeworkCompletionProvider } = require('../src/providers/completionProvider');
const { resolveAppAndTrackingConfig, parseScheduledTasks } = require('../src/workspace/configResolver');
const { RuntimeMonitor } = require('../src/workspace/runtimeMonitor');
const { WorkspaceIndexer } = require('../src/workspace/indexer');
const { DframeworkOverviewProvider } = require('../src/features/overviewProvider');
const { DframeworkRuntimeMonitorProvider } = require('../src/features/runtimeMonitorProvider');
const { isDframeworkProject, isInWorkspaceDir, invalidateProjectCache } = require('../src/workspace/detector');

function createMockDoc(lineText, languageId = 'dstrn', fsPath = '/app/views/home.d') {
  return {
    languageId,
    uri: vscodeMock.Uri.file(fsPath),
    lineAt: () => ({ text: lineText })
  };
}

describe('completion provider fixes and caching', () => {
  const provider = new DframeworkCompletionProvider({
    routes: [],
    views: new Map(),
    workspaceRoot: '/app'
  });

  it('provides css class completions for class="a" and sets replacement range for hyphenated classes', () => {
    const doc = createMockDoc('<div class="a"></div>');
    const pos = new vscodeMock.Position(0, 13);
    const result = provider.provideCompletionItems(doc, pos);

    assert.ok(result instanceof vscodeMock.CompletionList);
    assert.ok(result.items.some(i => i.label === 'align-center'));
    const sample = result.items.find(i => i.label === 'bg-container');
    assert.ok(sample);
    assert.equal(sample.range.start.character, 12);
    assert.equal(sample.range.end.character, 13);

    const hyphenDoc = createMockDoc('<div class="flex-row bg-con"></div>');
    const hyphenPos = new vscodeMock.Position(0, 27);
    const hyphenResult = provider.provideCompletionItems(hyphenDoc, hyphenPos);
    const bgItem = hyphenResult.items.find(i => i.label === 'bg-container');
    assert.equal(bgItem.range.start.character, 21);
    assert.equal(bgItem.range.end.character, 27);
  });

  it('provides css class completions inside addClass and toggleClass helpers', () => {
    const doc = createMockDoc("addClass('bg-c", 'javascript', '/app/public/app.js');
    const pos = new vscodeMock.Position(0, 14);
    const result = provider.provideCompletionItems(doc, pos);

    assert.ok(result instanceof vscodeMock.CompletionList);
    const item = result.items.find(i => i.label === 'bg-container');
    assert.ok(item);
    assert.equal(item.range.start.character, 10);
    assert.equal(item.range.end.character, 14);
  });

  it('matches all bare component prefixes dynamically', () => {
    for (const typed of ['d-bread', 'd-date', 'd-virt', 'd-otp']) {
      const doc = createMockDoc(`  ${typed}`);
      const pos = new vscodeMock.Position(0, 2 + typed.length);
      const items = provider.provideCompletionItems(doc, pos);
      assert.ok(items.some(i => i.label.startsWith(typed)), `missing completion for ${typed}`);
    }

    const jsDoc = createMockDoc('const x = d-bread', 'javascript', '/app/public/app.js');
    assert.equal(provider.isComponentTagContext('const x = d-bread', jsDoc.languageId), false);
    assert.equal(provider.isComponentTagContext('foo-d-but', 'dstrn'), false);
  });

  it('avoids duplicate closing braces on interpolation completion when auto closed', () => {
    const doc = createMockDoc('<p>{{}}</p>');
    const pos = new vscodeMock.Position(0, 5);
    const items = provider.provideCompletionItems(doc, pos);
    assert.equal(items.length, 1);
    assert.equal(items[0].insertText.value, ' ${1:expression} ');

    const singleBraceDoc = createMockDoc('<p>{}</p>');
    const singleBracePos = new vscodeMock.Position(0, 4);
    const singleItems = provider.provideCompletionItems(singleBraceDoc, singleBracePos);
    assert.equal(singleItems.length, 1);
    assert.equal(singleItems[0].insertText.value, '{ ${1:expression} }');
  });
});

describe('config resolver and request tracking mode', () => {
  it('resolves tracking mode from config/tracking.js and .env with debug fallback', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dfw-cfg-'));
    try {
      fs.mkdirSync(path.join(tmpDir, 'config'));
      fs.writeFileSync(path.join(tmpDir, '.env'), 'APP_ENV=local\nAPP_DEBUG=true\nSHIELD_ENABLED=true\n');
      fs.writeFileSync(path.join(tmpDir, 'config', 'app.js'), "export default {\n  serviceName: 'ignored',\n  name: Env.value('APP_NAME', 'demo'),\n  url: Env.value('APP_URL', 'http://localhost'),\n  env: Env.value('APP_ENV', 'production'),\n  debug: Env.value('APP_DEBUG', false),\n  shield: Env.value('SHIELD_ENABLED', false),\n  queue: { driver: Env.value('QUEUE_DRIVER', 'database') }\n};\n");
      fs.writeFileSync(path.join(tmpDir, 'config', 'tracking.js'), "export default {\n  enabled: Env.value('TRACKING_ENABLED', true),\n  mode: Env.value('TRACKING_MODE', 'off'),\n  sinks: {\n    file: { enabled: Env.value('TRACKING_FILE_ENABLED', false), path: 'storage/framework/tracking/requests.ndjson' },\n    otlp: { enabled: Env.value('TRACKING_OTLP_ENABLED', false), endpoint: Env.value('OTEL_EXPORTER_OTLP_ENDPOINT', 'http://localhost:4318/v1/traces') }\n  }\n};\n");

      let resolved = resolveAppAndTrackingConfig(tmpDir);
      assert.equal(resolved.appName, 'demo');
      assert.equal(resolved.appEnv, 'local');
      assert.equal(resolved.appDebug, true);
      assert.equal(resolved.shieldEnabled, true);
      assert.equal(resolved.queueDriver, 'database');
      assert.equal(resolved.trackingMode, 'off');
      assert.equal(resolved.trackingSinks.otlp.endpoint, 'http://localhost:4318/v1/traces');

      fs.writeFileSync(path.join(tmpDir, '.env'), 'APP_ENV=local # dev mode\nAPP_DEBUG="false" # "comment"\nAPP_LOCALE=null\nTRACKING_MODE=all\nTRACKING_FILE_ENABLED=false\n');
      resolved = resolveAppAndTrackingConfig(tmpDir);
      assert.equal(resolved.appEnv, 'local');
      assert.equal(resolved.appDebug, false);
      assert.equal(resolved.appLocale, 'en');
      assert.equal(resolved.trackingMode, 'all');
      assert.equal(resolved.trackingSinks.file.enabled, false);

      fs.writeFileSync(path.join(tmpDir, '.env'), 'TRACKING_ENABLED="false"\nTRACKING_MODE=all\n');
      resolved = resolveAppAndTrackingConfig(tmpDir);
      assert.equal(resolved.trackingMode, 'off');

      fs.writeFileSync(path.join(tmpDir, '.env'), '');
      fs.writeFileSync(path.join(tmpDir, 'config', 'app.js'), "export default {\n  name: Env.value('APP_NAME', getDefault()),\n  debug: process.env.DEBUG === '1'\n};\n");
      fs.writeFileSync(path.join(tmpDir, 'config', 'tracking.js'), "export default {\n  mode: process.env.TRACKING_MODE || 'off'\n};\n");
      resolved = resolveAppAndTrackingConfig(tmpDir);
      assert.equal(resolved.appName, '');
      assert.equal(resolved.appDebug, false);
      assert.equal(resolved.trackingMode, 'off');

      fs.writeFileSync(path.join(tmpDir, 'config', 'tracking.js'), 'export default false;\n');
      resolved = resolveAppAndTrackingConfig(tmpDir);
      assert.equal(resolved.trackingMode, 'off');
      assert.equal(resolved.trackingSource, 'config');

      fs.unlinkSync(path.join(tmpDir, 'config', 'tracking.js'));
      fs.writeFileSync(path.join(tmpDir, '.env'), 'APP_ENV=local\nAPP_DEBUG=true\n');
      resolved = resolveAppAndTrackingConfig(tmpDir);
      assert.equal(resolved.trackingMode, 'all');
      assert.equal(resolved.trackingSource, 'debug-default');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('parses scheduled tasks statically from console/Schedule.js ignoring comments', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dfw-sched-'));
    try {
      fs.mkdirSync(path.join(tmpDir, 'console'));
      fs.writeFileSync(path.join(tmpDir, 'console', 'Schedule.js'), [
        'export default function schedule(scheduler) {',
        '  /*',
        '   * multiline block comment',
        '   */',
        "  // scheduler.command('DisabledCommand').everyMinute();",
        "  scheduler.command('CleanupCommand')",
        "    .name('daily-cleanup')",
        "    .args(['--prune'])",
        '    .everyFiveMinutes();',
        "  scheduler.command('ReportCommand').every(15000);",
        '}'
      ].join('\n'));

      const tasks = parseScheduledTasks(tmpDir);
      assert.equal(tasks.length, 2);
      assert.equal(tasks[0].name, 'daily-cleanup');
      assert.equal(tasks[0].line, 5);
      assert.equal(tasks[0].expression, 'everyFiveMinutes');
      assert.equal(tasks[1].name, 'ReportCommand');
      assert.equal(tasks[1].expression, 'every(15000)');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

describe('runtime monitor and providers', () => {
  it('reads queue-status.json and schedule-status.json with pid liveness checks', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dfw-rt-'));
    try {
      const fwDir = path.join(tmpDir, 'storage', 'framework');
      fs.mkdirSync(fwDir, { recursive: true });
      fs.writeFileSync(path.join(fwDir, 'queue-status.json'), JSON.stringify({
        pid: 4242,
        driver: 'database',
        queue: 'default',
        running: true,
        stopped: false,
        maxWorkers: 4,
        activeWorkers: 1,
        idleWorkers: 1,
        totalWorkers: 2,
        activeJobs: ['SendEmailJob'],
        updatedAt: Date.now()
      }));
      fs.writeFileSync(path.join(fwDir, 'schedule-status.json'), JSON.stringify({
        pid: 4242,
        started: true,
        updatedAt: Date.now(),
        tasks: {
          CleanupCommand: {
            name: 'CleanupCommand',
            expression: 'everyFiveMinutes',
            running: false,
            lastStatus: 'ok',
            lastDurationMs: 120,
            lastRun: Date.now() - 5000,
            nextRun: Date.now() + 295000
          }
        }
      }));

      let alive = true;
      const indexer = {
        envInfo: { queueDriver: 'database', trackingMode: 'all', shieldEnabled: false },
        packageInfo: { name: 'demo' },
        scheduledTasks: [
          { name: 'CleanupCommand', expression: 'everyFiveMinutes', file: '/tmp/Schedule.js', line: 2 },
          { name: 'StaticOnlyTask', expression: 'hourly', file: '/tmp/Schedule.js', line: 3 }
        ],
        onChange: () => () => {}
      };

      const monitor = new RuntimeMonitor(tmpDir, indexer, () => alive);
      const state = monitor.refresh();

      assert.equal(state.queue.running, true);
      assert.equal(state.queue.driver, 'database');
      assert.deepEqual(state.queue.activeJobs, ['SendEmailJob']);
      assert.equal(state.schedule.active, true);
      assert.equal(state.schedule.tasks.length, 2);
      assert.equal(state.schedule.tasks[0].lastStatus, 'ok');

      const runtimeProvider = new DframeworkRuntimeMonitorProvider(monitor, tmpDir);
      const queueNodes = runtimeProvider.getChildren({ contextValue: 'runtime-queue' });
      assert.ok(queueNodes.some(n => n.label === 'SendEmailJob' && n.description === 'running'));

      const overviewProvider = new DframeworkOverviewProvider(indexer);
      const healthNodes = overviewProvider.getChildren({ contextValue: 'category-health' });
      const trackingNode = healthNodes.find(n => n.label === 'request tracking');
      assert.ok(trackingNode);
      assert.equal(trackingNode.description, 'active (all)');

      fs.writeFileSync(path.join(fwDir, 'queue-status.json'), '{partial');
      const partialState = monitor.refresh();
      assert.equal(partialState.queue.running, true);
      assert.deepEqual(partialState.queue.activeJobs, ['SendEmailJob']);

      alive = false;
      fs.writeFileSync(path.join(fwDir, 'schedule-status.json'), JSON.stringify({
        pid: 4242,
        started: true,
        tasks: {
          CleanupCommand: { name: 'CleanupCommand', expression: 'everyFiveMinutes', running: true, lastStatus: 'running' },
          DoneTask: { name: 'DoneTask', expression: 'hourly', running: false, lastStatus: 'ok' }
        }
      }));
      const offlineState = monitor.refresh();
      assert.equal(offlineState.queue.running, false);
      assert.equal(offlineState.queue.driver, 'database');
      assert.equal(offlineState.schedule.active, false);
      assert.equal(offlineState.schedule.tasks[0].lastStatus, 'interrupted');

      const offlineRuntimeNodes = runtimeProvider.getChildren({ contextValue: 'runtime-schedule' });
      const cleanupNode = offlineRuntimeNodes.find(n => n.label === 'CleanupCommand');
      const doneNode = offlineRuntimeNodes.find(n => n.label === 'DoneTask');
      assert.equal(cleanupNode.description, 'everyFiveMinutes (interrupted)');
      assert.equal(doneNode.description, 'hourly (ok)');

      alive = true;
      fs.writeFileSync(path.join(fwDir, 'queue-status.json'), JSON.stringify({
        pid: 4242,
        driver: 'memory',
        queue: 'default',
        running: true,
        stopped: false,
        maxWorkers: 4,
        activeWorkers: 1,
        idleWorkers: 3,
        totalWorkers: 4,
        activeJobs: ['MailJob'],
        updatedAt: 123456
      }));
      fs.writeFileSync(path.join(fwDir, 'schedule-status.json'), JSON.stringify({
        pid: 4242,
        started: true,
        tasks: { CleanupCommand: { name: 'CleanupCommand', expression: 'everyFiveMinutes', running: true, lastStatus: 'running' } }
      }));
      monitor.refresh();
      assert.equal(monitor.state.schedule.active, true);
      assert.equal(monitor.state.queue.maxWorkers, 4);
      alive = false;
      monitor.checkPidLiveness();
      assert.equal(monitor.state.schedule.active, false);
      assert.equal(monitor.state.queue.maxWorkers, 4);
      assert.equal(monitor.state.queue.updatedAt, 123456);
      assert.equal(monitor.state.schedule.tasks.find(t => t.name === 'CleanupCommand').lastStatus, 'interrupted');

      fs.writeFileSync(path.join(fwDir, 'queue-status.json'), '"primitive"');
      fs.writeFileSync(path.join(fwDir, 'schedule-status.json'), JSON.stringify({ pid: 4242, started: true, tasks: { broken: null } }));
      const resilientState = monitor.refresh();
      assert.equal(resilientState.queue.running, false);
      assert.equal(resilientState.schedule.tasks.length, 2);
      monitor.dispose();
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

describe('scoped indexer and cached detector', () => {
  it('caches project detection and runs scoped view indexing without clearing routes', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dfw-idx-'));
    try {
      fs.mkdirSync(path.join(tmpDir, 'views'));
      fs.writeFileSync(path.join(tmpDir, 'views', 'welcome.d'), '<h1>hi</h1>');
      fs.writeFileSync(path.join(tmpDir, 'package.json'), JSON.stringify({ dependencies: { dframework: '^0.21.0' } }));

      assert.equal(isDframeworkProject(tmpDir), true);
      fs.writeFileSync(path.join(tmpDir, 'package.json'), JSON.stringify({ dependencies: {} }));
      assert.equal(isDframeworkProject(tmpDir), true);
      invalidateProjectCache(tmpDir);
      assert.equal(isDframeworkProject(tmpDir), false);

      const indexer = new WorkspaceIndexer(tmpDir);
      indexer.routes = [{ method: 'GET', path: '/kept', name: 'kept', action: '', middlewares: [] }];
      await indexer.index(['views']);
      assert.equal(indexer.views.has('welcome'), true);
      assert.equal(indexer.routes.length, 1);

      indexer.parseGraphData({
        nodes: [
          { id: 'r1', type: 'Route', name: 'GET /users (users.index)' },
          { id: 'c1', type: 'Controller', name: 'UserController' },
          { id: 'm1', type: 'Middleware', name: 'AuthMiddleware' }
        ],
        edges: [
          { source: 'r1', target: 'c1', type: 'handles', method: 'index' },
          { source: 'r1', target: 'm1', type: 'uses' }
        ]
      });
      assert.equal(indexer.routes.length, 1);
      assert.equal(indexer.routes[0].action, 'UserController@index');
      assert.deepEqual(indexer.routes[0].middlewares, ['AuthMiddleware']);

      fs.mkdirSync(path.join(tmpDir, 'routes'));
      fs.writeFileSync(path.join(tmpDir, 'routes', 'web.js'), 'Route.get("/users", "UserController@index");\n');
      indexer.enrichRouteLocations();
      assert.equal(indexer.routes[0].file, path.join(tmpDir, 'routes', 'web.js'));
      assert.equal(indexer.routes[0].line, 0);
      fs.rmSync(path.join(tmpDir, 'routes'), { recursive: true, force: true });

      await indexer.scanRoutesStatic();
      assert.equal(indexer.routes.length, 0);
      await indexer.scanPackage();
      assert.equal(indexer.packageInfo.name, '');

      assert.equal(isInWorkspaceDir('/var/www/public/myapp/controllers/UserController.js', '/var/www/public/myapp', 'public'), false);
      assert.equal(isInWorkspaceDir('/var/www/public/myapp/controllers/UserController.js', '/var/www/public/myapp', 'controllers'), true);
    } finally {
      invalidateProjectCache(tmpDir);
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
