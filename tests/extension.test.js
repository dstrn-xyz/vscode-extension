const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { describe, it } = require('node:test');

const rootDir = path.resolve(__dirname, '..');

describe('extension configuration and manifests', () => {
  it('validates package.json manifest integrity', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf8'));
    assert.equal(pkg.name, 'dframework');
    assert.equal(pkg.license, 'Apache-2.0');
    assert.ok(Array.isArray(pkg.contributes.languages));
    assert.ok(Array.isArray(pkg.contributes.grammars));
    assert.ok(Array.isArray(pkg.contributes.snippets));
    assert.ok(Array.isArray(pkg.contributes.commands));
  });

  it('validates language-configuration.json structure', () => {
    const config = JSON.parse(fs.readFileSync(path.join(rootDir, 'language-configuration.json'), 'utf8'));
    assert.ok(config.comments);
    assert.ok(Array.isArray(config.brackets));
    assert.ok(Array.isArray(config.autoClosingPairs));
  });

  it('validates textmate grammars', () => {
    const grammar = JSON.parse(fs.readFileSync(path.join(rootDir, 'syntaxes/dstrn.tmLanguage.json'), 'utf8'));
    assert.equal(grammar.scopeName, 'text.html.d');
    assert.ok(Array.isArray(grammar.patterns));

    const injection = JSON.parse(fs.readFileSync(path.join(rootDir, 'syntaxes/dspa-script-injection.tmLanguage.json'), 'utf8'));
    assert.equal(injection.scopeName, 'source.js.dspa');
    assert.ok(injection.injectionSelector);
  });

  it('validates snippet definitions', () => {
    const snippets = JSON.parse(fs.readFileSync(path.join(rootDir, 'snippets/d.json'), 'utf8'));
    const keys = Object.keys(snippets).filter(k => !k.startsWith('$'));
    assert.ok(keys.length > 0);
    for (const key of keys) {
      assert.ok(snippets[key].prefix, `snippet ${key} missing prefix`);
      assert.ok(snippets[key].body, `snippet ${key} missing body`);
    }
  });
});

