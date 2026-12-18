/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

const vscode = require('vscode');
const { matchWordCallContext } = require('../utils/codeScanner');
const { ROUTE_CALL_BEFORE_RE, VIEW_CALL_BEFORE_RE } = require('../data/constants');

class DframeworkDefinitionProvider {
  constructor(indexer) {
    this.indexer = indexer;
  }

  provideDefinition(document, position) {
    const lineText = document.lineAt(position).text;

    return this.resolveRouteDefinition(document, position, lineText) ||
      this.resolveActionDefinition(document, position) ||
      this.resolveViewDefinition(document, position, lineText) ||
      null;
  }

  resolveRouteDefinition(document, position, lineText) {
    const matched = matchWordCallContext(document, position, lineText, /[\w.-]+/, ROUTE_CALL_BEFORE_RE);
    if (!matched) return null;

    const route = this.indexer.routes.find(r => r.name === matched.word);
    if (!route || !route.file) return null;

    return new vscode.Location(vscode.Uri.file(route.file), new vscode.Position(route.line || 0, 0));
  }

  resolveActionDefinition(document, position) {
    const wordRange = document.getWordRangeAtPosition(position, /[a-zA-Z0-9_]+@[a-zA-Z0-9_]+/);
    if (!wordRange) return null;

    const [controllerName, methodName] = document.getText(wordRange).split('@');
    const controller = this.indexer.controllers.get(controllerName);
    if (!controller || !controller.file || !controller.methods.has(methodName)) return null;

    const line = controller.methods.get(methodName);
    return new vscode.Location(vscode.Uri.file(controller.file), new vscode.Position(line, 0));
  }

  resolveViewDefinition(document, position, lineText) {
    const matched = matchWordCallContext(document, position, lineText, /[\w./-]+/, VIEW_CALL_BEFORE_RE);
    if (!matched) return null;

    const viewFile = this.indexer.views.get(matched.word);
    if (!viewFile) return null;

    return new vscode.Location(vscode.Uri.file(viewFile), new vscode.Position(0, 0));
  }
}

module.exports = { DframeworkDefinitionProvider };
