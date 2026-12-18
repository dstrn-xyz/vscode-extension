<p align="center">
  <a href="https://framework.dstrn.xyz" target="_blank"><img src="https://raw.githubusercontent.com/dstrn-xyz/docs/refs/heads/main/.images/text_logo.png" width="400"></a>
</p>
<p align="center">
official visual studio code extension and language support for dframework. 
</p>

<p align="center">
  <a href="https://github.com/dstrn-xyz/framework/actions"><img src="https://github.com/dstrn-xyz/framework/actions/workflows/tests.yml/badge.svg" alt="build status"></a>
  <img src="https://img.shields.io/badge/version-0.21.0-d3ac5f" alt="version">
  <a href="https://raw.githubusercontent.com/dstrn-xyz/docs/refs/heads/main/LICENSE"><img src="https://img.shields.io/badge/license-apache%202.0-blue.svg" alt="license"></a>
  <img src="https://img.shields.io/badge/established_in-2019-d3ac5f" alt="established in 2019">
  <a href="https://dstrn.xyz"><img src="https://img.shields.io/badge/copyright-dstrn-d46a6a" alt="copyright"></a>
</p>

<a name="about-dframework-extension"></a>

## about dframework extension

official visual studio code extension providing language support, real time architectural diagnostics, automated quick fixes, project exploration, intellisense, and interactive tooling for dframework applications and `.d` templates.

<a name="features"></a>

# features

| capability | description |
|---|---|
| syntax highlighting | full grammar for `.d` files including directives, interpolations, and embedded html, css, js |
| dspa script injection | syntax highlighting and grammar injection inside `<script type="text/dspa">` |
| server and actions view | sidebar panel for dev server, queue worker, interactive repl, architecture check, environment doctor, and maintenance tasks |
| project issues view | real time diagnostics tree with automated single click and batch quick fixes |
| routes explorer view | application routes grouped by source file with http method badges and action navigation |
| project overview view | live environment health, request tracking state, queue driver, resource counts, native capabilities, and locales |
| runtime, queues and schedule view | live worker pool telemetry, active jobs, and scheduled task execution status |
| intellisense completions | context aware completions for facades, route chaining, options, views, routes, components, and css |
| signature help | parameter guidance and active argument tracking for server and client helpers |
| hover documentation | detailed markdown hover cards for routes, views, custom elements, directives, and facades |
| go to definition | direct code navigation for route names, controller actions, and view template paths |
| code snippets | complete snippet library for layout inheritance, control flow, loops, and directives |
| documentation search | integrated command palette documentation search with in editor markdown preview |
| file icon theme | dedicated icon definition for `.d` template files |

<a name="sidebar-views"></a>

# sidebar views

the extension contributes an activity bar container with five specialized tree views and a live status bar indicator designed for dframework development.

## server and actions

provides one click execution of essential cli commands inside integrated terminal sessions:

- **start dev server:** executes `dstrn serve` with automated watcher restart
- **start queue worker:** executes `dstrn queue:work` standalone background worker process
- **interactive repl:** launches `dstrn tinker` interactive shell with loaded models and facades
- **architecture check:** runs `dstrn architecture` full architectural health check
- **environment doctor:** runs `dstrn doctor` installation and environment checklist
- **check translation parity:** runs `dstrn lang:lint` dictionary parity validation across all locales
- **generate app key:** runs `dstrn key:generate` to write secure application key to `.env`
- **clear application logs:** runs `dstrn logs:clear` to truncate framework log files

## project issues

real time diagnostics tree grouped by file path, displaying error and warning counts:

- displays line numbers, issue messages, and diagnostic error codes
- clicking an issue navigates directly to the line and highlights the problematic range
- provides an inline quick fix icon on fixable issues
- title action to fix all automated issues across the entire workspace in one step
- title action to rescan the workspace and refresh diagnostic markers

## routes explorer

inspects application routing structure by parsing `dstrn graph --json` with fallback static extraction:

- routes grouped by source file (`routes/web.js`, `routes/wire.js`)
- method badges and icons for `GET`, `POST`, `PUT`, `PATCH`, `DELETE`, and `WS` (websocket routes)
- displays route paths, registered route names, controller actions, and assigned middleware pipelines
- clicking any route jumps directly to its declaration line in the route file

## project overview

live inspection panel reporting application state and resource counts:

