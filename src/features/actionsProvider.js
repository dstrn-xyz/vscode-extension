/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

const vscode = require('vscode');

class DframeworkActionsProvider {
  getTreeItem(element) {
    return element;
  }

  getChildren(element) {
    if (!element) return this.getRootCategories();
    if (element.contextValue === 'category-server') return this.getServerActions();
    if (element.contextValue === 'category-tools') return this.getToolActions();
    if (element.contextValue === 'category-maintenance') return this.getMaintenanceActions();
    return [];
  }

  getRootCategories() {
    const serverCategory = new vscode.TreeItem('server controls', vscode.TreeItemCollapsibleState.Expanded);
    serverCategory.contextValue = 'category-server';
    serverCategory.iconPath = new vscode.ThemeIcon('server-process');

    const toolsCategory = new vscode.TreeItem('core tools', vscode.TreeItemCollapsibleState.Expanded);
    toolsCategory.contextValue = 'category-tools';
    toolsCategory.iconPath = new vscode.ThemeIcon('tools');

    const maintenanceCategory = new vscode.TreeItem('quality & maintenance', vscode.TreeItemCollapsibleState.Expanded);
    maintenanceCategory.contextValue = 'category-maintenance';
    maintenanceCategory.iconPath = new vscode.ThemeIcon('wrench');

    return [serverCategory, toolsCategory, maintenanceCategory];
  }

  createActionItem(label, description, tooltip, icon, commandId) {
    const item = new vscode.TreeItem(label, vscode.TreeItemCollapsibleState.None);
    item.description = description;
    item.tooltip = tooltip;
    item.iconPath = new vscode.ThemeIcon(icon);
    item.command = { command: commandId, title: label };
    return item;
  }

  getServerActions() {
    return [
      this.createActionItem(
        'start dev server',
        'dstrn serve',
        'starts development server with watcher restart',
        'play',
        'dframework.startServer'
      ),
      this.createActionItem(
        'start queue worker',
        'dstrn queue:work',
        'starts standalone background queue worker process',
        'layers-active',
        'dframework.startQueueWorker'
      )
    ];
  }

  getToolActions() {
    return [
      this.createActionItem(
        'interactive repl',
        'dstrn tinker',
        'launch interactive tinker shell',
        'terminal',
        'dframework.runTinker'
      ),
      this.createActionItem(
        'architecture check',
        'dstrn architecture',
        'run full architecture health check',
        'heart',
        'dframework.runArchitecture'
      ),
      this.createActionItem(
        'environment doctor',
        'dstrn doctor',
        'check installation and environment readiness',
        'checklist',
        'dframework.runDoctor'
      )
    ];
  }

  getMaintenanceActions() {
    return [
      this.createActionItem(
        'check translation parity',
        'dstrn lang:lint',
        'validate dictionary keys across all locales',
        'globe',
        'dframework.runLangLint'
      ),
      this.createActionItem(
        'generate app key',
        'dstrn key:generate',
        'generate 32 byte secure app key in .env',
        'key',
        'dframework.generateKey'
      ),
      this.createActionItem(
        'clear application logs',
        'dstrn logs:clear',
        'truncate framework log files',
        'clear-all',
        'dframework.clearLogs'
      )
    ];
  }

  static executeCommandInTerminal(commandText, terminalName = 'dframework dev', workspaceRoot = null) {
    const terminals = vscode.window.terminals || [];
    let term = terminals.find(t => t.name === terminalName);

    if (!term) {
      term = vscode.window.createTerminal({
        name: terminalName,
        cwd: workspaceRoot || undefined
      });
    }

    term.show();
    term.sendText(commandText);
  }
}

module.exports = { DframeworkActionsProvider };
