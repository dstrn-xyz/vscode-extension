/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

const vscode = require('vscode');

class DframeworkOverviewProvider {
  constructor(indexer) {
    this.indexer = indexer;
    this._onDidChangeTreeData = new vscode.EventEmitter();
    this.onDidChangeTreeData = this._onDidChangeTreeData.event;

    this.indexer.onChange(() => {
      this.refresh();
    });
  }

  refresh() {
    this._onDidChangeTreeData.fire();
  }

  getTreeItem(element) {
    return element;
  }

  getChildren(element) {
    if (!element) return this.getRootCategories();
    if (element.contextValue === 'category-health') return this.getHealthItems();
    if (element.contextValue === 'category-resources') return this.getResourceItems();
    if (element.contextValue === 'category-plugins') return this.getPluginItems();
    if (element.contextValue === 'category-locales') return this.getLocaleItems();
    return [];
  }

  getRootCategories() {
    const healthCategory = new vscode.TreeItem('app health & configuration', vscode.TreeItemCollapsibleState.Expanded);
    healthCategory.contextValue = 'category-health';
    healthCategory.iconPath = new vscode.ThemeIcon('heart');

    const resourcesCategory = new vscode.TreeItem('resources summary', vscode.TreeItemCollapsibleState.Expanded);
    resourcesCategory.contextValue = 'category-resources';
    resourcesCategory.iconPath = new vscode.ThemeIcon('layers');

    const pluginsCategory = new vscode.TreeItem('native capabilities', vscode.TreeItemCollapsibleState.Collapsed);
    pluginsCategory.contextValue = 'category-plugins';
    pluginsCategory.iconPath = new vscode.ThemeIcon('plug');

    const localesCategory = new vscode.TreeItem('localization & i18n', vscode.TreeItemCollapsibleState.Collapsed);
    localesCategory.contextValue = 'category-locales';
    localesCategory.iconPath = new vscode.ThemeIcon('globe');

    return [healthCategory, resourcesCategory, pluginsCategory, localesCategory];
  }

  getHealthItems() {
    const env = this.indexer.envInfo || {};
    const pkg = this.indexer.packageInfo || {};

    const appNameItem = new vscode.TreeItem('app name', vscode.TreeItemCollapsibleState.None);
    appNameItem.description = env.appName || pkg.name || 'unnamed';
    appNameItem.iconPath = new vscode.ThemeIcon('bracket');

    const appKeyItem = new vscode.TreeItem('app key', vscode.TreeItemCollapsibleState.None);
    if (env.appKeySet) {
      appKeyItem.description = 'configured';
      appKeyItem.iconPath = new vscode.ThemeIcon('pass', new vscode.ThemeColor('testing.iconPassed'));
    } else {
      appKeyItem.description = 'missing';
      appKeyItem.tooltip = 'run dstrn key:generate to set 32 byte secret key';
      appKeyItem.iconPath = new vscode.ThemeIcon('error', new vscode.ThemeColor('problemsErrorIcon.foreground'));
    }

    const envItem = new vscode.TreeItem('environment', vscode.TreeItemCollapsibleState.None);
    envItem.description = env.appEnv || 'production';
    envItem.iconPath = new vscode.ThemeIcon('server');

    const debugItem = new vscode.TreeItem('debug mode', vscode.TreeItemCollapsibleState.None);
    debugItem.description = env.appDebug ? 'enabled' : 'disabled';
    debugItem.iconPath = new vscode.ThemeIcon('bug');

    const shieldItem = new vscode.TreeItem('shield csrf', vscode.TreeItemCollapsibleState.None);
    shieldItem.description = env.shieldEnabled ? 'active' : 'inactive';
    shieldItem.iconPath = new vscode.ThemeIcon('shield');

    const trackingItem = this.createTrackingItem(env);

    const queueDriverItem = new vscode.TreeItem('queue driver', vscode.TreeItemCollapsibleState.None);
    queueDriverItem.description = env.queueDriver || 'memory';
    queueDriverItem.iconPath = new vscode.ThemeIcon('tasklist');

    const versionItem = new vscode.TreeItem('framework version', vscode.TreeItemCollapsibleState.None);
    versionItem.description = pkg.dframeworkVersion || 'current';
    versionItem.iconPath = new vscode.ThemeIcon('package');

    return [appNameItem, appKeyItem, envItem, debugItem, shieldItem, trackingItem, queueDriverItem, versionItem];
  }

