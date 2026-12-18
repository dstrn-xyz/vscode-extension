/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

const FACADE_MEMBERS = {
  Route: [
    { name: 'get', snippet: "get('${1:path}', '${2:Controller@action}')", detail: 'get(path, action)', documentation: 'registers a get route handler' },
    { name: 'post', snippet: "post('${1:path}', '${2:Controller@action}')", detail: 'post(path, action)', documentation: 'registers a post route handler' },
    { name: 'put', snippet: "put('${1:path}', '${2:Controller@action}')", detail: 'put(path, action)', documentation: 'registers a put route handler' },
    { name: 'delete', snippet: "delete('${1:path}', '${2:Controller@action}')", detail: 'delete(path, action)', documentation: 'registers a delete route handler' },
    { name: 'group', snippet: 'group(${1:{\n\tprefix: \'${2:/path}\'\n\\}}, (${3:Route}) => {\n\t$0\n})', detail: 'group(attributes, callback)', documentation: 'creates a route group sharing prefix, middleware, shield, or csrf attributes' },
    { name: 'prefix', snippet: "prefix('${1:/path}')", detail: 'prefix(prefixString, callback)', documentation: 'prefixes routes with shared path segment' },
    { name: 'middleware', snippet: "middleware('${1:Middleware@method}')", detail: 'middleware(fn)', documentation: 'chains middleware before subsequent route definitions' },
    { name: 'shield', snippet: 'shield(${1:false})', detail: 'shield(enable = true, callback)', documentation: 'enables or disables shield protection on subsequent routes or route group' },
    { name: 'csrf', snippet: 'csrf(${1:false})', detail: 'csrf(enable = true, callback)', documentation: 'enables or disables csrf verification on subsequent routes or route group' },
    { name: 'track', snippet: 'track(${1:true})', detail: 'track(enable = true, callback)', documentation: 'enables or disables request tracking with correlation id' },
    { name: 'domain', snippet: "domain('${1:domain}')", detail: 'domain(domainPattern, callback)', documentation: 'restricts routes to a specific domain or subdomain pattern' },
    { name: 'port', snippet: 'port(${1:8080})', detail: 'port(portValue, callback)', documentation: 'restricts routes to a specific port' },
    { name: 'basicAuth', snippet: "basicAuth('${1:user}', '${2:secret}')", detail: 'basicAuth(optionsOrUser, password, realm, callback)', documentation: 'protects routes with basic authentication' },
    { name: 'url', snippet: "url('${1:name}', ${2:{}})", detail: 'url(name, params = {})', documentation: 'generates url from registered named route' }
  ],
  DB: [
    { name: 'table', snippet: "table('${1:table}')", detail: 'table(name)', documentation: 'returns query builder for table' },
    { name: 'query', snippet: "query('${1:sql}', [${2:bindings}])", detail: 'query(sql, bindings = [], options = {})', documentation: 'executes parameterized raw sql query' },
    { name: 'insert', snippet: "insert('${1:table}', ${2:data})", detail: 'insert(table, data, options = {})', documentation: 'inserts record into table' },
    { name: 'transaction', snippet: 'transaction(async () => {\n\t$0\n})', detail: 'transaction(callback)', documentation: 'executes model and query operations atomically inside a transaction with automatic connection propagation and nested savepoints' },
    { name: 'inTransaction', snippet: 'inTransaction()', detail: 'inTransaction()', documentation: 'returns true if current async context is inside an active transaction' },
    { name: 'transactionDepth', snippet: 'transactionDepth', detail: 'transactionDepth', documentation: 'returns nesting depth of current transaction' }
  ],
  Schema: [
    { name: 'create', snippet: "create('${1:tableName}', (${2:table}) => {\n\t$0\n})", detail: 'create(tableName, callback)', documentation: 'creates a new database table schema' },
    { name: 'table', snippet: "table('${1:tableName}', (${2:table}) => {\n\t$0\n})", detail: 'table(tableName, callback)', documentation: 'modifies an existing database table schema' },
    { name: 'hasTable', snippet: "hasTable('${1:tableName}')", detail: 'hasTable(tableName)', documentation: 'checks if table exists in database' },
    { name: 'hasColumn', snippet: "hasColumn('${1:tableName}', '${2:columnName}')", detail: 'hasColumn(tableName, columnName)', documentation: 'checks if column exists on table' },
    { name: 'drop', snippet: "drop('${1:tableName}')", detail: 'drop(tableName)', documentation: 'drops table from database' },
    { name: 'dropIfExists', snippet: "dropIfExists('${1:tableName}')", detail: 'dropIfExists(tableName)', documentation: 'drops table from database if it exists' },
    { name: 'rename', snippet: "rename('${1:oldName}', '${2:newName}')", detail: 'rename(oldName, newName)', documentation: 'renames a database table' }
  ],
  Auth: [
    { name: 'check', snippet: 'check()', detail: 'check()', documentation: 'returns true if user is authenticated' },
    { name: 'user', snippet: 'user()', detail: 'user()', documentation: 'returns authenticated user model or null' },
    { name: 'id', snippet: 'id()', detail: 'id()', documentation: 'returns primary key of authenticated user' },
    { name: 'login', snippet: 'login(${1:user}, ${2:{}}, ${3:false})', detail: 'login(user, data = {}, permanent = false)', documentation: 'logs in user model and starts session' },
    { name: 'logout', snippet: 'logout()', detail: 'logout()', documentation: 'logs out user and invalidates session' },
    { name: 'guard', snippet: "guard('${1:web}')", detail: 'guard(guardName)', documentation: 'selects configured authentication guard' }
  ],
  Session: [
    { name: 'get', snippet: "get('${1:key}', ${2:null})", detail: 'get(key, fallback = null)', documentation: 'retrieves stored value from session' },
    { name: 'set', snippet: "set('${1:key}', ${2:value})", detail: 'set(key, value)', documentation: 'stores key value pair in session' },
    { name: 'put', snippet: "put('${1:key}', ${2:value})", detail: 'put(key, value)', documentation: 'stores key value pair in session (deprecated)' },
    { name: 'has', snippet: "has('${1:key}')", detail: 'has(key)', documentation: 'checks if session contains key' },
    { name: 'forget', snippet: "forget('${1:key}')", detail: 'forget(key)', documentation: 'removes key from session' },
    { name: 'flash', snippet: "flash('${1:key}', ${2:value})", detail: 'flash(key, value)', documentation: 'stores temporary flash item for next request' },
    { name: 'permanent', snippet: "permanent('${1:key}', ${2:value})", detail: 'permanent(key, value)', documentation: 'stores long lived session data' },
    { name: 'regenerate', snippet: 'regenerate(${1:true})', detail: 'regenerate(preserveData = true)', documentation: 'regenerates session id' },
    { name: 'flush', snippet: 'flush()', detail: 'flush()', documentation: 'clears all session data' },
    { name: 'all', snippet: 'all()', detail: 'all()', documentation: 'retrieves all session entries' },
    { name: 'id', snippet: 'id()', detail: 'id(newId)', documentation: 'returns active session id or sets a replacement when newId is given' }
  ],
  Config: [
    { name: 'get', snippet: "get('${1:key}', ${2:null})", detail: 'get(key, fallback = null)', documentation: 'retrieves configuration value using dot notation' },
    { name: 'has', snippet: "has('${1:key}')", detail: 'has(key)', documentation: 'checks if config key is defined' }
  ],
  Job: [
    { name: 'dispatch', snippet: "dispatch('${1:JobName}', ${2:{}})", detail: 'dispatch(jobName, payload = {}, options = {})', documentation: 'queues background job to worker thread pool' }
  ],
  Log: [
    { name: 'info', snippet: "info('${1:message}')", detail: 'info(message, context = {})', documentation: 'writes info log' },
    { name: 'error', snippet: "error('${1:message}')", detail: 'error(message, error = null)', documentation: 'writes error log' },
    { name: 'warn', snippet: "warn('${1:message}')", detail: 'warn(message, context = {})', documentation: 'writes warning log' },
    { name: 'debug', snippet: "debug('${1:message}')", detail: 'debug(message, context = {})', documentation: 'writes debug log' }
  ],
  Socket: [
    { name: 'on', snippet: "on('${1:event}', '${2:Controller@handler}')", detail: 'on(event, handler)', documentation: 'registers websocket event handler' },
    { name: 'broadcast', snippet: "broadcast('${1:event}', ${2:payload})", detail: 'broadcast(event, payload, excludeWs = null)', documentation: 'broadcasts event to all connected websocket clients' },
    { name: 'setState', snippet: "setState('${1:#target}', ${2:state})", detail: 'setState(target, state, excludeWs = null)', documentation: 'broadcasts component state update to all connected clients' },
    { name: 'to', snippet: "to(${1:ws}, '${2:event}', ${3:payload})", detail: 'to(ws, event, payload)', documentation: 'sends websocket event or state to a specific connection instance' },
    { name: 'toUser', snippet: "toUser(${1:userId}, '${2:event}', ${3:payload})", detail: 'toUser(userId, event, payload)', documentation: 'sends websocket event to specific user' },
    { name: 'toUserState', snippet: "toUserState(${1:userId}, '${2:#target}', ${3:state})", detail: 'toUserState(userId, target, state)', documentation: 'pushes component state to specific user' },
    { name: 'toUsers', snippet: "toUsers(${1:userIds}, '${2:event}', ${3:payload})", detail: 'toUsers(userIds, event, payload)', documentation: 'sends websocket event to multiple users' },
    { name: 'toUsersState', snippet: "toUsersState(${1:userIds}, '${2:#target}', ${3:state})", detail: 'toUsersState(userIds, target, state)', documentation: 'pushes component state to multiple users' },
    { name: 'toSession', snippet: "toSession('${1:sessionId}', '${2:event}', ${3:payload})", detail: 'toSession(sessionId, event, payload)', documentation: 'sends websocket event to specific session id' },
    { name: 'toSessionState', snippet: "toSessionState('${1:sessionId}', '${2:#target}', ${3:state})", detail: 'toSessionState(sessionId, target, state)', documentation: 'pushes component state to specific session id' },
    { name: 'guard', snippet: "guard('${1:guard}')", detail: 'guard(name)', documentation: 'scopes targeted delivery to a specific authentication guard' },
    { name: 'toGuardUser', snippet: "toGuardUser('${1:guard}', ${2:userId}, '${3:event}', ${4:payload})", detail: 'toGuardUser(guard, userId, event, payload)', documentation: 'sends websocket event to user on a specific authentication guard' },
    { name: 'toGuardUserState', snippet: "toGuardUserState('${1:guard}', ${2:userId}, '${3:#target}', ${4:state})", detail: 'toGuardUserState(guard, userId, target, state)', documentation: 'pushes component state to user on a specific authentication guard' },
    { name: 'toGuardUsers', snippet: "toGuardUsers('${1:guard}', ${2:userIds}, '${3:event}', ${4:payload})", detail: 'toGuardUsers(guard, userIds, event, payload)', documentation: 'sends websocket event to multiple users on a specific authentication guard' },
    { name: 'toGuardUsersState', snippet: "toGuardUsersState('${1:guard}', ${2:userIds}, '${3:#target}', ${4:state})", detail: 'toGuardUsersState(guard, userIds, target, state)', documentation: 'pushes component state to multiple users on a specific authentication guard' },
    { name: 'revokeUser', snippet: "revokeUser(${1:userId})", detail: 'revokeUser(userId, guardName = null)', documentation: 'closes active websocket connections for user across all or specified guards' },
    { name: 'liveNotify', snippet: "liveNotify('${1:table}', '${2:action}', ${3:data})", detail: 'liveNotify(table, action, changedData)', documentation: 'dispatches real time mutation notification for d-live elements' }
  ],
  Tracker: [
    { name: 'sink', snippet: "sink('${1:name}', ${2:optionsOrHandler})", detail: 'sink(name, optionsOrHandler)', documentation: 'registers an export sink for telemetry and request spans' },
    { name: 'capture', snippet: 'capture()', detail: 'capture()', documentation: 'captures in progress request telemetry snapshot and exports to sinks' },
    { name: 'hasSinks', snippet: 'hasSinks()', detail: 'hasSinks()', documentation: 'returns true if one or more export sinks are registered' },
    { name: 'drain', snippet: 'drain()', detail: 'drain()', documentation: 'flushes and drains all registered telemetry export sinks' },
    { name: 'export', snippet: 'export(${1:record})', detail: 'export(record)', documentation: 'exports a completed request record across registered sinks' }
  ],
  Mail: [
    { name: 'mailer', snippet: "mailer('${1:ses}')", detail: 'mailer(name)', documentation: 'selects a specific configured mailer for delivery' },
    { name: 'to', snippet: "to('${1:email}')", detail: 'to(recipient)', documentation: 'specifies the recipient address for fluent email delivery' },
    { name: 'send', snippet: 'send(${1:message})', detail: 'send(message, driverName = null)', documentation: 'sends email message object directly' },
    { name: 'raw', snippet: "raw('${1:content}', ${2:options})", detail: 'raw(text, options = {})', documentation: 'sends plain text email' },
    { name: 'fake', snippet: 'fake()', detail: 'fake()', documentation: 'fakes mail transport for testing assertions' },
    { name: 'restore', snippet: 'restore()', detail: 'restore()', documentation: 'restores original mail transport from fake' },
    { name: 'assertSent', snippet: "assertSent('${1:template}')", detail: 'assertSent(criteria)', documentation: 'asserts email was sent matching template or predicate' },
    { name: 'assertQueued', snippet: "assertQueued('${1:template}')", detail: 'assertQueued(criteria)', documentation: 'asserts email was queued matching template or predicate' },
    { name: 'assertNothingSent', snippet: 'assertNothingSent()', detail: 'assertNothingSent()', documentation: 'asserts no email was sent or queued' },
    { name: 'assertSentCount', snippet: 'assertSentCount(${1:1})', detail: 'assertSentCount(expectedCount)', documentation: 'asserts specific count of emails were sent' }
  ],
  Tester: [
    { name: 'route', snippet: "route('${1:name}', ${2:{}})", detail: 'route(name, params = {}, payload = null, headers = {})', documentation: 'executes request against named route' },
    { name: 'call', snippet: "call('${1:Controller@method}', ${2:{}})", detail: 'call(handlerStr, options = {})', documentation: 'executes controller action or middleware chain directly' },
    { name: 'get', snippet: "get('${1:/path}', ${2:{}})", detail: 'get(uri, headers = {})', documentation: 'executes get request' },
    { name: 'post', snippet: "post('${1:/path}', ${2:{}})", detail: 'post(uri, data = {}, headers = {})', documentation: 'executes post request' },
    { name: 'put', snippet: "put('${1:/path}', ${2:{}})", detail: 'put(uri, data = {}, headers = {})', documentation: 'executes put request' },
    { name: 'patch', snippet: "patch('${1:/path}', ${2:{}})", detail: 'patch(uri, data = {}, headers = {})', documentation: 'executes patch request' },
    { name: 'delete', snippet: "delete('${1:/path}', ${2:{}})", detail: 'delete(uri, data = {}, headers = {})', documentation: 'executes delete request' },
    { name: 'head', snippet: "head('${1:/path}', ${2:{}})", detail: 'head(uri, headers = {})', documentation: 'executes head request' },
    { name: 'options', snippet: "options('${1:/path}', ${2:{}})", detail: 'options(uri, headers = {})', documentation: 'executes options request' },
    { name: 'request', snippet: "request('${1:GET}', '${2:/path}')", detail: 'request(method, uri, data = null, headers = {})', documentation: 'executes custom http request' },
    { name: 'actingAs', snippet: 'actingAs(${1:user}, ${2:guard})', detail: 'actingAs(user, guard = null)', documentation: 'authenticates as user for subsequent test requests' },
    { name: 'withHeaders', snippet: 'withHeaders(${1:headers})', detail: 'withHeaders(headers)', documentation: 'attaches headers to subsequent test requests' },
    { name: 'withCookies', snippet: 'withCookies(${1:cookies})', detail: 'withCookies(cookies)', documentation: 'attaches cookies to subsequent test requests' },
    { name: 'withoutCsrf', snippet: 'withoutCsrf()', detail: 'withoutCsrf()', documentation: 'disables csrf verification for subsequent test requests' },
    { name: 'fake', snippet: 'fake(${1:options})', detail: 'fake(options)', documentation: 'fakes a service (jobs, queue, socket, mail)' },
    { name: 'fakeJobs', snippet: 'fakeJobs()', detail: 'fakeJobs()', documentation: 'fakes the job queue for assertions' },
    { name: 'fakeSocket', snippet: 'fakeSocket()', detail: 'fakeSocket()', documentation: 'fakes websocket broadcasts for assertions' },
    { name: 'fakeMail', snippet: 'fakeMail()', detail: 'fakeMail()', documentation: 'fakes the mail transport for assertions' },
    { name: 'restore', snippet: 'restore()', detail: 'restore()', documentation: 'restores all faked services and resets test client state' },
    { name: 'assertDispatched', snippet: "assertDispatched('${1:JobName}')", detail: 'assertDispatched(jobName, callback = null)', documentation: 'asserts job was dispatched' },
    { name: 'assertNotDispatched', snippet: "assertNotDispatched('${1:JobName}')", detail: 'assertNotDispatched(jobName)', documentation: 'asserts job was not dispatched' },
    { name: 'assertDispatchedTimes', snippet: "assertDispatchedTimes('${1:JobName}', ${2:1})", detail: 'assertDispatchedTimes(jobName, times = 1)', documentation: 'asserts job was dispatched specified number of times' },
    { name: 'assertNothingDispatched', snippet: 'assertNothingDispatched()', detail: 'assertNothingDispatched()', documentation: 'asserts no background jobs were dispatched' },
    { name: 'dispatched', snippet: "dispatched('${1:JobName}')", detail: 'dispatched(job = null, callback = null)', documentation: 'retrieves dispatched jobs matching filter' },
    { name: 'assertBroadcast', snippet: "assertBroadcast('${1:event}')", detail: 'assertBroadcast(event, callback = null)', documentation: 'asserts websocket event was broadcast' },
    { name: 'assertNotBroadcast', snippet: "assertNotBroadcast('${1:event}')", detail: 'assertNotBroadcast(event, callback = null)', documentation: 'asserts websocket event was not broadcast' },
    { name: 'assertSentToUser', snippet: "assertSentToUser(${1:userId}, '${2:event}')", detail: 'assertSentToUser(userId, event, callback = null)', documentation: 'asserts websocket event was sent to specific user' },
    { name: 'assertNotSentToUser', snippet: "assertNotSentToUser(${1:userId}, '${2:event}')", detail: 'assertNotSentToUser(userId, event, callback = null)', documentation: 'asserts websocket event was not sent to user' },
    { name: 'assertSentToSession', snippet: "assertSentToSession('${1:sessionId}', '${2:event}')", detail: 'assertSentToSession(sessionId, event, callback = null)', documentation: 'asserts websocket event was sent to specific session' },
    { name: 'assertNotSentToSession', snippet: "assertNotSentToSession('${1:sessionId}', '${2:event}')", detail: 'assertNotSentToSession(sessionId, event, callback = null)', documentation: 'asserts websocket event was not sent to specific session' },
    { name: 'assertSent', snippet: "assertSent('${1:event}')", detail: 'assertSent(event, callback = null)', documentation: 'asserts websocket event was sent across any channel' },
    { name: 'assertNotSent', snippet: "assertNotSent('${1:event}')", detail: 'assertNotSent(event, callback = null)', documentation: 'asserts websocket event was not sent across any channel' },
    { name: 'assertSentTimes', snippet: "assertSentTimes('${1:event}', ${2:1})", detail: 'assertSentTimes(event, count)', documentation: 'asserts websocket event was sent specified number of times' },
    { name: 'assertNothingSent', snippet: 'assertNothingSent()', detail: 'assertNothingSent()', documentation: 'asserts no websocket events were emitted' },
    { name: 'assertRevoked', snippet: 'assertRevoked(${1:userId})', detail: 'assertRevoked(userOrId, guardName = null)', documentation: 'asserts user websocket session was revoked' },
    { name: 'sent', snippet: "sent('${1:event}')", detail: 'sent(event = null, callback = null)', documentation: 'retrieves sent websocket events matching filter' },
    { name: 'broadcasted', snippet: "broadcasted('${1:event}')", detail: 'broadcasted(event = null, callback = null)', documentation: 'retrieves broadcasted websocket events matching filter' },
    { name: 'assertDatabaseHas', snippet: "assertDatabaseHas('${1:table}', ${2:criteria})", detail: 'assertDatabaseHas(table, criteria)', documentation: 'asserts database table contains matching record' },
    { name: 'assertDatabaseMissing', snippet: "assertDatabaseMissing('${1:table}', ${2:criteria})", detail: 'assertDatabaseMissing(table, criteria)', documentation: 'asserts database table does not contain matching record' },
    { name: 'assertDatabaseCount', snippet: "assertDatabaseCount('${1:table}', ${2:count})", detail: 'assertDatabaseCount(table, count)', documentation: 'asserts database table has expected record count' },
    { name: 'useDatabaseTransactions', snippet: 'useDatabaseTransactions()', detail: 'useDatabaseTransactions()', documentation: 'wraps tests in auto-rolling-back database transactions' },
    { name: 'withoutDatabaseTransactions', snippet: 'withoutDatabaseTransactions()', detail: 'withoutDatabaseTransactions()', documentation: 'disables automatic database transactions for subsequent tests' },
    { name: 'useTransaction', snippet: 'useTransaction(${1:async (trx) => {}})', detail: 'useTransaction(fn)', documentation: 'executes callback within auto-rolling-back database transaction' },
    { name: 'migrate', snippet: 'migrate()', detail: 'migrate()', documentation: 'runs pending database migrations in test environment' },
    { name: 'rollback', snippet: 'rollback()', detail: 'rollback()', documentation: 'rolls back database migrations in test environment' },
    { name: 'seed', snippet: "seed('${1:Seeder}')", detail: 'seed(seeder = null)', documentation: 'executes database seeders in test environment' },
    { name: 'assertSentMail', snippet: "assertSentMail('${1:template}')", detail: 'assertSentMail(criteria)', documentation: 'asserts email was sent matching template or predicate' },
    { name: 'assertQueuedMail', snippet: "assertQueuedMail('${1:template}')", detail: 'assertQueuedMail(criteria)', documentation: 'asserts email was queued matching template or predicate' },
    { name: 'assertNothingMailSent', snippet: 'assertNothingMailSent()', detail: 'assertNothingMailSent()', documentation: 'asserts no email was sent or queued' },
    { name: 'assertSentMailCount', snippet: 'assertSentMailCount(${1:1})', detail: 'assertSentMailCount(expectedCount)', documentation: 'asserts specific count of emails were sent' },
    { name: 'browse', snippet: "browse('${1:/}')", detail: 'browse(uri = "/", options = {})', documentation: 'launches simulated dom browser client for testing user interactions' }
  ],
  Locale: [
    { name: 'get', snippet: 'get()', detail: 'get()', documentation: 'returns active locale code' },
    { name: 'set', snippet: "set('${1:ja}')", detail: 'set(locale, requestOnly = false)', documentation: 'sets application locale and updates session and cookie' }
  ],
  Storage: [
    { name: 'get', snippet: "get('${1:key}', ${2:null})", detail: 'get(key, defaultValue = null)', documentation: 'reads item from storage or localStorage' },
    { name: 'set', snippet: "set('${1:key}', ${2:value})", detail: 'set(key, value)', documentation: 'stores serialized JSON item in localStorage' },
    { name: 'remove', snippet: "remove('${1:key}')", detail: 'remove(key)', documentation: 'removes item from localStorage' },
    { name: 'clear', snippet: 'clear()', detail: 'clear()', documentation: 'clears all localStorage items' },
    { name: 'disk', snippet: "disk('${1:public}')", detail: 'disk(name = null)', documentation: 'returns storage disk adapter instance' },
    { name: 'put', snippet: "put('${1:path}', ${2:content})", detail: 'put(path, content)', documentation: 'writes file content to storage disk' },
    { name: 'delete', snippet: "delete('${1:path}')", detail: 'delete(path)', documentation: 'deletes file from storage disk' },
    { name: 'exists', snippet: "exists('${1:path}')", detail: 'exists(path)', documentation: 'checks if file exists on storage disk' }
  ],
  dMotion: [
    { name: 'transition', snippet: "transition('${1:startName}', '${2:targetName}')", detail: 'transition(startName, targetName, triggerNode = null)', documentation: 'triggers smooth morph animation between two registered d-morph elements' },
    { name: 'listen', snippet: "listen('${1:startName}', '${2:targetName}', (e) => {\n\t$0\n}, '${3:before}')", detail: 'listen(startName, targetName, callback, hook = "before")', documentation: 'attaches callback before or after morph transition' },
    { name: 'unlisten', snippet: "unlisten('${1:startName}', '${2:targetName}', ${3:callback}, '${4:before}')", detail: 'unlisten(startName, targetName, callback, hook = "before")', documentation: 'removes morph transition listener' },
    { name: 'get', snippet: "get('${1:name}')", detail: 'get(name)', documentation: 'retrieves registered d-morph custom element by name' },
    { name: 'getPrevious', snippet: 'getPrevious()', detail: 'getPrevious()', documentation: 'returns previously active d-morph element' },
    { name: 'register', snippet: "register('${1:name}', ${2:instance})", detail: 'register(name, instance)', documentation: 'registers d-morph element instance' },
    { name: 'unregister', snippet: "unregister('${1:name}')", detail: 'unregister(name)', documentation: 'unregisters d-morph element instance' }
  ],
  dSPA: [
    { name: 'navigate', snippet: "navigate('${1:url}')", detail: 'navigate(url, opts = {})', documentation: 'performs client side single page transition to url' }
  ],
  dComponent: [
    { name: 'define', snippet: 'define(${1:Class})', detail: 'define(Class)', documentation: 'registers custom element class in customElements registry' },
    { name: 'fragment', snippet: 'fragment(${1:html})', detail: 'fragment(html)', documentation: 'returns cached template document fragment' },
    { name: 'appendMany', snippet: 'appendMany(${1:container}, ${2:...nodes})', detail: 'appendMany(container, ...nodes)', documentation: 'batches multiple elements into single dom insertion' },
    { name: 'setLocale', snippet: "setLocale('${1:locale}')", detail: 'setLocale(locale)', documentation: 'updates active client locale and reactively re-renders all mounted component instances' },
    { name: 'getLocale', snippet: 'getLocale()', detail: 'getLocale()', documentation: 'returns active client locale code' },
    { name: 'setTranslations', snippet: "setTranslations('${1:locale}', ${2:dict})", detail: 'setTranslations(locale, dict)', documentation: 'registers or overrides client translation dictionaries' },
    { name: 't', snippet: "t('${1:key}', ${2:fallback})", detail: 't(key, params, fallback, locale)', documentation: 'translates string using client locale dictionaries' }
  ],
  Factory: [
    { name: 'make', snippet: 'make(${1:overrides})', detail: 'make(overrides = {})', documentation: 'builds unsaved model instance or collection' },
    { name: 'create', snippet: 'create(${1:overrides})', detail: 'create(overrides = {})', documentation: 'builds and persists model instance or collection to the database' },
    { name: 'count', snippet: 'count(${1:count})', detail: 'count(count)', documentation: 'sets the number of models to generate' },
    { name: 'times', snippet: 'times(${1:count})', detail: 'times(count)', documentation: 'sets the number of models to generate (alias for count)' },
    { name: 'state', snippet: 'state(${1:stateOrFn})', detail: 'state(stateOrFn)', documentation: 'applies state modification object or callback' },
    { name: 'sequence', snippet: 'sequence(${1:...items})', detail: 'sequence(...items)', documentation: 'alternates attributes across generated models' },
    { name: 'for', snippet: 'for(${1:parentOrFactory})', detail: 'for(parentOrFactory, foreignKey = null)', documentation: 'associates belongsTo parent relationship' },
    { name: 'has', snippet: 'has(${1:childFactory})', detail: 'has(childFactory, foreignKey = null)', documentation: 'creates related hasMany child model instances' },
    { name: 'afterMaking', snippet: 'afterMaking((${1:model}) => {\n\t$0\n})', detail: 'afterMaking(callback)', documentation: 'registers callback invoked after building each model instance' },
    { name: 'afterCreating', snippet: 'afterCreating(async (${1:model}) => {\n\t$0\n})', detail: 'afterCreating(callback)', documentation: 'registers callback invoked after persisting each model instance' }
  ],
  fake: [
    { name: 'uuid', snippet: 'uuid()', detail: 'uuid()', documentation: 'generates random v4 uuid string' },
    { name: 'name', snippet: 'name()', detail: 'name()', documentation: 'generates random full name' },
    { name: 'firstName', snippet: 'firstName()', detail: 'firstName()', documentation: 'generates random first name' },
    { name: 'lastName', snippet: 'lastName()', detail: 'lastName()', documentation: 'generates random last name' },
    { name: 'username', snippet: 'username()', detail: 'username()', documentation: 'generates unique random username' },
    { name: 'email', snippet: "email(${1:domain})", detail: 'email(domain = null)', documentation: 'generates random email address' },
    { name: 'password', snippet: 'password(${1:length})', detail: 'password(length = 12)', documentation: 'generates random password string' },
    { name: 'word', snippet: 'word()', detail: 'word()', documentation: 'generates random single word' },
    { name: 'words', snippet: 'words(${1:count})', detail: 'words(count = 3)', documentation: 'generates array of random words' },
    { name: 'sentence', snippet: 'sentence(${1:wordCount})', detail: 'sentence(wordCount = 6)', documentation: 'generates random sentence' },
    { name: 'paragraph', snippet: 'paragraph(${1:sentenceCount})', detail: 'paragraph(sentenceCount = 3)', documentation: 'generates random paragraph' },
    { name: 'slug', snippet: 'slug(${1:wordCount})', detail: 'slug(wordCount = 3)', documentation: 'generates random url slug' },
    { name: 'url', snippet: 'url()', detail: 'url()', documentation: 'generates random url' },
    { name: 'number', snippet: 'number(${1:min}, ${2:max})', detail: 'number(min = 0, max = 1000)', documentation: 'generates random integer' },
    { name: 'integer', snippet: 'integer(${1:min}, ${2:max})', detail: 'integer(min = 0, max = 1000)', documentation: 'generates random integer' },
    { name: 'float', snippet: 'float(${1:min}, ${2:max}, ${3:decimals})', detail: 'float(min = 0, max = 1000, decimals = 2)', documentation: 'generates random floating point number' },
    { name: 'boolean', snippet: 'boolean(${1:probability})', detail: 'boolean(probability = 0.5)', documentation: 'generates random boolean' },
    { name: 'pick', snippet: 'pick(${1:items})', detail: 'pick(items)', documentation: 'picks random item from array' },
    { name: 'shuffle', snippet: 'shuffle(${1:items})', detail: 'shuffle(items)', documentation: 'shuffles array of items' },
    { name: 'date', snippet: 'date(${1:from}, ${2:to})', detail: 'date(from, to)', documentation: 'generates random date within range' },
    { name: 'pastDate', snippet: 'pastDate(${1:days})', detail: 'pastDate(days = 30)', documentation: 'generates random past date' },
    { name: 'futureDate', snippet: 'futureDate(${1:days})', detail: 'futureDate(days = 30)', documentation: 'generates random future date' },
    { name: 'phone', snippet: 'phone()', detail: 'phone()', documentation: 'generates random phone number' },
    { name: 'ip', snippet: 'ip()', detail: 'ip()', documentation: 'generates random ipv4 address' }
  ]
};

