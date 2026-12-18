/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

const vscode = require('vscode');
const path = require('path');
const { COMPONENTS } = require('../data/components');
const { DIRECTIVES } = require('../data/directives');
const { CSS_CLASSES } = require('../data/cssClasses');
const { FRONTEND_HELPERS } = require('../data/frontendHelpers');
const { SERVER_HELPERS } = require('../data/serverHelpers');
const { FACADE_MEMBERS, OPTIONS_COMPLETIONS, ROUTE_CHAIN_METHODS } = require('../data/facadeCompletions');
const { isInWorkspaceDir } = require('../workspace/detector');

function buildStaticCompletionItems(entries, kind) {
  return entries.map(entry => {
    const label = entry.label || entry.name;
    const item = new vscode.CompletionItem(label, kind);
    item.insertText = new vscode.SnippetString(entry.snippet);
    item.detail = entry.detail;
    if (entry.documentation) {
      item.documentation = new vscode.MarkdownString(entry.documentation);
    }
    return item;
  });
}

const CACHED_DIRECTIVES = buildStaticCompletionItems(DIRECTIVES, vscode.CompletionItemKind.Keyword);
const CACHED_SERVER_HELPERS = buildStaticCompletionItems(SERVER_HELPERS, vscode.CompletionItemKind.Function);
const CACHED_FRONTEND_HELPERS = buildStaticCompletionItems(FRONTEND_HELPERS, vscode.CompletionItemKind.Function);
const CACHED_ROUTE_CHAIN = buildStaticCompletionItems(ROUTE_CHAIN_METHODS, vscode.CompletionItemKind.Method);

const CACHED_FACADES = Object.fromEntries(
  Object.entries(FACADE_MEMBERS).map(([k, v]) => [k, buildStaticCompletionItems(v, vscode.CompletionItemKind.Method)])
);

const CACHED_OPTIONS = Object.fromEntries(
  Object.entries(OPTIONS_COMPLETIONS).map(([k, v]) => [k, buildStaticCompletionItems(v, vscode.CompletionItemKind.Property)])
);

const CACHED_COMPONENT_DATA = COMPONENTS.map(c => ({
  tag: c.tag,
  snippet: new vscode.SnippetString(c.snippet),
  detail: c.description,
  documentation: new vscode.MarkdownString(`<${c.tag}> custom element\n\n${c.description}`),
  props: (c.props || []).map(p => {
    const item = new vscode.CompletionItem(p.name, vscode.CompletionItemKind.Property);
    item.detail = `${p.name} (${p.type})`;
    item.documentation = new vscode.MarkdownString(p.description);
    if (p.values && p.values.length > 0) {
      item.insertText = new vscode.SnippetString(`${p.name}="\${1|${p.values.join(',')}|}"`);
    } else if (p.type === 'boolean') {
      item.insertText = p.name;
    } else {
      item.insertText = new vscode.SnippetString(`${p.name}="$1"`);
    }
    return item;
  })
}));

const COMPONENT_BY_TAG = new Map(CACHED_COMPONENT_DATA.map(c => [c.tag, c]));

const CACHED_CSS_TEMPLATES = CSS_CLASSES.map(cls => ({
  name: cls.name,
  detail: `${cls.category}: ${cls.detail}`,
  documentation: new vscode.MarkdownString(`utility class \`${cls.name}\` (${cls.category})\n\n${cls.detail}`)
}));

class DframeworkCompletionProvider {
  constructor(indexer) {
    this.indexer = indexer;
  }

  provideCompletionItems(document, position) {
    const lineText = document.lineAt(position.line).text;
    const linePrefix = lineText.slice(0, position.character);
    const recentText = this.getRecentText(document, position);

    const optionsKey = this.getOptionsContext(recentText);
    if (optionsKey) {
      return CACHED_OPTIONS[optionsKey] || [];
    }

    const facadeName = this.getFacadeDotContext(linePrefix);
    if (facadeName) {
      return CACHED_FACADES[facadeName] || [];
    }

    if (this.isRouteChainContext(linePrefix)) {
      return CACHED_ROUTE_CHAIN;
    }

    if (this.isRouteContext(linePrefix)) {
      return this.provideRouteCompletions();
    }

    if (this.isViewContext(linePrefix)) {
      return this.provideViewCompletions();
    }

    if (this.isClassContext(linePrefix)) {
      return this.provideClassCompletions(position, linePrefix);
    }

    if (this.isComponentTagContext(linePrefix, document.languageId)) {
      return this.provideComponentTagCompletions(position, linePrefix);
    }

    if (this.isComponentAttributeContext(linePrefix)) {
      return this.provideComponentAttributeCompletions(linePrefix);
    }

    if (document.languageId === 'dstrn' && linePrefix.endsWith('@')) {
      return CACHED_DIRECTIVES;
    }

    if (document.languageId === 'dstrn' && linePrefix.endsWith('{')) {
      return this.provideInterpolationCompletions(lineText, position, linePrefix);
    }

    if (this.isHelperContext(linePrefix)) {
      return this.provideHelperCompletions(document, position);
    }

    return [];
  }

