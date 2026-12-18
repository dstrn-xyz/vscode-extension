/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

const vscode = require('vscode');
const { SIGNATURES } = require('../data/signatures');

class DframeworkSignatureHelpProvider {
  provideSignatureHelp(document, position) {
    const textBefore = document.lineAt(position).text.slice(0, position.character);
    const parsed = this.parseCallContext(textBefore);
    if (!parsed) return null;

    const sigData = SIGNATURES[parsed.callee];
    if (!sigData) return null;

    const signatureHelp = new vscode.SignatureHelp();
    const signatureInfo = new vscode.SignatureInformation(sigData.label, new vscode.MarkdownString(sigData.documentation));

    signatureInfo.parameters = sigData.parameters.map(p => {
      return new vscode.ParameterInformation(p.label, new vscode.MarkdownString(p.documentation));
    });

    signatureHelp.signatures = [signatureInfo];
    signatureHelp.activeSignature = 0;
    signatureHelp.activeParameter = Math.min(parsed.paramIndex, sigData.parameters.length - 1);

    return signatureHelp;
  }

  parseCallContext(text) {
    let depth = 0;
    let inString = false;
    let stringChar = null;
    let callStart = -1;
    let paramIndex = 0;

    for (let i = text.length - 1; i >= 0; i--) {
      const char = text[i];
      const prev = i > 0 ? text[i - 1] : '';

      if (inString) {
        if (char === stringChar && prev !== '\\') {
          inString = false;
        }
        continue;
      }

      if (char === "'" || char === '"' || char === '`') {
        inString = true;
        stringChar = char;
        continue;
      }

      if (char === ')') {
        depth++;
        continue;
      }

      if (char === '(') {
        if (depth > 0) {
          depth--;
          continue;
        }
        callStart = i;
        break;
      }
    }

    if (callStart === -1) return null;

    for (let i = callStart + 1; i < text.length; i++) {
      const char = text[i];
      const prev = i > 0 ? text[i - 1] : '';

      if (inString) {
        if (char === stringChar && prev !== '\\') {
          inString = false;
        }
        continue;
      }

      if (char === "'" || char === '"' || char === '`') {
        inString = true;
        stringChar = char;
        continue;
      }

      if (char === '(' || char === '[' || char === '{') {
        depth++;
        continue;
      }

      if (char === ')' || char === ']' || char === '}') {
        depth--;
        continue;
      }

      if (char === ',' && depth === 0) {
        paramIndex++;
      }
    }

    const beforeParen = text.slice(0, callStart).trim();
    const match = beforeParen.match(/([a-zA-Z0-9_$.]+)$/);
    if (!match) return null;

    const callee = match[1];
    return { callee, paramIndex };
  }
}

module.exports = { DframeworkSignatureHelpProvider };
