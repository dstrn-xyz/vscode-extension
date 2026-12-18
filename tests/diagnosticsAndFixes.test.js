const assert = require('node:assert/strict');
const path = require('node:path');
const { describe, it } = require('node:test');
const Module = require('module');

const originalRequire = Module.prototype.require;
const vscodeMock = {
  Diagnostic: class Diagnostic {
    constructor(range, message, severity) {
      this.range = range;
      this.message = message;
      this.severity = severity;
      this.code = null;
    }
  },
  DiagnosticSeverity: {
    Error: 0,
    Warning: 1,
    Information: 2,
    Hint: 3
  },
  Range: class Range {
    constructor(startLine, startCol, endLine, endCol) {
      this.start = { line: startLine, character: startCol };
      this.end = { line: endLine, character: endCol };
    }
  },
  CodeAction: class CodeAction {
    constructor(title, kind) {
      this.title = title;
      this.kind = kind;
      this.edit = null;
      this.diagnostics = [];
      this.isPreferred = false;
    }
  },
  CodeActionKind: {
    QuickFix: 'quickfix'
  },
  WorkspaceEdit: class WorkspaceEdit {
    constructor() {
      this.edits = [];
    }
    replace(uri, range, text) {
      this.edits.push({ type: 'replace', uri, range, text });
    }
    delete(uri, range) {
      this.edits.push({ type: 'delete', uri, range });
    }
    insert(uri, pos, text) {
      this.edits.push({ type: 'insert', uri, pos, text });
    }
  },
  languages: {
    createDiagnosticCollection: () => ({
      map: new Map(),
      set(uri, diags) { this.map.set(uri.toString(), diags); },
      get(uri) { return this.map.get(uri.toString()) || []; },
      delete(uri) { this.map.delete(uri.toString()); },
      clear() { this.map.clear(); },
      dispose() { this.clear(); }
    })
  },
  workspace: {
    getConfiguration: () => ({
      get: (key, fallback) => fallback
    })
  },
  Uri: {
    file: (p) => ({ fsPath: p, toString: () => `file://${p}` })
  }
};

Module.prototype.require = function (request) {
  if (request === 'vscode') {
    return vscodeMock;
  }
  return originalRequire.apply(this, arguments);
};

const { DframeworkDiagnosticsProvider } = require('../src/providers/diagnosticsProvider');
const { DframeworkQuickFixProvider } = require('../src/providers/quickFixProvider');
const { TemplateValidator } = require('../src/workspace/templateValidator');

const fakeIndexer = {
  routes: [],
  views: new Map(),
  controllers: new Map(),
  models: new Map(),
  middlewares: new Map(),
  jobs: new Map(),
  nativePlugins: [],
  locales: [],
  envInfo: {},
  packageInfo: {},
  workspaceRoot: '/test-workspace'
};

