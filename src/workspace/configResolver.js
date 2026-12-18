/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

const fs = require('fs');
const path = require('path');
const { stripJsComments, stripNestedBraces, findMatchingDelimiter } = require('../utils/codeScanner');

function parseConfigLiteral(raw) {
  if (raw === undefined || raw === null) return undefined;
  const trimmed = String(raw).trim();
  if (!trimmed) return undefined;

  if ((trimmed.startsWith("'") && trimmed.endsWith("'")) ||
      (trimmed.startsWith('"') && trimmed.endsWith('"'))) {
    return trimmed.slice(1, -1);
  }

  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (trimmed === 'null') return null;
  if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) return Number(trimmed);
  return undefined;
}

function parseScalar(raw) {
  const lit = parseConfigLiteral(raw);
  if (lit !== undefined) return lit;
  const trimmed = String(raw || '').trim();
  return trimmed || '';
}

function toBoolean(value) {
  return value === true || value === 'true' || value === 1 || value === '1';
}

function toNonEmptyString(value, fallback) {
  return value === null || value === undefined || value === '' ? fallback : String(value);
}

function parseEnvValue(rawVal) {
  const trimmed = rawVal.trim();
  if (trimmed.startsWith('"') || trimmed.startsWith("'")) {
    const quote = trimmed[0];
    const closeIdx = trimmed.indexOf(quote, 1);
    const rest = closeIdx > 0 ? trimmed.slice(closeIdx + 1).trim() : null;
    if (closeIdx > 0 && (rest === '' || rest.startsWith('#'))) {
      return trimmed.slice(1, closeIdx);
    }
  }
  const hashIdx = rawVal.search(/\s+#/);
  const clean = hashIdx === -1 ? rawVal : rawVal.slice(0, hashIdx);
  return parseScalar(clean);
}

function parseEnvContent(content) {
  const envMap = {};
  const lines = content.split('\n');

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;

    const key = trimmed.slice(0, eqIdx).trim();
    const rawVal = trimmed.slice(eqIdx + 1);
    envMap[key] = parseEnvValue(rawVal);
  }

  return envMap;
}

function resolveConfigExpr(cleanSource, propName, envMap, fallback) {
  if (!cleanSource) return fallback;
  const envCallRe = new RegExp(`\\b${propName}\\s*:\\s*Env\\.value\\s*\\(\\s*['"\`]([^'"\`]+)['"\`](?:\\s*,\\s*([^)]+))?\\s*\\)`);
  const envMatch = cleanSource.match(envCallRe);
  if (envMatch) {
    const envKey = envMatch[1];
    const hasEnv = Object.prototype.hasOwnProperty.call(envMap, envKey) && envMap[envKey] !== '';
    if (hasEnv) return envMap[envKey];
    const defaultVal = parseConfigLiteral(envMatch[2]);
    return defaultVal !== undefined ? defaultVal : fallback;
  }

  const literalRe = new RegExp(`\\b${propName}\\s*:\\s*(true|false|null|-?\\d+(?:\\.\\d+)?|'[^']*'|\"[^\"]*\")\\s*(?:[,}\\n]|$)`);
  const litMatch = cleanSource.match(literalRe);
  if (litMatch) {
    const val = parseConfigLiteral(litMatch[1]);
    return val !== undefined ? val : fallback;
  }

  return fallback;
}

function resolveTrackingMode(cfg, debugEnabled = false) {
  if (cfg === true) return 'all';
  if (cfg === 'off' || cfg === false) return 'off';
  if (typeof cfg === 'string') return cfg;
  if (cfg && typeof cfg === 'object') {
    if (cfg.enabled === false) return 'off';
    return cfg.mode || (debugEnabled ? 'all' : 'off');
  }
  return debugEnabled ? 'all' : 'off';
}

function readOptionalFile(filePath) {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch (err) {
    if (err && err.code === 'ENOENT') return null;
    throw err;
  }
}

