/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

const FRONTEND_HELPERS = [
  {
    name: 'select',
    snippet: "select('${1:selector}')",
    detail: 'select(selector, scope = document)',
    documentation: 'query first matching element in document or scope\n\n```javascript\nconst btn = select(\'#submit-btn\');\n```'
  },
  {
    name: 'selectAll',
    snippet: "selectAll('${1:selector}')",
    detail: 'selectAll(selector, scope = document)',
    documentation: 'query all matching elements returned as real array\n\n```javascript\nconst items = selectAll(\'.item\');\n```'
  },
  {
    name: 'listen',
    snippet: "listen(${1:target}, '${2:click}', (e) => {\n\t$0\n})",
    detail: 'listen(target, event, callback, ...options)',
    documentation: 'attaches event listener returning unsubscribe function\n\n```javascript\nconst unlisten = listen(btn, \'click\', () => {});\n```'
  },
  {
    name: 'listenAll',
    snippet: "listenAll(${1:targets}, '${2:click}', (e) => {\n\t$0\n})",
    detail: 'listenAll(targets, event, callback, ...options)',
    documentation: 'attaches listener to an iterable collection of elements returning unsubscribe function'
  },
  {
    name: 'unlisten',
    snippet: "unlisten(${1:target}, '${2:click}', ${3:callback})",
    detail: 'unlisten(target, event, callback, ...options)',
    documentation: 'removes event listener from target'
  },
  {
    name: 'unlistenAll',
    snippet: "unlistenAll(${1:targets}, '${2:click}', ${3:callback})",
    detail: 'unlistenAll(targets, event, callback, ...options)',
    documentation: 'removes event listener from iterable list of elements'
  },
  {
    name: 'addClass',
    snippet: "addClass('${1:classNames}', ${2:element})",
    detail: 'addClass(classNames, element)',
    documentation: 'safely adds css class to dom element; accepts a space-separated string or array of class names\n\n```javascript\naddClass(\'active\', card);\naddClass([\'active\', \'visible\'], card);\n```'
  },
  {
    name: 'removeClass',
    snippet: "removeClass('${1:classNames}', ${2:element})",
    detail: 'removeClass(classNames, element)',
    documentation: 'safely removes css class from dom element; accepts a space-separated string or array of class names\n\n```javascript\nremoveClass(\'active\', card);\nremoveClass([\'active\', \'visible\'], card);\n```'
  },
  {
    name: 'toggleClass',
    snippet: "toggleClass('${1:classNames}', ${2:element})",
    detail: 'toggleClass(classNames, element, state)',
    documentation: 'toggles class presence on element with optional state flag; applies to every class when given multiple\n\n```javascript\ntoggleClass(\'open\', panel);\ntoggleClass([\'open\', \'visible\'], panel);\n```'
  },
  {
    name: 'hasClass',
    snippet: "hasClass('${1:classNames}', ${2:element})",
    detail: 'hasClass(classNames, element)',
    documentation: 'checks if element classList contains every specified class name; accepts a space-separated string or array of class names\n\n```javascript\nhasClass([\'active\', \'visible\'], card);\n```'
  },
  {
    name: 'notify',
    snippet: "notify('${1:message}')",
    detail: 'notify(content, timer = null, setupFn = null)',
    documentation: 'creates toast notification component and appends to container\n\n```javascript\nnotify(\'item saved\', 3000);\n```'
  },
  {
    name: 'modal',
    snippet: "modal('${1:content}')",
    detail: 'modal(content, setupFn = null)',
    documentation: 'creates modal dialog component and opens it\n\n```javascript\nmodal(\'<p>confirm deletion</p>\');\n```'
  },
  {
    name: 'createFragment',
    snippet: 'createFragment(${1:html})',
    detail: 'createFragment(html)',
    documentation: 'creates cached template document fragment for batch insertion'
  },
  {
    name: 'appendMany',
    snippet: 'appendMany(${1:container}, ${2:nodes})',
    detail: 'appendMany(container, ...nodes)',
    documentation: 'batches multiple element or html strings into single dom insertion'
  },
  {
    name: 'nextFrame',
    snippet: 'await nextFrame()',
    detail: 'nextFrame()',
    documentation: 'returns promise resolving after double requestAnimationFrame'
  },
  {
    name: 'sleep',
    snippet: 'await sleep(${1:1000})',
    detail: 'sleep(milliseconds)',
    documentation: 'promisified timeout delay'
  },
  {
    name: 'clipboard',
    snippet: 'clipboard(${1:text})',
    detail: 'clipboard(text)',
    documentation: 'writes string to system clipboard via navigator API'
  },
  {
    name: 'uniqueId',
    snippet: 'uniqueId(${1:8})',
    detail: 'uniqueId(length = 8)',
    documentation: 'generates random alphanumeric identifier'
  },
  {
    name: 'distance',
    snippet: 'distance(${1:a}, ${2:b})',
    detail: 'distance(a, b)',
    documentation: 'computes edit distance for strings, jaccard distance for arrays, or deep equality for objects'
  },
  {
    name: 'formatTime',
    snippet: 'formatTime(${1:seconds})',
    detail: 'formatTime(seconds)',
    documentation: 'formats numeric seconds into mm:ss timestamp string'
  },
  {
    name: 'formatDate',
    snippet: 'formatDate(${1:date})',
    detail: 'formatDate(input, includeTime = true)',
    documentation: 'formats date into yyyy-mm-dd hh:mm:ss'
  },
  {
    name: 'localizeDate',
    snippet: 'localizeDate(${1:date})',
    detail: 'localizeDate(input, includeTime = true, locale = null, timezone = null)',
    documentation: 'formats date using user local browser timezone'
  },
  {
    name: 'asyncForEach',
    snippet: 'await asyncForEach(${1:array}, async (${2:item}, ${3:index}) => {\n\t$0\n})',
    detail: 'asyncForEach(array, callback)',
    documentation: 'sequential async loop over array elements'
  },
  {
    name: 'move',
    snippet: 'move(${1:input}, ${2:from}, ${3:to})',
    detail: 'move(input, from, to)',
    documentation: 'moves element or character in array or string from one index to another'
  },
  {
    name: 'remove',
    snippet: 'remove(${1:input}, ${2:index})',
    detail: 'remove(input, index)',
    documentation: 'removes element or character at index from array or string'
  },
  {
    name: 'replace',
    snippet: 'replace(${1:input}, ${2:index}, ${3:newItem})',
    detail: 'replace(input, index, newItem)',
    documentation: 'replaces element or character at index in array or string'
  },
  {
    name: 'limit',
    snippet: 'limit(${1:input}, ${2:limit})',
    detail: 'limit(input, limit)',
    documentation: 'truncates array or string to maximum length'
  },
  {
    name: 'uniquify',
    snippet: 'uniquify(${1:input})',
    detail: 'uniquify(input)',
    documentation: 'deduplicates array items or string characters'
  },
  {
    name: 'escapeHtml',
    snippet: 'escapeHtml(${1:value})',
    detail: 'escapeHtml(value)',
    documentation: 'encodes special characters as html entities'
  },
  {
    name: 'escapeJs',
    snippet: 'escapeJs(${1:value})',
    detail: 'escapeJs(value)',
    documentation: 'escapes quotes and control characters for safe embedding in javascript'
  },
  {
    name: 'isUndefined',
    snippet: 'isUndefined(${1:value})',
    detail: 'isUndefined(value)',
    documentation: 'checks if value is undefined'
  },
  {
    name: 'isNull',
    snippet: 'isNull(${1:value})',
    detail: 'isNull(value)',
    documentation: 'checks if value is null'
  },
  {
    name: 'isBoolean',
    snippet: 'isBoolean(${1:value})',
    detail: 'isBoolean(value)',
    documentation: 'checks if value is boolean'
  },
  {
    name: 'isNumber',
    snippet: 'isNumber(${1:value})',
    detail: 'isNumber(value)',
    documentation: 'checks if value is number'
  },
  {
    name: 'isInteger',
    snippet: 'isInteger(${1:value})',
    detail: 'isInteger(value)',
    documentation: 'checks if value is integer'
  },
  {
    name: 'isString',
    snippet: 'isString(${1:value})',
    detail: 'isString(value)',
    documentation: 'checks if value is string'
  },
  {
    name: 'isEmpty',
    snippet: 'isEmpty(${1:value})',
    detail: 'isEmpty(value)',
    documentation: 'checks if value is empty (undefined, null, empty string, array, or object)'
  },
  {
    name: 'isFunction',
    snippet: 'isFunction(${1:value})',
    detail: 'isFunction(value)',
    documentation: 'checks if value is callable function'
  },
  {
    name: 'isArray',
    snippet: 'isArray(${1:value})',
    detail: 'isArray(value)',
    documentation: 'checks if value is array'
  },
  {
    name: 'isObject',
    snippet: 'isObject(${1:value})',
    detail: 'isObject(value)',
    documentation: 'checks if value is plain object'
  },
  {
    name: 'hasValue',
    snippet: 'hasValue(${1:value})',
    detail: 'hasValue(value)',
    documentation: 'checks if value is not empty, null, or undefined'
  },
  {
    name: 'random',
    snippet: 'random(${1:min}, ${2:max})',
    detail: 'random(min, max)',
    documentation: 'generates random integer between min and max inclusive'
  },
  {
    name: 'Storage',
    snippet: 'Storage',
    detail: 'Storage client facade',
    documentation: 'browser localStorage JSON wrapper (Storage.get, Storage.set, Storage.remove, Storage.clear)'
  },
  {
    name: 'dMotion',
    snippet: 'dMotion',
    detail: 'dMotion animation controller',
    documentation: 'element morphing and transition controller (dMotion.transition, dMotion.listen, dMotion.get)'
  },
  {
    name: 'dSPA',
    snippet: 'dSPA.navigate(${1:url})',
    detail: 'dSPA client router',
    documentation: 'client single page navigation and dom morphing controller'
  },
  {
    name: 'dComponent',
    snippet: 'dComponent.define(${1:Class})',
    detail: 'dComponent web component base',
    documentation: 'base class for custom elements with reactive state and forms'
  },
  {
    name: 'haptic',
    snippet: "haptic('${1|selection,impact,success,warning,error,heavy,light,medium,rigid,soft,vibrate|}'${2:, target})",
    detail: 'haptic(type = "selection", target = null)',
    documentation: 'triggers tactile vibration feedback on mobile devices with deduplication and container opt out\n\n```javascript\nhaptic(\'selection\');\nhaptic(\'error\', inputElement);\n```'
  }
];

module.exports = { FRONTEND_HELPERS };