describe('linter diagnostics accuracy', () => {
  const provider = new DframeworkDiagnosticsProvider(fakeIndexer);

  it('detects middleware alias strings in single arguments and arrays', () => {
    const lines = [
      "Route.get('/one', [UserController, 'one']).middleware('auth');",
      "Route.get('/two', [UserController, 'two']).middleware(['auth', 'admin']);",
      "Route.get('/three', [UserController, 'three']).middleware(['AuthMiddleware@requireAuth', 'guest']);",
      "Route.group({ middleware: ['auth', 'AuthMiddleware@requireAuth'] }, () => {});",
      "Route.get('/valid', [UserController, 'valid']).middleware('AuthMiddleware@requireAuth');"
    ];

    const diags = [];
    for (let i = 0; i < lines.length; i++) {
      provider.checkMiddlewareAliases(lines[i], i, diags);
    }

    const invalidAliases = diags.filter(d => d.code === 'dframework-invalid-middleware');
    assert.equal(invalidAliases.length, 5);
    assert.ok(invalidAliases[0].message.includes("'auth'"));
    assert.ok(invalidAliases[1].message.includes("'auth'"));
    assert.ok(invalidAliases[2].message.includes("'admin'"));
    assert.ok(invalidAliases[3].message.includes("'guest'"));
    assert.ok(invalidAliases[4].message.includes("'auth'"));
  });

  it('detects sql interpolation across db methods, fluent raw helpers, and active record models', () => {
    const lines = [
      'const a = await DB.query(`SELECT * FROM users WHERE id = ${id}`);',
      'const b = await DB.first(`SELECT * FROM users WHERE email = ${email}`);',
      'const c = await DB.execute(`DELETE FROM users WHERE id = ${id}`);',
      'const d = await DB.table("users").whereRaw(`status = ${status}`);',
      'const e = await User.whereRaw(`role = ${role}`);',
      'const f = await User.query(`SELECT * FROM users WHERE id = ${id}`);',
      'const g = await query.orWhereRaw(`id = ${id}`);',
      'const h = await query.selectRaw(`COUNT(*) as count, ${extra}`);',
      'const valid1 = await DB.query("SELECT * FROM users WHERE id = ?", [id]);',
      'const valid2 = await User.whereRaw("status = ?", [status]);'
    ];

    const diags = [];
    for (let i = 0; i < lines.length; i++) {
      provider.checkSqlInterpolation(lines[i], i, diags);
    }

    const sqlDiags = diags.filter(d => d.code === 'dframework-sql-injection');
    assert.equal(sqlDiags.length, 8);
  });

  it('detects multiline sql template literal interpolation', () => {
    const lines = [
      'const a = await DB.query(`',
      '  SELECT * FROM users',
      '  WHERE id = ${id}',
      '`);',
      'const b = await DB.query(`',
      '  SELECT * FROM users',
      '  WHERE id = ?',
      '`, [id]);'
    ];

    const diags = [];
    for (let i = 0; i < lines.length; i++) {
      provider.checkSqlInterpolation(lines[i], i, diags, lines);
    }

    const sqlDiags = diags.filter(d => d.code === 'dframework-sql-injection');
    assert.equal(sqlDiags.length, 1);
    assert.equal(sqlDiags[0].range.start.line, 0);
    assert.equal(sqlDiags[0].range.end.line, 3);
  });

  it('detects native alert and confirm calls with window prefix', () => {
    const lines = [
      "alert('plain alert');",
      "window.alert('window alert');",
      "confirm('plain confirm');",
      "window.confirm('window confirm');"
    ];

    const diags = [];
    for (let i = 0; i < lines.length; i++) {
      provider.checkNativeAlert(lines[i], i, diags);
    }

    const alertDiags = diags.filter(d => d.code === 'dframework-prohibited-alert');
    assert.equal(alertDiags.length, 4);
  });

  it('detects html injection vectors across innerHTML, outerHTML, insertAdjacentHTML, and document.write', () => {
    const lines = [
      'el.innerHTML = user.bio;',
      'el.innerHTML = `<div>${user.name}</div>`;',
      'el.innerHTML = "<p>" + user.name + "</p>";',
      "el.innerHTML = '';",
      'el.innerHTML = "";',
      "lyricsContent.innerHTML = '';",
      'btn.innerHTML = \'<d-loader style="font-size:0.7em;"></d-loader>\';',
      'card.outerHTML = updatedContent;',
      "container.insertAdjacentHTML('beforeend', userHtml);",
      'document.write(content);',
      'document.writeln(markup);',
      'el.innerHTML = escapeHtml(user.bio);',
      'el.innerHTML = `<div>${escapeHtml(user.name)}</div>`;',
      'el.innerHTML = "<p>" + escapeHtml(user.name) + "</p>";',
      'el.innerHTML = "<span class=\\"icon\\"></span>";',
      'card.outerHTML = escapeHtml(updatedContent);',
      "container.insertAdjacentHTML('beforeend', escapeHtml(userHtml));",
      'res.write("stream data");',
      'if (el.innerHTML === "") return;',
      'if (card.outerHTML == expected) return;',
      'const isMatch = el.innerHTML !== "";',
      'el.innerHTML = `<span>${escapeHtml(icon)}</span>` + escapeHtml(user.name);'
    ];

    const diags = [];
    for (let i = 0; i < lines.length; i++) {
      provider.checkHtmlInjection(lines[i], i, diags);
    }

    const innerDiags = diags.filter(d => d.code === 'dframework-unsafe-inner-html');
    const outerDiags = diags.filter(d => d.code === 'dframework-unsafe-outer-html');
    const insertDiags = diags.filter(d => d.code === 'dframework-unsafe-insert-adjacent-html');
    const docWriteDiags = diags.filter(d => d.code === 'dframework-prohibited-document-write');

    assert.equal(innerDiags.length, 3);
    assert.equal(outerDiags.length, 1);
    assert.equal(insertDiags.length, 1);
    assert.equal(docWriteDiags.length, 2);
  });

  it('flags omitted return before response helpers in controllers without false positives', () => {
    const lines = [
      'json({ ok: true });',
      'render("users.show", { user });',
      'redirect("/login");',
      'back();',
      'abort(403);',
      'status(500);',
      'if (err) json({ error: err });',
      'async status() {}',
      'status() {}',
      'async status(req) {}',
      'static status() {}',
      'const response = status(result.status);',
      'let res = json({ ok: true });',
      'response = status(result.status);',
      'return json({ ok: true });',
      'return status(200);',
      '() => status(200)',
      'send(status(200));',
      'req.status();'
    ];

    const diags = [];
    for (let i = 0; i < lines.length; i++) {
      provider.checkMissingReturn(lines[i], i, diags);
    }

    const missingDiags = diags.filter(d => d.code === 'dframework-missing-return');
    assert.equal(missingDiags.length, 7);
  });

  it('detects unnecessary facade imports and includes trailing semicolon in diagnostic range', () => {
    const line = "import { Route, Other } from 'dframework';";
    const diags = [];
    provider.checkIllegalImports(line, 0, diags);
    assert.equal(diags.length, 1);
    assert.equal(diags[0].code, 'dframework-unnecessary-facade-import');
    assert.equal(diags[0].range.end.character, line.length);
  });

  it('detects multiple dom and classList violations on one line and ignores stream write', () => {
    const line = "const a = document.body.querySelector('.a'); const b = this.el.querySelector('.b');";
    const diags = [];
    provider.checkDomAntiPatterns(line, 0, diags);
    assert.equal(diags.length, 2);
    assert.equal(diags[0].range.start.character, 10);
    assert.equal(diags[1].range.start.character, 55);

    const streamDiags = [];
    provider.checkHtmlInjection("write('chunk');", 0, streamDiags, false);
    assert.equal(streamDiags.length, 0);

    const callReceiverDom = [];
    provider.checkDomAntiPatterns("foo().querySelector('.b'); items[0].getElementById('x'); foo().el.querySelector('.b');", 0, callReceiverDom);
    assert.equal(callReceiverDom.length, 0);

    const callReceiverClassList = [];
    provider.checkClassListAntiPatterns("items[0].el.classList.add('x');", 0, callReceiverClassList);
    assert.equal(callReceiverClassList.length, 0);

    const docWriteDiags = [];
    provider.checkHtmlInjection("document.write('chunk');", 0, docWriteDiags, false);
    assert.equal(docWriteDiags.length, 1);

    const multilineDocWrite = [];
    provider.checkHtmlInjection('document.write(\n  markup\n);', 0, multilineDocWrite, true);
    assert.equal(multilineDocWrite.length, 1);
    assert.equal(multilineDocWrite[0].code, 'dframework-prohibited-document-write');

    const compoundHtml = [];
    provider.checkHtmlInjection('el.innerHTML = escapeHtml(a) + fn(user.bio);', 0, compoundHtml);
    assert.equal(compoundHtml.length, 1);

    const escapedTemplate = [];
    provider.checkHtmlInjection('el.innerHTML = `\\${rawValue}`;', 0, escapedTemplate);
    assert.equal(escapedTemplate.length, 0);

    const mixedTemplateTail = [];
    provider.checkHtmlInjection('el.innerHTML = `<span>hi</span>` + user + `!`;', 0, mixedTemplateTail);
    assert.equal(mixedTemplateTail.length, 1);

    const multilineScriptEdges = [];
    provider.checkInlineScriptDiagnostics("<script>alert('top');\n</script>", multilineScriptEdges);
    assert.equal(multilineScriptEdges.length, 1);

    const loneBacktick = [];
    provider.checkHtmlInjection('el.innerHTML = `', 0, loneBacktick);
    assert.equal(loneBacktick.length, 1);

    const globalDocWrite = [];
    provider.checkHtmlInjection('globalThis.document.write(markup);', 0, globalDocWrite, false);
    assert.equal(globalDocWrite.length, 1);

    const safeMultiline = [];
    const safeLines = ['el.innerHTML = `', '  <p>safe</p>', '`;'];
    provider.checkHtmlInjection(safeLines[0], 0, safeMultiline, true, safeLines);
    assert.equal(safeMultiline.length, 0);

    const unsafeMultiline = [];
    const unsafeLines = ['el.innerHTML = `', '  <p>${user.bio}</p>', '`;'];
    provider.checkHtmlInjection(unsafeLines[0], 0, unsafeMultiline, true, unsafeLines);
    assert.equal(unsafeMultiline.length, 1);
    assert.equal(unsafeMultiline[0].range.start.line, 0);
    assert.equal(unsafeMultiline[0].range.end.line, 2);

    const fallbackHtml = [];
    provider.checkHtmlInjection('el.innerHTML = `a` || userHtml || `b`;', 0, fallbackHtml);
    assert.equal(fallbackHtml.length, 1);

    const commentedSafe = [];
    const commentedLines = [
      'el.innerHTML = `<div>${',
      '  escapeHtml(user.name) // safe',
      '}</div>`;'
    ];
    provider.checkHtmlInjection(commentedLines[0], 0, commentedSafe, true, commentedLines);
    assert.equal(commentedSafe.length, 0);
  });

  it('detects inline single line script anti patterns in templates', () => {
    const diags = [];
    provider.checkInlineScriptDiagnostics("<script>alert('inline');</script>", diags);
    assert.equal(diags.length, 1);
    assert.equal(diags[0].code, 'dframework-prohibited-alert');

    const safeInline = [];
    provider.checkInlineScriptDiagnostics("<script>el.innerHTML = '<div>ok</div>'</script>", safeInline);
    assert.equal(safeInline.length, 0);

    const safeMultilineInline = [];
    provider.checkInlineScriptDiagnostics("<script>\nel.innerHTML = '<div>ok</div>'\n</script>", safeMultilineInline);
    assert.equal(safeMultilineInline.length, 0);
  });
});

