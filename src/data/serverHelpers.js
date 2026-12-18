/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

const SERVER_HELPERS = [
  {
    name: 'render',
    snippet: "render('${1:view}', ${2:{}})",
    detail: 'render(view, data = {})',
    documentation: 'compiles and returns view template response, set the status first with status(code) when needed'
  },
  {
    name: 'json',
    snippet: 'json(${1:data})',
    detail: 'json(data)',
    documentation: 'serializes payload to application/json response, set the status first with status(code) when needed'
  },
  {
    name: 'redirect',
    snippet: "redirect('${1:/}')",
    detail: 'redirect(url, code = 302, force = false)',
    documentation: 'navigates to url compatible with dspa and full browser reload'
  },
  {
    name: 'back',
    snippet: 'back(${1:"/"})',
    detail: 'back(fallback = "/", code = 302, force = false)',
    documentation: 'redirects back to previous url or fallback'
  },
  {
    name: 'abort',
    snippet: 'abort(${1:500}, ${2:"not found"})',
    detail: 'abort(code = 500, message = null)',
    documentation: 'terminates request and sends http error response'
  },
  {
    name: 'status',
    snippet: 'status(${1:200})',
    detail: 'status(code)',
    documentation: 'sets response status and returns chainable helper builder'
  },
  {
    name: 'cookie',
    snippet: "cookie('${1:name}', ${2:value})",
    detail: 'cookie(name, value, options = {})',
    documentation: 'attaches cookie header to response'
  },
  {
    name: 'stream',
    snippet: 'stream(async (write, close) => {\n\t$0\n})',
    detail: 'stream(writer)',
    documentation: 'streams response chunks with backpressure handling'
  },
  {
    name: 'route',
    snippet: "route('${1:name}', ${2:{}})",
    detail: 'route(name, params = {})',
    documentation: 'generates url from registered named route'
  },
  {
    name: 'routeIs',
    snippet: "routeIs('${1:pattern}')",
    detail: 'routeIs(name, params = {})',
    documentation: 'checks if active route matches name or pattern'
  },
  {
    name: 'url',
    snippet: "url('${1:path}', ${2:{}})",
    detail: 'url(path, params = {})',
    documentation: 'builds path with parameter substitution'
  },
  {
    name: 'asset',
    snippet: "asset('${1:path}')",
    detail: 'asset(path)',
    documentation: 'returns root relative asset path with cache buster'
  },
  {
    name: 'storage',
    snippet: "storage('${1:path}')",
    detail: 'storage(path)',
    documentation: 'returns public storage asset url'
  },
  {
    name: 'old',
    snippet: "old('${1:field}', ${2:''})",
    detail: 'old(field, defaultValue = "")',
    documentation: 'retrieves flashed input value from previous request'
  },
  {
    name: 'validate',
    snippet: 'validate(${1:req.body}, ${2:{}})',
    detail: 'validate(dataOrReq, rules, customMessages = {})',
    documentation: 'validates input and returns result with passes() and errors()'
  },
  {
    name: 'sanitizeBody',
    snippet: 'sanitizeBody(${1:data}, ${2:defs})',
    detail: 'sanitizeBody(data, fieldDefs)',
    documentation: 'casts input attributes based on type definitions'
  },
  {
    name: 't',
    snippet: "t('${1:file.key}')",
    detail: 't(key, params = {}, fallback = "")',
    documentation: 'async translation lookup from lang directory with furigana support'
  },
  {
    name: 'ruby',
    snippet: 'ruby(${1:base}, ${2:reading})',
    detail: 'ruby(base, reading)',
    documentation: 'generates html ruby tag or processes bracket notation'
  },
  {
    name: 'get',
    snippet: "get(${1:obj}, '${2:path}', ${3:null})",
    detail: 'get(obj, path, default = null)',
    documentation: 'safe nested property read via dot notation'
  },
  {
    name: 'set',
    snippet: "set(${1:obj}, '${2:path}', ${3:value})",
    detail: 'set(obj, path, value)',
    documentation: 'safe nested property write creating intermediate objects'
  },
  {
    name: 'has',
    snippet: "has(${1:obj}, '${2:path}')",
    detail: 'has(obj, path)',
    documentation: 'checks existence of nested property'
  },
  {
    name: 'forget',
    snippet: "forget(${1:obj}, '${2:path}')",
    detail: 'forget(obj, path)',
    documentation: 'deletes nested property from object'
  },
  {
    name: 'pluck',
    snippet: "pluck(${1:array}, '${2:key}')",
    detail: 'pluck(arr, key)',
    documentation: 'extracts property from array of objects into flat array'
  },
  {
    name: 'merge',
    snippet: 'merge(${1:...objects})',
    detail: 'merge(...objects)',
    documentation: 'deep recursive merge of objects'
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
    documentation: 'formats date using environment timezone'
  },
  {
    name: 'Route',
    snippet: 'Route',
    detail: 'Route facade',
    documentation: 'route registration facade (Route.get, Route.post, Route.group)'
  },
  {
    name: 'DB',
    snippet: 'DB',
    detail: 'DB facade',
    documentation: 'database query builder facade (DB.table, DB.query)'
  },
  {
    name: 'Schema',
    snippet: 'Schema',
    detail: 'Schema facade',
    documentation: 'database schema builder facade (Schema.create, Schema.table, Schema.drop)'
  },
  {
    name: 'Factory',
    snippet: 'Factory',
    detail: 'Factory base class',
    documentation: 'base model factory class for test and seed data generation'
  },
  {
    name: 'fake',
    snippet: 'fake',
    detail: 'fake data helper',
    documentation: 'fake data generation utilities (fake.name, fake.email, fake.uuid)'
  },
  {
    name: 'Auth',
    snippet: 'Auth',
    detail: 'Auth facade',
    documentation: 'authentication facade (Auth.user(), Auth.login(), Auth.check())'
  },
  {
    name: 'Session',
    snippet: 'Session',
    detail: 'Session facade',
    documentation: 'session store facade (Session.get(), Session.put())'
  },
  {
    name: 'Config',
    snippet: 'Config',
    detail: 'Config facade',
    documentation: 'configuration facade (Config.get())'
  },
  {
    name: 'Job',
    snippet: 'Job',
    detail: 'Job facade',
    documentation: 'background queue worker facade (Job.dispatch())'
  },
  {
    name: 'Log',
    snippet: 'Log',
    detail: 'Log facade',
    documentation: 'application logging facade (Log.info(), Log.error())'
  },
  {
    name: 'Socket',
    snippet: 'Socket',
    detail: 'Socket facade',
    documentation: 'websocket routing facade (Socket.on(), Socket.broadcast())'
  },
  {
    name: 'Tracker',
    snippet: 'Tracker',
    detail: 'Tracker facade',
    documentation: 'request tracking and telemetry sink facade (Tracker.capture(), Tracker.sink())'
  },
  {
    name: 'Mail',
    snippet: 'Mail',
    detail: 'Mail facade',
    documentation: 'mail transport and template rendering facade (Mail.to(), Mail.send(), Mail.raw())'
  },
  {
    name: 'Locale',
    snippet: 'Locale',
    detail: 'Locale facade',
    documentation: 'locale management facade (Locale.set(), Locale.get())'
  },
  {
    name: 'Tester',
    snippet: 'Tester',
    detail: 'Tester facade',
    documentation: 'test runner and assertion facade (Tester.route(), Tester.get(), Tester.post(), Tester.fake())'
  }
];

module.exports = { SERVER_HELPERS };
