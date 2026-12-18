/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

const vscode = require('vscode');
const path = require('path');
const { FIXABLE_DIAGNOSTIC_CODES } = require('../data/constants');

class DframeworkDiagnosticsTreeProvider {
  constructor(diagnosticsProvider, quickFixProvider, workspaceRoot, indexer = null) {
    this.diagnosticsProvider = diagnosticsProvider;
    this.quickFixProvider = quickFixProvider;
    this.workspaceRoot = workspaceRoot;
    this.indexer = indexer;
    this._onDidChangeTreeData = new vscode.EventEmitter();
    this.onDidChangeTreeData = this._onDidChangeTreeData.event;
  }

  refresh() {
    this._onDidChangeTreeData.fire();
  }

  getTreeItem(element) {
    return element;
  }

  async getChildren(element) {
    if (!this.diagnosticsProvider || !this.diagnosticsProvider.collection) {
      return [this.createEmptyItem()];
    }

    if (!element) {
      return this.getFileNodes();
    }

    if (element.contextValue === 'file-issue-group') {
      return this.getIssueNodes(element.uri, element.diagnostics);
    }

    return [];
  }

  getIssueCount() {
    if (!this.diagnosticsProvider || !this.diagnosticsProvider.collection) return 0;
    let total = 0;
    this.diagnosticsProvider.collection.forEach((uri, diagnostics) => {
      if (diagnostics) total += diagnostics.length;
    });
    return total;
  }

  getFileNodes() {
    const fileItems = [];
    this.diagnosticsProvider.collection.forEach((uri, diagnostics) => {
      if (!diagnostics || diagnostics.length === 0) return;

      const relPath = this.workspaceRoot ? path.relative(this.workspaceRoot, uri.fsPath) : uri.fsPath;
      const count = diagnostics.length;
      const item = new vscode.TreeItem(relPath, vscode.TreeItemCollapsibleState.Expanded);

      item.contextValue = 'file-issue-group';
      item.uri = uri;
      item.diagnostics = diagnostics;
      item.description = `${count} ${count === 1 ? 'issue' : 'issues'}`;
      item.iconPath = this.getFileIcon(diagnostics);
      item.resourceUri = uri;

      fileItems.push(item);
    });

    if (fileItems.length === 0) {
      return [this.createEmptyItem()];
    }

    return fileItems.sort((a, b) => a.label.localeCompare(b.label));
  }

  getIssueNodes(uri, diagnostics) {
    return diagnostics.map(diag => {
      const lineNum = diag.range ? diag.range.start.line + 1 : 1;
      const label = `line ${lineNum}: ${diag.message}`;
      const item = new vscode.TreeItem(label, vscode.TreeItemCollapsibleState.None);

      const isFixable = this.isDiagnosticFixable(diag);
      item.contextValue = isFixable ? 'issue-item-fixable' : 'issue-item';
      item.uri = uri;
      item.diagnostic = diag;
      item.iconPath = this.getSeverityIcon(diag.severity);
      item.tooltip = `${diag.message}\ncode: ${diag.code || 'dframework'}`;

      item.command = {
        command: 'vscode.open',
        title: 'open issue location',
        arguments: [
          uri,
          {
            selection: diag.range || new vscode.Range(0, 0, 0, 0)
          }
        ]
      };

      return item;
    });
  }

  isDiagnosticFixable(diag) {
    return Boolean(diag && FIXABLE_DIAGNOSTIC_CODES.has(diag.code));
  }

  getSeverityIcon(severity) {
    if (severity === vscode.DiagnosticSeverity.Error) {
      return new vscode.ThemeIcon('error', new vscode.ThemeColor('problemsErrorIcon.foreground'));
    }
    if (severity === vscode.DiagnosticSeverity.Warning) {
      return new vscode.ThemeIcon('warning', new vscode.ThemeColor('problemsWarningIcon.foreground'));
    }
    return new vscode.ThemeIcon('info', new vscode.ThemeColor('problemsInfoIcon.foreground'));
  }

  getFileIcon(diagnostics) {
    const hasError = diagnostics.some(d => d.severity === vscode.DiagnosticSeverity.Error);
    if (hasError) {
      return new vscode.ThemeIcon('file-code', new vscode.ThemeColor('problemsErrorIcon.foreground'));
    }
    return new vscode.ThemeIcon('file-code', new vscode.ThemeColor('problemsWarningIcon.foreground'));
  }