describe('template validator manual asset checks', () => {
  const validator = new TemplateValidator(fakeIndexer);

  it('matches full script tags and link tags', () => {
    const content = '<head><script src="/js/dstrn.js"></script><title>App</title></head>';
    const diags = validator.validate(content, '/test-workspace/views/home.d');
    const assetDiags = diags.filter(d => d.code === 'dframework-manual-asset-injection');
    assert.equal(assetDiags.length, 1);
    assert.equal(assetDiags[0].range.start.character, 6);
    assert.equal(assetDiags[0].range.end.character, 42);
  });

  it('permits multiline directives and multiline interpolations without syntax error diagnostics', () => {
    const content = [
      '<div>',
      '  @if(',
      '    user &&',
      '    user.isAdmin',
      '  )',
      '    <p>{{',
      '      user.name ||',
      '      "guest"',
      '    }}</p>',
      '  @endif',
      '</div>'
    ].join('\n');

    const diags = validator.validate(content, '/test-workspace/views/dashboard.d');
    assert.equal(diags.length, 0);
  });

  it('detects unclosed interpolation even when followed by another interpolation on next line', () => {
    const content = [
      '<div>',
      '  <p>{{ user.name',
      '  <p>{{ other.field }}</p>',
      '</div>'
    ].join('\n');

    const diags = validator.validate(content, '/test-workspace/views/dashboard.d');
    const unclosedDiags = diags.filter(d => d.message.includes('unclosed template interpolation expression'));
    assert.equal(unclosedDiags.length, 1);
    assert.equal(unclosedDiags[0].range.start.line, 1);
  });
});