const OPTIONS_COMPLETIONS = {
  'Route.group': [
    { name: 'prefix', snippet: "prefix: '${1:/path}'", detail: 'prefix (string)', documentation: 'url prefix prepended to all routes in this group' },
    { name: 'middleware', snippet: "middleware: ['${1:Middleware@method}']", detail: 'middleware (string|array)', documentation: 'middleware handlers applied to all routes in this group' },
    { name: 'shield', snippet: 'shield: ${1|false,true|}', detail: 'shield (boolean)', documentation: 'enable or disable shield proof of work verification for this group' },
    { name: 'csrf', snippet: 'csrf: ${1|false,true|}', detail: 'csrf (boolean)', documentation: 'enable or disable csrf token verification for this group' },
    { name: 'track', snippet: 'track: ${1|true,false|}', detail: 'track (boolean)', documentation: 'enable or disable request tracking with correlation id for this group' },
    { name: 'domain', snippet: "domain: '${1:api.example.com}'", detail: 'domain (string)', documentation: 'restricts group routes to domain or subdomain pattern' },
    { name: 'port', snippet: 'port: ${1:8080}', detail: 'port (number)', documentation: 'restricts group routes to specific port' },
    { name: 'basicAuth', snippet: "basicAuth: { user: '${1:admin}', pass: '${2:secret}' }", detail: 'basicAuth (object|string|function)', documentation: 'protects group routes with basic auth credentials or custom validator' },
    { name: 'name', snippet: "name: '${1:prefix.}'", detail: 'name (string)', documentation: 'route name prefix prepended to named routes in group' },
    { name: 'as', snippet: "as: '${1:prefix.}'", detail: 'as (string)', documentation: 'alias for name prefix' }
  ],
  'Route.basicAuth': [
    { name: 'user', snippet: "user: '${1:admin}'", detail: 'user (string)', documentation: 'username credential for basic authentication' },
    { name: 'pass', snippet: "pass: '${1:secret}'", detail: 'pass (string)', documentation: 'password credential for basic authentication' },
    { name: 'realm', snippet: "realm: '${1:Restricted}'", detail: 'realm (string)', documentation: 'authentication realm title shown in challenge prompt' },
    { name: 'validator', snippet: 'validator: async (user, pass) => ${1:true}', detail: 'validator (function)', documentation: 'custom async validator callback' }
  ],
  cookie: [
    { name: 'httpOnly', snippet: 'httpOnly: ${1|true,false|}', detail: 'httpOnly (boolean)', documentation: 'prevents client side javascript from accessing cookie' },
    { name: 'secure', snippet: 'secure: ${1|true,false|}', detail: 'secure (boolean)', documentation: 'transmits cookie only over secure https connections' },
    { name: 'maxAge', snippet: 'maxAge: ${1:86400}', detail: 'maxAge (number)', documentation: 'cookie lifetime duration in seconds' },
    { name: 'path', snippet: "path: '${1:/}'", detail: 'path (string)', documentation: 'cookie url path scope' },
    { name: 'domain', snippet: "domain: '${1:example.com}'", detail: 'domain (string)', documentation: 'cookie domain scope' },
    { name: 'sameSite', snippet: "sameSite: '${1|lax,strict,none|}'", detail: 'sameSite (string|boolean)', documentation: 'cross site request policy lax strict none or boolean' }
  ],
  RateLimiter: [
    { name: 'windowMs', snippet: 'windowMs: ${1:60000}', detail: 'windowMs (number)', documentation: 'rate limiting sliding window duration in milliseconds' },
    { name: 'max', snippet: 'max: ${1:60}', detail: 'max (number)', documentation: 'maximum allowed requests per client within window' },
    { name: 'message', snippet: "message: '${1:too many requests}'", detail: 'message (string)', documentation: 'error message returned on rate limit abort' },
    { name: 'keyGenerator', snippet: 'keyGenerator: (req) => ${1:req.ip}', detail: 'keyGenerator (function)', documentation: 'custom key generator function to identify client' },
    { name: 'maxEntries', snippet: 'maxEntries: ${1:100000}', detail: 'maxEntries (number)', documentation: 'maximum distinct keys tracked before lru eviction' },
    { name: 'trustedProxies', snippet: 'trustedProxies: [${1}]', detail: 'trustedProxies (array)', documentation: 'trusted proxy ip addresses for forwarded for resolution' },
    { name: 'headers', snippet: 'headers: ${1|true,false|}', detail: 'headers (boolean)', documentation: 'send rate limit quota headers on non exceeded requests' }
  ],
  'Job.dispatch': [
    { name: 'timeout', snippet: 'timeout: ${1:60000}', detail: 'timeout (number)', documentation: 'job execution timeout in milliseconds' },
    { name: 'tries', snippet: 'tries: ${1:3}', detail: 'tries (number)', documentation: 'maximum retry attempts on job failure' },
    { name: 'retry', snippet: 'retry: ${1:3}', detail: 'retry (number)', documentation: 'maximum retry attempts on job failure (alias for tries)' },
    { name: 'backoff', snippet: 'backoff: ${1:1000}', detail: 'backoff (number)', documentation: 'exponential backoff delay base in milliseconds' },
    { name: 'trackingId', snippet: "trackingId: '${1:id}'", detail: 'trackingId (string)', documentation: 'request tracking correlation identifier' },
    { name: 'log', snippet: 'log: ${1:true}', detail: 'log (boolean)', documentation: 'enable dispatch and completion logging at info level' },
    { name: 'delay', snippet: 'delay: ${1:60}', detail: 'delay (number)', documentation: 'delay execution by seconds' },
    { name: 'queue', snippet: "queue: '${1:default}'", detail: 'queue (string)', documentation: 'target worker queue identifier' }
  ],
  validate: [
    { name: 'required', snippet: "'required'", detail: 'rule required', documentation: 'field must be present and not empty' },
    { name: 'string', snippet: "'string'", detail: 'rule string', documentation: 'field must be a string' },
    { name: 'email', snippet: "'email'", detail: 'rule email', documentation: 'field must be a valid email address' },
    { name: 'integer', snippet: "'integer'", detail: 'rule integer', documentation: 'field must be an integer' },
    { name: 'numeric', snippet: "'numeric'", detail: 'rule numeric', documentation: 'field must be numeric' },
    { name: 'boolean', snippet: "'boolean'", detail: 'rule boolean', documentation: 'field must be boolean' },
    { name: 'min', snippet: "'min:${1:3}'", detail: 'rule min', documentation: 'minimum length or numeric value' },
    { name: 'max', snippet: "'max:${1:255}'", detail: 'rule max', documentation: 'maximum length or numeric value' },
    { name: 'in', snippet: "'in:${1:foo,bar}'", detail: 'rule in', documentation: 'field value must match one of listed values' },
    { name: 'nullable', snippet: "'nullable'", detail: 'rule nullable', documentation: 'field may be null or empty' }
  ]
};