  createEmptyItem() {
    const emptyItem = new vscode.TreeItem('no issues detected', vscode.TreeItemCollapsibleState.None);
    emptyItem.description = 'clean architecture';
    emptyItem.iconPath = new vscode.ThemeIcon('pass', new vscode.ThemeColor('testing.iconPassed'));
    return emptyItem;
  }

  async applyQuickFix(item) {
    if (!item || !item.uri || !item.diagnostic || !this.quickFixProvider) return;

    try {
      const doc = await vscode.workspace.openTextDocument(item.uri);
      const actions = this.quickFixProvider.provideCodeActions(
        doc,
        item.diagnostic.range,
        { diagnostics: [item.diagnostic] }
      );
      const edit = actions && actions[0] && actions[0].edit;
      if (!edit) return;

      const applied = await vscode.workspace.applyEdit(edit);
      if (!applied) return;

      if (edit.has(doc.uri)) {
        await doc.save();
      }
      const createdViews = await this.saveExtraEditFiles(edit, doc.uri);
      if (createdViews && this.indexer) {
        await this.indexer.index(['views']);
      }
      if (this.diagnosticsProvider) {
        this.diagnosticsProvider.updateDiagnostics(doc);
      }
      this.refresh();
    } catch (err) {
      vscode.window.showErrorMessage(`failed applying quick fix: ${err.message}`);
    }
  }

  async fixAllIssues() {
    if (!this.diagnosticsProvider || !this.quickFixProvider) return;

    let appliedCount = 0;
    let viewsCreated = false;
    const entries = [];
    this.diagnosticsProvider.collection.forEach((uri, diags) => {
      if (diags && diags.length > 0) {
        entries.push({ uri, diags });
      }
    });

    for (const entry of entries) {
      try {
        const result = await this.fixDocumentIssues(entry.uri, entry.diags);
        appliedCount += result.applied;
        if (result.createdViews) viewsCreated = true;
      } catch (err) {
        vscode.window.showErrorMessage(`failed applying quick fixes to ${entry.uri.fsPath}: ${err.message}`);
      }
    }

    if (viewsCreated) {
      await this.rescanAfterViewCreation();
    }

    this.refresh();

    if (appliedCount > 0) {
      vscode.window.showInformationMessage(`applied ${appliedCount} automated quick fixes`);
    } else {
      vscode.window.showInformationMessage('no automated quick fixes were applicable');
    }
  }

  async rescanAfterViewCreation() {
    if (this.indexer) await this.indexer.index(['views']);
    if (!this.workspaceRoot) return;

    this.diagnosticsProvider.scanWorkspace(this.workspaceRoot);
    for (const doc of vscode.workspace.textDocuments || []) {
      if (doc.isDirty) this.diagnosticsProvider.updateDiagnostics(doc);
    }
  }

  async fixDocumentIssues(uri, rawDiagnostics) {
    const doc = await vscode.workspace.openTextDocument(uri);
    const diags = rawDiagnostics.slice().sort(
      (a, b) => b.range.start.line - a.range.start.line || b.range.start.character - a.range.start.character
    );

    let applied = 0;
    let docModified = false;
    let createdViews = false;

    for (const diag of diags) {
      if (!this.isDiagnosticFixable(diag)) continue;

      const actions = this.quickFixProvider.provideCodeActions(doc, diag.range, { diagnostics: [diag] });
      const edit = actions && actions[0] && actions[0].edit;
      if (!edit) continue;

      const appliedOk = await vscode.workspace.applyEdit(edit);
      if (!appliedOk) continue;

      applied++;
      if (edit.has(doc.uri)) docModified = true;
      if (await this.saveExtraEditFiles(edit, doc.uri)) {
        createdViews = true;
      }
    }

    if (docModified) {
      await doc.save();
    }
    if (applied > 0 && !createdViews) {
      this.diagnosticsProvider.updateDiagnostics(doc);
    }
    return { applied, createdViews };
  }

  async saveExtraEditFiles(edit, excludeUri) {
    const excludeKey = excludeUri.toString();
    let savedAny = false;
    for (const [targetUri] of edit.entries()) {
      if (targetUri.toString() === excludeKey) continue;
      const createdDoc = await vscode.workspace.openTextDocument(targetUri);
      await createdDoc.save();
      savedAny = true;
    }
    return savedAny;
  }
}

module.exports = { DframeworkDiagnosticsTreeProvider };
