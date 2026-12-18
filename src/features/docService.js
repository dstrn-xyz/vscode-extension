/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

const vscode = require('vscode');
const https = require('https');
const { DOCS_CATALOG } = require('../data/docsCatalog');

class DocService {
  constructor() {
    this.catalog = [...DOCS_CATALOG];
    this.refreshOnlineCatalog();
  }

  refreshOnlineCatalog() {
    const config = vscode.workspace.getConfiguration('dframework');
    const baseUrl = config.get('docs.onlineUrl', 'https://framework.dstrn.xyz');
    const url = `${baseUrl}/docs/search?q=dframework`;

    try {
      const req = https.get(url, { timeout: 4000 }, (res) => {
        if (res.statusCode !== 200) {
          res.resume();
          return;
        }
        let data = '';
        res.on('data', chunk => { data += chunk; });
        res.on('end', () => {
          try {
            const results = JSON.parse(data);
            if (Array.isArray(results) && results.length > 0) {
              this.mergeOnlineResults(results, baseUrl);
            }
          } catch {
            // fallback to bundled catalog when response is malformed
          }
        });
      });

      req.on('timeout', () => req.destroy());
      req.on('error', () => {
        // offline fallback to bundled catalog
      });
    } catch {
      // invalid url configuration falls back to bundled catalog
    }
  }

  mergeOnlineResults(results, baseUrl) {
    for (const r of results) {
      const existing = this.catalog.find(c => c.title.toLowerCase() === r.title.toLowerCase());
      const resolvedUrl = r.url.startsWith('http') ? r.url : `${baseUrl}${r.url}`;
      if (existing) {
        existing.url = resolvedUrl;
      } else {
        this.catalog.push({
          id: r.title.replace(/\s+/g, '-'),
          section: r.section || 'docs',
          title: r.title,
          url: resolvedUrl,
          summary: r.snippet || '',
          markdown: `# ${r.title}\n\n${r.snippet}\n\n[view on framework.dstrn.xyz](${resolvedUrl})`
        });
      }
    }
  }

  async searchDocs() {
    const items = this.catalog.map(doc => ({
      label: doc.title,
      description: doc.section,
      detail: doc.summary,
      doc
    }));

    const selected = await vscode.window.showQuickPick(items, {
      placeHolder: 'search dframework documentation topics (e.g. routing, controllers, components)'
    });
    if (!selected) return;

    const action = await vscode.window.showQuickPick([
      { label: 'read in vscode', action: 'preview' },
      { label: 'open in browser', action: 'browser' }
    ], {
      placeHolder: `view ${selected.label}`
    });
    if (!action) return;

    if (action.action === 'browser') {
      vscode.env.openExternal(vscode.Uri.parse(selected.doc.url));
      return;
    }

    const doc = await vscode.workspace.openTextDocument({
      content: selected.doc.markdown.trim(),
      language: 'markdown'
    });
    await vscode.window.showTextDocument(doc, { preview: true });
  }

  openDocs() {
    const config = vscode.workspace.getConfiguration('dframework');
    const baseUrl = config.get('docs.onlineUrl', 'https://framework.dstrn.xyz');
    vscode.env.openExternal(vscode.Uri.parse(`${baseUrl}/docs`));
  }
}

module.exports = { DocService };
