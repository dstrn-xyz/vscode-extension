/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

const GLOBAL_SYMBOL_SET = new Set([
  'Route',
  'Socket',
  'DB',
  'Auth',
  'Session',
  'Job',
  'Log',
  'Config',
  'Storage',
  'Tracker',
  'Mail',
  'app',
  'render',
  'json',
  'redirect',
  'back',
  'abort',
  'status',
  'cookie',
  'stream',
  'validate',
  'sanitizeBody',
  't',
  'ruby',
  'escapeHtml',
  'escapeJs'
]);

const FIXABLE_DIAGNOSTIC_CODES = new Set([
  'dframework-res-mutation',
  'dframework-missing-return',
  'dframework-unnecessary-facade-import',
  'dframework-get-element-by-id',
  'dframework-use-select',
  'dframework-use-select-all',
  'dframework-use-add-class',
  'dframework-use-remove-class',
  'dframework-use-toggle-class',
  'dframework-use-has-class',
  'dframework-use-listen',
  'dframework-use-unlisten',
  'dframework-prohibited-alert',
  'dframework-manual-locale-cookie',
  'dframework-include-data-argument',
  'dframework-manual-asset-injection',
  'dframework-missing-view',
  'dframework-unsafe-inner-html',
  'dframework-unsafe-outer-html',
  'dframework-unsafe-insert-adjacent-html',
  'dframework-prohibited-document-write'
]);

const MEMBER_CHAIN = '([a-zA-Z0-9_$]+(?:\\.[a-zA-Z0-9_$]+)*)';
const GET_ELEMENT_RE = new RegExp(`\\b(?:${MEMBER_CHAIN}\\.)?(getElementById|getElementsByClassName)\\s*\\(`, 'g');
const CLASSLIST_RE = new RegExp(`\\b${MEMBER_CHAIN}\\.classList\\.(add|remove|toggle|contains)\\s*\\(`, 'g');
const EVENT_LISTENER_RE = new RegExp(`\\b${MEMBER_CHAIN}\\.(add|remove)EventListener\\s*\\(`, 'g');
const INNER_HTML_RE = new RegExp(`\\b${MEMBER_CHAIN}\\.innerHTML\\s*(\\+=|=(?![=>]))`, 'g');
const OUTER_HTML_RE = new RegExp(`\\b${MEMBER_CHAIN}\\.outerHTML\\s*(\\+=|=(?![=>]))`, 'g');
const INSERT_ADJACENT_RE = new RegExp(`\\b${MEMBER_CHAIN}\\.insertAdjacentHTML\\s*\\(`, 'g');
const ROUTE_CALL_BEFORE_RE = /route(?:Is)?\s*\(\s*['"`]?$/;
const VIEW_CALL_BEFORE_RE = /(?:render|@include|@extends)\s*\(\s*['"`]?$/;

module.exports = {
  GLOBAL_SYMBOL_SET,
  FIXABLE_DIAGNOSTIC_CODES,
  MEMBER_CHAIN,
  GET_ELEMENT_RE,
  CLASSLIST_RE,
  EVENT_LISTENER_RE,
  INNER_HTML_RE,
  OUTER_HTML_RE,
  INSERT_ADJACENT_RE,
  ROUTE_CALL_BEFORE_RE,
  VIEW_CALL_BEFORE_RE
};