describe('extension data catalogs', () => {
  it('loads directives data', () => {
    const { DIRECTIVES } = require('../src/data/directives.js');
    assert.ok(Array.isArray(DIRECTIVES));
    assert.ok(DIRECTIVES.length > 0);
    for (const item of DIRECTIVES) {
      assert.ok(item.label.startsWith('@'), `directive label ${item.label} must start with @`);
      assert.ok(item.snippet);
    }
  });

  it('loads components data', () => {
    const { COMPONENTS } = require('../src/data/components.js');
    assert.ok(Array.isArray(COMPONENTS));
    assert.ok(COMPONENTS.length > 0);
    for (const item of COMPONENTS) {
      assert.ok(item.tag.startsWith('d-'), `component tag ${item.tag} must start with d-`);
      assert.ok(item.description);
    }
  });

  it('loads css classes data', () => {
    const { CSS_CLASSES } = require('../src/data/cssClasses.js');
    assert.ok(Array.isArray(CSS_CLASSES));
    assert.ok(CSS_CLASSES.length > 0);
    for (const item of CSS_CLASSES) {
      assert.ok(item.name);
      assert.ok(item.category);
    }
  });

  it('loads helpers and signatures data', () => {
    const { SERVER_HELPERS } = require('../src/data/serverHelpers.js');
    assert.ok(Array.isArray(SERVER_HELPERS));
    assert.ok(SERVER_HELPERS.length > 0);

    const { FRONTEND_HELPERS } = require('../src/data/frontendHelpers.js');
    assert.ok(Array.isArray(FRONTEND_HELPERS));
    assert.ok(FRONTEND_HELPERS.length > 0);

    const { SIGNATURES } = require('../src/data/signatures.js');
    assert.ok(typeof SIGNATURES === 'object' && SIGNATURES !== null);
    assert.ok(SIGNATURES['Route.group']);
    assert.ok(SIGNATURES['Route.shield']);
    assert.ok(SIGNATURES['Route.csrf']);
    assert.ok(SIGNATURES.select);
    assert.ok(SIGNATURES.selectAll);
    assert.ok(SIGNATURES.listen);
    assert.ok(SIGNATURES.addClass);
    assert.ok(SIGNATURES.removeClass);
    assert.ok(SIGNATURES.toggleClass);
    assert.ok(SIGNATURES.hasClass);
    assert.ok(SIGNATURES.notify);
    assert.ok(SIGNATURES.modal);
    assert.ok(SIGNATURES.createFragment);
    assert.ok(SIGNATURES.appendMany);
    assert.ok(SIGNATURES.formatDate);
    assert.ok(SIGNATURES.localizeDate);
    assert.ok(SIGNATURES.formatTime);
    assert.ok(SIGNATURES.distance);
    assert.ok(SIGNATURES.sleep);
    assert.ok(SIGNATURES.clipboard);
    assert.ok(SIGNATURES.uniqueId);
    assert.ok(SIGNATURES['Storage.get']);
    assert.ok(SIGNATURES['Storage.set']);
    assert.ok(SIGNATURES['Storage.remove']);
    assert.ok(SIGNATURES['Storage.clear']);
    assert.ok(SIGNATURES.dMotion);
    assert.ok(SIGNATURES['dMotion.transition']);
    assert.ok(SIGNATURES['dMotion.listen']);
    assert.ok(SIGNATURES['dMotion.unlisten']);
    assert.ok(SIGNATURES['dMotion.get']);
    assert.ok(SIGNATURES['dMotion.getPrevious']);
    assert.ok(SIGNATURES['dMotion.register']);
    assert.ok(SIGNATURES['dMotion.unregister']);

    const frontendNames = FRONTEND_HELPERS.map(h => h.name);
    assert.ok(frontendNames.includes('select'));
    assert.ok(frontendNames.includes('selectAll'));
    assert.ok(frontendNames.includes('listen'));
    assert.ok(frontendNames.includes('addClass'));
    assert.ok(frontendNames.includes('removeClass'));
    assert.ok(frontendNames.includes('toggleClass'));
    assert.ok(frontendNames.includes('hasClass'));
    assert.ok(frontendNames.includes('notify'));
    assert.ok(frontendNames.includes('modal'));
    assert.ok(frontendNames.includes('createFragment'));
    assert.ok(frontendNames.includes('appendMany'));
    assert.ok(frontendNames.includes('distance'));
    assert.ok(frontendNames.includes('formatTime'));
    assert.ok(frontendNames.includes('formatDate'));
    assert.ok(frontendNames.includes('localizeDate'));
    assert.ok(frontendNames.includes('sleep'));
    assert.ok(frontendNames.includes('clipboard'));
    assert.ok(frontendNames.includes('uniqueId'));
    assert.ok(frontendNames.includes('Storage'));
    assert.ok(frontendNames.includes('dMotion'));
  });

  it('loads facade members and options completions', () => {
    const { FACADE_MEMBERS, OPTIONS_COMPLETIONS, ROUTE_CHAIN_METHODS } = require('../src/data/facadeCompletions.js');
    assert.ok(typeof FACADE_MEMBERS === 'object');
    assert.ok(Array.isArray(FACADE_MEMBERS.Route));
    assert.ok(Array.isArray(FACADE_MEMBERS.DB));
    assert.ok(Array.isArray(FACADE_MEMBERS.Auth));
    assert.ok(Array.isArray(FACADE_MEMBERS.Session));
    assert.ok(Array.isArray(FACADE_MEMBERS.Config));
    assert.ok(Array.isArray(FACADE_MEMBERS.Job));
    assert.ok(Array.isArray(FACADE_MEMBERS.Log));
    assert.ok(Array.isArray(FACADE_MEMBERS.Socket));
    assert.ok(Array.isArray(FACADE_MEMBERS.Tracker));
    assert.ok(Array.isArray(FACADE_MEMBERS.Locale));
    assert.ok(Array.isArray(FACADE_MEMBERS.Storage));
    assert.ok(Array.isArray(FACADE_MEMBERS.dMotion));
    assert.ok(Array.isArray(FACADE_MEMBERS.dSPA));
    assert.ok(Array.isArray(FACADE_MEMBERS.dComponent));
    assert.ok(Array.isArray(FACADE_MEMBERS.Tester));
    assert.ok(FACADE_MEMBERS.Tester.some(m => m.name === 'route'));
    assert.ok(FACADE_MEMBERS.Tester.some(m => m.name === 'call'));
    assert.ok(FACADE_MEMBERS.Tester.some(m => m.name === 'fake'));
    assert.ok(FACADE_MEMBERS.Tester.some(m => m.name === 'sent'));
    assert.ok(FACADE_MEMBERS.Tester.some(m => m.name === 'withoutDatabaseTransactions'));
    assert.ok(!FACADE_MEMBERS.Tester.some(m => m.name === 'del'));
    assert.ok(!FACADE_MEMBERS.Tester.some(m => m.name === 'assertStateSet'));

    assert.ok(typeof OPTIONS_COMPLETIONS === 'object');
    assert.ok(Array.isArray(OPTIONS_COMPLETIONS['Route.group']));
    const groupOptions = OPTIONS_COMPLETIONS['Route.group'].map(o => o.name);
    assert.ok(groupOptions.includes('prefix'));
    assert.ok(groupOptions.includes('middleware'));
    assert.ok(groupOptions.includes('shield'));
    assert.ok(groupOptions.includes('csrf'));
    assert.ok(groupOptions.includes('domain'));
    assert.ok(groupOptions.includes('port'));
    assert.ok(groupOptions.includes('basicAuth'));

    assert.ok(Array.isArray(ROUTE_CHAIN_METHODS));
    const chainMethods = ROUTE_CHAIN_METHODS.map(m => m.name);
    assert.ok(chainMethods.includes('name'));
    assert.ok(chainMethods.includes('csrf'));
    assert.ok(chainMethods.includes('shield'));
    assert.ok(chainMethods.includes('log'));
    assert.ok(chainMethods.includes('where'));
  });

  it('loads newly added route, model, and request signatures', () => {
    const { SIGNATURES } = require('../src/data/signatures.js');
    assert.ok(SIGNATURES['Route.where']);
    assert.ok(SIGNATURES.with);
    assert.ok(SIGNATURES['Model.with']);
    assert.ok(SIGNATURES['req.input']);
    assert.ok(SIGNATURES['req.all']);
    assert.ok(SIGNATURES.input);
    assert.ok(SIGNATURES['Tracker.capture']);
    assert.ok(SIGNATURES['Tracker.drain']);
    assert.ok(SIGNATURES['Tester.get']);
    assert.ok(SIGNATURES['Tester.withoutDatabaseTransactions']);
    assert.ok(SIGNATURES['Tester.assertBroadcast']);
    assert.ok(SIGNATURES['Tester.sent']);
    assert.ok(SIGNATURES['Tester.broadcasted']);
  });
});