function extractObjectBlock(cleanSource, keyName) {
  if (!cleanSource) return '';
  const keyMatch = cleanSource.match(new RegExp(`\\b${keyName}\\s*:\\s*\\{`));
  if (!keyMatch) return '';

  const openIdx = keyMatch.index + keyMatch[0].length - 1;
  const closeIdx = findMatchingDelimiter(cleanSource, openIdx, '{', '}');
  if (closeIdx === -1) return '';
  return cleanSource.slice(openIdx + 1, closeIdx);
}

function extractDefaultExportBody(cleanSource) {
  if (!cleanSource) return '';
  const match = cleanSource.match(/export\s+default\s*\{/);
  if (!match) return cleanSource;

  const openIdx = match.index + match[0].length - 1;
  const closeIdx = findMatchingDelimiter(cleanSource, openIdx, '{', '}');
  return closeIdx === -1 ? cleanSource : cleanSource.slice(openIdx + 1, closeIdx);
}

function resolveAppAndTrackingConfig(workspaceRoot) {
  const envContent = readOptionalFile(path.join(workspaceRoot, '.env'));
  const envMap = envContent ? parseEnvContent(envContent) : {};

  const appRaw = readOptionalFile(path.join(workspaceRoot, 'config', 'app.js'));
  const trackingRaw = readOptionalFile(path.join(workspaceRoot, 'config', 'tracking.js'));
  const queueRaw = readOptionalFile(path.join(workspaceRoot, 'config', 'queue.js'));

  const appClean = appRaw ? stripJsComments(appRaw) : '';
  const appTopLevel = stripNestedBraces(extractDefaultExportBody(appClean));
  const trackingClean = trackingRaw ? stripJsComments(trackingRaw) : '';
  const queueClean = queueRaw ? stripJsComments(queueRaw) : '';

  const appName = resolveConfigExpr(appTopLevel, 'name', envMap, envMap.APP_NAME || '');
  const rawEnv = resolveConfigExpr(appTopLevel, 'env', envMap, envMap.APP_ENV || 'production');
  const appEnv = ['local', 'production', 'testing'].includes(rawEnv) ? rawEnv : 'production';
  const appDebug = toBoolean(resolveConfigExpr(appTopLevel, 'debug', envMap, envMap.APP_DEBUG ?? false));
  const appLocale = toNonEmptyString(resolveConfigExpr(appTopLevel, 'locale', envMap, envMap.APP_LOCALE), 'en');
  const rawKey = resolveConfigExpr(appTopLevel, 'key', envMap, envMap.APP_KEY || '');
  const appKeySet = Boolean(rawKey && String(rawKey).length > 10);
  const shieldEnabled = toBoolean(resolveConfigExpr(appTopLevel, 'shield', envMap, envMap.SHIELD_ENABLED ?? false));

  const queueSource = queueClean
    ? stripNestedBraces(extractDefaultExportBody(queueClean))
    : extractObjectBlock(appClean, 'queue');
  const queueDriver = toNonEmptyString(resolveConfigExpr(queueSource, 'driver', envMap, envMap.QUEUE_DRIVER), 'memory');

  const debugEnabled = (appEnv === 'local' || appEnv === 'testing') && appDebug;
  const trackingCfg = extractTrackingConfig(trackingClean, envMap);
  const trackingMode = resolveTrackingMode(trackingCfg, debugEnabled);

  return {
    appName: toNonEmptyString(appName, ''),
    appKeySet,
    appLocale,
    appEnv,
    appDebug,
    shieldEnabled,
    queueDriver,
    trackingMode,
    trackingSource: trackingCfg !== null ? 'config' : 'debug-default',
    trackingSinks: extractTrackingSinks(trackingClean, envMap)
  };
}

function extractTrackingConfig(trackingClean, envMap) {
  if (!trackingClean) {
    if (Object.prototype.hasOwnProperty.call(envMap, 'TRACKING_MODE') && envMap.TRACKING_MODE !== '') {
      return { mode: String(envMap.TRACKING_MODE) };
    }
    return null;
  }

  const exportBool = trackingClean.match(/export\s+default\s+(true|false)\s*;?/);
  if (exportBool) return exportBool[1] === 'true';

  const exportStr = trackingClean.match(/export\s+default\s+['"`]([^'"`]+)['"`]\s*;?/);
  if (exportStr) return exportStr[1];

  const topLevel = stripNestedBraces(extractDefaultExportBody(trackingClean));
  const mode = resolveConfigExpr(topLevel, 'mode', envMap, undefined);
  const rawEnabled = resolveConfigExpr(topLevel, 'enabled', envMap, undefined);
  const enabled = rawEnabled !== undefined ? toBoolean(rawEnabled) : undefined;

  if (mode === undefined && enabled === undefined) return null;
  return { mode, enabled };
}

function extractTrackingSinks(trackingClean, envMap) {
  const sinksBlock = extractObjectBlock(trackingClean, 'sinks');
  const fileBlock = extractObjectBlock(sinksBlock, 'file');
  const otlpBlock = extractObjectBlock(sinksBlock, 'otlp');

  const fileEnabled = toBoolean(resolveConfigExpr(fileBlock, 'enabled', envMap, envMap.TRACKING_FILE_ENABLED ?? false));
  const filePath = toNonEmptyString(resolveConfigExpr(fileBlock, 'path', envMap, envMap.TRACKING_FILE_PATH), 'storage/framework/tracking/requests.ndjson');
  const otlpEnabled = toBoolean(resolveConfigExpr(otlpBlock, 'enabled', envMap, envMap.TRACKING_OTLP_ENABLED ?? false));
  const otlpEndpoint = toNonEmptyString(resolveConfigExpr(otlpBlock, 'endpoint', envMap, envMap.OTEL_EXPORTER_OTLP_ENDPOINT), 'http://localhost:4318/v1/traces');

  return {
    file: { enabled: fileEnabled, path: filePath },
    otlp: { enabled: otlpEnabled, endpoint: otlpEndpoint }
  };
}

function parseScheduledTasks(workspaceRoot) {
  const schedulePath = path.join(workspaceRoot, 'console', 'Schedule.js');
  const content = readOptionalFile(schedulePath);
  if (!content) return [];

  const clean = stripJsComments(content);
  const tasks = [];
  const taskRegex = /\.command\s*\(([^)]+)\)((?:\s*\.\s*[a-zA-Z0-9_]+\s*\([^)]*\))*)/g;
  let match;

  while ((match = taskRegex.exec(clean)) !== null) {
    const arg = match[1].trim();
    const chain = match[2] || '';
    const lineIndex = clean.slice(0, match.index).split('\n').length - 1;
    const strMatch = arg.match(/^['"`]([^'"`]+)['"`]/);
    const nameMatch = chain.match(/\.\s*name\s*\(\s*['"`]([^'"`]+)['"`]\s*\)/);
    const name = nameMatch ? nameMatch[1] : (strMatch ? strMatch[1] : 'inline-task');
    const expression = extractScheduleExpression(chain);
    tasks.push({ name, expression, file: schedulePath, line: lineIndex });
  }

  return tasks;
}

function extractScheduleExpression(chain) {
  if (!chain) return 'everyMinute';
  const callRegex = /\.\s*([a-zA-Z0-9_]+)\s*\(([^)]*)\)/g;
  let match;
  while ((match = callRegex.exec(chain)) !== null) {
    const method = match[1];
    if (method === 'name' || method === 'args') continue;
    const arg = match[2].trim();
    return arg ? `${method}(${arg})` : method;
  }
  return 'scheduled';
}

module.exports = {
  resolveAppAndTrackingConfig,
  parseScheduledTasks
};
