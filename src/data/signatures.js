/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

const SIGNATURES = {
  render: {
    label: 'render(view, data = {})',
    documentation: 'compiles and renders a view template with supplied data payload, set the status first with status(code) when needed e.g. return status(201).render(view, data)',
    parameters: [
      { label: 'view', documentation: 'dot or slash notation path to template relative to views directory' },
      { label: 'data', documentation: 'object containing variables exposed to template scope' }
    ]
  },
  json: {
    label: 'json(data)',
    documentation: 'serializes payload to application json response, set the status first with status(code) when needed e.g. return status(201).json(data)',
    parameters: [
      { label: 'data', documentation: 'object or array to serialize as json' }
    ]
  },
  redirect: {
    label: 'redirect(url, code = 302, force = false)',
    documentation: 'navigates to url compatible with dspa and standard browsers',
    parameters: [
      { label: 'url', documentation: 'destination route url or path' },
      { label: 'code', documentation: 'http redirect status code defaults to 302' },
      { label: 'force', documentation: 'when true forces full page reload bypassing dspa' }
    ]
  },
  back: {
    label: 'back(fallback = "/", code = 302, force = false)',
    documentation: 'redirects back to previous referer or fallback url',
    parameters: [
      { label: 'fallback', documentation: 'fallback path if referer header is absent' },
      { label: 'code', documentation: 'http status code defaults to 302' },
      { label: 'force', documentation: 'force hard browser reload' }
    ]
  },
  abort: {
    label: 'abort(code = 500, message = null)',
    documentation: 'terminates request and sends http error response',
    parameters: [
      { label: 'code', documentation: 'http error status code e.g. 401 403 404 422 500' },
      { label: 'message', documentation: 'optional error message string' }
    ]
  },
  status: {
    label: 'status(code)',
    documentation: 'sets response status and returns chainable builder',
    parameters: [
      { label: 'code', documentation: 'http status code number' }
    ]
  },
    cookie: {
    label: 'cookie(name, value, options = {})',
    documentation: 'attaches cookie header to response',
    parameters: [
      { label: 'name', documentation: 'cookie name string' },
      { label: 'value', documentation: 'cookie value payload' },
      { label: 'options', documentation: 'settings object including httpOnly secure maxAge sameSite path' }
    ]
  },
  next: {
    label: 'next(data = {})',
    documentation: 'passes execution to next middleware; merges data payload onto req and view templates',
    parameters: [
      { label: 'data', documentation: 'optional object payload to merge onto req and inject into view templates' }
    ]
  },
  stream: {
    label: 'stream(writer)',
    documentation: 'streams response chunks with backpressure management',
    parameters: [
      { label: 'writer', documentation: 'synchronous or async function receiving write and close callbacks' }
    ]
  },
  route: {
    label: 'route(name, params = {})',
    documentation: 'generates url from named route with parameter substitution',
    parameters: [
      { label: 'name', documentation: 'registered route identifier e.g. users.show' },
      { label: 'params', documentation: 'object containing route segment replacements' }
    ]
  },
  routeIs: {
    label: 'routeIs(name, params = {})',
    documentation: 'verifies if active route matches identifier or wildcard pattern',
    parameters: [
      { label: 'name', documentation: 'route name or pattern e.g. admin.*' },
      { label: 'params', documentation: 'optional route parameter constraints' }
    ]
  },
  url: {
    label: 'url(path, params = {})',
    documentation: 'builds url string replacing parameterized segments',
    parameters: [
      { label: 'path', documentation: 'path template containing :param segments' },
      { label: 'params', documentation: 'parameter values to substitute' }
    ]
  },
  asset: {
    label: 'asset(path)',
    documentation: 'returns root relative asset path with cache bust signature',
    parameters: [
      { label: 'path', documentation: 'relative asset path inside public directory' }
    ]
  },
  storage: {
    label: 'storage(path)',
    documentation: 'returns public storage asset url',
    parameters: [
      { label: 'path', documentation: 'relative path in storage public disk' }
    ]
  },
  old: {
    label: 'old(field, defaultValue = "")',
    documentation: 'retrieves flashed input value from previous request',
    parameters: [
      { label: 'field', documentation: 'form input field key' },
      { label: 'defaultValue', documentation: 'fallback value when field not found' }
    ]
  },
  'req.input': {
    label: 'req.input(key = null, fallback = null)',
    documentation: 'retrieves unified request input across params, parsed body, and query string',
    parameters: [
      { label: 'key', documentation: 'input key string or null to return all inputs' },
      { label: 'fallback', documentation: 'fallback value when key is not present' }
    ]
  },
  'req.all': {
    label: 'req.all()',
    documentation: 'retrieves all unified request inputs from params, parsed body, and query string',
    parameters: []
  },
  input: {
    label: 'input(key = null, fallback = null)',
    documentation: 'retrieves unified request input across params, parsed body, and query string',
    parameters: [
      { label: 'key', documentation: 'input key string or null to return all inputs' },
      { label: 'fallback', documentation: 'fallback value when key is not present' }
    ]
  },
  validate: {
    label: 'validate(dataOrReq, rules, customMessages = {})',
    documentation: 'validates input and returns validator instance with passes and errors',
    parameters: [
      { label: 'dataOrReq', documentation: 'payload object or incoming request instance' },
      { label: 'rules', documentation: 'rule definitions object e.g. { email: "required|email" }' },
      { label: 'customMessages', documentation: 'optional custom error strings' }
    ]
  },
  sanitizeBody: {
    label: 'sanitizeBody(data, fieldDefs)',
    documentation: 'casts input payload attributes based on type definitions',
    parameters: [
      { label: 'data', documentation: 'raw input data object' },
      { label: 'fieldDefs', documentation: 'type definitions e.g. { age: "integer", active: "boolean" }' }
    ]
  },
  t: {
    label: 't(key, params = {}, fallback = "")',
    documentation: 'reads translation string from lang directory with furigana and parameter support',
    parameters: [
      { label: 'key', documentation: 'translation key in file.key format' },
      { label: 'params', documentation: 'variables to interpolate into placeholder slots' },
      { label: 'fallback', documentation: 'fallback string if translation is missing' }
    ]
  },
  ruby: {
    label: 'ruby(base, reading)',
    documentation: 'generates html ruby tag or parses bracketed furigana text',
    parameters: [
      { label: 'base', documentation: 'kanji base characters or bracketed string' },
      { label: 'reading', documentation: 'kana reading characters' }
    ]
  },
  'Route.get': {
    label: 'Route.get(path, action)',
    documentation: 'registers a get route handler',
    parameters: [
      { label: 'path', documentation: 'route uri path pattern e.g. /users/:id' },
      { label: 'action', documentation: 'controller method string e.g. UserController@index or callback' }
    ]
  },
  'Route.post': {
    label: 'Route.post(path, action)',
    documentation: 'registers a post route handler',
    parameters: [
      { label: 'path', documentation: 'route uri path pattern' },
      { label: 'action', documentation: 'controller action string or handler function' }
    ]
  },
  'Route.put': {
    label: 'Route.put(path, action)',
    documentation: 'registers a put route handler',
    parameters: [
      { label: 'path', documentation: 'route uri path pattern' },
      { label: 'action', documentation: 'controller action string or handler function' }
    ]
  },
  'Route.delete': {
    label: 'Route.delete(path, action)',
    documentation: 'registers a delete route handler',
    parameters: [
      { label: 'path', documentation: 'route uri path pattern' },
      { label: 'action', documentation: 'controller action string or handler function' }
    ]
  },
  'Route.patch': {
    label: 'Route.patch(path, action)',
    documentation: 'registers a patch route handler',
    parameters: [
      { label: 'path', documentation: 'route uri path pattern' },
      { label: 'action', documentation: 'controller action string or handler function' }
    ]
  },
  'Route.head': {
    label: 'Route.head(path, action)',
    documentation: 'registers a head route handler',
    parameters: [
      { label: 'path', documentation: 'route uri path pattern' },
      { label: 'action', documentation: 'controller action string or handler function' }
    ]
  },
  'Route.group': {
    label: 'Route.group(attributes, callback)',
    documentation: 'creates a route group sharing prefix, middleware, domain, port, basicAuth, shield, or csrf attributes',
    parameters: [
      { label: 'attributes', documentation: 'group configuration { prefix, middleware, shield, csrf, domain, port, basicAuth, name, as }' },
      { label: 'callback', documentation: 'function receiving the router instance to define nested routes' }
    ]
  },
  'Route.prefix': {
    label: 'Route.prefix(prefixString, callback = null)',
    documentation: 'prefixes routes with a shared path segment or creates a chainable group builder',
    parameters: [
      { label: 'prefixString', documentation: 'path prefix string e.g. /api or /admin' },
      { label: 'callback', documentation: 'optional group callback function' }
    ]
  },
  'Route.shield': {
    label: 'Route.shield(enable = true, callback = null)',
    documentation: 'enables or disables shield proof of work security challenge on subsequent routes or route group',
    parameters: [
      { label: 'enable', documentation: 'boolean indicating if shield protection is active (defaults to true)' },
      { label: 'callback', documentation: 'optional group callback function' }
    ]
  },
  'Route.csrf': {
    label: 'Route.csrf(enable = true, callback = null)',
    documentation: 'enables or disables csrf token verification on subsequent routes or route group',
    parameters: [
      { label: 'enable', documentation: 'boolean indicating if csrf protection is active (defaults to true)' },
      { label: 'callback', documentation: 'optional group callback function' }
    ]
  },
  'Route.track': {
    label: 'Route.track(enable = true, callback = null)',
    documentation: 'enables or disables request tracking with correlation id on subsequent routes or route group',
    parameters: [
      { label: 'enable', documentation: 'boolean or mode indicating if request tracking is active (defaults to true)' },
      { label: 'callback', documentation: 'optional group callback function' }
    ]
  },
  'Route.domain': {
    label: 'Route.domain(domainPattern, callback = null)',
    documentation: 'restricts routes to a specific domain or subdomain pattern',
    parameters: [
      { label: 'domainPattern', documentation: 'domain pattern string e.g. api.example.com or :tenant.app.com' },
      { label: 'callback', documentation: 'optional group callback function' }
    ]
  },
  'Route.port': {
    label: 'Route.port(portValue, callback = null)',
    documentation: 'restricts routes to a specific listening port',
    parameters: [
      { label: 'portValue', documentation: 'port number e.g. 8080' },
      { label: 'callback', documentation: 'optional group callback function' }
    ]
  },
  'Route.middleware': {
    label: 'Route.middleware(fn)',
    documentation: 'chains middleware before subsequent route definitions or creates a chainable group builder',
    parameters: [
      { label: 'fn', documentation: 'middleware string e.g. AuthMiddleware@requireAuth or middleware function' }
    ]
  },
  'Route.basicAuth': {
    label: 'Route.basicAuth(optionsOrUser, password = null, realm = null, callback = null)',
    documentation: 'protects subsequent routes or route group with basic HTTP authentication',
    parameters: [
      { label: 'optionsOrUser', documentation: 'credentials object { user, pass, realm }, username string, validator function, or group callback' },
      { label: 'password', documentation: 'optional password string when first argument was username' },
      { label: 'realm', documentation: 'optional authentication realm string' },
      { label: 'callback', documentation: 'optional group callback function' }
    ]
  },
  'Route.where': {
    label: 'where(name, pattern)',
    documentation: 'constrains route parameter using regular expression or validator function',
    parameters: [
      { label: 'name', documentation: 'parameter name string or key-pattern constraint object' },
      { label: 'pattern', documentation: 'regular expression string, RegExp instance, or validator function' }
    ]
  },
  'Socket.on': {
    label: 'Socket.on(event, handler)',
    documentation: 'registers a websocket event handler',
    parameters: [
      { label: 'event', documentation: 'websocket event name' },
      { label: 'handler', documentation: 'controller method string or async handler' }
    ]
  },
  'Socket.broadcast': {
    label: 'Socket.broadcast(event, payload, excludeWs = null)',
    documentation: 'broadcasts event and payload to all connected clients',
    parameters: [
      { label: 'event', documentation: 'event name identifier' },
      { label: 'payload', documentation: 'serializable data payload' },
      { label: 'excludeWs', documentation: 'optional websocket connection to exclude from broadcast' }
    ]
  },
  'Socket.toUser': {
    label: 'Socket.toUser(userId, event, payload)',
    documentation: 'sends websocket event to all connections owned by user id',
    parameters: [
      { label: 'userId', documentation: 'target user identifier' },
      { label: 'event', documentation: 'event name identifier' },
      { label: 'payload', documentation: 'data payload' }
    ]
  },
  'Socket.to': {
    label: 'Socket.to(ws, event, payload)',
    documentation: 'sends websocket event directly to specific connection instance',
    parameters: [
      { label: 'ws', documentation: 'target websocket connection instance' },
      { label: 'event', documentation: 'event name identifier' },
      { label: 'payload', documentation: 'data payload' }
    ]
  },
  'Socket.toUsers': {
    label: 'Socket.toUsers(userIds, event, payload)',
    documentation: 'sends websocket event to multiple user ids or models',
    parameters: [
      { label: 'userIds', documentation: 'array of target user identifiers or models' },
      { label: 'event', documentation: 'event name identifier' },
      { label: 'payload', documentation: 'data payload' }
    ]
  },
  'Socket.toSession': {
    label: 'Socket.toSession(sessionId, event, payload)',
    documentation: 'sends websocket event to all connections matching session id',
    parameters: [
      { label: 'sessionId', documentation: 'target session identifier string' },
      { label: 'event', documentation: 'event name identifier' },
      { label: 'payload', documentation: 'data payload' }
    ]
  },
  'Socket.guard': {
    label: 'Socket.guard(name)',
    documentation: 'scopes targeted delivery to a specific authentication guard',
    parameters: [
      { label: 'name', documentation: 'guard name identifier string' }
    ]
  },
  'Socket.toGuardUser': {
    label: 'Socket.toGuardUser(guardName, userId, event, payload)',
    documentation: 'sends websocket event to specific user on named authentication guard',
    parameters: [
      { label: 'guardName', documentation: 'guard name identifier string' },
      { label: 'userId', documentation: 'target user identifier or model' },
      { label: 'event', documentation: 'event name identifier' },
      { label: 'payload', documentation: 'data payload' }
    ]
  },
  'Socket.toGuardUsers': {
    label: 'Socket.toGuardUsers(guardName, userIds, event, payload)',
    documentation: 'sends websocket event to multiple users on named authentication guard',
    parameters: [
      { label: 'guardName', documentation: 'guard name identifier string' },
      { label: 'userIds', documentation: 'array of target user identifiers or models' },
      { label: 'event', documentation: 'event name identifier' },
      { label: 'payload', documentation: 'data payload' }
    ]
  },
  'Socket.revokeUser': {
    label: 'Socket.revokeUser(userId, guardName = null)',
    documentation: 'closes active websocket connections for user across all or specified guards',
    parameters: [
      { label: 'userId', documentation: 'target user identifier or model' },
      { label: 'guardName', documentation: 'optional authentication guard name identifier string' }
    ]
  },
  'DB.table': {
    label: 'DB.table(name)',
    documentation: 'returns fluent query builder instance for specified table',
    parameters: [
      { label: 'name', documentation: 'database table name string' }
    ]
  },
  'DB.query': {
    label: 'DB.query(sql, bindings = [], options = {})',
    documentation: 'executes parameterized raw sql query with security bindings',
    parameters: [
      { label: 'sql', documentation: 'sql query string with ? parameter placeholders' },
      { label: 'bindings', documentation: 'array of values bound to question marks' },
      { label: 'options', documentation: 'optional query options object' }
    ]
  },
  'DB.insert': {
    label: 'DB.insert(table, data, options = {})',
    documentation: 'inserts row or rows into specified table',
    parameters: [
      { label: 'table', documentation: 'database table name' },
      { label: 'data', documentation: 'object or array of objects to insert' },
      { label: 'options', documentation: 'optional insert options object' }
    ]
  },
  'Auth.check': {
    label: 'Auth.check()',
    documentation: 'returns true if a user is currently authenticated',
    parameters: []
  },
  'Auth.user': {
    label: 'Auth.user()',
    documentation: 'returns authenticated user model instance or null',
    parameters: []
  },
  'Auth.id': {
    label: 'Auth.id()',
    documentation: 'returns primary key of current authenticated user',
    parameters: []
  },
  'Auth.guard': {
    label: 'Auth.guard(guardName)',
    documentation: 'selects configured authentication guard',
    parameters: [
      { label: 'guardName', documentation: 'guard name string e.g. web or api' }
    ]
  },
  'Auth.login': {
    label: 'Auth.login(user, data = {}, permanent = false)',
    documentation: 'logs in user model and creates session',
    parameters: [
      { label: 'user', documentation: 'user model or user id to authenticate' },
      { label: 'data', documentation: 'additional session data payload' },
      { label: 'permanent', documentation: 'remember me persistent session flag' }
    ]
  },
  'Auth.logout': {
    label: 'Auth.logout()',
    documentation: 'terminates user session and clears authentication cookie',
    parameters: []
  },
  'Session.get': {
    label: 'Session.get(key, fallback = null)',
    documentation: 'retrieves stored value from session',
    parameters: [
      { label: 'key', documentation: 'session item key' },
      { label: 'fallback', documentation: 'fallback if key does not exist' }
    ]
  },
  'Session.set': {
    label: 'Session.set(key, value)',
    documentation: 'stores a key value pair in session',
    parameters: [
      { label: 'key', documentation: 'session key or object payload' },
      { label: 'value', documentation: 'serializable value to store' }
    ]
  },
  'Session.put': {
    label: 'Session.put(key, value)',
    documentation: 'stores a key value pair in session (deprecated: use set instead)',
    parameters: [
      { label: 'key', documentation: 'session key' },
      { label: 'value', documentation: 'serializable value to store' }
    ]
  },
  'Session.permanent': {
    label: 'Session.permanent(key, value)',
    documentation: 'stores data in session with a long lived 10 year cookie',
    parameters: [
      { label: 'key', documentation: 'session item key or object of key value pairs' },
      { label: 'value', documentation: 'serializable value to store when key is a string' }
    ]
  },
  'Session.flash': {
    label: 'Session.flash(key, value)',
    documentation: 'stores temporary flash item valid for next request only',
    parameters: [
      { label: 'key', documentation: 'flash key' },
      { label: 'value', documentation: 'flash value' }
    ]
  },
  'Session.forget': {
    label: 'Session.forget(key)',
    documentation: 'removes specific key from session (or destroys session if key omitted)',
    parameters: [
      { label: 'key', documentation: 'optional session key to delete' }
    ]
  },
  'Session.flush': {
    label: 'Session.flush()',
    documentation: 'clears all stored session data',
    parameters: []
  },
  'Session.all': {
    label: 'Session.all()',
    documentation: 'retrieves all key value pairs in the active session',
    parameters: []
  },
  'Session.has': {
    label: 'Session.has(key)',
    documentation: 'checks if active session contains key',
    parameters: [
      { label: 'key', documentation: 'session key to check' }
    ]
  },
  'Session.id': {
    label: 'Session.id(newId = null)',
    documentation: 'retrieves or sets the active session identifier',
    parameters: [
      { label: 'newId', documentation: 'optional new session identifier' }
    ]
  },
  'Session.regenerate': {
    label: 'Session.regenerate(preserveData = true)',
    documentation: 'regenerates session id to prevent fixation attacks',
    parameters: [
      { label: 'preserveData', documentation: 'whether to keep existing session payload (default true)' }
    ]
  },
  'Job.dispatch': {
    label: 'Job.dispatch(jobName, payload = {}, options = {})',
    documentation: 'queues background job to worker thread pool with optional timeout, tries, backoff, trackingId, and log',
    parameters: [
      { label: 'jobName', documentation: 'job class name string e.g. SendEmailJob' },
      { label: 'payload', documentation: 'serializable arguments passed to job handler' },
      { label: 'options', documentation: 'optional configuration: timeout (ms), tries (count), backoff (base ms), trackingId (string), log (boolean)' }
    ]
  },
  'Config.get': {
    label: 'Config.get(key, fallback = null)',
    documentation: 'retrieves configuration value using dot notation',
    parameters: [
      { label: 'key', documentation: 'configuration key e.g. app.name' },
      { label: 'fallback', documentation: 'fallback value when missing' }
    ]
  },
  'Tracker.capture': {
    label: 'Tracker.capture(err = null, explicitStatus = null)',
    documentation: 'captures in progress request telemetry snapshot and exports to sinks',
    parameters: [
      { label: 'err', documentation: 'optional Error instance to record' },
      { label: 'explicitStatus', documentation: 'optional explicit HTTP status code' }
    ]
  },
  'Tracker.sink': {
    label: 'Tracker.sink(name, optionsOrHandler)',
    documentation: 'registers an export sink for telemetry and request spans',
    parameters: [
      { label: 'name', documentation: 'sink name string or sink instance' },
      { label: 'optionsOrHandler', documentation: 'sink options object or handler function' }
    ]
  },
  'Tracker.hasSinks': {
    label: 'Tracker.hasSinks()',
    documentation: 'returns true if one or more export sinks are registered',
    parameters: []
  },
  'Tracker.drain': {
    label: 'Tracker.drain(timeout = 5000)',
    documentation: 'flushes and drains all registered telemetry export sinks',
    parameters: [
      { label: 'timeout', documentation: 'drain timeout in milliseconds' }
    ]
  },
  'Tracker.export': {
    label: 'Tracker.export(snapshot)',
    documentation: 'exports a completed request record across registered sinks',
    parameters: [
      { label: 'snapshot', documentation: 'captured request telemetry snapshot' }
    ]
  },
  'Mail.mailer': {
    label: 'Mail.mailer(name)',
    documentation: 'selects a specific configured mailer transport',
    parameters: [
      { label: 'name', documentation: 'configured mailer name in config/mail.js' }
    ]
  },
  'Mail.to': {
    label: 'Mail.to(recipient)',
    documentation: 'specifies the recipient email address',
    parameters: [
      { label: 'recipient', documentation: 'recipient email string or array of emails' }
    ]
  },
  'Mail.send': {
    label: 'Mail.send(message)',
    documentation: 'delivers email message object directly',
    parameters: [
      { label: 'message', documentation: 'message payload object with to, subject, and text, html, or view' }
    ]
  },
  'Mail.raw': {
    label: 'Mail.raw(text, options = {})',
    documentation: 'sends plain text email directly',
    parameters: [
      { label: 'text', documentation: 'plain text body content' },
      { label: 'options', documentation: 'delivery options (to, subject)' }
    ]
  },
  'Mail.fake': {
    label: 'Mail.fake()',
    documentation: 'fakes mail transport for testing assertions',
    parameters: []
  },
  'Mail.restore': {
    label: 'Mail.restore()',
    documentation: 'restores original mail transport from fake',
    parameters: []
  },
  'Mail.assertSent': {
    label: 'Mail.assertSent(criteria)',
    documentation: 'asserts email was sent matching template or predicate',
    parameters: [
      { label: 'criteria', documentation: 'template name string or predicate callback' }
    ]
  },
  'Mail.assertQueued': {
    label: 'Mail.assertQueued(criteria)',
    documentation: 'asserts email was queued matching template or predicate',
    parameters: [
      { label: 'criteria', documentation: 'template name string or predicate callback' }
    ]
  },
  'Mail.assertNothingSent': {
    label: 'Mail.assertNothingSent()',
    documentation: 'asserts no email was sent or queued during test',
    parameters: []
  },
  'Mail.assertSentCount': {
    label: 'Mail.assertSentCount(expectedCount)',
    documentation: 'asserts specific count of emails were sent',
    parameters: [
      { label: 'expectedCount', documentation: 'expected number of sent emails' }
    ]
  },
  'Tester.route': {
    label: 'Tester.route(name, params = {}, payload = null, headers = {})',
    documentation: 'executes request against named route in test environment',
    parameters: [
      { label: 'name', documentation: 'registered named route identifier' },
      { label: 'params', documentation: 'parameter substitution object' },
      { label: 'payload', documentation: 'optional request payload body' },
      { label: 'headers', documentation: 'optional request headers object' }
    ]
  },
  'Tester.get': {
    label: 'Tester.get(uri, headers = {})',
    documentation: 'executes get request in test environment',
    parameters: [
      { label: 'uri', documentation: 'target route path or url' },
      { label: 'headers', documentation: 'optional request headers object' }
    ]
  },
  'Tester.post': {
    label: 'Tester.post(uri, data = {}, headers = {})',
    documentation: 'executes post request with payload in test environment',
    parameters: [
      { label: 'uri', documentation: 'target route path or url' },
      { label: 'data', documentation: 'request body payload' },
      { label: 'headers', documentation: 'optional request headers object' }
    ]
  },
  'Tester.put': {
    label: 'Tester.put(uri, data = {}, headers = {})',
    documentation: 'executes put request with payload in test environment',
    parameters: [
      { label: 'uri', documentation: 'target route path or url' },
      { label: 'data', documentation: 'request body payload' },
      { label: 'headers', documentation: 'optional request headers object' }
    ]
  },
  'Tester.patch': {
    label: 'Tester.patch(uri, data = {}, headers = {})',
    documentation: 'executes patch request with payload in test environment',
    parameters: [
      { label: 'uri', documentation: 'target route path or url' },
      { label: 'data', documentation: 'request body payload' },
      { label: 'headers', documentation: 'optional request headers object' }
    ]
  },
  'Tester.delete': {
    label: 'Tester.delete(uri, data = {}, headers = {})',
    documentation: 'executes delete request with payload in test environment',
    parameters: [
      { label: 'uri', documentation: 'target route path or url' },
      { label: 'data', documentation: 'optional request body payload' },
      { label: 'headers', documentation: 'optional request headers object' }
    ]
  },
  'Tester.head': {
    label: 'Tester.head(uri, headers = {})',
    documentation: 'executes head request in test environment',
    parameters: [
      { label: 'uri', documentation: 'target route path or url' },
      { label: 'headers', documentation: 'optional request headers object' }
    ]
  },
  'Tester.options': {
    label: 'Tester.options(uri, headers = {})',
    documentation: 'executes options request in test environment',
    parameters: [
      { label: 'uri', documentation: 'target route path or url' },
      { label: 'headers', documentation: 'optional request headers object' }
    ]
  },
  'Tester.call': {
    label: 'Tester.call(handler, options = {})',
    documentation: 'executes controller or middleware handler directly in test environment',
    parameters: [
      { label: 'handler', documentation: 'handler string identifier e.g. Controller@action' },
      { label: 'options', documentation: 'call options including uri, params, headers, and payload' }
    ]
  },
  'Tester.withHeaders': {
    label: 'Tester.withHeaders(headers)',
    documentation: 'attaches headers to subsequent test requests',
    parameters: [
      { label: 'headers', documentation: 'request headers object' }
    ]
  },
  'Tester.withCookies': {
    label: 'Tester.withCookies(cookies)',
    documentation: 'attaches cookies to subsequent test requests',
    parameters: [
      { label: 'cookies', documentation: 'request cookies object' }
    ]
  },
  'Tester.withoutCsrf': {
    label: 'Tester.withoutCsrf()',
    documentation: 'disables csrf verification for subsequent test requests',
    parameters: []
  },
  'Tester.fake': {
    label: 'Tester.fake(options)',
    documentation: 'fakes a subsystem (jobs, queue, socket) for assertions',
    parameters: [
      { label: 'options', documentation: 'service name string, array of services, or options object' }
    ]
  },
  'Tester.actingAs': {
    label: 'Tester.actingAs(user, guard = null)',
    documentation: 'authenticates as user for subsequent test requests',
    parameters: [
      { label: 'user', documentation: 'user model or identifier' },
      { label: 'guard', documentation: 'optional authentication guard name' }
    ]
  },
  'Tester.assertDatabaseHas': {
    label: 'Tester.assertDatabaseHas(table, criteria)',
    documentation: 'asserts database table contains matching record',
    parameters: [
      { label: 'table', documentation: 'database table name' },
      { label: 'criteria', documentation: 'column key-value criteria object' }
    ]
  },
  'Tester.assertDatabaseMissing': {
    label: 'Tester.assertDatabaseMissing(table, criteria)',
    documentation: 'asserts database table does not contain matching record',
    parameters: [
      { label: 'table', documentation: 'database table name' },
      { label: 'criteria', documentation: 'column key-value criteria object' }
    ]
  },
  'Tester.assertDatabaseCount': {
    label: 'Tester.assertDatabaseCount(table, count)',
    documentation: 'asserts database table has expected record count',
    parameters: [
      { label: 'table', documentation: 'database table name' },
      { label: 'count', documentation: 'expected integer count' }
    ]
  },
  'Tester.useDatabaseTransactions': {
    label: 'Tester.useDatabaseTransactions()',
    documentation: 'wraps tests in auto-rolling-back database transactions',
    parameters: []
  },
  'Tester.withoutDatabaseTransactions': {
    label: 'Tester.withoutDatabaseTransactions()',
    documentation: 'disables automatic database transactions for subsequent tests',
    parameters: []
  },
  'Tester.useTransaction': {
    label: 'Tester.useTransaction(fn)',
    documentation: 'executes callback inside auto-rolling-back database transaction',
    parameters: [
      { label: 'fn', documentation: 'async callback function' }
    ]
  },
  'Tester.migrate': {
    label: 'Tester.migrate()',
    documentation: 'runs pending database migrations in test environment',
    parameters: []
  },
  'Tester.rollback': {
    label: 'Tester.rollback()',
    documentation: 'rolls back database migrations in test environment',
    parameters: []
  },
  'Tester.seed': {
    label: 'Tester.seed(seeder = null)',
    documentation: 'executes database seeders in test environment',
    parameters: [
      { label: 'seeder', documentation: 'optional specific seeder class name' }
    ]
  },
  'Tester.fakeJobs': {
    label: 'Tester.fakeJobs()',
    documentation: 'fakes the job queue for assertions',
    parameters: []
  },
  'Tester.fakeSocket': {
    label: 'Tester.fakeSocket()',
    documentation: 'fakes websocket broadcasts for assertions',
    parameters: []
  },
  'Tester.fakeMail': {
    label: 'Tester.fakeMail()',
    documentation: 'fakes the mail transport for assertions in test client',
    parameters: []
  },
  'Tester.restore': {
    label: 'Tester.restore()',
    documentation: 'restores all faked services and resets test client state',
    parameters: []
  },
  'Tester.assertDispatched': {
    label: 'Tester.assertDispatched(jobName, callback = null)',
    documentation: 'asserts job was dispatched, optionally matching payload predicate',
    parameters: [
      { label: 'jobName', documentation: 'job class name' },
      { label: 'callback', documentation: 'optional predicate callback or count' }
    ]
  },
  'Tester.assertNotDispatched': {
    label: 'Tester.assertNotDispatched(jobName, callback = null)',
    documentation: 'asserts job was not dispatched',
    parameters: [
      { label: 'jobName', documentation: 'job class name' },
      { label: 'callback', documentation: 'optional predicate callback' }
    ]
  },
  'Tester.assertDispatchedTimes': {
    label: 'Tester.assertDispatchedTimes(jobName, times = 1)',
    documentation: 'asserts job was dispatched specified number of times',
    parameters: [
      { label: 'jobName', documentation: 'job class name' },
      { label: 'times', documentation: 'expected dispatch count' }
    ]
  },
  'Tester.assertNothingDispatched': {
    label: 'Tester.assertNothingDispatched()',
    documentation: 'asserts no background jobs were dispatched',
    parameters: []
  },
  'Tester.assertBroadcast': {
    label: 'Tester.assertBroadcast(event, callback = null)',
    documentation: 'asserts websocket event was broadcast to all clients',
    parameters: [
      { label: 'event', documentation: 'broadcast event name' },
      { label: 'callback', documentation: 'optional predicate callback' }
    ]
  },
  'Tester.assertNotBroadcast': {
    label: 'Tester.assertNotBroadcast(event, callback = null)',
    documentation: 'asserts websocket event was not broadcast',
    parameters: [
      { label: 'event', documentation: 'broadcast event name' },
      { label: 'callback', documentation: 'optional predicate callback' }
    ]
  },
  'Tester.assertSentToUser': {
    label: 'Tester.assertSentToUser(userId, event, callback = null)',
    documentation: 'asserts websocket event was sent to specific user',
    parameters: [
      { label: 'userId', documentation: 'target user identifier or model' },
      { label: 'event', documentation: 'event name' },
      { label: 'callback', documentation: 'optional predicate callback' }
    ]
  },
  'Tester.assertNotSentToUser': {
    label: 'Tester.assertNotSentToUser(userId, event, callback = null)',
    documentation: 'asserts websocket event was not sent to specific user',
    parameters: [
      { label: 'userId', documentation: 'target user identifier or model' },
      { label: 'event', documentation: 'event name' },
      { label: 'callback', documentation: 'optional predicate callback' }
    ]
  },
  'Tester.assertSentToSession': {
    label: 'Tester.assertSentToSession(sessionId, event, callback = null)',
    documentation: 'asserts websocket event was sent to specific session',
    parameters: [
      { label: 'sessionId', documentation: 'target session identifier' },
      { label: 'event', documentation: 'event name' },
      { label: 'callback', documentation: 'optional predicate callback' }
    ]
  },
  'Tester.assertNotSentToSession': {
    label: 'Tester.assertNotSentToSession(sessionId, event, callback = null)',
    documentation: 'asserts websocket event was not sent to specific session',
    parameters: [
      { label: 'sessionId', documentation: 'target session identifier' },
      { label: 'event', documentation: 'event name' },
      { label: 'callback', documentation: 'optional predicate callback' }
    ]
  },
  'Tester.assertSent': {
    label: 'Tester.assertSent(event, callback = null)',
    documentation: 'asserts websocket event was sent across any channel',
    parameters: [
      { label: 'event', documentation: 'event name' },
      { label: 'callback', documentation: 'optional predicate callback' }
    ]
  },
  'Tester.assertNotSent': {
    label: 'Tester.assertNotSent(event, callback = null)',
    documentation: 'asserts websocket event was not sent across any channel',
    parameters: [
      { label: 'event', documentation: 'event name' },
      { label: 'callback', documentation: 'optional predicate callback' }
    ]
  },
  'Tester.assertSentTimes': {
    label: 'Tester.assertSentTimes(event, count)',
    documentation: 'asserts websocket event was sent specified number of times',
    parameters: [
      { label: 'event', documentation: 'event name' },
      { label: 'count', documentation: 'expected event count' }
    ]
  },
  'Tester.assertNothingSent': {
    label: 'Tester.assertNothingSent()',
    documentation: 'asserts no websocket events were emitted',
    parameters: []
  },
  'Tester.assertRevoked': {
    label: 'Tester.assertRevoked(userId, guardName = null)',
    documentation: 'asserts user websocket session was revoked',
    parameters: [
      { label: 'userId', documentation: 'target user identifier or model' },
      { label: 'guardName', documentation: 'optional guard name' }
    ]
  },
  'Tester.dispatched': {
    label: 'Tester.dispatched(job = null, callback = null)',
    documentation: 'retrieves dispatched jobs matching filter',
    parameters: [
      { label: 'job', documentation: 'optional job class name' },
      { label: 'callback', documentation: 'optional predicate callback' }
    ]
  },
  'Tester.sent': {
    label: 'Tester.sent(event = null, callback = null)',
    documentation: 'retrieves sent websocket events matching filter',
    parameters: [
      { label: 'event', documentation: 'optional event name' },
      { label: 'callback', documentation: 'optional predicate callback' }
    ]
  },
  'Tester.broadcasted': {
    label: 'Tester.broadcasted(event = null, callback = null)',
    documentation: 'retrieves broadcasted websocket events matching filter',
    parameters: [
      { label: 'event', documentation: 'optional event name' },
      { label: 'callback', documentation: 'optional predicate callback' }
    ]
  },
  'Tester.assertSentMail': {
    label: 'Tester.assertSentMail(criteria)',
    documentation: 'asserts email was sent matching template or predicate',
    parameters: [
      { label: 'criteria', documentation: 'template name string or predicate callback' }
    ]
  },
  'Tester.assertQueuedMail': {
    label: 'Tester.assertQueuedMail(criteria)',
    documentation: 'asserts email was queued matching template or predicate',
    parameters: [
      { label: 'criteria', documentation: 'template name string or predicate callback' }
    ]
  },
  'Tester.assertNothingMailSent': {
    label: 'Tester.assertNothingMailSent()',
    documentation: 'asserts no email was sent or queued',
    parameters: []
  },
  'Tester.assertSentMailCount': {
    label: 'Tester.assertSentMailCount(expectedCount)',
    documentation: 'asserts specific count of emails were sent',
    parameters: [
      { label: 'expectedCount', documentation: 'expected number of sent emails' }
    ]
  },
  'Tester.browse': {
    label: 'Tester.browse(uri = "/", options = {})',
    documentation: 'launches simulated dom browser client for testing user interactions',
    parameters: [
      { label: 'uri', documentation: 'initial path to navigate to' },
      { label: 'options', documentation: 'optional configuration including app and cookies' }
    ]
  },
  browse: {
    label: 'browse(uri = "/", options = {})',
    documentation: 'launches simulated dom browser client for testing user interactions',
    parameters: [
      { label: 'uri', documentation: 'initial path to navigate to' },
      { label: 'options', documentation: 'optional configuration including app and cookies' }
    ]
  },
  'Locale.set': {
    label: 'Locale.set(locale, requestOnly = false)',
    documentation: 'sets application locale and updates session and cookie',
    parameters: [
      { label: 'locale', documentation: 'supported locale code string e.g. en or ja' },
      { label: 'requestOnly', documentation: 'when true only changes the locale for this request without persisting it' }
    ]
  },
  'Storage.disk': {
    label: 'Storage.disk(name = null)',
    documentation: 'returns storage disk adapter instance',
    parameters: [
      { label: 'name', documentation: 'disk name configured in config/storage.js, defaults to the configured default disk' }
    ]
  },
  where: {
    label: 'where(column, operatorOrValue, value)',
    documentation: 'adds where clause constraint to query builder',
    parameters: [
      { label: 'column', documentation: 'database column name' },
      { label: 'operatorOrValue', documentation: 'comparison operator or target value if 2 args' },
      { label: 'value', documentation: 'comparison value when operator is specified' }
    ]
  },
  orWhere: {
    label: 'orWhere(column, operatorOrValue, value)',
    documentation: 'adds or where clause condition to query builder',
    parameters: [
      { label: 'column', documentation: 'column name' },
      { label: 'operatorOrValue', documentation: 'operator or value' },
      { label: 'value', documentation: 'target value' }
    ]
  },
  whereIn: {
    label: 'whereIn(column, values)',
    documentation: 'adds in array constraint to query',
    parameters: [
      { label: 'column', documentation: 'column name' },
      { label: 'values', documentation: 'array of scalar values' }
    ]
  },
  whereNull: {
    label: 'whereNull(column)',
    documentation: 'adds IS NULL constraint to query builder',
    parameters: [
      { label: 'column', documentation: 'database column name' }
    ]
  },
  orWhereNull: {
    label: 'orWhereNull(column)',
    documentation: 'adds OR IS NULL constraint to query builder',
    parameters: [
      { label: 'column', documentation: 'database column name' }
    ]
  },
  whereNotNull: {
    label: 'whereNotNull(column)',
    documentation: 'adds IS NOT NULL constraint to query builder',
    parameters: [
      { label: 'column', documentation: 'database column name' }
    ]
  },
  orWhereNotNull: {
    label: 'orWhereNotNull(column)',
    documentation: 'adds OR IS NOT NULL constraint to query builder',
    parameters: [
      { label: 'column', documentation: 'database column name' }
    ]
  },
  whereBetween: {
    label: 'whereBetween(column, [min, max])',
    documentation: 'adds between range constraint to query builder',
    parameters: [
      { label: 'column', documentation: 'database column name' },
      { label: 'values', documentation: 'array containing min and max bounds' }
    ]
  },
  orWhereBetween: {
    label: 'orWhereBetween(column, [min, max])',
    documentation: 'adds or between range constraint to query builder',
    parameters: [
      { label: 'column', documentation: 'database column name' },
      { label: 'values', documentation: 'array containing min and max bounds' }
    ]
  },
  whereRaw: {
    label: 'whereRaw(sql, bindings = [])',
    documentation: 'adds raw sql where condition with bindings',
    parameters: [
      { label: 'sql', documentation: 'raw sql condition string' },
      { label: 'bindings', documentation: 'parameter values array' }
    ]
  },
  orWhereRaw: {
    label: 'orWhereRaw(sql, bindings = [])',
    documentation: 'adds raw sql or where condition with bindings',
    parameters: [
      { label: 'sql', documentation: 'raw sql condition string' },
      { label: 'bindings', documentation: 'parameter values array' }
    ]
  },
  having: {
    label: 'having(column, operatorOrValue, value)',
    documentation: 'adds having clause constraint to query builder',
    parameters: [
      { label: 'column', documentation: 'database column or aggregate expression' },
      { label: 'operatorOrValue', documentation: 'comparison operator or target value if 2 args' },
      { label: 'value', documentation: 'comparison value when operator is specified' }
    ]
  },
  orHaving: {
    label: 'orHaving(column, operatorOrValue, value)',
    documentation: 'adds or having clause constraint to query builder',
    parameters: [
      { label: 'column', documentation: 'database column or aggregate expression' },
      { label: 'operatorOrValue', documentation: 'comparison operator or target value if 2 args' },
      { label: 'value', documentation: 'comparison value when operator is specified' }
    ]
  },
  havingRaw: {
    label: 'havingRaw(sql, bindings = [])',
    documentation: 'adds raw sql having condition with bindings',
    parameters: [
      { label: 'sql', documentation: 'raw sql having condition string' },
      { label: 'bindings', documentation: 'parameter values array' }
    ]
  },
  orHavingRaw: {
    label: 'orHavingRaw(sql, bindings = [])',
    documentation: 'adds raw sql or having condition with bindings',
    parameters: [
      { label: 'sql', documentation: 'raw sql having condition string' },
      { label: 'bindings', documentation: 'parameter values array' }
    ]
  },
  clone: {
    label: 'clone()',
    documentation: 'creates an isolated deep copy of query builder state',
    parameters: []
  },
  exists: {
    label: 'exists()',
    documentation: 'determines whether any matching records exist in database',
    parameters: []
  },
  doesntExist: {
    label: 'doesntExist()',
    documentation: 'determines whether no matching records exist in database',
    parameters: []
  },
  isFillable: {
    label: 'Model.isFillable(key)',
    documentation: 'checks if an attribute key is mass assignable',
    parameters: [
      { label: 'key', documentation: 'attribute name string' }
    ]
  },
  filterAttributes: {
    label: 'Model.filterAttributes(data)',
    documentation: 'filters object to only mass assignable attributes',
    parameters: [
      { label: 'data', documentation: 'key value attributes object' }
    ]
  },
  getCasts: {
    label: 'Model.getCasts()',
    documentation: 'returns merged attribute cast definitions across model hierarchy',
    parameters: []
  },
  orderByRaw: {
    label: 'orderByRaw(sql)',
    documentation: 'adds raw sql order by expression to query',
    parameters: [
      { label: 'sql', documentation: 'raw sql order expression' }
    ]
  },
  getKey: {
    label: 'getKey()',
    documentation: 'returns the primary key value of the model instance',
    parameters: []
  },
  find: {
    label: 'find(id)',
    documentation: 'finds model record by primary key',
    parameters: [
      { label: 'id', documentation: 'primary key identifier value' }
    ]
  },
  firstWhere: {
    label: 'firstWhere(column, operatorOrValue, value)',
    documentation: 'finds the first record matching given condition',
    parameters: [
      { label: 'column', documentation: 'column name or condition object' },
      { label: 'operatorOrValue', documentation: 'operator or value when 2 arguments provided' },
      { label: 'value', documentation: 'target value when operator is specified' }
    ]
  },
  'Model.query': {
    label: 'Model.query()',
    documentation: 'begins a fluent model query builder chain',
    parameters: []
  },
  'Model.firstWhere': {
    label: 'Model.firstWhere(column, operatorOrValue, value)',
    documentation: 'finds the first model record matching given condition',
    parameters: [
      { label: 'column', documentation: 'column name or condition object' },
      { label: 'operatorOrValue', documentation: 'operator or value when 2 arguments provided' },
      { label: 'value', documentation: 'target value when operator is specified' }
    ]
  },
  create: {
    label: 'create(attributes)',
    documentation: 'creates and persists new active record model entity',
    parameters: [
      { label: 'attributes', documentation: 'key value mapping of column attributes' }
    ]
  },
  paginate: {
    label: 'paginate(perPage = 15, page = 1)',
    documentation: 'executes count and chunk queries returning paginator instance',
    parameters: [
      { label: 'perPage', documentation: 'number of rows per page' },
      { label: 'page', documentation: 'current page index' }
    ]
  },
  with: {
    label: 'with(...relations)',
    documentation: 'eager loads model relationships',
    parameters: [
      { label: '...relations', documentation: 'relationship names as separate arguments, arrays of relations, or object mapping relations to query callbacks' }
    ]
  },
  'Model.with': {
    label: 'Model.with(...relations)',
    documentation: 'eager loads model relationships',
    parameters: [
      { label: '...relations', documentation: 'relationship names as separate arguments, arrays of relations, or object mapping relations to query callbacks' }
    ]
  },
  'Model.factory': {
    label: 'Model.factory(count = null)',
    documentation: 'creates a chainable model factory builder for test and seed data generation',
    parameters: [
      { label: 'count', documentation: 'optional number of records to generate' }
    ]
  },
  'Factory.make': {
    label: 'Factory.make(overrides = {})',
    documentation: 'builds unsaved model instance or array of instances with generated attributes',
    parameters: [
      { label: 'overrides', documentation: 'object or callback returning attribute overrides' }
    ]
  },
  'Factory.create': {
    label: 'Factory.create(overrides = {})',
    documentation: 'builds and persists model instance or array of instances to the database',
    parameters: [
      { label: 'overrides', documentation: 'object or callback returning attribute overrides' }
    ]
  },
  'Factory.count': {
    label: 'Factory.count(n)',
    documentation: 'sets number of models to generate',
    parameters: [
      { label: 'n', documentation: 'positive integer count' }
    ]
  },
  'Factory.state': {
    label: 'Factory.state(stateOrFn)',
    documentation: 'applies state modification object or callback to generated attributes',
    parameters: [
      { label: 'stateOrFn', documentation: 'state object or async function receiving (attributes, index)' }
    ]
  },
  'Factory.sequence': {
    label: 'Factory.sequence(...items)',
    documentation: 'alternates attributes across generated batch by sequence list or callback',
    parameters: [
      { label: 'items', documentation: 'attribute objects or index-based callback functions' }
    ]
  },
  'Factory.for': {
    label: 'Factory.for(parentOrFactory, foreignKey = null)',
    documentation: 'associates belongsTo relationship with parent model instance or factory',
    parameters: [
      { label: 'parentOrFactory', documentation: 'persisted parent model instance or factory' },
      { label: 'foreignKey', documentation: 'optional custom foreign key column name' }
    ]
  },
  'Factory.has': {
    label: 'Factory.has(childFactory, foreignKey = null)',
    documentation: 'creates related hasMany child model instances after creating parent',
    parameters: [
      { label: 'childFactory', documentation: 'child model factory instance' },
      { label: 'foreignKey', documentation: 'optional custom foreign key column name' }
    ]
  },
  'Factory.times': {
    label: 'Factory.times(n)',
    documentation: 'sets number of models to generate (alias for count)',
    parameters: [
      { label: 'n', documentation: 'positive integer count' }
    ]
  },
  'Factory.afterMaking': {
    label: 'Factory.afterMaking(fn)',
    documentation: 'registers callback invoked after building each model instance',
    parameters: [
      { label: 'fn', documentation: 'callback receiving (model)' }
    ]
  },
  'Factory.afterCreating': {
    label: 'Factory.afterCreating(fn)',
    documentation: 'registers callback invoked after persisting each model instance',
    parameters: [
      { label: 'fn', documentation: 'async callback receiving (model)' }
    ]
  },
  'fake.uuid': {
    label: 'fake.uuid()',
    documentation: 'generates random v4 uuid string',
    parameters: []
  },
  'fake.name': {
    label: 'fake.name()',
    documentation: 'generates random full name',
    parameters: []
  },
  'fake.firstName': {
    label: 'fake.firstName()',
    documentation: 'generates random first name',
    parameters: []
  },
  'fake.lastName': {
    label: 'fake.lastName()',
    documentation: 'generates random last name',
    parameters: []
  },
  'fake.username': {
    label: 'fake.username()',
    documentation: 'generates unique random username',
    parameters: []
  },
  'fake.email': {
    label: 'fake.email(domain = null)',
    documentation: 'generates random email address with optional domain',
    parameters: [
      { label: 'domain', documentation: 'optional custom domain name' }
    ]
  },
  'fake.password': {
    label: 'fake.password(length = 12)',
    documentation: 'generates random password string',
    parameters: [
      { label: 'length', documentation: 'optional character length' }
    ]
  },
  'fake.word': {
    label: 'fake.word()',
    documentation: 'generates random single word',
    parameters: []
  },
  'fake.words': {
    label: 'fake.words(count = 3)',
    documentation: 'generates array of random words',
    parameters: [
      { label: 'count', documentation: 'optional number of words' }
    ]
  },
  'fake.sentence': {
    label: 'fake.sentence(wordCount = 6)',
    documentation: 'generates random sentence string',
    parameters: [
      { label: 'wordCount', documentation: 'optional number of words' }
    ]
  },
  'fake.paragraph': {
    label: 'fake.paragraph(sentenceCount = 3)',
    documentation: 'generates random paragraph string',
    parameters: [
      { label: 'sentenceCount', documentation: 'optional number of sentences' }
    ]
  },
  'fake.slug': {
    label: 'fake.slug(wordCount = 3)',
    documentation: 'generates random url slug',
    parameters: [
      { label: 'wordCount', documentation: 'optional number of words' }
    ]
  },
  'fake.url': {
    label: 'fake.url()',
    documentation: 'generates random url string',
    parameters: []
  },
  'fake.number': {
    label: 'fake.number(min = 0, max = 1000)',
    documentation: 'generates random integer between min and max inclusive',
    parameters: [
      { label: 'min', documentation: 'minimum number (default 0)' },
      { label: 'max', documentation: 'maximum number (default 1000)' }
    ]
  },
  'fake.integer': {
    label: 'fake.integer(min = 0, max = 1000)',
    documentation: 'generates random integer between min and max inclusive',
    parameters: [
      { label: 'min', documentation: 'minimum number (default 0)' },
      { label: 'max', documentation: 'maximum number (default 1000)' }
    ]
  },
  'fake.float': {
    label: 'fake.float(min = 0, max = 1000, decimals = 2)',
    documentation: 'generates random float between min and max with decimal precision',
    parameters: [
      { label: 'min', documentation: 'minimum number (default 0)' },
      { label: 'max', documentation: 'maximum number (default 1000)' },
      { label: 'decimals', documentation: 'number of decimal places (default 2)' }
    ]
  },
  'fake.boolean': {
    label: 'fake.boolean(probability = 0.5)',
    documentation: 'generates random boolean with given probability',
    parameters: [
      { label: 'probability', documentation: 'probability of true between 0 and 1' }
    ]
  },
  'fake.pick': {
    label: 'fake.pick(items)',
    documentation: 'picks random item from array',
    parameters: [
      { label: 'items', documentation: 'array of items to pick from' }
    ]
  },
  'fake.shuffle': {
    label: 'fake.shuffle(items)',
    documentation: 'returns shuffled shallow copy of array',
    parameters: [
      { label: 'items', documentation: 'array of items to shuffle' }
    ]
  },
  'fake.date': {
    label: 'fake.date(from, to)',
    documentation: 'generates random Date between from and to',
    parameters: [
      { label: 'from', documentation: 'optional start Date or timestamp' },
      { label: 'to', documentation: 'optional end Date or timestamp' }
    ]
  },
  'fake.pastDate': {
    label: 'fake.pastDate(days = 30)',
    documentation: 'generates random Date in the past within given days',
    parameters: [
      { label: 'days', documentation: 'number of days in the past (default 30)' }
    ]
  },
  'fake.futureDate': {
    label: 'fake.futureDate(days = 30)',
    documentation: 'generates random Date in the future within given days',
    parameters: [
      { label: 'days', documentation: 'number of days in the future (default 30)' }
    ]
  },
  'fake.phone': {
    label: 'fake.phone()',
    documentation: 'generates random phone number string',
    parameters: []
  },
  'fake.ip': {
    label: 'fake.ip()',
    documentation: 'generates random ipv4 address string',
    parameters: []
  },
  'DB.transaction': {
    label: 'DB.transaction(fn)',
    documentation: 'runs async callback inside a database transaction with automatic connection propagation across models and queries and nested savepoints',
    parameters: [
      { label: 'fn', documentation: 'async callback executing transactional database operations' }
    ]
  },
  select: {
    label: 'select(selector, scope = document)',
    documentation: 'queries first matching DOM element within document or scope',
    parameters: [
      { label: 'selector', documentation: 'valid css selector string' },
      { label: 'scope', documentation: 'optional root element to query within (defaults to document)' }
    ]
  },
  selectAll: {
    label: 'selectAll(selector, scope = document)',
    documentation: 'queries all matching DOM elements returned as standard array',
    parameters: [
      { label: 'selector', documentation: 'valid css selector string' },
      { label: 'scope', documentation: 'optional root element to query within (defaults to document)' }
    ]
  },
  listen: {
    label: 'listen(target, event, callback, ...options)',
    documentation: 'attaches event listener returning unsubscribe function',
    parameters: [
      { label: 'target', documentation: 'event target element or window' },
      { label: 'event', documentation: 'event name string e.g. click input submit' },
      { label: 'callback', documentation: 'event listener handler callback' },
      { label: '...options', documentation: 'optional addEventListener options like capture once passive' }
    ]
  },
  listenAll: {
    label: 'listenAll(targets, event, callback, ...options)',
    documentation: 'attaches event listener to an iterable list or array of elements',
    parameters: [
      { label: 'targets', documentation: 'iterable list or array of DOM elements' },
      { label: 'event', documentation: 'event name string' },
      { label: 'callback', documentation: 'event listener callback' },
      { label: '...options', documentation: 'optional event listener options' }
    ]
  },
  unlisten: {
    label: 'unlisten(target, event, callback, ...options)',
    documentation: 'removes event listener from target element',
    parameters: [
      { label: 'target', documentation: 'target DOM element' },
      { label: 'event', documentation: 'event name string' },
      { label: 'callback', documentation: 'handler callback to remove' },
      { label: '...options', documentation: 'optional removeEventListener options' }
    ]
  },
  unlistenAll: {
    label: 'unlistenAll(targets, event, callback, ...options)',
    documentation: 'removes event listener from iterable list or array of elements',
    parameters: [
      { label: 'targets', documentation: 'iterable list or array of DOM elements' },
      { label: 'event', documentation: 'event name string' },
      { label: 'callback', documentation: 'handler callback to remove' },
      { label: '...options', documentation: 'optional removeEventListener options' }
    ]
  },
  addClass: {
    label: 'addClass(classNames, element)',
    documentation: 'safely adds css class to DOM element; accepts a space-separated string or array of class names',
    parameters: [
      { label: 'classNames', documentation: 'single class, space-separated class string, or array of class names to add' },
      { label: 'element', documentation: 'target DOM element' }
    ]
  },
  removeClass: {
    label: 'removeClass(classNames, element)',
    documentation: 'safely removes css class from DOM element; accepts a space-separated string or array of class names',
    parameters: [
      { label: 'classNames', documentation: 'single class, space-separated class string, or array of class names to remove' },
      { label: 'element', documentation: 'target DOM element' }
    ]
  },
  toggleClass: {
    label: 'toggleClass(classNames, element, state = undefined)',
    documentation: 'toggles css class presence on DOM element with optional force boolean state; applies to every class when given multiple',
    parameters: [
      { label: 'classNames', documentation: 'single class, space-separated class string, or array of class names to toggle' },
      { label: 'element', documentation: 'target DOM element' },
      { label: 'state', documentation: 'optional boolean flag forcing class addition or removal for every class' }
    ]
  },
  hasClass: {
    label: 'hasClass(classNames, element)',
    documentation: 'checks if element classList contains every specified class name; accepts a space-separated string or array of class names',
    parameters: [
      { label: 'classNames', documentation: 'single class, space-separated class string, or array of class names to inspect; every class must be present' },
      { label: 'element', documentation: 'target DOM element' }
    ]
  },
  notify: {
    label: 'notify(content, timer = null, setupFn = null)',
    documentation: 'creates toast notification component and appends to notification container',
    parameters: [
      { label: 'content', documentation: 'html string or message content to display' },
      { label: 'timer', documentation: 'optional auto dismiss delay in milliseconds' },
      { label: 'setupFn', documentation: 'optional callback receiving notification element before display' }
    ]
  },
  modal: {
    label: 'modal(content, setupFn = null)',
    documentation: 'creates modal dialog component and displays it',
    parameters: [
      { label: 'content', documentation: 'html string content for modal body' },
      { label: 'setupFn', documentation: 'optional callback receiving modal element before open' }
    ]
  },
  createFragment: {
    label: 'createFragment(html)',
    documentation: 'creates cached template document fragment for batch insertion',
    parameters: [
      { label: 'html', documentation: 'raw html string to parse into fragment' }
    ]
  },
  appendMany: {
    label: 'appendMany(container, ...nodes)',
    documentation: 'batches multiple elements or html strings into single DOM insertion',
    parameters: [
      { label: 'container', documentation: 'parent DOM element container' },
      { label: '...nodes', documentation: 'elements, fragments, or html strings to append' }
    ]
  },
  nextFrame: {
    label: 'nextFrame()',
    documentation: 'returns promise resolving after double requestAnimationFrame for layout stabilization',
    parameters: []
  },
  sleep: {
    label: 'sleep(milliseconds)',
    documentation: 'returns promise resolving after specified duration',
    parameters: [
      { label: 'milliseconds', documentation: 'delay duration in milliseconds' }
    ]
  },
  clipboard: {
    label: 'clipboard(text)',
    documentation: 'copies text string to clipboard using navigator clipboard API',
    parameters: [
      { label: 'text', documentation: 'string payload to write to clipboard' }
    ]
  },
  uniqueId: {
    label: 'uniqueId(length = 8)',
    documentation: 'generates random alphanumeric unique identifier string',
    parameters: [
      { label: 'length', documentation: 'prefix random character count (defaults to 8)' }
    ]
  },
  distance: {
    label: 'distance(a, b)',
    documentation: 'computes edit distance for strings, jaccard distance for arrays, or equality for objects',
    parameters: [
      { label: 'a', documentation: 'first string, array, or object' },
      { label: 'b', documentation: 'second string, array, or object' }
    ]
  },
  formatTime: {
    label: 'formatTime(seconds)',
    documentation: 'formats numeric seconds into mm:ss timestamp string',
    parameters: [
      { label: 'seconds', documentation: 'time duration in seconds' }
    ]
  },
  formatDate: {
    label: 'formatDate(input, includeTime = true)',
    documentation: 'formats date into yyyy-mm-dd or yyyy-mm-dd hh:mm:ss string',
    parameters: [
      { label: 'input', documentation: 'date string, timestamp, or Date instance' },
      { label: 'includeTime', documentation: 'boolean indicating whether to append time' }
    ]
  },
  localizeDate: {
    label: 'localizeDate(input, includeTime = true, locale = null, timezone = null)',
    documentation: 'formats date using user local browser timezone and locale',
    parameters: [
      { label: 'input', documentation: 'date string, timestamp, or Date instance' },
      { label: 'includeTime', documentation: 'boolean indicating whether to append time' },
      { label: 'locale', documentation: 'optional bcp 47 language tag string e.g. en-US ja-JP' },
      { label: 'timezone', documentation: 'optional iana time zone string e.g. UTC Asia/Tokyo' }
    ]
  },
  asyncForEach: {
    label: 'asyncForEach(array, callback)',
    documentation: 'sequentially iterates over array awaiting async callback for each element',
    parameters: [
      { label: 'array', documentation: 'array of items to iterate over' },
      { label: 'callback', documentation: 'async function receiving (item, index, array)' }
    ]
  },
  move: {
    label: 'move(input, from, to)',
    documentation: 'moves element or character in array or string from one index to another',
    parameters: [
      { label: 'input', documentation: 'source array or string' },
      { label: 'from', documentation: 'source index position' },
      { label: 'to', documentation: 'destination index position' }
    ]
  },
  remove: {
    label: 'remove(input, index)',
    documentation: 'removes element or character at index from array or string',
    parameters: [
      { label: 'input', documentation: 'source array or string' },
      { label: 'index', documentation: 'index of item to remove' }
    ]
  },
  replace: {
    label: 'replace(input, index, newItem)',
    documentation: 'replaces element or character at index in array or string',
    parameters: [
      { label: 'input', documentation: 'source array or string' },
      { label: 'index', documentation: 'target index position' },
      { label: 'newItem', documentation: 'replacement element or character' }
    ]
  },
  limit: {
    label: 'limit(input, limit)',
    documentation: 'truncates array or string to maximum length',
    parameters: [
      { label: 'input', documentation: 'source array or string' },
      { label: 'limit', documentation: 'maximum length threshold' }
    ]
  },
  uniquify: {
    label: 'uniquify(input)',
    documentation: 'deduplicates array items or string characters',
    parameters: [
      { label: 'input', documentation: 'array or string to deduplicate' }
    ]
  },
  escapeHtml: {
    label: 'escapeHtml(value)',
    documentation: 'encodes special characters as html entities',
    parameters: [
      { label: 'value', documentation: 'raw string or value to encode' }
    ]
  },
  escapeJs: {
    label: 'escapeJs(value)',
    documentation: 'escapes quotes and control characters for safe embedding in javascript string literals',
    parameters: [
      { label: 'value', documentation: 'raw string or value to escape' }
    ]
  },
  isUndefined: {
    label: 'isUndefined(value)',
    documentation: 'checks if value is undefined',
    parameters: [
      { label: 'value', documentation: 'value to test' }
    ]
  },
  isNull: {
    label: 'isNull(value)',
    documentation: 'checks if value is null',
    parameters: [
      { label: 'value', documentation: 'value to test' }
    ]
  },
  isBoolean: {
    label: 'isBoolean(value)',
    documentation: 'checks if value is boolean',
    parameters: [
      { label: 'value', documentation: 'value to test' }
    ]
  },
  isNumber: {
    label: 'isNumber(value)',
    documentation: 'checks if value is number',
    parameters: [
      { label: 'value', documentation: 'value to test' }
    ]
  },
  isInteger: {
    label: 'isInteger(value)',
    documentation: 'checks if value is integer',
    parameters: [
      { label: 'value', documentation: 'value to test' }
    ]
  },
  isString: {
    label: 'isString(value)',
    documentation: 'checks if value is string',
    parameters: [
      { label: 'value', documentation: 'value to test' }
    ]
  },
  isEmpty: {
    label: 'isEmpty(value)',
    documentation: 'checks if value is empty (undefined, null, empty string, array, or object)',
    parameters: [
      { label: 'value', documentation: 'value to test' }
    ]
  },
  isFunction: {
    label: 'isFunction(value)',
    documentation: 'checks if value is callable function',
    parameters: [
      { label: 'value', documentation: 'value to test' }
    ]
  },
  isArray: {
    label: 'isArray(value)',
    documentation: 'checks if value is array',
    parameters: [
      { label: 'value', documentation: 'value to test' }
    ]
  },
  isObject: {
    label: 'isObject(value)',
    documentation: 'checks if value is plain javascript object',
    parameters: [
      { label: 'value', documentation: 'value to test' }
    ]
  },
  hasValue: {
    label: 'hasValue(value)',
    documentation: 'checks if value is not empty, null, or undefined',
    parameters: [
      { label: 'value', documentation: 'value to test' }
    ]
  },
  random: {
    label: 'random(min, max)',
    documentation: 'generates random integer between min and max inclusive',
    parameters: [
      { label: 'min', documentation: 'minimum integer bound' },
      { label: 'max', documentation: 'maximum integer bound' }
    ]
  },
  'Storage.get': {
    label: 'Storage.get(key, defaultValue = null)',
    documentation: 'reads JSON deserialized value from localStorage',
    parameters: [
      { label: 'key', documentation: 'localStorage item key string' },
      { label: 'defaultValue', documentation: 'fallback value when key is absent' }
    ]
  },
  'Storage.set': {
    label: 'Storage.set(key, value)',
    documentation: 'serializes value to JSON and stores in localStorage',
    parameters: [
      { label: 'key', documentation: 'localStorage item key string' },
      { label: 'value', documentation: 'serializable value to store' }
    ]
  },
  'Storage.remove': {
    label: 'Storage.remove(key)',
    documentation: 'removes key and value from localStorage',
    parameters: [
      { label: 'key', documentation: 'localStorage item key string' }
    ]
  },
  'Storage.clear': {
    label: 'Storage.clear()',
    documentation: 'clears all stored items from localStorage',
    parameters: []
  },
  dMotion: {
    label: 'dMotion',
    documentation: 'element morphing and transition controller',
    parameters: []
  },
  'dMotion.transition': {
    label: 'dMotion.transition(startName, targetName, triggerNode = null)',
    documentation: 'triggers smooth morph animation between two registered d-morph elements',
    parameters: [
      { label: 'startName', documentation: 'source d-morph name string' },
      { label: 'targetName', documentation: 'destination d-morph name string' },
      { label: 'triggerNode', documentation: 'optional triggering DOM node providing duration or position overrides' }
    ]
  },
  'dMotion.listen': {
    label: 'dMotion.listen(startName, targetName, callback, hook = "before")',
    documentation: 'attaches callback before or after morph transition',
    parameters: [
      { label: 'startName', documentation: 'source morph element name' },
      { label: 'targetName', documentation: 'target morph element name' },
      { label: 'callback', documentation: 'function called on transition' },
      { label: 'hook', documentation: 'hook phase ("before" or "after")' }
    ]
  },
  'dMotion.unlisten': {
    label: 'dMotion.unlisten(startName, targetName, callback, hook = "before")',
    documentation: 'removes transition event listener',
    parameters: [
      { label: 'startName', documentation: 'source morph element name' },
      { label: 'targetName', documentation: 'target morph element name' },
      { label: 'callback', documentation: 'callback to remove' },
      { label: 'hook', documentation: 'hook phase ("before" or "after")' }
    ]
  },
  'dMotion.get': {
    label: 'dMotion.get(name)',
    documentation: 'retrieves registered d-morph custom element by name',
    parameters: [
      { label: 'name', documentation: 'registered d-morph name string' }
    ]
  },
  'dMotion.getPrevious': {
    label: 'dMotion.getPrevious()',
    documentation: 'returns previously active d-morph element before last transition',
    parameters: []
  },
  'dMotion.register': {
    label: 'dMotion.register(name, instance)',
    documentation: 'registers d-morph element instance with motion registry',
    parameters: [
      { label: 'name', documentation: 'morph name string' },
      { label: 'instance', documentation: 'DMorph custom element instance' }
    ]
  },
  'dMotion.unregister': {
    label: 'dMotion.unregister(name)',
    documentation: 'unregisters d-morph element instance from motion registry',
    parameters: [
      { label: 'name', documentation: 'morph name string' }
    ]
  }
};

module.exports = { SIGNATURES };