  createTrackingItem(env) {
    const mode = env.trackingMode || 'off';
    const isOn = mode !== 'off';
    const sinks = env.trackingSinks || {};
    const activeSinks = [];
    if (sinks.file?.enabled) activeSinks.push(`file (${sinks.file.path})`);
    if (sinks.otlp?.enabled) activeSinks.push(`otlp (${sinks.otlp.endpoint})`);

    const item = new vscode.TreeItem('request tracking', vscode.TreeItemCollapsibleState.None);
    item.description = isOn ? `active (${mode})` : 'off';
    item.iconPath = new vscode.ThemeIcon(
      isOn ? 'eye' : 'eye-closed',
      isOn ? new vscode.ThemeColor('testing.iconPassed') : undefined
    );
    item.tooltip = [
      `mode: ${mode}`,
      `source: ${env.trackingSource || 'debug-default'}`,
      `sinks: ${activeSinks.length > 0 ? activeSinks.join(', ') : 'none'}`
    ].join('\n');
    return item;
  }

  getResourceItems() {
    const routesCount = this.indexer.routes ? this.indexer.routes.length : 0;
    const viewsCount = this.indexer.views ? new Set(this.indexer.views.values()).size : 0;
    const controllersCount = this.indexer.controllers ? this.indexer.controllers.size : 0;
    const modelsCount = this.indexer.models ? this.indexer.models.size : 0;
    const middlewaresCount = this.indexer.middlewares ? this.indexer.middlewares.size : 0;
    const jobsCount = this.indexer.jobs ? this.indexer.jobs.size : 0;

    return [
      this.createCountItem('routes', routesCount, 'globe'),
      this.createCountItem('views', viewsCount, 'file-code'),
      this.createCountItem('controllers', controllersCount, 'symbol-class'),
      this.createCountItem('models', modelsCount, 'database'),
      this.createCountItem('middlewares', middlewaresCount, 'shield'),
      this.createCountItem('background jobs', jobsCount, 'tasklist')
    ];
  }

  createCountItem(label, count, icon) {
    const item = new vscode.TreeItem(label, vscode.TreeItemCollapsibleState.None);
    item.description = `${count}`;
    item.iconPath = new vscode.ThemeIcon(icon);
    return item;
  }

  getPluginItems() {
    const plugins = this.indexer.nativePlugins || [];
    if (plugins.length === 0) {
      const emptyItem = new vscode.TreeItem('no plugins detected', vscode.TreeItemCollapsibleState.None);
      emptyItem.iconPath = new vscode.ThemeIcon('info');
      return [emptyItem];
    }

    return plugins.map(name => {
      const item = new vscode.TreeItem(name, vscode.TreeItemCollapsibleState.None);
      item.description = `dNative.${name}`;
      item.iconPath = new vscode.ThemeIcon('plug');
      item.tooltip = `native bridge capability: dNative.${name}`;
      return item;
    });
  }

  getLocaleItems() {
    const env = this.indexer.envInfo || {};
    const defaultItem = new vscode.TreeItem('default locale', vscode.TreeItemCollapsibleState.None);
    defaultItem.description = env.appLocale || 'en';
    defaultItem.iconPath = new vscode.ThemeIcon('pinned');

    const locales = this.indexer.locales || [];
    const localeNodes = locales.map(loc => {
      const item = new vscode.TreeItem(loc.code, vscode.TreeItemCollapsibleState.None);
      item.description = `${loc.fileCount} ${loc.fileCount === 1 ? 'file' : 'files'}`;
      item.iconPath = new vscode.ThemeIcon('globe');
      return item;
    });

    return [defaultItem, ...localeNodes];
  }
}

module.exports = { DframeworkOverviewProvider };
