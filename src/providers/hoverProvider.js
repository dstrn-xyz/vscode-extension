/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

const vscode = require('vscode');
const { DIRECTIVES } = require('../data/directives');
const { COMPONENTS } = require('../data/components');
const { SIGNATURES } = require('../data/signatures');
const { DOCS_CATALOG } = require('../data/docsCatalog');
const { ROUTE_CALL_BEFORE_RE, VIEW_CALL_BEFORE_RE } = require('../data/constants');
const { matchWordCallContext } = require('../utils/codeScanner');

class DframeworkHoverProvider {
  constructor(indexer) {
    this.indexer = indexer;
  }

  getDocsBaseUrl() {
    const config = vscode.workspace.getConfiguration('dframework');
    return config.get('docs.onlineUrl', 'https://framework.dstrn.xyz');
  }

  provideHover(document, position) {
    const lineText = document.lineAt(position).text;

    return this.getRouteHover(document, position, lineText) ||
      this.getViewHover(document, position, lineText) ||
      this.getComponentHover(document, position) ||
      this.getDirectiveHover(document, position) ||
      this.getFacadeHover(document, position) ||
      null;
  }

  getRouteHover(document, position, lineText) {
    const matched = matchWordCallContext(document, position, lineText, /[\w.-]+/, ROUTE_CALL_BEFORE_RE);
    if (!matched) return null;

    const route = this.indexer.routes.find(r => r.name === matched.word);
    if (!route) return null;

    const baseUrl = this.getDocsBaseUrl();
    const md = new vscode.MarkdownString();
    md.appendMarkdown(`### dframework route \`${route.name}\`\n\n`);
    md.appendMarkdown(`- **method:** \`${route.method}\`\n`);
    md.appendMarkdown(`- **path:** \`${route.path}\`\n`);
    md.appendMarkdown(`- **action:** \`${route.action || 'closure'}\`\n`);
    if (route.middlewares && route.middlewares.length > 0) {
      md.appendMarkdown(`- **middlewares:** \`${route.middlewares.join(', ')}\`\n`);
    }
    md.appendMarkdown(`\n[online documentation](${baseUrl}/docs/fundamentals/routing)`);

    return new vscode.Hover(md, matched.wordRange);
  }

  getViewHover(document, position, lineText) {
    const matched = matchWordCallContext(document, position, lineText, /[\w./-]+/, VIEW_CALL_BEFORE_RE);
    if (!matched) return null;

    const viewFile = this.indexer.views.get(matched.word);
    const baseUrl = this.getDocsBaseUrl();
    const md = new vscode.MarkdownString();

    if (viewFile) {
      md.appendMarkdown(`### view template \`${matched.word}.d\`\n\n`);
      md.appendMarkdown(`resolved: \`${viewFile}\`\n\n`);
    } else {
      md.appendMarkdown(`### missing view template \`${matched.word}.d\`\n\n`);
      md.appendMarkdown(`template does not exist in views directory\n\n`);
    }

    md.appendMarkdown(`[online documentation](${baseUrl}/docs/fundamentals/views)`);
    return new vscode.Hover(md, matched.wordRange);
  }

  getComponentHover(document, position) {
    const wordRange = document.getWordRangeAtPosition(position, /d-[\w-]+/);
    if (!wordRange) return null;

    const word = document.getText(wordRange);
    const component = COMPONENTS.find(c => c.tag === word);
    if (!component) return null;

    const baseUrl = this.getDocsBaseUrl();
    const md = new vscode.MarkdownString();
    md.appendMarkdown(`### \`<${component.tag}>\` custom element\n\n`);
    md.appendMarkdown(`${component.description}\n\n`);

    if (component.props && component.props.length > 0) {
      md.appendMarkdown(`**attributes / props:**\n`);
      for (const p of component.props) {
        md.appendMarkdown(`- \`${p.name}\` (${p.type}): ${p.description}\n`);
      }
    }

    md.appendMarkdown(`\n[online documentation](${baseUrl}/docs/frontend/components)`);
    return new vscode.Hover(md, wordRange);
  }

  getDirectiveHover(document, position) {
    if (document.languageId !== 'dstrn') return null;

    const wordRange = document.getWordRangeAtPosition(position, /@[a-zA-Z]+/);
    if (!wordRange) return null;

    const word = document.getText(wordRange);
    const info = DIRECTIVES.find(d => d.label === word);
    if (!info) return null;

    const baseUrl = this.getDocsBaseUrl();
    const md = new vscode.MarkdownString();
    md.appendMarkdown(`**${info.label}** ${info.detail}\n\n`);
    if (info.documentation) {
      md.appendMarkdown(`${info.documentation}\n\n`);
    }
    md.appendMarkdown(`[online documentation](${baseUrl}/docs/fundamentals/views)`);
    return new vscode.Hover(md, wordRange);
  }

  getFacadeHover(document, position) {
    const wordRange = document.getWordRangeAtPosition(position, /[a-zA-Z0-9_$.]+/);
    if (!wordRange) return null;

    const word = document.getText(wordRange);
    const sig = SIGNATURES[word];
    const docEntry = DOCS_CATALOG.find(d => d.id === word.toLowerCase() || d.title.toLowerCase() === word.toLowerCase());
    if (!sig && !docEntry) return null;

    const md = new vscode.MarkdownString();
    if (sig) {
      md.appendMarkdown(`\`\`\`javascript\n${sig.label}\n\`\`\`\n\n`);
      md.appendMarkdown(`${sig.documentation}\n\n`);
    }
    if (docEntry) {
      md.appendMarkdown(`[read ${docEntry.title} documentation](${docEntry.url})\n\n`);
    }

    return new vscode.Hover(md, wordRange);
  }
}

module.exports = { DframeworkHoverProvider };
