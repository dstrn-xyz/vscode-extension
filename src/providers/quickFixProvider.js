/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const {
  GLOBAL_SYMBOL_SET,
  MEMBER_CHAIN,
  GET_ELEMENT_RE,
  CLASSLIST_RE,
  EVENT_LISTENER_RE,
  INNER_HTML_RE,
  OUTER_HTML_RE,
  INSERT_ADJACENT_RE
} = require('../data/constants');
const {
  extractAssignmentFromDocument,
  extractCallFromDocument,
  isClosedTemplateLiteral,
  isStaticStringLiteral,
  isWrappedInCall,
  splitConcatenation,
  splitTopLevelArgs,
  wrapTemplateInterpolations
} = require('../utils/codeScanner');

const QUERY_SELECTOR_RE = new RegExp(`\\b(?:${MEMBER_CHAIN}\\.)?querySelector\\s*\\(`, 'g');
const QUERY_SELECTOR_ALL_RE = new RegExp(`\\b(?:${MEMBER_CHAIN}\\.)?querySelectorAll\\s*\\(`, 'g');
const DOC_WRITE_RE = /\b(?:(?:(?:window|globalThis)\.)?document\.)?(?:write|writeln)\s*\(/g;

function isAlreadyEscaped(expr) {
  return isWrappedInCall(expr, 'escapeHtml');
}

function stripStaticQuotes(literal) {
  const trimmed = literal.trim();
  return trimmed.slice(1, -1);
}

function isDocumentTarget(target) {
  return !target || target === 'document' || target === 'window.document' || target === 'globalThis.document';
}

function callRange(details) {
  return new vscode.Range(details.startLine, details.startCol, details.endLine, details.endCol);
}

class DframeworkQuickFixProvider {
  constructor(indexer) {
    this.indexer = indexer;
    this.handlers = {
      'dframework-res-mutation': (doc, diag, actions) => this.addResMutationFix(doc, diag, actions),
      'dframework-missing-return': (doc, diag, actions) => this.addMissingReturnFix(doc, diag, actions),
      'dframework-unnecessary-facade-import': (doc, diag, actions) => this.addUnnecessaryImportFix(doc, diag, actions),
      'dframework-get-element-by-id': (doc, diag, actions) => this.addGetElementByIdFix(doc, diag, actions),
      'dframework-use-select': (doc, diag, actions) => this.addQuerySelectorFix(doc, diag, actions),
      'dframework-use-select-all': (doc, diag, actions) => this.addQuerySelectorAllFix(doc, diag, actions),
      'dframework-use-add-class': (doc, diag, actions) => this.addClassListFix(doc, diag, actions, 'addClass'),
      'dframework-use-remove-class': (doc, diag, actions) => this.addClassListFix(doc, diag, actions, 'removeClass'),
      'dframework-use-toggle-class': (doc, diag, actions) => this.addClassListFix(doc, diag, actions, 'toggleClass'),
      'dframework-use-has-class': (doc, diag, actions) => this.addClassListFix(doc, diag, actions, 'hasClass'),
      'dframework-use-listen': (doc, diag, actions) => this.addEventListenerFix(doc, diag, actions, 'listen'),
      'dframework-use-unlisten': (doc, diag, actions) => this.addEventListenerFix(doc, diag, actions, 'unlisten'),
      'dframework-prohibited-alert': (doc, diag, actions) => this.addAlertFix(doc, diag, actions),
      'dframework-manual-locale-cookie': (doc, diag, actions) => this.addLocaleCookieFix(doc, diag, actions),
      'dframework-include-data-argument': (doc, diag, actions) => this.addIncludeDataFix(doc, diag, actions),
      'dframework-manual-asset-injection': (doc, diag, actions) => this.addManualAssetFix(doc, diag, actions),
      'dframework-missing-view': (doc, diag, actions) => this.addCreateViewFix(doc, diag, actions),
      'dframework-unsafe-inner-html': (doc, diag, actions) => this.addInnerHtmlFix(doc, diag, actions),
      'dframework-unsafe-outer-html': (doc, diag, actions) => this.addOuterHtmlFix(doc, diag, actions),
      'dframework-unsafe-insert-adjacent-html': (doc, diag, actions) => this.addInsertAdjacentHtmlFix(doc, diag, actions),
      'dframework-prohibited-document-write': (doc, diag, actions) => this.addDocumentWriteFix(doc, diag, actions)
    };
  }

  provideCodeActions(document, range, context) {
    const actions = [];
    for (const diag of context.diagnostics) {
      const handler = this.handlers[diag.code];
      if (handler) {
        handler(document, diag, actions);
      }
    }
    return actions;
  }

  createReplaceAction(document, diag, range, title, replacement, preferred = true) {
    const action = new vscode.CodeAction(title, vscode.CodeActionKind.QuickFix);
    action.edit = new vscode.WorkspaceEdit();
    action.edit.replace(document.uri, range, replacement);
    action.diagnostics = [diag];
    action.isPreferred = preferred;
    return action;
  }

  addResMutationFix(document, diag, actions) {
    const line = document.lineAt(diag.range.start.line).text;
    const prefix = line.slice(0, diag.range.start.character);
    const sub = line.slice(diag.range.start.character);
    const match = sub.match(/^res\.(json|send|status|redirect)\s*\(/);
    if (!match) return;

    const method = match[1] === 'send' ? 'render' : match[1];
    const hasReturn = /\breturn\s+$/.test(prefix);
    const replacement = hasReturn ? `${method}(` : `return ${method}(`;
    actions.push(this.createReplaceAction(document, diag, diag.range, `convert to return ${method}()`, replacement));
  }

  addMissingReturnFix(document, diag, actions) {
    const action = new vscode.CodeAction('prepend return statement', vscode.CodeActionKind.QuickFix);
    action.edit = new vscode.WorkspaceEdit();
    action.edit.insert(document.uri, diag.range.start, 'return ');
    action.diagnostics = [diag];
    action.isPreferred = true;
    actions.push(action);
  }

  addUnnecessaryImportFix(document, diag, actions) {
    const line = document.lineAt(diag.range.start.line).text;
    const match = line.match(/import\s*\{([^}]+)\}\s*from\s*['"]dframework['"];?/);
    if (!match) return;

    const parts = match[1].split(',').map(s => s.trim());
    const remaining = parts.filter(p => !GLOBAL_SYMBOL_SET.has(p));

    const action = new vscode.CodeAction('remove unnecessary global facade imports', vscode.CodeActionKind.QuickFix);
    action.edit = new vscode.WorkspaceEdit();

    if (remaining.length === 0) {
      const lineObj = document.lineAt(diag.range.start.line);
      const lineRange = lineObj.rangeIncludingLineBreak || lineObj.range;
      action.edit.delete(document.uri, lineRange);
    } else {
      action.edit.replace(document.uri, diag.range, `import { ${remaining.join(', ')} } from 'dframework';`);
    }

    action.diagnostics = [diag];
    action.isPreferred = true;
    actions.push(action);
  }

  addGetElementByIdFix(document, diag, actions) {
    const details = extractCallFromDocument(document, diag.range, GET_ELEMENT_RE);
    if (!details) return;

    const isClass = details.match[2] === 'getElementsByClassName';
    const fnName = isClass ? 'selectAll' : 'select';
    const scope = isDocumentTarget(details.target) ? '' : `, ${details.target}`;
    const selectorArg = this.formatSelectorArgument(details.args, isClass);
    const replacement = `${fnName}(${selectorArg}${scope})`;

    actions.push(this.createReplaceAction(document, diag, callRange(details), `replace with ${replacement}`, replacement));
  }

  formatSelectorArgument(rawArg, isClass) {
    const trimmed = rawArg.trim();
    if (isStaticStringLiteral(trimmed)) {
      const value = stripStaticQuotes(trimmed);
      if (!isClass) return `'#${value}'`;
      const classes = value.split(/\s+/).filter(Boolean);
      return classes.length > 1 ? `'.${classes.join('.')}'` : `'.${value}'`;
    }
    const prefix = isClass ? '.' : '#';
    return `\`${prefix}\${${trimmed}}\``;
  }

  addQuerySelectorFix(document, diag, actions) {
    this.addQuerySelectorVariantFix(document, diag, actions, QUERY_SELECTOR_RE, 'select');
  }

  addQuerySelectorAllFix(document, diag, actions) {
    this.addQuerySelectorVariantFix(document, diag, actions, QUERY_SELECTOR_ALL_RE, 'selectAll');
  }

  addQuerySelectorVariantFix(document, diag, actions, regex, fnName) {
    const details = extractCallFromDocument(document, diag.range, regex);
    if (!details) return;

    const scope = isDocumentTarget(details.target) ? '' : `, ${details.target}`;
    const replacement = `${fnName}(${details.args}${scope})`;

    actions.push(this.createReplaceAction(document, diag, callRange(details), `replace with ${replacement}`, replacement));
  }

  addClassListFix(document, diag, actions, fnName) {
    const details = extractCallFromDocument(document, diag.range, CLASSLIST_RE);
    if (!details) return;

    const args = splitTopLevelArgs(details.args);
    if (args.length === 0) return;

    const replacement = this.buildClassListReplacement(fnName, details.target, args);
    actions.push(this.createReplaceAction(document, diag, callRange(details), `replace with ${replacement}`, replacement));
  }

  buildClassListReplacement(fnName, target, args) {
    if (fnName === 'toggleClass' && args.length >= 2) {
      return `toggleClass(${args[0]}, ${target}, ${args[1]})`;
    }
    if ((fnName === 'addClass' || fnName === 'removeClass') && args.length > 1) {
      return args.map(cls => `${fnName}(${cls}, ${target})`).join('; ');
    }
    return `${fnName}(${args[0]}, ${target})`;
  }

  addEventListenerFix(document, diag, actions, fnName) {
    const details = extractCallFromDocument(document, diag.range, EVENT_LISTENER_RE);
    if (!details) return;

    const replacement = `${fnName}(${details.target}, ${details.args})`;
    actions.push(this.createReplaceAction(document, diag, callRange(details), `replace with ${replacement}`, replacement));
  }

  addAlertFix(document, diag, actions) {
    const line = document.lineAt(diag.range.start.line).text;
    const diagText = line.slice(diag.range.start.character, diag.range.end.character);
    const helperName = diagText.includes('confirm') ? 'modal' : 'notify';

    actions.push(this.createReplaceAction(document, diag, diag.range, `replace with ${helperName}()`, `${helperName}(`));
  }

  addLocaleCookieFix(document, diag, actions) {
    const details = extractCallFromDocument(document, diag.range, /\bcookie\s*\(/g);
    if (!details) return;

    const args = splitTopLevelArgs(details.args);
    if (args.length < 2) return;

    const replacement = `Locale.set(${args[1]})`;
    actions.push(this.createReplaceAction(document, diag, callRange(details), `replace with ${replacement}`, replacement));
  }

  addIncludeDataFix(document, diag, actions) {
    const details = extractCallFromDocument(document, diag.range, /@include\s*\(/g);
    if (!details) return;

    const args = splitTopLevelArgs(details.args);
    if (args.length < 1) return;

    const viewArg = args[0];
    const cleanViewName = isStaticStringLiteral(viewArg) ? stripStaticQuotes(viewArg) : viewArg;
    const replacement = `@include(${viewArg})`;

    actions.push(this.createReplaceAction(document, diag, callRange(details), `remove data payload from @include('${cleanViewName}')`, replacement));
  }

  addManualAssetFix(document, diag, actions) {
    const lineObj = document.lineAt(diag.range.start.line);
    const line = lineObj.text;
    const action = new vscode.CodeAction('remove manual runtime asset inclusion tag', vscode.CodeActionKind.QuickFix);
    action.edit = new vscode.WorkspaceEdit();

    const soleOnLine = diag.range.start.line === diag.range.end.line &&
      line.slice(0, diag.range.start.character).trim() === '' &&
      line.slice(diag.range.end.character).trim() === '';

    if (soleOnLine) {
      action.edit.delete(document.uri, lineObj.rangeIncludingLineBreak || lineObj.range);
    } else {
      action.edit.delete(document.uri, diag.range);
    }

    action.diagnostics = [diag];
    action.isPreferred = true;
    actions.push(action);
  }

  addCreateViewFix(document, diag, actions) {
    if (!this.indexer.workspaceRoot) return;
    const line = document.lineAt(diag.range.start.line).text;
    const viewName = line.slice(diag.range.start.character, diag.range.end.character);
    if (!viewName) return;

    const targetFile = path.join(this.indexer.workspaceRoot, 'views', `${viewName.replace(/\./g, '/')}.d`);
    if (fs.existsSync(targetFile)) return;

    const fileUri = vscode.Uri.file(targetFile);
    const action = new vscode.CodeAction(`create view template 'views/${viewName}.d'`, vscode.CodeActionKind.QuickFix);
    action.edit = new vscode.WorkspaceEdit();
    action.edit.createFile(fileUri, { ignoreIfExists: true });
    action.edit.insert(fileUri, new vscode.Position(0, 0), `@section('content')\n  <h1>${viewName}</h1>\n@endsection\n`);
    action.diagnostics = [diag];
    actions.push(action);
  }

  wrapTemplateExpr(templateStr) {
    return wrapTemplateInterpolations(templateStr, expr => (isAlreadyEscaped(expr) ? expr : `escapeHtml(${expr})`));
  }

  wrapConcatExpressions(concatStr) {
    const parts = splitConcatenation(concatStr);
    const escapedParts = parts.map(part => {
      const trimmed = part.trim();
      if (isStaticStringLiteral(trimmed) || isAlreadyEscaped(trimmed)) return trimmed;
      if (isClosedTemplateLiteral(trimmed)) return this.wrapTemplateExpr(trimmed);
      return `escapeHtml(${trimmed})`;
    });
    return escapedParts.join(' + ');
  }

  escapeHtmlExpression(expr) {
    if (splitConcatenation(expr).length > 1) {
      return this.wrapConcatExpressions(expr);
    }
    if (isClosedTemplateLiteral(expr)) {
      return this.wrapTemplateExpr(expr);
    }
    return `escapeHtml(${expr})`;
  }

  addInnerHtmlFix(document, diag, actions) {
    const details = extractAssignmentFromDocument(document, diag.range, INNER_HTML_RE);
    if (!details) return;

    const { target, op, rhs } = details;
    const range = callRange(details);

    if (op === '=' && (rhs === "''" || rhs === '""' || rhs === '``')) {
      actions.push(
        this.createReplaceAction(document, diag, range, `replace with ${target}.replaceChildren()`, `${target}.replaceChildren()`, true),
        this.createReplaceAction(document, diag, range, `replace with ${target}.textContent = ''`, `${target}.textContent = ''`, false)
      );
      return;
    }

    if (splitConcatenation(rhs).length > 1) {
      const escapedConcat = this.wrapConcatExpressions(rhs);
      actions.push(
        this.createReplaceAction(document, diag, range, 'wrap dynamic variables with escapeHtml()', `${target}.innerHTML ${op} ${escapedConcat}`, true),
        this.createReplaceAction(document, diag, range, `replace with ${target}.textContent`, `${target}.textContent ${op} ${rhs}`, false)
      );
      return;
    }

    if (isClosedTemplateLiteral(rhs)) {
      const escapedRhs = this.wrapTemplateExpr(rhs);
      const domMethod = op === '+=' ? 'append' : 'replaceChildren';
      actions.push(
        this.createReplaceAction(document, diag, range, 'wrap dynamic expressions with escapeHtml()', `${target}.innerHTML ${op} ${escapedRhs}`, true),
        this.createReplaceAction(document, diag, range, `replace with ${target}.${domMethod}(createFragment(html))`, `${target}.${domMethod}(createFragment(${escapedRhs}))`, false)
      );

      const pureMatch = rhs.match(/^`\$\{([^}]+)\}`$/);
      if (pureMatch) {
        actions.push(this.createReplaceAction(document, diag, range, `replace with ${target}.textContent`, `${target}.textContent ${op} ${pureMatch[1].trim()}`, false));
      }
      return;
    }

    actions.push(
      this.createReplaceAction(document, diag, range, `replace with ${target}.textContent`, `${target}.textContent ${op} ${rhs}`, true),
      this.createReplaceAction(document, diag, range, 'wrap with escapeHtml()', `${target}.innerHTML ${op} escapeHtml(${rhs})`, false)
    );
  }

  addOuterHtmlFix(document, diag, actions) {
    const details = extractAssignmentFromDocument(document, diag.range, OUTER_HTML_RE);
    if (!details) return;

    const escapedRhs = this.escapeHtmlExpression(details.rhs);
    actions.push(this.createReplaceAction(document, diag, callRange(details), 'wrap dynamic expressions with escapeHtml()', `${details.target}.outerHTML ${details.op} ${escapedRhs}`));
  }

  addInsertAdjacentHtmlFix(document, diag, actions) {
    const details = extractCallFromDocument(document, diag.range, INSERT_ADJACENT_RE);
    if (!details) return;

    const args = splitTopLevelArgs(details.args);
    if (args.length < 2) return;

    const [pos, contentArg] = args;
    const escapedArg = this.escapeHtmlExpression(contentArg);

    actions.push(this.createReplaceAction(
      document,
      diag,
      callRange(details),
      'wrap dynamic expressions with escapeHtml()',
      `${details.target}.insertAdjacentHTML(${pos}, ${escapedArg})`
    ));
  }

  addDocumentWriteFix(document, diag, actions) {
    const details = extractCallFromDocument(document, diag.range, DOC_WRITE_RE);
    if (!details) return;

    actions.push(this.createReplaceAction(document, diag, callRange(details), 'replace with document.body.append()', `document.body.append(${details.args})`));
  }
}

module.exports = { DframeworkQuickFixProvider };