describe('quick fix replacements', () => {
  const quickFixProvider = new DframeworkQuickFixProvider(fakeIndexer);

  it('fixes window.alert to notify instead of window.notify', () => {
    const lineText = "window.alert('hello');";
    const doc = {
      uri: vscodeMock.Uri.file('/test-workspace/public/app.js'),
      lineAt: () => ({ text: lineText })
    };

    const diag = new vscodeMock.Diagnostic(
      new vscodeMock.Range(0, 0, 0, 13),
      'never use native window alert or confirm',
      vscodeMock.DiagnosticSeverity.Warning
    );
    diag.code = 'dframework-prohibited-alert';

    const actions = [];
    quickFixProvider.addAlertFix(doc, diag, actions);

    assert.equal(actions.length, 1);
    const action = actions[0];
    assert.equal(action.title, 'replace with notify()');
    assert.equal(action.edit.edits.length, 1);
    const edit = action.edit.edits[0];
    assert.equal(edit.text, 'notify(');
    assert.equal(edit.range.start.character, 0);
  });

  it('fixes window.confirm to modal instead of window.modal', () => {
    const lineText = "window.confirm('are you sure?');";
    const doc = {
      uri: vscodeMock.Uri.file('/test-workspace/public/app.js'),
      lineAt: () => ({ text: lineText })
    };

    const diag = new vscodeMock.Diagnostic(
      new vscodeMock.Range(0, 0, 0, 15),
      'never use native window alert or confirm',
      vscodeMock.DiagnosticSeverity.Warning
    );
    diag.code = 'dframework-prohibited-alert';

    const actions = [];
    quickFixProvider.addAlertFix(doc, diag, actions);

    assert.equal(actions.length, 1);
    const action = actions[0];
    assert.equal(action.title, 'replace with modal()');
    assert.equal(action.edit.edits.length, 1);
    const edit = action.edit.edits[0];
    assert.equal(edit.text, 'modal(');
    assert.equal(edit.range.start.character, 0);
  });

  it('strips manual asset script tags without deleting surrounding html', () => {
    const lineText = '<head><script src="/js/dstrn.js"></script><title>App</title></head>';
    const doc = {
      uri: vscodeMock.Uri.file('/test-workspace/views/app.d'),
      lineAt: () => ({
        text: lineText,
        range: new vscodeMock.Range(0, 0, 0, lineText.length)
      })
    };

    const diag = new vscodeMock.Diagnostic(
      new vscodeMock.Range(0, 6, 0, 42),
      'runtime assets are injected automatically',
      vscodeMock.DiagnosticSeverity.Error
    );
    diag.code = 'dframework-manual-asset-injection';

    const actions = [];
    quickFixProvider.addManualAssetFix(doc, diag, actions);

    assert.equal(actions.length, 1);
    const action = actions[0];
    assert.equal(action.edit.edits.length, 1);
    const edit = action.edit.edits[0];
    assert.equal(edit.type, 'delete');
    assert.equal(edit.range.start.character, 6);
    assert.equal(edit.range.end.character, 42);
  });

  it('deletes whole line when script tag is sole content on line', () => {
    const lineText = '    <script src="/js/dstrn.js"></script>';
    const lineRange = new vscodeMock.Range(0, 0, 0, lineText.length);
    const doc = {
      uri: vscodeMock.Uri.file('/test-workspace/views/app.d'),
      lineAt: () => ({
        text: lineText,
        range: lineRange,
        rangeIncludingLineBreak: lineRange
      })
    };

    const diag = new vscodeMock.Diagnostic(
      new vscodeMock.Range(0, 4, 0, 40),
      'runtime assets are injected automatically',
      vscodeMock.DiagnosticSeverity.Error
    );
    diag.code = 'dframework-manual-asset-injection';

    const actions = [];
    quickFixProvider.addManualAssetFix(doc, diag, actions);

    assert.equal(actions.length, 1);
    const action = actions[0];
    assert.equal(action.edit.edits.length, 1);
    const edit = action.edit.edits[0];
    assert.equal(edit.type, 'delete');
    assert.equal(edit.range, lineRange);
  });

  it('provides quick fixes for innerHTML clearing', () => {
    const lineText = "el.innerHTML = '';";
    const doc = {
      uri: vscodeMock.Uri.file('/test-workspace/public/app.js'),
      lineAt: () => ({ text: lineText })
    };

    const diag = new vscodeMock.Diagnostic(
      new vscodeMock.Range(0, 0, 0, 17),
      'potential html injection; use textContent or escapeHtml() when injecting dynamic markup',
      vscodeMock.DiagnosticSeverity.Warning
    );
    diag.code = 'dframework-unsafe-inner-html';

    const actions = [];
    quickFixProvider.addInnerHtmlFix(doc, diag, actions);

    assert.equal(actions.length, 2);
    assert.equal(actions[0].title, 'replace with el.replaceChildren()');
    assert.equal(actions[0].edit.edits[0].text, 'el.replaceChildren()');
    assert.equal(actions[1].title, "replace with el.textContent = ''");
    assert.equal(actions[1].edit.edits[0].text, "el.textContent = ''");
  });

  it('provides quick fixes for innerHTML plain variable assignments', () => {
    const lineText = 'el.innerHTML = userInput;';
    const doc = {
      uri: vscodeMock.Uri.file('/test-workspace/public/app.js'),
      lineAt: () => ({ text: lineText })
    };

    const diag = new vscodeMock.Diagnostic(
      new vscodeMock.Range(0, 0, 0, 24),
      'potential html injection; use textContent or escapeHtml() when injecting dynamic markup',
      vscodeMock.DiagnosticSeverity.Warning
    );
    diag.code = 'dframework-unsafe-inner-html';

    const actions = [];
    quickFixProvider.addInnerHtmlFix(doc, diag, actions);

    assert.equal(actions.length, 2);
    assert.equal(actions[0].title, 'replace with el.textContent');
    assert.equal(actions[0].edit.edits[0].text, 'el.textContent = userInput');
    assert.equal(actions[1].title, 'wrap with escapeHtml()');
    assert.equal(actions[1].edit.edits[0].text, 'el.innerHTML = escapeHtml(userInput)');
  });

  it('provides quick fixes for innerHTML template strings', () => {
    const lineText = 'el.innerHTML = `<div>${user.name} - ${user.age}</div>`;';
    const doc = {
      uri: vscodeMock.Uri.file('/test-workspace/public/app.js'),
      lineAt: () => ({ text: lineText })
    };

    const diag = new vscodeMock.Diagnostic(
      new vscodeMock.Range(0, 0, 0, lineText.length - 1),
      'potential html injection; use textContent or escapeHtml() when injecting dynamic markup',
      vscodeMock.DiagnosticSeverity.Warning
    );
    diag.code = 'dframework-unsafe-inner-html';

    const actions = [];
    quickFixProvider.addInnerHtmlFix(doc, diag, actions);

    assert.equal(actions.length, 2);
    assert.equal(actions[0].title, 'wrap dynamic expressions with escapeHtml()');
    assert.equal(actions[0].edit.edits[0].text, 'el.innerHTML = `<div>${escapeHtml(user.name)} - ${escapeHtml(user.age)}</div>`');
    assert.equal(actions[1].title, 'replace with el.replaceChildren(createFragment(html))');
    assert.equal(actions[1].edit.edits[0].text, 'el.replaceChildren(createFragment(`<div>${escapeHtml(user.name)} - ${escapeHtml(user.age)}</div>`))');
  });

  it('provides quick fixes for innerHTML string concatenations', () => {
    const lineText = "el.innerHTML = '<p>' + user.name + '</p>';";
    const doc = {
      uri: vscodeMock.Uri.file('/test-workspace/public/app.js'),
      lineAt: () => ({ text: lineText })
    };

    const diag = new vscodeMock.Diagnostic(
      new vscodeMock.Range(0, 0, 0, lineText.length - 1),
      'potential html injection; use textContent or escapeHtml() when injecting dynamic markup',
      vscodeMock.DiagnosticSeverity.Warning
    );
    diag.code = 'dframework-unsafe-inner-html';

    const actions = [];
    quickFixProvider.addInnerHtmlFix(doc, diag, actions);

    assert.equal(actions.length, 2);
    assert.equal(actions[0].title, 'wrap dynamic variables with escapeHtml()');
    assert.equal(actions[0].edit.edits[0].text, "el.innerHTML = '<p>' + escapeHtml(user.name) + '</p>'");
    assert.equal(actions[1].title, 'replace with el.textContent');
    assert.equal(actions[1].edit.edits[0].text, "el.textContent = '<p>' + user.name + '</p>'");
  });

  it('provides quick fixes for innerHTML mixed template literal concatenations', () => {
    const lineText = 'el.innerHTML = `<span>${icon}</span>` + user.name;';
    const doc = {
      uri: vscodeMock.Uri.file('/test-workspace/public/app.js'),
      lineAt: () => ({ text: lineText })
    };

    const diag = new vscodeMock.Diagnostic(
      new vscodeMock.Range(0, 0, 0, lineText.length - 1),
      'potential html injection; use textContent or escapeHtml() when injecting dynamic markup',
      vscodeMock.DiagnosticSeverity.Warning
    );
    diag.code = 'dframework-unsafe-inner-html';

    const actions = [];
    quickFixProvider.addInnerHtmlFix(doc, diag, actions);

    assert.equal(actions.length, 2);
    assert.equal(actions[0].title, 'wrap dynamic variables with escapeHtml()');
    assert.equal(actions[0].edit.edits[0].text, 'el.innerHTML = `<span>${escapeHtml(icon)}</span>` + escapeHtml(user.name)');
    assert.equal(actions[1].title, 'replace with el.textContent');
    assert.equal(actions[1].edit.edits[0].text, 'el.textContent = `<span>${icon}</span>` + user.name');
  });

  it('provides quick fixes for outerHTML, insertAdjacentHTML, and document.write', () => {
    const outerDoc = {
      uri: vscodeMock.Uri.file('/test-workspace/public/app.js'),
      lineAt: () => ({ text: 'card.outerHTML = newCard;' })
    };
    const outerDiag = new vscodeMock.Diagnostic(
      new vscodeMock.Range(0, 0, 0, 24),
      'potential html injection; avoid unsanitized dynamic outerHTML assignment',
      vscodeMock.DiagnosticSeverity.Warning
    );
    outerDiag.code = 'dframework-unsafe-outer-html';
    const outerActions = [];
    quickFixProvider.addOuterHtmlFix(outerDoc, outerDiag, outerActions);
    assert.equal(outerActions.length, 1);
    assert.equal(outerActions[0].edit.edits[0].text, 'card.outerHTML = escapeHtml(newCard)');

    const insertDoc = {
      uri: vscodeMock.Uri.file('/test-workspace/public/app.js'),
      lineAt: () => ({ text: "container.insertAdjacentHTML('beforeend', userItem);" })
    };
    const insertDiag = new vscodeMock.Diagnostic(
      new vscodeMock.Range(0, 0, 0, 52),
      'potential html injection; sanitize dynamic content passed to insertAdjacentHTML',
      vscodeMock.DiagnosticSeverity.Warning
    );
    insertDiag.code = 'dframework-unsafe-insert-adjacent-html';
    const insertActions = [];
    quickFixProvider.addInsertAdjacentHtmlFix(insertDoc, insertDiag, insertActions);
    assert.equal(insertActions.length, 1);
    assert.equal(insertActions[0].edit.edits[0].text, "container.insertAdjacentHTML('beforeend', escapeHtml(userItem))");

    const writeDoc = {
      uri: vscodeMock.Uri.file('/test-workspace/public/app.js'),
      lineAt: () => ({ text: 'document.write(markup);' })
    };
    const writeDiag = new vscodeMock.Diagnostic(
      new vscodeMock.Range(0, 0, 0, 22),
      'never use document.write; use modern DOM methods instead',
      vscodeMock.DiagnosticSeverity.Warning
    );
    writeDiag.code = 'dframework-prohibited-document-write';
    const writeActions = [];
    quickFixProvider.addDocumentWriteFix(writeDoc, writeDiag, writeActions);
    assert.equal(writeActions.length, 1);
    assert.equal(writeActions[0].edit.edits[0].text, 'document.body.append(markup)');
  });

  it('removes facade import preserving remaining imports without duplicate semicolon', () => {
    const lineText = "import { Route, Other } from 'dframework';";
    const doc = {
      uri: vscodeMock.Uri.file('/test-workspace/controllers/UserController.js'),
      lineAt: () => ({ text: lineText })
    };
    const diag = new vscodeMock.Diagnostic(
      new vscodeMock.Range(0, 0, 0, lineText.length),
      'warning',
      vscodeMock.DiagnosticSeverity.Warning
    );
    diag.code = 'dframework-unnecessary-facade-import';
    const actions = [];
    quickFixProvider.addUnnecessaryImportFix(doc, diag, actions);
    assert.equal(actions.length, 1);
    assert.equal(actions[0].edit.edits[0].text, "import { Other } from 'dframework';");
    assert.equal(actions[0].edit.edits[0].range.end.character, lineText.length);
  });

  it('fixes chained receivers for querySelector, querySelectorAll, getElementById, classList, and event listeners', () => {
    const cases = [
      {
        line: "document.body.querySelector('.card');",
        code: 'dframework-use-select',
        col: 0,
        expected: "select('.card', document.body)"
      },
      {
        line: "this.panel.querySelectorAll('.item');",
        code: 'dframework-use-select-all',
        col: 0,
        expected: "selectAll('.item', this.panel)"
      },
      {
        line: "window.document.getElementById('main');",
        code: 'dframework-get-element-by-id',
        col: 0,
        expected: "select('#main')"
      },
      {
        line: 'document.getElementById(itemId);',
        code: 'dframework-get-element-by-id',
        col: 0,
        expected: 'select(`#${itemId}`)'
      },
      {
        line: "this.el.classList.add('active');",
        code: 'dframework-use-add-class',
        col: 0,
        expected: "addClass('active', this.el)"
      },
      {
        line: "el.classList.toggle('open', isOpen);",
        code: 'dframework-use-toggle-class',
        col: 0,
        expected: "toggleClass('open', el, isOpen)"
      },
      {
        line: "el.classList.add('a', 'b');",
        code: 'dframework-use-add-class',
        col: 0,
        expected: "addClass('a', el); addClass('b', el)"
      },
      {
        line: "document.body.addEventListener('click', onClick);",
        code: 'dframework-use-listen',
        col: 0,
        expected: "listen(document.body, 'click', onClick)"
      },
      {
        line: 'res.status(404);',
        code: 'dframework-res-mutation',
        col: 0,
        expected: 'return status('
      },
      {
        line: "cookie('locale', req.input('lang'), { maxAge: 60 });",
        code: 'dframework-manual-locale-cookie',
        col: 0,
        expected: "Locale.set(req.input('lang'))"
      },
      {
        line: "@include('card', { user: { name: 'a' } })",
        code: 'dframework-include-data-argument',
        col: 0,
        expected: "@include('card')"
      }
    ];

    const diagProvider = new DframeworkDiagnosticsProvider(fakeIndexer);

    for (const c of cases) {
      const doc = {
        uri: vscodeMock.Uri.file('/test-workspace/controllers/Test.js'),
        lineAt: () => ({ text: c.line })
      };
      const diags = [];
      diagProvider.checkDomAntiPatterns(c.line, 0, diags);
      diagProvider.checkClassListAntiPatterns(c.line, 0, diags);
      diagProvider.checkEventListenerAntiPatterns(c.line, 0, diags);
      diagProvider.checkResMutation(c.line, 0, diags);
      diagProvider.checkLocaleCookie(c.line, 0, diags);
      const targetDiag = diags.find(d => d.code === c.code) || new vscodeMock.Diagnostic(
        new vscodeMock.Range(0, c.col, 0, c.line.length),
        'diag',
        vscodeMock.DiagnosticSeverity.Warning
      );
      targetDiag.code = c.code;

      const actions = quickFixProvider.provideCodeActions(doc, targetDiag.range, { diagnostics: [targetDiag] });
      assert.equal(actions.length, 1, `expected 1 action for ${c.line}`);
      assert.equal(actions[0].edit.edits[0].text, c.expected);
    }
  });

  it('fixes the targeted second violation on a multi-call line', () => {
    const lineText = "el.classList.add('one'); other.classList.add('two');";
    const doc = {
      uri: vscodeMock.Uri.file('/test-workspace/public/app.js'),
      lineAt: () => ({ text: lineText })
    };
    const diagProvider = new DframeworkDiagnosticsProvider(fakeIndexer);
    const diags = [];
    diagProvider.checkClassListAntiPatterns(lineText, 0, diags);
    assert.equal(diags.length, 2);

    const actions = quickFixProvider.provideCodeActions(doc, diags[1].range, { diagnostics: [diags[1]] });
    assert.equal(actions.length, 1);
    assert.equal(actions[0].edit.edits[0].text, "addClass('two', other)");
    assert.equal(actions[0].edit.edits[0].range.start.character, 25);
  });

  it('escapes mixed template concatenation ending in backticks and targets second asset tag', () => {
    const lineText = 'el.innerHTML = `<span>hi</span>` + user + `!`;';
    const doc = {
      uri: vscodeMock.Uri.file('/test-workspace/public/app.js'),
      lineAt: () => ({ text: lineText })
    };
    const diag = new vscodeMock.Diagnostic(
      new vscodeMock.Range(0, 0, 0, lineText.length - 1),
      'potential html injection',
      vscodeMock.DiagnosticSeverity.Warning
    );
    diag.code = 'dframework-unsafe-inner-html';
    const actions = [];
    quickFixProvider.addInnerHtmlFix(doc, diag, actions);
    assert.equal(actions[0].edit.edits[0].text, 'el.innerHTML = `<span>hi</span>` + escapeHtml(user) + `!`');

    const assetLine = '<link href="/css/dstrn.css"><script src="/js/dstrn.js"></script>';
    const assetDoc = {
      uri: vscodeMock.Uri.file('/test-workspace/views/app.d'),
      lineAt: () => ({
        text: assetLine,
        range: new vscodeMock.Range(0, 0, 0, assetLine.length)
      })
    };
    const assetDiag = new vscodeMock.Diagnostic(
      new vscodeMock.Range(0, 28, 0, 64),
      'manual asset',
      vscodeMock.DiagnosticSeverity.Error
    );
    assetDiag.code = 'dframework-manual-asset-injection';
    const assetActions = [];
    quickFixProvider.addManualAssetFix(assetDoc, assetDiag, assetActions);
    assert.equal(assetActions[0].edit.edits[0].range.start.character, 28);
  });

  it('fixes multiline innerHTML template literals and multiline document.write calls', () => {
    const htmlLines = ['el.innerHTML = `', '  <p>${user.bio}</p>', '`;'];
    const htmlDoc = {
      uri: vscodeMock.Uri.file('/test-workspace/public/app.js'),
      lineCount: htmlLines.length,
      lineAt: (i) => ({ text: htmlLines[i] })
    };
    const htmlDiag = new vscodeMock.Diagnostic(
      new vscodeMock.Range(0, 0, 2, 1),
      'potential html injection',
      vscodeMock.DiagnosticSeverity.Warning
    );
    htmlDiag.code = 'dframework-unsafe-inner-html';
    const htmlActions = [];
    quickFixProvider.addInnerHtmlFix(htmlDoc, htmlDiag, htmlActions);
    assert.equal(htmlActions[0].edit.edits[0].text, 'el.innerHTML = `\n  <p>${escapeHtml(user.bio)}</p>\n`');
    assert.equal(htmlActions[0].edit.edits[0].range.start.line, 0);
    assert.equal(htmlActions[0].edit.edits[0].range.end.line, 2);

    const writeLines = ['document.write(', '  markup', ');'];
    const writeDoc = {
      uri: vscodeMock.Uri.file('/test-workspace/public/app.js'),
      lineCount: writeLines.length,
      lineAt: (i) => ({ text: writeLines[i] })
    };
    const writeDiag = new vscodeMock.Diagnostic(
      new vscodeMock.Range(0, 0, 2, 2),
      'never use document.write',
      vscodeMock.DiagnosticSeverity.Warning
    );
    writeDiag.code = 'dframework-prohibited-document-write';
    const writeActions = [];
    quickFixProvider.addDocumentWriteFix(writeDoc, writeDiag, writeActions);
    assert.equal(writeActions[0].edit.edits[0].text, 'document.body.append(markup)');
    assert.equal(writeActions[0].edit.edits[0].range.end.line, 2);
  });

  it('handles logical fallback expressions on innerHTML and existing return on res mutation', () => {
    const fallbackLine = 'el.innerHTML = `a` || userHtml || `b`;';
    const fallbackDoc = {
      uri: vscodeMock.Uri.file('/test-workspace/public/app.js'),
      lineCount: 1,
      lineAt: () => ({ text: fallbackLine })
    };
    const fallbackDiag = new vscodeMock.Diagnostic(
      new vscodeMock.Range(0, 0, 0, fallbackLine.length - 1),
      'potential html injection',
      vscodeMock.DiagnosticSeverity.Warning
    );
    fallbackDiag.code = 'dframework-unsafe-inner-html';
    const fallbackActions = [];
    quickFixProvider.addInnerHtmlFix(fallbackDoc, fallbackDiag, fallbackActions);
    assert.equal(fallbackActions[0].edit.edits[0].text, 'el.textContent = `a` || userHtml || `b`');
    assert.equal(fallbackActions[1].edit.edits[0].text, 'el.innerHTML = escapeHtml(`a` || userHtml || `b`)');

    const resLine = '  return res.json({ ok: true });';
    const resDoc = {
      uri: vscodeMock.Uri.file('/test-workspace/controllers/ApiController.js'),
      lineCount: 1,
      lineAt: () => ({ text: resLine })
    };
    const resDiag = new vscodeMock.Diagnostic(
      new vscodeMock.Range(0, 9, 0, 18),
      'res mutation',
      vscodeMock.DiagnosticSeverity.Error
    );
    resDiag.code = 'dframework-res-mutation';
    const resActions = [];
    quickFixProvider.addResMutationFix(resDoc, resDiag, resActions);
    assert.equal(resActions[0].edit.edits[0].text, 'json(');
  });

  it('preserves non zero start line on assignment quick fixes and long multiline calls', () => {
    const lines = [
      'function renderCard(user) {',
      '  const box = select(".box");',
      '  box.innerHTML = `',
      '    <span>${user.name}</span>',
      '  `;',
      '}'
    ];
    const doc = {
      uri: vscodeMock.Uri.file('/test-workspace/public/app.js'),
      lineCount: lines.length,
      lineAt: (i) => ({ text: lines[i] })
    };
    const diag = new vscodeMock.Diagnostic(
      new vscodeMock.Range(2, 2, 4, 3),
      'potential html injection',
      vscodeMock.DiagnosticSeverity.Warning
    );
    diag.code = 'dframework-unsafe-inner-html';
    const actions = [];
    quickFixProvider.addInnerHtmlFix(doc, diag, actions);
    assert.equal(actions.length, 2);
    assert.equal(actions[0].edit.edits[0].range.start.line, 2);
    assert.equal(actions[0].edit.edits[0].range.end.line, 4);

    const longLines = ['document.write(', ...Array(55).fill(''), '  markup', ');'];
    const longDoc = {
      uri: vscodeMock.Uri.file('/test-workspace/public/app.js'),
      lineCount: longLines.length,
      lineAt: (i) => ({ text: longLines[i] })
    };
    const writeDiag = new vscodeMock.Diagnostic(
      new vscodeMock.Range(0, 0, longLines.length - 1, 2),
      'never use document.write',
      vscodeMock.DiagnosticSeverity.Warning
    );
    writeDiag.code = 'dframework-prohibited-document-write';
    const writeActions = [];
    quickFixProvider.addDocumentWriteFix(longDoc, writeDiag, writeActions);
    assert.equal(writeActions.length, 1);
    assert.equal(writeActions[0].edit.edits[0].range.end.line, longLines.length - 1);
    assert.equal(writeActions[0].edit.edits[0].text, 'document.body.append(markup)');
  });

  it('preserves closing script tag when inline d template assignment omits semicolon', () => {
    const inlineLine = '<script>el.innerHTML = user.bio</script>';
    const inlineDoc = {
      languageId: 'dstrn',
      uri: vscodeMock.Uri.file('/test-workspace/views/home.d'),
      lineCount: 1,
      lineAt: () => ({ text: inlineLine })
    };
    const inlineDiag = new vscodeMock.Diagnostic(
      new vscodeMock.Range(0, 8, 0, 31),
      'potential html injection',
      vscodeMock.DiagnosticSeverity.Warning
    );
    inlineDiag.code = 'dframework-unsafe-inner-html';
    const inlineActions = [];
    quickFixProvider.addInnerHtmlFix(inlineDoc, inlineDiag, inlineActions);
    assert.equal(inlineActions[0].edit.edits[0].text, 'el.textContent = user.bio');
    assert.equal(inlineActions[0].edit.edits[0].range.end.character, 31);

    const tplLines = ['<script>', '  el.innerHTML = `<span>${user.name}</span>`', '</script>'];
    const tplDoc = {
      languageId: 'dstrn',
      uri: vscodeMock.Uri.file('/test-workspace/views/home.d'),
      lineCount: tplLines.length,
      lineAt: (i) => ({ text: tplLines[i] })
    };
    const tplDiag = new vscodeMock.Diagnostic(
      new vscodeMock.Range(1, 2, 1, 46),
      'potential html injection',
      vscodeMock.DiagnosticSeverity.Warning
    );
    tplDiag.code = 'dframework-unsafe-inner-html';
    const tplActions = [];
    quickFixProvider.addInnerHtmlFix(tplDoc, tplDiag, tplActions);
    assert.equal(tplActions[0].edit.edits[0].text, 'el.innerHTML = `<span>${escapeHtml(user.name)}</span>`');
    assert.equal(tplActions[0].edit.edits[0].range.end.line, 1);
  });

  it('uses append instead of replaceChildren for innerHTML += template quick fixes', () => {
    const appendLine = 'el.innerHTML += `<span>${user.name}</span>`;';
    const appendDoc = {
      uri: vscodeMock.Uri.file('/test-workspace/public/app.js'),
      lineCount: 1,
      lineAt: () => ({ text: appendLine })
    };
    const appendDiag = new vscodeMock.Diagnostic(
      new vscodeMock.Range(0, 0, 0, appendLine.length - 1),
      'potential html injection',
      vscodeMock.DiagnosticSeverity.Warning
    );
    appendDiag.code = 'dframework-unsafe-inner-html';
    const appendActions = [];
    quickFixProvider.addInnerHtmlFix(appendDoc, appendDiag, appendActions);
    assert.equal(appendActions[0].edit.edits[0].text, 'el.innerHTML += `<span>${escapeHtml(user.name)}</span>`');
    assert.equal(appendActions[1].edit.edits[0].text, 'el.append(createFragment(`<span>${escapeHtml(user.name)}</span>`))');

    const noopLine = "el.innerHTML += '';";
    const noopDoc = {
      uri: vscodeMock.Uri.file('/test-workspace/public/app.js'),
      lineCount: 1,
      lineAt: () => ({ text: noopLine })
    };
    const noopDiag = new vscodeMock.Diagnostic(
      new vscodeMock.Range(0, 0, 0, noopLine.length - 1),
      'potential html injection',
      vscodeMock.DiagnosticSeverity.Warning
    );
    noopDiag.code = 'dframework-unsafe-inner-html';
    const noopActions = [];
    quickFixProvider.addInnerHtmlFix(noopDoc, noopDiag, noopActions);
    assert.equal(noopActions.every(action => !action.edit.edits[0].text.includes('replaceChildren')), true);
  });
});