- **app health and configuration:** app name, app key configuration check, environment, debug mode status, shield csrf status, request tracking mode (`all`, `errors`, `off`), queue driver, framework version
- **resources summary:** real time counts for routes, view templates, controllers, models, middlewares, background jobs
- **native capabilities:** registered native bridge modules (`dNative.auth`, `dNative.crypto`, `dNative.device`, `dNative.audio`, `dNative.haptics`, `dNative.notifications`, `dNative.storage`, plus project native plugins)
- **localization and i18n:** configured default locale and discovered language dictionaries with translation file counts

## runtime, queues and schedule

watches `storage/framework/queue-status.json` and `storage/framework/schedule-status.json` with process liveness checks:

- **queue and workers:** live running state, pid, configured driver, active/idle/max workers, pending and retrying counts (memory driver), and active jobs
- **scheduled tasks:** registered tasks from `console/Schedule.js` merged with live execution status, duration, last run, next run, and error details

<a name="diagnostics-and-quick-fixes"></a>

# diagnostics and quick fixes

the extension monitors files on open, change, and save, enforcing dframework conventions and catching anti patterns before runtime.

## controller and response rules

| diagnostic code | rule enforced | quick fix |
|---|---|---|
| `dframework-res-mutation` | forbids express style `res.json()`, `res.send()`, `res.status()`, `res.redirect()` | converts to `return json()`, `return render()`, `return status()`, or `return redirect()` |
| `dframework-missing-return` | flags omitted `return` before response helpers (`json`, `render`, `redirect`, `back`, `abort`, `status`) | prepends `return ` keyword |

## architectural and security diagnostics

| diagnostic code | rule enforced | quick fix |
|---|---|---|
| `dframework-unnecessary-facade-import` | flags importing global facades or response helpers from `'dframework'` | removes unnecessary imports from import statement |
| `dframework-invalid-middleware` | flags middleware strings lacking explicit `ClassName@method` format | manual correction required |
| `dframework-sql-injection` | detects template string interpolation inside raw sql queries (`DB.query`, `DB.first`) | manual correction to parameterized `?` bindings |
| `dframework-manual-locale-cookie` | flags setting `cookie('locale', val)` directly | replaces with `Locale.set(val)` |
| `dframework-prohibited-alert` | flags browser `alert()` or `confirm()` in javascript or view scripts | replaces with `notify()` |
| `dframework-unknown-route` | flags route names in `route('name')` or `routeIs('name')` that do not exist | manual correction required |
| `dframework-missing-view` | flags `render('view')`, `@include('view')`, or `@extends('view')` referencing non existent templates | creates `views/view.d` template file with initial boilerplate |
| `dframework-unsafe-inner-html` | detects potential html injection via unsanitized `innerHTML` assignments | provides `textContent`, `escapeHtml()`, and `replaceChildren()` quick fixes |
| `dframework-unsafe-outer-html` | detects potential html injection via unsanitized `outerHTML` assignments | provides `escapeHtml()` quick fix |
| `dframework-unsafe-insert-adjacent-html` | detects potential html injection in dynamic `insertAdjacentHTML()` content | provides `escapeHtml()` quick fix |
| `dframework-prohibited-document-write` | flags `document.write()` and `document.writeln()` | replaces with `document.body.append()` |

## dom anti pattern diagnostics

checked in client side scripts (`public/**/*.js`) and inline view `<script>` blocks:

| diagnostic code | rule enforced | quick fix |
|---|---|---|
| `dframework-use-select` | flags `querySelector()` | replaces with `select(selector, scope)` |
| `dframework-use-select-all` | flags `querySelectorAll()` | replaces with `selectAll(selector, scope)` |
| `dframework-get-element-by-id` | flags `getElementById()` or `getElementsByClassName()` | replaces with `select('#id')` or `selectAll('.class')` |
| `dframework-use-add-class` | flags `element.classList.add(className)` | replaces with `addClass(classNames, element)` |
| `dframework-use-remove-class` | flags `element.classList.remove(className)` | replaces with `removeClass(classNames, element)` |
| `dframework-use-toggle-class` | flags `element.classList.toggle(className)` | replaces with `toggleClass(classNames, element)` |
| `dframework-use-has-class` | flags `element.classList.contains(className)` | replaces with `hasClass(classNames, element)` |
| `dframework-use-listen` | flags `element.addEventListener(event, fn)` | replaces with `listen(target, event, callback)` |
| `dframework-use-unlisten` | flags `element.removeEventListener(event, fn)` | replaces with `unlisten(target, event, callback)` |

## template structure validation

validates syntax and block boundaries in `.d` files:

