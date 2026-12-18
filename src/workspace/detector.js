/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

const fs = require('fs');
const path = require('path');

const projectCache = new Map();

function isDframeworkProject(workspaceRoot) {
  if (!workspaceRoot) return false;
  if (projectCache.has(workspaceRoot)) {
    return projectCache.get(workspaceRoot);
  }

  const detected = detectDframeworkProject(workspaceRoot);
  projectCache.set(workspaceRoot, detected);
  return detected;
}

function detectDframeworkProject(workspaceRoot) {
  const pkgPath = path.join(workspaceRoot, 'package.json');
  if (fs.existsSync(pkgPath)) {
    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      const deps = { ...(pkg.dependencies || {}), ...(pkg.devDependencies || {}) };
      if (deps.dframework || pkg.name === 'dframework') {
        return true;
      }
    } catch {
      // malformed package json falls back to directory markers
    }
  }

  const routesWeb = path.join(workspaceRoot, 'routes', 'web.js');
  const viewsDir = path.join(workspaceRoot, 'views');
  return fs.existsSync(routesWeb) && fs.existsSync(viewsDir);
}

function invalidateProjectCache(workspaceRoot = null) {
  if (workspaceRoot) {
    projectCache.delete(workspaceRoot);
    return;
  }
  projectCache.clear();
}

function shouldProcessDocument(document, workspaceRoot) {
  if (!document) return false;
  if (isNativeProjectPath(document.uri ? document.uri.fsPath : '', workspaceRoot)) return false;
  if (document.languageId === 'dstrn') return true;
  if (document.languageId === 'javascript') {
    return isDframeworkProject(workspaceRoot);
  }
  return false;
}

function isInWorkspaceDir(fsPath, workspaceRoot, dirName) {
  if (!fsPath) return false;
  if (workspaceRoot) {
    const rel = path.relative(workspaceRoot, fsPath).replace(/\\/g, '/');
    if (!rel.startsWith('..') && !path.isAbsolute(rel)) {
      return rel === dirName || rel.startsWith(`${dirName}/`);
    }
  }
  const normalized = fsPath.replace(/\\/g, '/');
  return normalized.includes(`/${dirName}/`);
}

function isNativeProjectPath(fsPath, workspaceRoot) {
  return isInWorkspaceDir(fsPath, workspaceRoot, 'native');
}

module.exports = {
  isDframeworkProject,
  invalidateProjectCache,
  shouldProcessDocument,
  isInWorkspaceDir,
  isNativeProjectPath
};
