/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

const vscode = require('vscode');
const { findMatchingDelimiterAcrossLines } = require('../utils/codeScanner');

const DIRECTIVE_PAREN_RE = /(@(?:extends|section|yield|include|if|elseif|for|foreach|forelse|pagination|json|ruby|t))\s*\(/g;
const MANUAL_ASSETS_RE = /<(?:link\s+[^>]*href=['"]\/css\/dstrn\.css['"][^>]*(?:\/>|>.*?<\/link>|>)|script\s+[^>]*src=['"]\/js\/dstrn\.js['"][^>]*(?:\/>|>.*?<\/script>|>))/gi;
const INCLUDE_DATA_RE = /@include\s*\(\s*['"][^'"]+['"]\s*,\s*\{/g;
const VIEW_REF_RE = /@(?:include|extends)\s*\(\s*['"]([^'"]+)['"]/g;

const OPEN_BLOCK_PATTERNS = [
  { regex: /@if\b\s*\(/g, type: 'if', name: '@if' },
  { regex: /@for\b\s*\(/g, type: 'for', name: '@for' },
  { regex: /@foreach\b\s*\(/g, type: 'foreach', name: '@foreach' },
  { regex: /@forelse\b\s*\(/g, type: 'forelse', name: '@forelse' },
  { regex: /@section\b\s*\(/g, type: 'section', name: '@section' },
  { regex: /@js\b(?!\s*\()/g, type: 'js', name: '@js' }
];

const CLOSE_BLOCK_PATTERNS = [
  { regex: /@endif\b/g, type: 'if', name: '@endif' },
  { regex: /@endfor\b/g, type: 'for', name: '@endfor' },
  { regex: /@endforeach\b/g, type: 'foreach', name: '@endforeach' },
  { regex: /@endforelse\b/g, type: 'forelse', name: '@endforelse' },
  { regex: /@endsection\b/g, type: 'section', name: '@endsection' },
  { regex: /@endpagination\b/g, type: 'pagination', name: '@endpagination' },
  { regex: /@endjs\b/g, type: 'js', name: '@endjs' }
];

const BRANCH_BLOCK_PATTERNS = [
  { regex: /@elseif\b\s*\(/g, allowedParent: 'if', name: '@elseif' },
  { regex: /@else\b/g, allowedParent: ['if', 'forelse'], name: '@else' },
  { regex: /@empty\b/g, allowedParent: 'forelse', name: '@empty' }
];

class TemplateValidator {
  constructor(indexer) {
    this.indexer = indexer;
  }

  validate(documentOrText) {
    const text = typeof documentOrText === 'string' ? documentOrText : documentOrText.getText();
    const lines = text.split('\n');
    const diagnostics = [];
    const paginationBlocks = this.scanPaginationBlocks(lines);
    const stack = [];
    let extendsCount = 0;
    let insideJsBlock = false;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      if (insideJsBlock) {
        insideJsBlock = !/@endjs\b/.test(line);
        if (!insideJsBlock && stack.length > 0 && stack[stack.length - 1].type === 'js') stack.pop();
        continue;
      }

      this.checkDirectiveSyntax(lines, i, diagnostics);
      if (this.checkBlockNesting(line, i, stack, diagnostics, paginationBlocks)) {
        insideJsBlock = true;
      }

      this.checkInterpolations(lines, i, diagnostics);
      this.checkManualAssets(line, i, diagnostics);
      this.checkIncludeData(line, i, diagnostics);
      this.checkMissingView(line, i, diagnostics);
      extendsCount = this.checkExtendsLimit(line, i, extendsCount, diagnostics);
    }

    this.reportUnclosedBlocks(stack, diagnostics);
    return diagnostics;
  }

  checkExtendsLimit(line, lineIndex, extendsCount, diagnostics) {
    if (!/@extends\s*\(/.test(line)) return extendsCount;
    const nextCount = extendsCount + 1;
    if (nextCount > 1) {
      const col = line.indexOf('@extends');
      const range = new vscode.Range(lineIndex, col, lineIndex, col + 8);
      diagnostics.push(new vscode.Diagnostic(
        range,
        'a view template can only extend a single parent layout',
        vscode.DiagnosticSeverity.Error
      ));
    }
    return nextCount;
  }

  reportUnclosedBlocks(stack, diagnostics) {
    while (stack.length > 0) {
      const unclosed = stack.pop();
      const range = new vscode.Range(unclosed.line, unclosed.col, unclosed.line, unclosed.col + unclosed.directive.length);
      diagnostics.push(new vscode.Diagnostic(
        range,
        `unclosed ${unclosed.directive} block (missing @end${unclosed.type})`,
        vscode.DiagnosticSeverity.Error
      ));
    }
  }

  scanPaginationBlocks(lines) {
    const blocks = new Set();
    const stack = [];
    const openRe = /@pagination\b\s*\(/g;
    const closeRe = /@endpagination\b/g;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      openRe.lastIndex = 0;
      closeRe.lastIndex = 0;

      let match;
      while ((match = openRe.exec(line)) !== null) {
        stack.push({ line: i, col: match.index });
      }
      while ((match = closeRe.exec(line)) !== null) {
        if (stack.length > 0) {
          const top = stack.pop();
          blocks.add(`${top.line}:${top.col}`);
        }
      }
    }

    return blocks;
  }

  checkDirectiveSyntax(lines, lineIndex, diagnostics) {
    const line = lines[lineIndex];
    DIRECTIVE_PAREN_RE.lastIndex = 0;
    let match;

    while ((match = DIRECTIVE_PAREN_RE.exec(line)) !== null) {
      const startIdx = match.index;
      const directive = match[1];
      const openParenIdx = line.indexOf('(', startIdx);
      const closing = findMatchingDelimiterAcrossLines(lines, lineIndex, openParenIdx, '(', ')');

      if (!closing) {
        const range = new vscode.Range(lineIndex, startIdx, lineIndex, line.length);
        diagnostics.push(new vscode.Diagnostic(
          range,
          `unclosed parenthesis in ${directive} directive`,
          vscode.DiagnosticSeverity.Error
        ));
        continue;
      }

      if (closing.line === lineIndex) {
        DIRECTIVE_PAREN_RE.lastIndex = closing.col + 1;
      }
    }
  }

  collectLineTokens(line, lineIndex, paginationBlocks) {
    const tokens = [];

    for (const item of OPEN_BLOCK_PATTERNS) {
      item.regex.lastIndex = 0;
      let m;
      while ((m = item.regex.exec(line)) !== null) {
        tokens.push({ kind: 'open', type: item.type, name: item.name, col: m.index, length: m[0].length });
      }
    }

    const pagRe = /@pagination\b\s*\(/g;
    let pm;
    while ((pm = pagRe.exec(line)) !== null) {
      if (paginationBlocks && paginationBlocks.has(`${lineIndex}:${pm.index}`)) {
        tokens.push({ kind: 'open', type: 'pagination', name: '@pagination', col: pm.index, length: pm[0].length });
      }
    }

    for (const item of CLOSE_BLOCK_PATTERNS) {
      item.regex.lastIndex = 0;
      let m;
      while ((m = item.regex.exec(line)) !== null) {
        tokens.push({ kind: 'close', type: item.type, name: item.name, col: m.index, length: m[0].length });
      }
    }

    for (const item of BRANCH_BLOCK_PATTERNS) {
      item.regex.lastIndex = 0;
      let m;
      while ((m = item.regex.exec(line)) !== null) {
        tokens.push({ kind: 'branch', allowedParent: item.allowedParent, name: item.name, col: m.index, length: m[0].length });
      }
    }

    tokens.sort((a, b) => a.col - b.col);
    return tokens;
  }

  checkBlockNesting(line, lineIndex, stack, diagnostics, paginationBlocks) {
    const tokens = this.collectLineTokens(line, lineIndex, paginationBlocks);
    let openedJs = false;

    for (const token of tokens) {
      if (token.kind === 'open') {
        if (token.type === 'js') openedJs = true;
        stack.push({ type: token.type, directive: token.name, line: lineIndex, col: token.col });
        continue;
      }

      if (token.kind === 'close') {
        this.applyCloseToken(token, lineIndex, stack, diagnostics);
        continue;
      }

      this.applyBranchToken(token, lineIndex, stack, diagnostics);
    }

    return openedJs && stack.length > 0 && stack[stack.length - 1].type === 'js';
  }

  applyCloseToken(token, lineIndex, stack, diagnostics) {
    const range = new vscode.Range(lineIndex, token.col, lineIndex, token.col + token.length);
    if (stack.length === 0) {
      diagnostics.push(new vscode.Diagnostic(
        range,
        `unexpected ${token.name} without matching opening directive`,
        vscode.DiagnosticSeverity.Error
      ));
      return;
    }

    const top = stack[stack.length - 1];
    if (top.type === token.type) {
      stack.pop();
      return;
    }

    diagnostics.push(new vscode.Diagnostic(
      range,
      `mismatched closing directive ${token.name}; expected @end${top.type}`,
      vscode.DiagnosticSeverity.Error
    ));
  }

  applyBranchToken(token, lineIndex, stack, diagnostics) {
    const top = stack[stack.length - 1];
    const isAllowed = top && (
      Array.isArray(token.allowedParent)
        ? token.allowedParent.includes(top.type)
        : top.type === token.allowedParent
    );
    if (isAllowed) return;

    const range = new vscode.Range(lineIndex, token.col, lineIndex, token.col + token.length);
    diagnostics.push(new vscode.Diagnostic(
      range,
      `${token.name} placed outside matching block`,
      vscode.DiagnosticSeverity.Error
    ));
  }

  checkInterpolations(lines, lineIndex, diagnostics) {
    const line = lines[lineIndex];
    let searchPos = 0;

    while (true) {
      const openIdx = line.indexOf('{{', searchPos);
      if (openIdx === -1) break;

      const closeIdx = line.indexOf('}}', openIdx + 2);
      if (closeIdx !== -1) {
        searchPos = closeIdx + 2;
        continue;
      }

      if (!this.hasClosingInterpolationAhead(lines, lineIndex)) {
        const range = new vscode.Range(lineIndex, openIdx, lineIndex, line.length);
        diagnostics.push(new vscode.Diagnostic(
          range,
          'unclosed template interpolation expression missing }}',
          vscode.DiagnosticSeverity.Error
        ));
      }
      break;
    }
  }

  hasClosingInterpolationAhead(lines, lineIndex) {
    for (let k = lineIndex + 1; k < lines.length; k++) {
      const closePos = lines[k].indexOf('}}');
      const openPos = lines[k].indexOf('{{');
      if (closePos !== -1 && (openPos === -1 || closePos < openPos)) return true;
      if (openPos !== -1) return false;
    }
    return false;
  }

  checkManualAssets(line, lineIndex, diagnostics) {
    MANUAL_ASSETS_RE.lastIndex = 0;
    let match;

    while ((match = MANUAL_ASSETS_RE.exec(line)) !== null) {
      const startCol = match.index;
      const range = new vscode.Range(lineIndex, startCol, lineIndex, startCol + match[0].length);
      const diag = new vscode.Diagnostic(
        range,
        'runtime assets are injected automatically by the framework; manual inclusion crashes runtime javascript',
        vscode.DiagnosticSeverity.Error
      );
      diag.code = 'dframework-manual-asset-injection';
      diagnostics.push(diag);
    }
  }

  checkIncludeData(line, lineIndex, diagnostics) {
    INCLUDE_DATA_RE.lastIndex = 0;
    let match;

    while ((match = INCLUDE_DATA_RE.exec(line)) !== null) {
      const startCol = match.index;
      const range = new vscode.Range(lineIndex, startCol, lineIndex, startCol + match[0].length);
      const diag = new vscode.Diagnostic(
        range,
        '@include takes only template name; partials automatically inherit parent view scope',
        vscode.DiagnosticSeverity.Warning
      );
      diag.code = 'dframework-include-data-argument';
      diagnostics.push(diag);
    }
  }

  checkMissingView(line, lineIndex, diagnostics) {
    if (!this.indexer || this.indexer.views.size === 0) return;

    VIEW_REF_RE.lastIndex = 0;
    let match;
    while ((match = VIEW_REF_RE.exec(line)) !== null) {
      const viewName = match[1];
      if (this.indexer.views.has(viewName)) continue;

      const quoteIdx = match[0].indexOf(viewName);
      const startCol = match.index + quoteIdx;
      const range = new vscode.Range(lineIndex, startCol, lineIndex, startCol + viewName.length);

      const diag = new vscode.Diagnostic(
        range,
        `view template '${viewName}.d' does not exist in views directory`,
        vscode.DiagnosticSeverity.Warning
      );
      diag.code = 'dframework-missing-view';
      diagnostics.push(diag);
    }
  }
}

module.exports = { TemplateValidator };