| diagnostic code | rule enforced | quick fix |
|---|---|---|
| unclosed parenthesis | flags unclosed argument lists in directives (`@if`, `@for`, `@include`, etc.) | manual correction required |
| unclosed block | flags blocks lacking matching closing directive (`@endif`, `@endfor`, `@endsection`, etc.) | manual correction required |
| mismatched block | flags closing directives that do not match current open block | manual correction required |
| misplaced branch | flags orphaned `@else`, `@elseif`, or `@empty` outside compatible parent block | manual correction required |
| multiple extends | flags templates attempting to extend more than one parent layout | manual correction required |
| unclosed interpolation | flags opening interpolation missing closing delimiter | manual correction required |
| `dframework-manual-asset-injection` | flags manual `<link href="/css/dstrn.css">` or `<script src="/js/dstrn.js">` | removes manual inclusion tag line |
| `dframework-include-data-argument` | flags passing data dictionaries to `@include('partial', { key: value })` | strips data payload from `@include` |

<a name="intellisense"></a>

# intellisense and completions

## context aware completions

- **facade members:** typing `.` after `Route`, `DB`, `Auth`, `Session`, `Config`, `Job`, `Log`, `Socket`, `Tracker`, `Tester`, `Locale`, `Storage`, `dMotion`, `dSPA`, or `dComponent` provides completion items with parameter signatures and documentation
- **route method chaining:** typing `.` after route declarations suggests `.name()`, `.csrf()`, `.shield()`, `.log()`, `.views()`, `.profile()`, `.basicAuth()`, `.middleware()`, `.prefix()`, `.domain()`, and `.port()`
- **options objects:** inside options arguments, suggests valid configuration keys:
  - `Route.group`: `prefix`, `middleware`, `shield`, `csrf`, `track`, `domain`, `port`, `basicAuth`, `name`, `as`
  - `Route.basicAuth`: `user`, `pass`, `realm`, `validator`
  - `cookie`: `httpOnly`, `secure`, `maxAge`, `path`, `domain`, `sameSite`
  - `RateLimiter`: `windowMs`, `max`, `message`, `keyGenerator`, `maxEntries`, `trustedProxies`, `headers`
  - `Job.dispatch`: `timeout`, `tries`, `retry`, `backoff`, `trackingId`, `log`, `delay`, `queue`
  - `validate`: validation rules (`required`, `string`, `email`, `integer`, `numeric`, `boolean`, `min`, `max`, `in`, `nullable`)
- **route names:** inside `route('name')` and `routeIs('name')`, suggests all registered route names with http method, path, and action details
- **view templates:** inside `render('view')`, `@include('view')`, and `@extends('view')`, suggests discovered `.d` templates
- **css utility classes:** inside class attributes and frontend class helpers (`addClass`, `removeClass`, `toggleClass`, `hasClass`), provides autocomplete for `dstrn.css` utility classes with category and usage documentation
- **custom elements:** typing `<d-` suggests built in UI custom elements with complete tag snippets
- **component attributes:** inside `<d-*>` tags, suggests supported attributes and properties with typed values and enum lists
- **template directives:** typing `@` inside `.d` files suggests all supported template directives
- **contextual helpers:** suggests server response helpers in backend files and view `@js` blocks; suggests dom and animation helpers in client scripts

## go to definition

- **route names:** navigation on route names inside `route('name')` or `routeIs('name')` jumps directly to route registration in `routes/*.js`
- **controller actions:** jumps from `'Controller@method'` strings to the exact method declaration in `controllers/*.js`
- **view templates:** jumps from `render('view')`, `@include('view')`, or `@extends('view')` directly to target `.d` file

## hover documentation and signature help

- **route hover:** hovering over a route name displays http method, url path, action handler, middlewares, and link to routing documentation
- **view hover:** hovering over a template path shows resolved absolute path or missing template warning
- **component hover:** hovering over custom element tags (`<d-modal>`, `<d-combobox>`, `<d-form>`) displays component purpose and detailed prop table
- **directive hover:** displays syntax description and example for template directives
- **facade and helper hover:** displays function signature, parameter details, and online documentation link
- **signature help:** typing opening parenthesis or comma displays parameter hints and active argument highlight for server helpers, client helpers, and facade methods

<a name="template-syntax"></a>

# template syntax

## layout inheritance

```blade
@extends('layouts.main')

@section('title')
  home
@endsection

@section('content')
  <h1>hello world</h1>
@endsection
```

in the layout, use `@yield` to output content:

```blade
<title>@yield('title')</title>
<main>@yield('content')</main>
```

## interpolation

```blade
<p>hello, {{ user.name }}</p>
<script>const config = @json(appConfig);</script>
```