const ROUTE_CHAIN_METHODS = [
  { name: 'name', snippet: "name('${1:name}')", detail: 'name(routeName)', documentation: 'names the route for reverse routing via route() helper' },
  { name: 'csrf', snippet: 'csrf(${1:false})', detail: 'csrf(enable = true)', documentation: 'enables or disables csrf token check on this route' },
  { name: 'shield', snippet: 'shield(${1:false})', detail: 'shield(enable = true)', documentation: 'enables or disables shield security challenge on this route' },
  { name: 'log', snippet: 'log(${1:true})', detail: 'log(enable = true)', documentation: 'enables verbose request logging for this route' },
  { name: 'views', snippet: "views(['${1:view.name}'])", detail: 'views(viewNames)', documentation: 'declares template dependencies for route precompilation' },
  { name: 'profile', snippet: 'profile(${1:{}})', detail: 'profile(overrides)', documentation: 'customizes fast path execution profile for route' },
  { name: 'basicAuth', snippet: "basicAuth('${1:user}', '${2:secret}')", detail: 'basicAuth(optionsOrUser, password, realm)', documentation: 'protects this route with basic authentication' },
  { name: 'group', snippet: 'group(${1:{\n\tprefix: \'${2:/path}\'\n\\}}, (${3:Route}) => {\n\t$0\n})', detail: 'group(attributes, callback)', documentation: 'creates nested route group' },
  { name: 'prefix', snippet: "prefix('${1:/path}')", detail: 'prefix(prefixString, callback)', documentation: 'prefixes routes with shared path segment' },
  { name: 'middleware', snippet: "middleware('${1:Middleware@method}')", detail: 'middleware(fn)', documentation: 'chains middleware before subsequent routes' },
  { name: 'domain', snippet: "domain('${1:domain}')", detail: 'domain(domainPattern, callback)', documentation: 'restricts routes to specific domain' },
  { name: 'port', snippet: 'port(${1:8080})', detail: 'port(portValue, callback)', documentation: 'restricts routes to specific port' },
  { name: 'where', snippet: "where('${1:param}', '${2:[0-9]+}')", detail: 'where(name, pattern)', documentation: 'constrains route parameter using regular expression or validator function' }
];

module.exports = {
  FACADE_MEMBERS,
  OPTIONS_COMPLETIONS,
  ROUTE_CHAIN_METHODS
};
