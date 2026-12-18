/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');
const { findMatchingDelimiter } = require('../utils/codeScanner');
const { resolveAppAndTrackingConfig, parseScheduledTasks } = require('./configResolver');

const CORE_PLUGINS = ['auth', 'crypto', 'device', 'audio', 'haptics', 'notifications', 'storage'];

class WorkspaceIndexer {
  constructor(workspaceRoot) {
    this.workspaceRoot = workspaceRoot;
    this.routes = [];
    this.controllers = new Map();
    this.views = new Map();
    this.models = new Map();
    this.middlewares = new Map();
    this.jobs = new Map();
    this.nativePlugins = [];
    this.locales = [];
    this.scheduledTasks = [];
    this.envInfo = {
      appName: '',
      appKeySet: false,
      appLocale: 'en',
      appEnv: 'production',
      appDebug: false,
      shieldEnabled: false,
      queueDriver: 'memory',
      trackingMode: 'off',
      trackingSource: 'debug-default',
      trackingSinks: {
        file: { enabled: false, path: 'storage/framework/tracking/requests.ndjson' },
        otlp: { enabled: false, endpoint: 'http://localhost:4318/v1/traces' }
      }
    };
    this.packageInfo = {
      name: '',
      version: '',
      dframeworkVersion: ''
    };
    this.listeners = new Set();
    this._activeIndexPromise = null;
    this._pendingScopes = new Set();
  }