describe('diagnostics provider debouncing and lifecycle', () => {
  const provider = new DframeworkDiagnosticsProvider(fakeIndexer);

  it('debounces document diagnostics and cleans up on dispose', (t, done) => {
    const doc = {
      uri: vscodeMock.Uri.file('/test-workspace/controllers/UserController.js'),
      languageId: 'javascript',
      getText: () => 'class UserController {}'
    };

    let called = false;
    provider.updateDiagnosticsDebounced(doc, 20, () => {
      called = true;
      assert.ok(called);
      provider.dispose();
      assert.equal(provider.debounceTimers.size, 0);
      done();
    });

    assert.equal(provider.debounceTimers.size, 1);
  });

  it('flags private framework internal property access in js and inline scripts', () => {
    const jsDiags = provider.collectDiagnosticsForText(
      'const state = req.appBridge; window.__dSPA_SCOPES.clear();',
      '/test-workspace/controllers/UserController.js',
      'javascript'
    );
    const internalDiags = jsDiags.filter(d => d.code === 'dframework-internal-property-access');
    assert.equal(internalDiags.length, 2);

    const viewDiags = provider.collectDiagnosticsForText(
      '<script>el.__dspa_scope = null;</script>',
      '/test-workspace/views/home.d',
      'dstrn'
    );
    const viewInternalDiags = viewDiags.filter(d => d.code === 'dframework-internal-property-access');
    assert.equal(viewInternalDiags.length, 1);
  });
});
