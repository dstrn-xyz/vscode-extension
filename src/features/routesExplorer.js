/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

const vscode = require('vscode');
const path = require('path');

class DframeworkRoutesExplorerProvider {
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
    if (!this.indexer.routes || this.indexer.routes.length === 0) {
      const emptyItem = new vscode.TreeItem('no routes found');
      emptyItem.description = 'run dstrn graph or verify routes/web.js';
      emptyItem.iconPath = new vscode.ThemeIcon('info');
      return [emptyItem];
    }

    if (!element) {
      return this.getFileNodes();
    }

    if (element.contextValue === 'route-file-group') {
      return this.getRouteNodes(element.routes);
    }

    return [];
  }

  getFileNodes() {
    const fileMap = new Map();
    const workspaceRoot = this.indexer.workspaceRoot || '';

    for (const route of this.indexer.routes) {
      let fileKey = route.method === 'WS' ? 'routes/wire.js' : 'routes/web.js';
      if (route.file) {
        fileKey = workspaceRoot ? path.relative(workspaceRoot, route.file) : path.basename(route.file);
      }

      if (!fileMap.has(fileKey)) {
        fileMap.set(fileKey, []);
      }
      fileMap.get(fileKey).push(route);
    }

    const fileNodes = [];
    for (const [filePath, routes] of fileMap.entries()) {
      const count = routes.length;
      const countLabel = `${count} ${count === 1 ? 'route' : 'routes'}`;
      const item = new vscode.TreeItem(filePath, vscode.TreeItemCollapsibleState.Expanded);

      item.contextValue = 'route-file-group';
      item.description = countLabel;
      item.iconPath = new vscode.ThemeIcon('symbol-folder');
      item.routes = routes;
      item.tooltip = `${filePath} (${countLabel})`;

      fileNodes.push(item);
    }

    return fileNodes.sort((a, b) => a.label.localeCompare(b.label));
  }

  getRouteNodes(routes) {
    return routes.map(r => {
      const label = `${r.method} ${r.path}`;
      const item = new vscode.TreeItem(label, vscode.TreeItemCollapsibleState.None);

      const nameSuffix = r.name ? ` (${r.name})` : '';
      const actionSuffix = r.action ? ` [${r.action}]` : '';
      item.description = `${nameSuffix}${actionSuffix}`.trim();

      const mwText = r.middlewares && r.middlewares.length > 0 ? `\nmiddlewares: ${r.middlewares.join(', ')}` : '';
      item.tooltip = `${r.method} ${r.path}${nameSuffix}${actionSuffix}${mwText}`;

      item.iconPath = this.getIconForMethod(r.method);
      item.contextValue = 'route-item';

      if (r.file) {
        item.command = {
          command: 'vscode.open',
          title: 'open route',
          arguments: [
            vscode.Uri.file(r.file),
            {
              selection: new vscode.Range(r.line || 0, 0, r.line || 0, 0)
            }
          ]
        };
      }

      return item;
    });
  }

  getIconForMethod(method) {
    const upper = (method || '').toUpperCase();
    if (upper === 'GET') return new vscode.ThemeIcon('globe');
    if (upper === 'POST') return new vscode.ThemeIcon('add');
    if (upper === 'PUT' || upper === 'PATCH') return new vscode.ThemeIcon('edit');
    if (upper === 'DELETE') return new vscode.ThemeIcon('trash');
    if (upper === 'WS' || upper === 'SOCKET') return new vscode.ThemeIcon('plug');
    return new vscode.ThemeIcon('link');
  }
}

module.exports = { DframeworkRoutesExplorerProvider };