  onChange(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  notify() {
    for (const listener of this.listeners) {
      try {
        listener();
      } catch {
        // isolate subscriber errors
      }
    }
  }

  async index(scopes = ['all']) {
    if (!this.workspaceRoot) return;

    const requested = Array.isArray(scopes) ? scopes : [scopes];
    for (const scope of requested) {
      this._pendingScopes.add(scope);
    }

    if (this._activeIndexPromise) {
      return this._activeIndexPromise;
    }

    this._activeIndexPromise = this._drainIndexQueue().finally(() => {
      this._activeIndexPromise = null;
    });

    return this._activeIndexPromise;
  }

  async _drainIndexQueue() {
    while (this._pendingScopes.size > 0) {
      const current = new Set(this._pendingScopes);
      this._pendingScopes.clear();
      await this._runScopes(current);
      this.notify();
    }
  }

  async _runScopes(scopes) {
    const runAll = scopes.has('all');

    if (runAll || scopes.has('views')) await this.scanViews();
    if (runAll || scopes.has('controllers')) await this.scanControllers();
    if (runAll || scopes.has('models')) await this.scanModels();
    if (runAll || scopes.has('middlewares')) await this.scanMiddlewares();
    if (runAll || scopes.has('jobs')) await this.scanJobs();
    if (runAll || scopes.has('native')) await this.scanNativePlugins();
    if (runAll || scopes.has('locales')) await this.scanLocales();
    if (runAll || scopes.has('config')) await this.scanEnv();
    if (runAll || scopes.has('package')) await this.scanPackage();
    if (runAll || scopes.has('schedule')) await this.scanSchedule();

    if (runAll || scopes.has('routes')) {
      const graphSuccess = await this.loadFromGraphCommand();
      if (!graphSuccess) {
        await this.scanRoutesStatic();
      }
      this.enrichRouteLocations();
    }
  }

  async loadFromGraphCommand() {
    return new Promise((resolve) => {
      exec('dstrn graph --json', { cwd: this.workspaceRoot, timeout: 5000 }, (err, stdout) => {
        if (err || !stdout) {
          return resolve(false);
        }

        try {
          const graph = JSON.parse(stdout);
          if (!graph || !Array.isArray(graph.nodes) || !Array.isArray(graph.edges)) {
            return resolve(false);
          }
          this.parseGraphData(graph);
          resolve(true);
        } catch {
          resolve(false);
        }
      });
    });
  }

  parseGraphData(graph) {
    if (!graph || !Array.isArray(graph.nodes) || !Array.isArray(graph.edges)) return;

    const nodeById = new Map(graph.nodes.map(n => [n.id, n]));
    const edgesBySource = new Map();

    for (const edge of graph.edges) {
      if (!edgesBySource.has(edge.source)) {
        edgesBySource.set(edge.source, []);
      }
      edgesBySource.get(edge.source).push(edge);
    }

    const routes = [];
    for (const node of graph.nodes) {
      if (node.type !== 'Route' && node.type !== 'SocketWire') continue;

      const isSocket = node.type === 'SocketWire';
      const parsed = isSocket ? { method: 'WS', path: node.name, name: '' } : this.parseRouteNodeName(node.name);
      const edges = edgesBySource.get(node.id) || [];
      const controllerEdge = edges.find(e => e.type === 'handles');
      const controllerNode = controllerEdge ? nodeById.get(controllerEdge.target) : null;
      const controller = controllerNode ? controllerNode.name : '';
      const controllerMethod = controllerEdge ? (controllerEdge.method || '') : '';

      const middlewares = edges
        .filter(e => e.type === 'uses')
        .map(e => nodeById.get(e.target)?.name || '')
        .filter(Boolean);

      routes.push({
        name: parsed.name,
        method: parsed.method,
        path: parsed.path,
        action: controller && controllerMethod ? `${controller}@${controllerMethod}` : '',
        controller,
        controllerMethod,
        middlewares,
        file: null,
        line: 0
      });
    }

    this.routes = routes;
  }

  parseRouteNodeName(nodeName) {
    const match = nodeName.match(/^([A-Z]+)\s+([^\s(]+)(?:\s*\(([^)]+)\))?/);
    if (!match) {
      return { method: 'GET', path: '/', name: '' };
    }
    return {
      method: match[1],
      path: match[2],
      name: match[3] || ''
    };
  }

  enrichRouteLocations() {
    const routesDir = path.join(this.workspaceRoot, 'routes');
    if (!fs.existsSync(routesDir) || this.routes.length === 0) return;

    const unresolved = new Set(this.routes.filter(r => !r.file));
    if (unresolved.size === 0) return;

    const routeFiles = fs.readdirSync(routesDir).filter(f => f.endsWith('.js'));
    for (const fileName of routeFiles) {
      if (unresolved.size === 0) break;
      const filePath = path.join(routesDir, fileName);
      const lines = fs.readFileSync(filePath, 'utf8').split('\n');
      this._matchRoutesInFile(filePath, lines, unresolved);
    }
  }

  _matchRoutesInFile(filePath, lines, unresolved) {
    for (let i = 0; i < lines.length && unresolved.size > 0; i++) {
      const lineText = lines[i];
      for (const route of unresolved) {
        if (this._lineMatchesRoute(lineText, route)) {
          route.file = filePath;
          route.line = i;
          unresolved.delete(route);
        }
      }
    }
  }

  _lineMatchesRoute(lineText, route) {
    if (route.method === 'WS') {
      return lineText.includes(`'${route.path}'`) || lineText.includes(`"${route.path}"`) || lineText.includes(`\`${route.path}\``);
    }
    if (route.name && (lineText.includes(`.name('${route.name}')`) || lineText.includes(`.name("${route.name}")`))) {
      return true;
    }
    return Boolean(
      route.action &&
      (lineText.includes(`'${route.action}'`) || lineText.includes(`"${route.action}"`))
    );
  }

  async scanRoutesStatic() {
    this.routes = [];
    const routesDir = path.join(this.workspaceRoot, 'routes');
    if (!fs.existsSync(routesDir)) return;

    const routes = [];
    const files = fs.readdirSync(routesDir).filter(f => f.endsWith('.js'));

    for (const file of files) {
      const filePath = path.join(routesDir, file);
      const content = fs.readFileSync(filePath, 'utf8');
      routes.push(...this.extractRoutesFromSource(content, filePath));
    }

    this.routes = routes;
  }

  extractRoutesFromSource(source, filePath) {
    const routes = [];
    const groups = this._extractGroups(source);

    const routeRegex = /(?:Route|[a-zA-Z0-9_$]+)\.(get|post|put|patch|delete|options|any)\s*\(\s*['"`]([^'"`]+)['"`]\s*,\s*([^);]+)/g;
    let match;
    while ((match = routeRegex.exec(source)) !== null) {
      const charIndex = match.index;
      const method = match[1].toUpperCase();
      const rawPath = match[2];
      const lineIndex = source.slice(0, charIndex).split('\n').length - 1;
      const groupCtx = this._resolveGroupContext(groups, charIndex);
      const handlerInfo = this._parseActionAndMiddlewares(match[3].trim());
      const nameMatch = source.slice(charIndex, charIndex + 200).match(/\.name\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/);

      routes.push({
        name: nameMatch ? nameMatch[1] : '',
        method,
        path: this._joinPrefix(groupCtx.prefix, rawPath),
        action: handlerInfo.action,
        controller: handlerInfo.controller,
        controllerMethod: handlerInfo.controllerMethod,
        middlewares: Array.from(new Set([...groupCtx.middlewares, ...handlerInfo.routeMiddlewares])),
        file: filePath,
        line: lineIndex
      });
    }

    const socketRegex = /(?:Socket|[a-zA-Z0-9_$]+)\.on\s*\(\s*['"`]([^'"`]+)['"`]\s*,\s*([^);]+)/g;
    while ((match = socketRegex.exec(source)) !== null) {
      const charIndex = match.index;
      const lineIndex = source.slice(0, charIndex).split('\n').length - 1;
      const groupCtx = this._resolveGroupContext(groups, charIndex);
      const handlerInfo = this._parseActionAndMiddlewares(match[2].trim());

      routes.push({
        name: '',
        method: 'WS',
        path: match[1],
        action: handlerInfo.action,
        controller: handlerInfo.controller,
        controllerMethod: handlerInfo.controllerMethod,
        middlewares: Array.from(new Set([...groupCtx.middlewares, ...handlerInfo.routeMiddlewares])),
        file: filePath,
        line: lineIndex
      });
    }

    return routes;
  }

  _resolveGroupContext(groups, charIndex) {
    let prefix = '';
    const middlewares = [];
    for (const g of groups) {
      if (charIndex < g.start || charIndex > g.end) continue;
      if (g.prefix) prefix = this._joinPrefix(prefix, g.prefix);
      if (g.middlewares) middlewares.push(...g.middlewares);
    }
    return { prefix, middlewares };
  }

  _parseActionAndMiddlewares(rest) {
    let action = '';
    let controller = '';
    let controllerMethod = '';
    const routeMiddlewares = [];

    const arrayMatch = rest.match(/^\[([^\]]+)\]/);
    if (arrayMatch) {
      const items = arrayMatch[1].split(',').map(s => s.trim().replace(/^['"`]|['"`]$/g, '')).filter(Boolean);
      const last = items.pop() || '';
      if (last.includes('@')) {
        action = last;
        [controller, controllerMethod] = last.split('@');
      }
      for (const item of items) {
        routeMiddlewares.push(item.includes('@') ? item.split('@')[0] : item);
      }
      return { action, controller, controllerMethod, routeMiddlewares };
    }

    const strMatch = rest.match(/^['"`]([^'"`]+)['"`]/);
    if (strMatch && strMatch[1].includes('@')) {
      action = strMatch[1];
      [controller, controllerMethod] = action.split('@');
    }

    return { action, controller, controllerMethod, routeMiddlewares };
  }

  _extractGroups(source) {
    const groups = [];
    const groupRegex = /(?:Route|Socket|[a-zA-Z0-9_$]+)(?:\.middleware\s*\(([^)]*)\))?(?:\.prefix\s*\(([^)]*)\))?\.group\s*\(\s*(\{[\s\S]*?\})\s*,\s*(?:(?:\(([^)]*)\)|([a-zA-Z0-9_$]+))\s*=>|function\s*\([^)]*\)\s*)/g;

    let match;
    while ((match = groupRegex.exec(source)) !== null) {
      const parsed = this._parseGroupHeader(match[1] || '', match[2] || '', match[3] || '{}');
      const openBraceIdx = source.indexOf('{', match.index + match[0].length - 1);
      if (openBraceIdx === -1) continue;

      const closeBraceIdx = findMatchingDelimiter(source, openBraceIdx, '{', '}');
      if (closeBraceIdx !== -1) {
        groups.push({ start: openBraceIdx, end: closeBraceIdx, prefix: parsed.prefix, middlewares: parsed.middlewares });
      }
    }

    return groups;
  }

  _parseGroupHeader(chainedMw, chainedPrefix, rawOptions) {
    let prefix = '';
    const middlewares = [];

    if (chainedPrefix) {
      const pm = chainedPrefix.match(/['"`]([^'"`]+)['"`]/);
      if (pm) prefix = pm[1];
    }
    const prefixMatch = rawOptions.match(/prefix\s*:\s*['"`]([^'"`]+)['"`]/);
    if (prefixMatch) prefix = prefixMatch[1];

    if (chainedMw) {
      middlewares.push(...this._extractMiddlewareNames(chainedMw));
    }

    const mwArrayMatch = rawOptions.match(/middleware\s*:\s*\[([\s\S]*?)\]/);
    if (mwArrayMatch) {
      middlewares.push(...mwArrayMatch[1].split(',').map(s => s.trim().replace(/^['"`]|['"`]$/g, '').split('@')[0]).filter(Boolean));
    } else {
      const singleMw = rawOptions.match(/middleware\s*:\s*['"`]([^'"`]+)['"`]/);
      if (singleMw) middlewares.push(singleMw[1].split('@')[0]);
    }

    return { prefix, middlewares };
  }

  _extractMiddlewareNames(raw) {
    const mwArray = raw.match(/\[([^\]]+)\]/);
    if (mwArray) {
      return mwArray[1].split(',').map(s => s.trim().replace(/^['"`]|['"`]$/g, '').split('@')[0]).filter(Boolean);
    }
    const single = raw.match(/['"`]([^'"`]+)['"`]/);
    return single ? [single[1].split('@')[0]] : [];
  }

  _joinPrefix(prefix, routePath) {
    if (!prefix) return routePath;
    const cleanPrefix = prefix.endsWith('/') ? prefix.slice(0, -1) : prefix;
    const cleanPath = routePath.startsWith('/') ? routePath : `/${routePath}`;
    return `${cleanPrefix}${cleanPath}`;
  }

  async scanViews() {
    this.views.clear();
    const viewsDir = path.join(this.workspaceRoot, 'views');
    if (!fs.existsSync(viewsDir)) return;

    const walk = (dir) => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(fullPath);
          continue;
        }
        if (entry.name.endsWith('.d')) {
          const rel = path.relative(viewsDir, fullPath).replace(/\.d$/, '');
          this.views.set(rel.split(path.sep).join('.'), fullPath);
          this.views.set(rel.split(path.sep).join('/'), fullPath);
        }
      }
    };

    walk(viewsDir);
  }

  async scanControllers() {
    this.controllers.clear();
    const ctrlDir = path.join(this.workspaceRoot, 'controllers');
    if (!fs.existsSync(ctrlDir)) return;

    const walk = (dir) => {
      const entries = fs.readdirSync(dir, { withFileTypes: true });
      for (const entry of entries) {
        const fullPath = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(fullPath);
          continue;
        }
        if (entry.name.endsWith('.js')) {
          const name = path.basename(entry.name, '.js');
          this.controllers.set(name, { file: fullPath, methods: this.extractClassMethods(fullPath) });
        }
      }
    };

    walk(ctrlDir);
  }

  extractClassMethods(filePath) {
    const methods = new Map();
    if (!fs.existsSync(filePath)) return methods;

    const lines = fs.readFileSync(filePath, 'utf8').split('\n');
    for (let i = 0; i < lines.length; i++) {
      const match = lines[i].trim().match(/^(?:async\s+)?([a-zA-Z0-9_$]+)\s*\([^)]*\)\s*\{/);
      if (match && !['if', 'for', 'while', 'switch', 'catch', 'constructor'].includes(match[1])) {
        methods.set(match[1], i);
      }
    }

    return methods;
  }

  async scanModels() {
    this.models.clear();
    const modelsDir = path.join(this.workspaceRoot, 'models');
    if (!fs.existsSync(modelsDir)) return;

    const files = fs.readdirSync(modelsDir).filter(f => f.endsWith('.js'));
    for (const file of files) {
      const fullPath = path.join(modelsDir, file);
      const name = path.basename(file, '.js');
      const content = fs.readFileSync(fullPath, 'utf8');
      const match = content.match(/static\s+table\s*=\s*['"`]([^'"`]+)['"`]/);
      this.models.set(name, { file: fullPath, table: match ? match[1] : name.toLowerCase() + 's' });
    }
  }

  async scanMiddlewares() {
    this.middlewares.clear();
    const mwDir = path.join(this.workspaceRoot, 'middlewares');
    if (!fs.existsSync(mwDir)) return;

    const files = fs.readdirSync(mwDir).filter(f => f.endsWith('.js'));
    for (const file of files) {
      const fullPath = path.join(mwDir, file);
      const name = path.basename(file, '.js');
      this.middlewares.set(name, { file: fullPath, methods: this.extractClassMethods(fullPath) });
    }
  }

  async scanJobs() {
    this.jobs.clear();
    const jobsDir = path.join(this.workspaceRoot, 'jobs');
    if (!fs.existsSync(jobsDir)) return;

    const files = fs.readdirSync(jobsDir).filter(f => f.endsWith('.js'));
    for (const file of files) {
      const fullPath = path.join(jobsDir, file);
      this.jobs.set(path.basename(file, '.js'), { file: fullPath });
    }
  }

  async scanNativePlugins() {
    const pluginSet = new Set(CORE_PLUGINS);
    const projectPluginsDir = path.join(this.workspaceRoot, 'native', 'plugins');

    if (fs.existsSync(projectPluginsDir)) {
      const entries = fs.readdirSync(projectPluginsDir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.isDirectory()) pluginSet.add(entry.name);
      }
    }

    this.nativePlugins = Array.from(pluginSet).sort();
  }

  async scanLocales() {
    this.locales = [];
    const langDir = path.join(this.workspaceRoot, 'lang');
    if (!fs.existsSync(langDir)) return;

    const entries = fs.readdirSync(langDir, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const files = fs.readdirSync(path.join(langDir, entry.name)).filter(f => f.endsWith('.json') || f.endsWith('.js'));
      this.locales.push({ code: entry.name, fileCount: files.length });
    }
  }

  async scanEnv() {
    this.envInfo = resolveAppAndTrackingConfig(this.workspaceRoot);
  }

  async scanSchedule() {
    this.scheduledTasks = parseScheduledTasks(this.workspaceRoot);
  }

  async scanPackage() {
    this.packageInfo = { name: '', version: '', dframeworkVersion: '' };
    const pkgPath = path.join(this.workspaceRoot, 'package.json');
    if (!fs.existsSync(pkgPath)) return;

    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      this.packageInfo.name = pkg.name || '';
      this.packageInfo.version = pkg.version || '';
      const deps = pkg.dependencies || {};
      const devDeps = pkg.devDependencies || {};
      this.packageInfo.dframeworkVersion = deps.dframework || devDeps.dframework || '';
    } catch {
      // ignore invalid package json
    }
  }
}

module.exports = { WorkspaceIndexer };
