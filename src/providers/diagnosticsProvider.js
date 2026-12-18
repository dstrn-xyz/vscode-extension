/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

const vscode = require('vscode');
const fs = require('fs');
const path = require('path');
const { TemplateValidator } = require('../workspace/templateValidator');
const { isInWorkspaceDir, isNativeProjectPath } = require('../workspace/detector');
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
  extractAssignmentDetails,
  extractSliceAcrossLines,
  findMatchingDelimiter,
  findMatchingDelimiterAcrossLines,
  isSafeHtmlAssignment,
  splitTopLevelArgs
} = require('../utils/codeScanner');

const QUERY_SELECTOR_RE = new RegExp(`\\b(?:${MEMBER_CHAIN}\\.)?(querySelector|querySelectorAll)\\s*\\(`, 'g');
const RES_MUTATION_RE = /\bres\.(json|send|status|redirect)\s*\(/g;
const RESPONSE_HELPER_RE = /\b(json|render|redirect|back|abort|status)\s*\(/g;
const ILLEGAL_IMPORT_RE = /import\s*\{([^}]+)\}\s*from\s*['"]dframework['"];?/;
const MIDDLEWARE_PATTERNS = [
  /\.middleware\s*\(([^)]+)\)/g,
  /\bmiddleware\s*:\s*(\[[^\]]+\]|['"`][^'"`]+['"`])/g
];
const NATIVE_ALERT_RE = /\b(?:(?:window|globalThis)\.)?(alert|confirm)\s*\(/g;
const SQL_TARGET = '(?:DB\\.(?:query|first|execute|raw|statement|unprepared)|[A-Z][a-zA-Z0-9_$]*\\.(?:whereRaw|orWhereRaw|havingRaw|orHavingRaw|orderByRaw|groupByRaw|selectRaw|query|first|execute)|\\.(?:whereRaw|orWhereRaw|havingRaw|orHavingRaw|orderByRaw|groupByRaw|selectRaw))';
const SQL_SINGLE_LINE_RE = new RegExp(`${SQL_TARGET}\\s*\\(\\s*\`[^\`]*\\$\\{[^}]+\\}[^\`]*\``, 'g');
const SQL_OPEN_TEMPLATE_RE = new RegExp(`${SQL_TARGET}\\s*\\(\\s*\``, 'g');
const LOCALE_COOKIE_RE = /\bcookie\s*\(\s*['"]locale['"]/g;
const ROUTE_CALL_RE = /\broute(?:Is)?\s*\(\s*['"]([^'"]+)['"]/g;
const RENDER_CALL_RE = /\brender\s*\(\s*['"]([^'"]+)['"]/g;
const DOC_WRITE_STRICT_RE = /\b(?:(?:(?:window|globalThis)\.)?document\.)(write|writeln)\s*\(/g;
const DOC_WRITE_LOOSE_RE = /\b(?:(?:(?:window|globalThis)\.)?document\.)?(write|writeln)\s*\(/g;

const CLASSLIST_RULES = {
  add: { code: 'dframework-use-add-class', message: 'use addClass(classNames, element) instead of el.classList.add()' },
  remove: { code: 'dframework-use-remove-class', message: 'use removeClass(classNames, element) instead of el.classList.remove()' },
  toggle: { code: 'dframework-use-toggle-class', message: 'use toggleClass(classNames, element) instead of el.classList.toggle()' },
  contains: { code: 'dframework-use-has-class', message: 'use hasClass(classNames, element) instead of el.classList.contains()' }
};

class DframeworkDiagnosticsProvider {
  constructor(indexer) {
    this.indexer = indexer;
    this.collection = vscode.languages.createDiagnosticCollection('dframework');
    this.templateValidator = new TemplateValidator(indexer);
    this.debounceTimers = new Map();
  }

  dispose() {
    for (const timer of this.debounceTimers.values()) {
      clearTimeout(timer);
    }
    this.debounceTimers.clear();
    this.collection.clear();
    this.collection.dispose();
  }

  scanWorkspace(workspaceRoot) {
    if (!workspaceRoot || !fs.existsSync(workspaceRoot)) return;

    const directories = ['controllers', 'routes', 'middlewares', 'views', 'public'];
    for (const dirName of directories) {
      const dirPath = path.join(workspaceRoot, dirName);
      if (fs.existsSync(dirPath)) {
        this.scanDirectoryRecursive(dirPath);
      }
    }
  }

  scanDirectoryRecursive(dirPath) {
    if (isNativeProjectPath(dirPath, this.indexer ? this.indexer.workspaceRoot : null)) return;
    const entries = fs.readdirSync(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        this.scanDirectoryRecursive(fullPath);
        continue;
      }

      if (entry.name.endsWith('.js') || entry.name.endsWith('.d')) {
        this.diagnoseFileFromDisk(fullPath);
      }
    }
  }

  diagnoseFileFromDisk(filePath) {
    if (isNativeProjectPath(filePath, this.indexer ? this.indexer.workspaceRoot : null)) {
      this.collection.delete(vscode.Uri.file(filePath));
      return;
    }
    let content;
    try {
      content = fs.readFileSync(filePath, 'utf8');
    } catch (err) {
      if (err && err.code === 'ENOENT') {
        this.collection.delete(vscode.Uri.file(filePath));
      }
      return;
    }

    const uri = vscode.Uri.file(filePath);
    const diagnostics = this.collectDiagnosticsForText(content, filePath, filePath.endsWith('.d') ? 'dstrn' : 'javascript');
    this.collection.set(uri, diagnostics);
  }

  updateDiagnostics(document) {
    if (!document) return;

    const config = vscode.workspace.getConfiguration('dframework');
    if (!config.get('diagnostics.enabled', true)) {
      this.collection.delete(document.uri);
      return;
    }

    const fsPath = document.uri ? document.uri.fsPath : '';
    if (isNativeProjectPath(fsPath, this.indexer ? this.indexer.workspaceRoot : null)) {
      this.collection.delete(document.uri);
      return;
    }
    const diagnostics = this.collectDiagnosticsForText(document.getText(), fsPath, document.languageId);
    this.collection.set(document.uri, diagnostics);
  }

  collectDiagnosticsForText(text, fsPath, languageId) {
    const diagnostics = [];
    if (languageId === 'javascript') {
      this.checkJavaScriptDiagnostics({ fsPath }, text.split('\n'), diagnostics);
    } else if (languageId === 'dstrn') {
      diagnostics.push(...this.templateValidator.validate(text));
      this.checkInlineScriptDiagnostics(text, diagnostics);
    }
    return diagnostics;
  }

  updateDiagnosticsDebounced(document, delay = 250, callback) {
    if (!document) return;
    const uriKey = document.uri.toString();
    if (this.debounceTimers.has(uriKey)) {
      clearTimeout(this.debounceTimers.get(uriKey));
    }

    const timer = setTimeout(() => {
      this.debounceTimers.delete(uriKey);
      this.updateDiagnostics(document);
      if (callback) callback();
    }, delay);

    this.debounceTimers.set(uriKey, timer);
  }

  checkJavaScriptDiagnostics(fileInfo, lines, diagnostics) {
    const fsPath = fileInfo.fsPath || '';
    const root = this.indexer ? this.indexer.workspaceRoot : null;
    const isController = isInWorkspaceDir(fsPath, root, 'controllers');
    const isFrontend = isInWorkspaceDir(fsPath, root, 'public');

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      if (isController) {
        this.checkResMutation(line, i, diagnostics);
        this.checkMissingReturn(line, i, diagnostics);
      }

      if (!isFrontend) {
        this.checkIllegalImports(line, i, diagnostics);
        this.checkMiddlewareAliases(line, i, diagnostics);
        this.checkSqlInterpolation(line, i, diagnostics, lines);
        this.checkLocaleCookie(line, i, diagnostics);
        this.checkUnknownRoute(line, i, diagnostics);
        this.checkMissingViewInJs(line, i, diagnostics);
      }

      this.checkDomAntiPatterns(line, i, diagnostics);
      this.checkClassListAntiPatterns(line, i, diagnostics);
      this.checkEventListenerAntiPatterns(line, i, diagnostics);
      this.checkNativeAlert(line, i, diagnostics);
      this.checkHtmlInjection(line, i, diagnostics, isFrontend, lines);
      this.checkInternalPropertyAccess(line, i, diagnostics);
    }
  }

  extractInlineScriptLines(lines) {
    const scriptLines = new Array(lines.length).fill('');
    let inScript = false;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const openIdx = line.search(/<script\b[^>]*>/i);
      const closeIdx = line.search(/<\/script>/i);

      if (openIdx !== -1 && closeIdx !== -1 && closeIdx > openIdx) {
        const tagEnd = line.indexOf('>', openIdx) + 1;
        const innerSlice = line.slice(tagEnd, closeIdx);
        if (innerSlice.trim()) scriptLines[i] = ' '.repeat(tagEnd) + innerSlice;
        continue;
      }

      if (openIdx !== -1) {
        const tagEnd = line.indexOf('>', openIdx) + 1;
        const afterTag = line.slice(tagEnd);
        if (afterTag.trim()) scriptLines[i] = ' '.repeat(tagEnd) + afterTag;
        inScript = true;
        continue;
      }

      if (closeIdx !== -1) {
        if (inScript) {
          const beforeClose = line.slice(0, closeIdx);
          if (beforeClose.trim()) scriptLines[i] = beforeClose;
        }
        inScript = false;
        continue;
      }

      if (inScript) scriptLines[i] = line;
    }

    return scriptLines;
  }

  checkInlineScriptDiagnostics(content, diagnostics) {
    const scriptLines = this.extractInlineScriptLines(content.split('\n'));
    for (let i = 0; i < scriptLines.length; i++) {
      if (scriptLines[i]) {
        this.runClientScriptChecks(scriptLines[i], i, diagnostics, scriptLines);
      }
    }
  }

  runClientScriptChecks(line, lineIndex, diagnostics, lines = null) {
    this.checkDomAntiPatterns(line, lineIndex, diagnostics);
    this.checkClassListAntiPatterns(line, lineIndex, diagnostics);
    this.checkEventListenerAntiPatterns(line, lineIndex, diagnostics);
    this.checkNativeAlert(line, lineIndex, diagnostics);
    this.checkHtmlInjection(line, lineIndex, diagnostics, true, lines);
    this.checkInternalPropertyAccess(line, lineIndex, diagnostics);
  }

  pushDiagnostic(diagnostics, range, message, severity, code) {
    const diag = new vscode.Diagnostic(range, message, severity);
    if (code) diag.code = code;
    diagnostics.push(diag);
  }

  checkDomAntiPatterns(line, lineIndex, diagnostics) {
    QUERY_SELECTOR_RE.lastIndex = 0;
    let match;
    while ((match = QUERY_SELECTOR_RE.exec(line)) !== null) {
      if (match.index > 0 && line[match.index - 1] === '.') continue;
      const method = match[2];
      const isAll = method === 'querySelectorAll';
      const range = new vscode.Range(lineIndex, match.index, lineIndex, match.index + match[0].length);
      this.pushDiagnostic(
        diagnostics,
        range,
        isAll ? 'use selectAll() instead of querySelectorAll()' : 'use select() instead of querySelector()',
        vscode.DiagnosticSeverity.Warning,
        isAll ? 'dframework-use-select-all' : 'dframework-use-select'
      );
    }

    GET_ELEMENT_RE.lastIndex = 0;
    while ((match = GET_ELEMENT_RE.exec(line)) !== null) {
      if (match.index > 0 && line[match.index - 1] === '.') continue;
      const method = match[2];
      const isClass = method === 'getElementsByClassName';
      const range = new vscode.Range(lineIndex, match.index, lineIndex, match.index + match[0].length);
      this.pushDiagnostic(
        diagnostics,
        range,
        `use ${isClass ? 'selectAll()' : 'select()'} instead of ${method}()`,
        vscode.DiagnosticSeverity.Warning,
        'dframework-get-element-by-id'
      );
    }
  }

  checkClassListAntiPatterns(line, lineIndex, diagnostics) {
    CLASSLIST_RE.lastIndex = 0;
    let match;

    while ((match = CLASSLIST_RE.exec(line)) !== null) {
      if (match.index > 0 && line[match.index - 1] === '.') continue;
      const rule = CLASSLIST_RULES[match[2]];
      if (!rule) continue;

      const range = new vscode.Range(lineIndex, match.index, lineIndex, match.index + match[0].length);
      this.pushDiagnostic(diagnostics, range, rule.message, vscode.DiagnosticSeverity.Warning, rule.code);
    }
  }

  checkEventListenerAntiPatterns(line, lineIndex, diagnostics) {
    EVENT_LISTENER_RE.lastIndex = 0;
    let match;

    while ((match = EVENT_LISTENER_RE.exec(line)) !== null) {
      if (match.index > 0 && line[match.index - 1] === '.') continue;
      const isAdd = match[2] === 'add';
      const range = new vscode.Range(lineIndex, match.index, lineIndex, match.index + match[0].length);
      this.pushDiagnostic(
        diagnostics,
        range,
        isAdd
          ? 'use listen(target, event, callback) instead of el.addEventListener()'
          : 'use unlisten(target, event, callback) instead of el.removeEventListener()',
        vscode.DiagnosticSeverity.Warning,
        isAdd ? 'dframework-use-listen' : 'dframework-use-unlisten'
      );
    }
  }

  checkResMutation(line, lineIndex, diagnostics) {
    RES_MUTATION_RE.lastIndex = 0;
    let match;

    while ((match = RES_MUTATION_RE.exec(line)) !== null) {
      const range = new vscode.Range(lineIndex, match.index, lineIndex, match.index + match[0].length);
      this.pushDiagnostic(
        diagnostics,
        range,
        'dframework controllers must return response helpers (return json(), return render(), return redirect())',
        vscode.DiagnosticSeverity.Error,
        'dframework-res-mutation'
      );
    }
  }

  checkMissingReturn(line, lineIndex, diagnostics) {
    RESPONSE_HELPER_RE.lastIndex = 0;
    let match;

    while ((match = RESPONSE_HELPER_RE.exec(line)) !== null) {
      const prefix = line.substring(0, match.index);
      if (this.hasValidHelperPrefix(prefix)) continue;

      const openParenIndex = match.index + match[0].lastIndexOf('(');
      const closeParenIndex = findMatchingDelimiter(line, openParenIndex, '(', ')');
      if (closeParenIndex !== -1 && line.slice(closeParenIndex + 1).trim().startsWith('{')) {
        continue;
      }

      const range = new vscode.Range(lineIndex, match.index, lineIndex, match.index + match[0].length);
      this.pushDiagnostic(
        diagnostics,
        range,
        'omitting return before response helper causes request timeouts',
        vscode.DiagnosticSeverity.Warning,
        'dframework-missing-return'
      );
    }
  }

  hasValidHelperPrefix(prefix) {
    if (/\.\s*$/.test(prefix)) return true;
    if (/\breturn\s+$/.test(prefix)) return true;
    if (/=>\s*$/.test(prefix)) return true;
    if (/\b(async|static|function|get|set)\s+$/.test(prefix) || /\*\s*$/.test(prefix)) return true;
    if (/(?<![=!<>])[+\-*/%&|^]?=\s*$/.test(prefix) || /(\|\||&&|\?\?)=\s*$/.test(prefix)) return true;
    return /[(\[,?:&|]\s*$/.test(prefix) || /\b(await|yield)\s+$/.test(prefix);
  }

  checkIllegalImports(line, lineIndex, diagnostics) {
    const match = line.match(ILLEGAL_IMPORT_RE);
    if (!match) return;

    const imported = match[1].split(',').map(s => s.trim());
    const invalid = imported.filter(name => GLOBAL_SYMBOL_SET.has(name));
    if (invalid.length === 0) return;

    const startCol = line.indexOf(match[0]);
    const range = new vscode.Range(lineIndex, startCol, lineIndex, startCol + match[0].length);
    this.pushDiagnostic(
      diagnostics,
      range,
      `global facades and response helpers (${invalid.join(', ')}) are available on globalThis and must not be imported`,
      vscode.DiagnosticSeverity.Warning,
      'dframework-unnecessary-facade-import'
    );
  }

  checkMiddlewareAliases(line, lineIndex, diagnostics) {
    for (const pattern of MIDDLEWARE_PATTERNS) {
      pattern.lastIndex = 0;
      let match;
      while ((match = pattern.exec(line)) !== null) {
        const content = match[1];
        const offset = match.index + match[0].indexOf(content);
        this.validateMiddlewareContent(content, offset, lineIndex, diagnostics);
      }
    }
  }

  validateMiddlewareContent(content, contentOffset, lineIndex, diagnostics) {
    const strRegex = /['"`]([^'"`]+)['"`]/g;
    let strMatch;

    while ((strMatch = strRegex.exec(content)) !== null) {
      const mwString = strMatch[1];
      if (mwString.includes('@')) continue;

      const startCol = contentOffset + strMatch.index;
      const range = new vscode.Range(lineIndex, startCol, lineIndex, startCol + strMatch[0].length);
      this.pushDiagnostic(
        diagnostics,
        range,
        `middleware '${mwString}' must use ClassName@method format (e.g. 'AuthMiddleware@requireAuth')`,
        vscode.DiagnosticSeverity.Warning,
        'dframework-invalid-middleware'
      );
    }
  }

  checkNativeAlert(line, lineIndex, diagnostics) {
    NATIVE_ALERT_RE.lastIndex = 0;
    let match;

    while ((match = NATIVE_ALERT_RE.exec(line)) !== null) {
      const range = new vscode.Range(lineIndex, match.index, lineIndex, match.index + match[0].length);
      this.pushDiagnostic(
        diagnostics,
        range,
        'never use native window alert or confirm; use notify or modal instead',
        vscode.DiagnosticSeverity.Warning,
        'dframework-prohibited-alert'
      );
    }
  }

  _resolveMultilineSpan(lines, startIndex, startCol) {
    let combined = lines[startIndex].slice(startCol);
    for (let k = startIndex + 1; k < lines.length; k++) {
      const nextLine = lines[k];
      const closeIdx = nextLine.indexOf('`');
      if (closeIdx !== -1) {
        combined += '\n' + nextLine.slice(0, closeIdx + 1);
        return { combined, endLine: k, endCol: closeIdx + 1 };
      }
      combined += '\n' + nextLine;
    }
    return { combined, endLine: startIndex, endCol: lines[startIndex].length };
  }

  checkSqlInterpolation(line, lineIndex, diagnostics, lines = null) {
    SQL_SINGLE_LINE_RE.lastIndex = 0;
    let match;
    while ((match = SQL_SINGLE_LINE_RE.exec(line)) !== null) {
      const range = new vscode.Range(lineIndex, match.index, lineIndex, match.index + match[0].length);
      this.pushDiagnostic(
        diagnostics,
        range,
        'sql injection risk; always use parameterized queries with ? placeholders and bindings',
        vscode.DiagnosticSeverity.Warning,
        'dframework-sql-injection'
      );
    }

    if (!lines || !Array.isArray(lines)) return;

    SQL_OPEN_TEMPLATE_RE.lastIndex = 0;
    let openMatch;
    while ((openMatch = SQL_OPEN_TEMPLATE_RE.exec(line)) !== null) {
      const startCol = openMatch.index;
      const backtickIdx = startCol + openMatch[0].length - 1;
      if (line.slice(backtickIdx + 1).includes('`')) continue;

      const span = this._resolveMultilineSpan(lines, lineIndex, startCol);
      if (!/\$\{[^}]+\}/.test(span.combined)) continue;

      const range = new vscode.Range(lineIndex, startCol, span.endLine, span.endCol);
      this.pushDiagnostic(
        diagnostics,
        range,
        'sql injection risk; always use parameterized queries with ? placeholders and bindings',
        vscode.DiagnosticSeverity.Warning,
        'dframework-sql-injection'
      );
    }
  }

  checkLocaleCookie(line, lineIndex, diagnostics) {
    LOCALE_COOKIE_RE.lastIndex = 0;
    let match;
    while ((match = LOCALE_COOKIE_RE.exec(line)) !== null) {
      const range = new vscode.Range(lineIndex, match.index, lineIndex, match.index + match[0].length);
      this.pushDiagnostic(
        diagnostics,
        range,
        'use Locale.set() instead of setting locale cookies directly',
        vscode.DiagnosticSeverity.Warning,
        'dframework-manual-locale-cookie'
      );
    }
  }

  checkUnknownRoute(line, lineIndex, diagnostics) {
    if (!this.indexer || this.indexer.routes.length === 0) return;

    ROUTE_CALL_RE.lastIndex = 0;
    let match;
    while ((match = ROUTE_CALL_RE.exec(line)) !== null) {
      const routeName = match[1];
      if (routeName.includes('*')) continue;
      if (this.indexer.routes.some(r => r.name === routeName)) continue;

      const quoteIdx = match[0].indexOf(routeName);
      const startCol = match.index + quoteIdx;
      const range = new vscode.Range(lineIndex, startCol, lineIndex, startCol + routeName.length);
      this.pushDiagnostic(
        diagnostics,
        range,
        `route '${routeName}' is not registered in routes`,
        vscode.DiagnosticSeverity.Warning,
        'dframework-unknown-route'
      );
    }
  }

  checkMissingViewInJs(line, lineIndex, diagnostics) {
    if (!this.indexer || this.indexer.views.size === 0) return;

    RENDER_CALL_RE.lastIndex = 0;
    let match;
    while ((match = RENDER_CALL_RE.exec(line)) !== null) {
      const viewName = match[1];
      if (this.indexer.views.has(viewName)) continue;

      const quoteIdx = match[0].indexOf(viewName);
      const startCol = match.index + quoteIdx;
      const range = new vscode.Range(lineIndex, startCol, lineIndex, startCol + viewName.length);
      this.pushDiagnostic(
        diagnostics,
        range,
        `view template '${viewName}.d' does not exist in views directory`,
        vscode.DiagnosticSeverity.Warning,
        'dframework-missing-view'
      );
    }
  }

  checkHtmlInjection(line, lineIndex, diagnostics, allowBareDocumentWrite = true, lines = null) {
    this.checkHtmlPropertyAssignment(line, lineIndex, diagnostics, INNER_HTML_RE, 'potential html injection; use textContent or escapeHtml() when injecting dynamic markup', 'dframework-unsafe-inner-html', lines);
    this.checkHtmlPropertyAssignment(line, lineIndex, diagnostics, OUTER_HTML_RE, 'potential html injection; avoid unsanitized dynamic outerHTML assignment', 'dframework-unsafe-outer-html', lines);
    this.checkInsertAdjacentHtml(line, lineIndex, diagnostics, lines);
    this.checkDocumentWrite(line, lineIndex, diagnostics, allowBareDocumentWrite, lines);
  }

  checkHtmlPropertyAssignment(line, lineIndex, diagnostics, regex, message, code, lines = null) {
    regex.lastIndex = 0;
    let match;

    while ((match = regex.exec(line)) !== null) {
      const details = extractAssignmentDetails(lines || line, lines ? lineIndex : 0, match.index, match[0].length, match[1], match[2]);
      if (!details || isSafeHtmlAssignment(details.rhs)) continue;

      const endLine = lines ? details.endLine : lineIndex;
      const range = new vscode.Range(lineIndex, details.startCol, endLine, details.endCol);
      this.pushDiagnostic(diagnostics, range, message, vscode.DiagnosticSeverity.Warning, code);
    }
  }

  checkInsertAdjacentHtml(line, lineIndex, diagnostics, lines = null) {
    const scanLines = lines || [line];
    const scanLineIdx = lines ? lineIndex : 0;
    INSERT_ADJACENT_RE.lastIndex = 0;
    let match;

    while ((match = INSERT_ADJACENT_RE.exec(line)) !== null) {
      const openParen = line.indexOf('(', match.index);
      const closing = findMatchingDelimiterAcrossLines(scanLines, scanLineIdx, openParen, '(', ')');
      if (!closing) continue;

      const rawArgs = extractSliceAcrossLines(scanLines, scanLineIdx, openParen + 1, closing.line, closing.col).trim();
      const args = splitTopLevelArgs(rawArgs);
      if (args.length < 2 || isSafeHtmlAssignment(args[1])) continue;

      const endLine = lines ? closing.line : lineIndex;
      const range = new vscode.Range(lineIndex, match.index, endLine, closing.col + 1);
      this.pushDiagnostic(
        diagnostics,
        range,
        'potential html injection; sanitize dynamic content passed to insertAdjacentHTML',
        vscode.DiagnosticSeverity.Warning,
        'dframework-unsafe-insert-adjacent-html'
      );
    }
  }

  checkDocumentWrite(line, lineIndex, diagnostics, allowBareWrite = true, lines = null) {
    const regex = allowBareWrite ? DOC_WRITE_LOOSE_RE : DOC_WRITE_STRICT_RE;
    const scanLines = lines || [line];
    const scanLineIdx = lines ? lineIndex : 0;
    regex.lastIndex = 0;
    let match;

    while ((match = regex.exec(line)) !== null) {
      const prefix = line.substring(0, match.index);
      if (/\.\s*$/.test(prefix)) continue;

      const openParen = line.indexOf('(', match.index);
      const closing = findMatchingDelimiterAcrossLines(scanLines, scanLineIdx, openParen, '(', ')');
      const endLine = closing && lines ? closing.line : lineIndex;
      const endCol = closing ? closing.col + 1 : match.index + match[0].length;
      const range = new vscode.Range(lineIndex, match.index, endLine, endCol);

      this.pushDiagnostic(
        diagnostics,
        range,
        'never use document.write; use modern DOM methods instead',
        vscode.DiagnosticSeverity.Warning,
        'dframework-prohibited-document-write'
      );
    }
  }

  checkInternalPropertyAccess(line, lineIndex, diagnostics) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('//') || trimmed.startsWith('*')) return;
    const regex = /\b(?:Request|Response|Model|Scheduler|TestClient|SocketRouter|MemoryQueueDriver|DatabaseQueueDriver|CssOptimizer|ViewCompiler|RouteAnalyzer|Logger|Session)\.internal\b|\.(?:appBridge|reqBridge|resBridge|routeBridge|routerBridge|queueDriverBridge|viewCompilerBridge|testClientBridge|getInternalState|registerStateAccessor|getRequestCold|ensureRequestCold|getRequestState|registerRequestCold|registerRequestColdEnsurer|updateAppState|getAppState|getModelClassState|registerModelClassOps|getModelQueryState|getTableQueryState|setTableQueryState|registerAppState|registerRouterState|getRouterState|setRouterFallbackRouter|getRouteCompiled|setRouteCompiled|registerRouteClassOps|registerRequestOps|registerResponseOps|registerRouterOps|SYM_CTX_ABORTED|SYM_CTX_OVERSIZE|SYM_CTX_BODY_STREAM)\b|from\s+['"][^'"]*(?:core\/(?:http\/(?:RequestState|ResponseState|RouterState)|support\/(?:AppState|RuntimeRegistry|LoggerAccess|TrackingMode|ModelKey|Escape|Redact)|database\/ModelState|session\/SessionState|queue\/SchedulerState|socket\/SocketRouterState))['"]|\b(?:socketRouter|Storage)\.(?:events|wss|clients|disks)\b|__dframework_app|__dSPA_SCOPES|__dspa_scope|__dbar_[a-zA-Z0-9_]+/g;
    let match;
    while ((match = regex.exec(line)) !== null) {
      const range = new vscode.Range(lineIndex, match.index + 1, lineIndex, match.index + match[0].length);
      this.pushDiagnostic(
        diagnostics,
        range,
        'do not access private framework internal fields or globals; use public apis instead',
        vscode.DiagnosticSeverity.Warning,
        'dframework-internal-property-access'
      );
    }
  }
}

module.exports = { DframeworkDiagnosticsProvider };