## conditionals

```blade
@if(user.isAdmin)
  <p>admin panel</p>
@elseif(user.isMod)
  <p>moderator panel</p>
@else
  <p>welcome guest</p>
@endif
```

## loops

```blade
@for(let i = 0; i < 10; i++)
  <span>{{ i }}</span>
@endfor
```

```blade
@foreach(post of posts)
  <h2>{{ post.title }}</h2>
@endforeach
```

with empty state fallback:

```blade
@forelse(post of posts)
  <h2>{{ post.title }}</h2>
@empty
  <p>no posts yet</p>
@endforelse
```

## partials and pagination

partials automatically inherit parent view scope without extra arguments:

```blade
@include('partials.header')

@pagination(posts)
```

## inline javascript compute blocks

executes server side javascript to compute view variables near usage:

```blade
@js
  const initials = user.name.slice(0, 2);
@endjs

<span>{{ initials }}</span>
```

## dspa script blocks

full javascript grammar highlighting inside client navigation scripts:

```html
<script type="text/dspa">
  const posts = {{ posts }};
</script>
```

## localization and furigana ruby

```blade
<button>@t('actions.save')</button>
<p>@ruby('漢字', 'かんじ')</p>
```

<a name="snippets"></a>

# snippets

| prefix | expands to |
|---|---|
| `extends` | `@extends('layout')` |
| `section` | `@section('name') / @endsection` block |
| `endsection` | `@endsection` |
| `yield` | `@yield('name')` |
| `include` | `@include('partial')` |
| `if` | `@if(condition) / @endif` block |
| `ifelse` | `@if(condition) / @else / @endif` block |
| `elseif` | `@elseif(condition)` |
| `foreach` | `@foreach(item of items) / @endforeach` loop |
| `forelse` | `@forelse(item of items) / @empty / @endforelse` loop |
| `for` | `@for(let i = 0; i < length; i++) / @endfor` loop |
| `pagination` | `@pagination(paginator)` |
| `endpagination` | `@endpagination` |
| `js` | `@js / @endjs` block |
| `{{` | `{{ expression }}` |
| `@t` | `@t('key')` |
| `@json` | `@json(value)` |

<a name="commands"></a>

# commands

| command id | title | description |
|---|---|---|
| `dframework.startServer` | dframework: start dev server | launches `dstrn serve` in integrated terminal |
| `dframework.startQueueWorker` | dframework: start queue worker | launches `dstrn queue:work` in integrated terminal |
| `dframework.runTinker` | dframework: interactive repl | launches `dstrn tinker` shell |
| `dframework.runArchitecture` | dframework: architecture check | executes `dstrn architecture` health check |
| `dframework.runDoctor` | dframework: environment doctor | executes `dstrn doctor` environment checklist |
| `dframework.runLangLint` | dframework: check translation parity | executes `dstrn lang:lint` across locales |
| `dframework.generateKey` | dframework: generate app key | generates application key in `.env` |
| `dframework.clearLogs` | dframework: clear logs | truncates framework log files |
| `dframework.applyQuickFix` | dframework: apply quick fix | applies quick fix for selected diagnostic item |
| `dframework.fixAllIssues` | dframework: fix all automated issues | batch applies all fixable diagnostics across project |
| `dframework.refreshDiagnostics` | dframework: refresh issues | rescans project directory and updates issues tree |
| `dframework.refreshRoutes` | dframework: refresh routes | reindexes workspace routes, diagnostics, and overview |
| `dframework.refreshOverview` | dframework: refresh project overview | updates health, resources, plugins, and locale stats |
| `dframework.refreshRuntime` | dframework: refresh runtime monitor | reloads queue worker pool and scheduled task status |
| `dframework.searchDocs` | dframework: search documentation | quick pick documentation search with preview |
| `dframework.openDocs` | dframework: open documentation | opens live framework documentation in browser |

<a name="configuration"></a>

# configuration

| setting | type | default | description |
|---|---|---|---|
| `dframework.diagnostics.enabled` | boolean | `true` | enables real time anti pattern and signature diagnostics |
| `dframework.docs.onlineUrl` | string | `https://framework.dstrn.xyz` | base url for live documentation lookup |

<a name="building-packaging"></a>

# building and packaging

```bash
npm install

npm install -g @vscode/vsce

vsce package
```

<a name="license"></a>

# license

[apache 2.0](https://github.com/dstrn-xyz/docs/blob/main/LICENSE)

developed by dstrn. copyright 2019-2026 dstrn.