  getRecentText(document, position, maxLines = 8) {
    const startLine = Math.max(0, position.line - maxLines);
    const lines = [];
    for (let i = startLine; i < position.line; i++) {
      lines.push(document.lineAt(i).text);
    }
    lines.push(document.lineAt(position.line).text.slice(0, position.character));
    return lines.join('\n');
  }

  getOptionsContext(recentText) {
    if (/Route\s*\.\s*group\s*\(\s*\{[^}]*$/.test(recentText)) return 'Route.group';
    if (/Route\s*\.\s*basicAuth\s*\(\s*\{[^}]*$/.test(recentText)) return 'Route.basicAuth';
    if (/cookie\s*\([^,]+,\s*[^,]+,\s*\{[^}]*$/.test(recentText)) return 'cookie';
    if (/(?:new\s+)?RateLimiter\s*\(\s*\{[^}]*$/.test(recentText)) return 'RateLimiter';
    if (/Job\s*\.\s*dispatch\s*\([^,]+,\s*[^,]+,\s*\{[^}]*$/.test(recentText)) return 'Job.dispatch';
    if (/validate\s*\([^,]+,\s*\{[^}]*$/.test(recentText)) return 'validate';
    return null;
  }

  getFacadeDotContext(linePrefix) {
    const match = linePrefix.match(/(?:^|[\s,(=\[?:!&|;])(Route|DB|Schema|Auth|Session|Config|Job|Log|Socket|Tracker|Mail|Locale|Storage|dMotion|dSPA|dComponent|Tester|Factory|fake)\.\s*[a-zA-Z0-9_$]*$/);
    return match ? match[1] : null;
  }

  isRouteChainContext(linePrefix) {
    return /(?:Route\.(?:get|post|put|patch|delete|prefix|middleware|shield|csrf|domain|port|basicAuth)\([^)]*\)|(?:\.name|\.csrf|\.shield|\.log|\.views|\.profile|\.basicAuth|\.middleware|\.prefix|\.domain|\.port|\.where)\([^)]*\))\.\s*[a-zA-Z0-9_$]*$/.test(linePrefix);
  }

  isRouteContext(linePrefix) {
    return /route(?:Is)?\s*\(\s*['"`]?[\w.-]*$/.test(linePrefix);
  }

  isViewContext(linePrefix) {
    return /(?:render|@include|@extends)\s*\(\s*['"`][\w./-]*$/.test(linePrefix);
  }

  isClassContext(linePrefix) {
    if (/\bclass\s*=\s*(?:"[^"]*|'[^']*)$/.test(linePrefix)) return true;
    return /\b(?:addClass|removeClass|toggleClass|hasClass)\s*\(\s*(?:"[^"]*|'[^']*)$/.test(linePrefix);
  }

  isComponentTagContext(linePrefix, languageId = 'dstrn') {
    if (/<d-[\w-]*$/.test(linePrefix)) return true;
    if (languageId !== 'dstrn') return false;
    const bareMatch = linePrefix.match(/(?:^|[\s>])(d-[\w-]*)$/);
    if (!bareMatch) return false;
    const prefix = bareMatch[1];
    return CACHED_COMPONENT_DATA.some(c => c.tag.startsWith(prefix));
  }

  isComponentAttributeContext(linePrefix) {
    return /<(d-[\w-]+)\s+[^>]*$/.test(linePrefix) && !linePrefix.endsWith('>');
  }

  isHelperContext(linePrefix) {
    return /(?:^|[\s,(=\[?:!&|;])([a-zA-Z0-9_$]{1,25})$/.test(linePrefix);
  }

  isInsideJsBlock(document, position) {
    if (document.languageId !== 'dstrn') return false;
    for (let i = position.line; i >= 0; i--) {
      const text = document.lineAt(i).text.trim();
      if (i < position.line && /@endjs\b/.test(text)) return false;
      if (/@js\b(?!\s*\()/.test(text)) return true;
    }
    return false;
  }

  isFrontendJs(document) {
    const fsPath = document.uri ? document.uri.fsPath : '';
    return isInWorkspaceDir(fsPath, this.indexer?.workspaceRoot, 'public');
  }

  provideHelperCompletions(document, position) {
    const isServer = this.isInsideJsBlock(document, position) || (!this.isFrontendJs(document) && document.languageId === 'javascript');
    return isServer ? CACHED_SERVER_HELPERS : CACHED_FRONTEND_HELPERS;
  }

  provideRouteCompletions() {
    const items = [];
    for (const route of this.indexer.routes) {
      if (!route.name) continue;

      const item = new vscode.CompletionItem(route.name, vscode.CompletionItemKind.Reference);
      const actionText = route.action || 'closure';
      item.detail = `${actionText} [${route.method} ${route.path}]`;

      const md = new vscode.MarkdownString();
      md.appendMarkdown(`**Route:** \`${route.name}\`\n\n`);
      md.appendMarkdown(`- **method:** \`${route.method}\`\n`);
      md.appendMarkdown(`- **path:** \`${route.path}\`\n`);
      md.appendMarkdown(`- **action:** \`${actionText}\`\n`);
      if (route.middlewares && route.middlewares.length > 0) {
        md.appendMarkdown(`- **middlewares:** \`${route.middlewares.join(', ')}\`\n`);
      }

      item.documentation = md;
      item.insertText = route.name;
      items.push(item);
    }
    return items;
  }

  provideViewCompletions() {
    const items = [];
    const root = this.indexer.workspaceRoot;

    for (const [viewName, filePath] of this.indexer.views.entries()) {
      const item = new vscode.CompletionItem(viewName, vscode.CompletionItemKind.File);
      item.detail = root ? path.relative(root, filePath) : filePath;
      item.insertText = viewName;
      items.push(item);
    }
    return items;
  }

  provideComponentTagCompletions(position, linePrefix) {
    const range = this.getComponentTagReplacementRange(position, linePrefix);

    return CACHED_COMPONENT_DATA.map(c => {
      const item = new vscode.CompletionItem(c.tag, vscode.CompletionItemKind.Snippet);
      item.insertText = c.snippet;
      if (range) item.range = range;
      item.detail = c.detail;
      item.documentation = c.documentation;
      return item;
    });
  }

  getComponentTagReplacementRange(position, linePrefix) {
    const tagMatch = linePrefix.match(/<d-[\w-]*$/);
    if (tagMatch) {
      const startCol = position.character - tagMatch[0].length;
      return new vscode.Range(position.line, startCol, position.line, position.character);
    }

    const noAngleMatch = linePrefix.match(/(?:^|[\s>])(d-[\w-]*)$/);
    if (noAngleMatch) {
      const startCol = position.character - noAngleMatch[1].length;
      return new vscode.Range(position.line, startCol, position.line, position.character);
    }

    return undefined;
  }

  provideComponentAttributeCompletions(linePrefix) {
    const match = linePrefix.match(/<(d-[\w-]+)\s+[^>]*$/);
    if (!match) return [];

    const component = COMPONENT_BY_TAG.get(match[1]);
    return component ? component.props : [];
  }

  provideClassCompletions(position, linePrefix) {
    const tokenMatch = linePrefix.match(/([a-zA-Z0-9_-]*)$/);
    const tokenLen = tokenMatch ? tokenMatch[1].length : 0;
    const range = new vscode.Range(position.line, position.character - tokenLen, position.line, position.character);

    const items = CACHED_CSS_TEMPLATES.map(tpl => {
      const item = new vscode.CompletionItem(tpl.name, vscode.CompletionItemKind.Value);
      item.detail = tpl.detail;
      item.documentation = tpl.documentation;
      item.range = range;
      return item;
    });

    return new vscode.CompletionList(items, false);
  }

  provideInterpolationCompletions(lineText, position, linePrefix) {
    const afterCursor = lineText.slice(position.character);
    const hasDoubleOpen = linePrefix.endsWith('{{');
    const item = new vscode.CompletionItem('{{ expression }}', vscode.CompletionItemKind.Snippet);

    if (hasDoubleOpen) {
      const hasAutoClose = afterCursor.startsWith('}}') || afterCursor.startsWith(' }}');
      item.insertText = new vscode.SnippetString(hasAutoClose ? ' ${1:expression} ' : ' ${1:expression} }}');
    } else {
      item.insertText = new vscode.SnippetString(afterCursor.startsWith('}') ? '{ ${1:expression} }' : '{ ${1:expression} }}');
    }

    item.detail = 'escaped html interpolation';
    item.documentation = new vscode.MarkdownString('outputs an expression safely encoded as html\n\n```d\n{{ user.name }}\n```');
    return [item];
  }
}

module.exports = { DframeworkCompletionProvider };
