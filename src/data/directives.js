/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

const DIRECTIVES = [
  {
    label: '@extends',
    snippet: "@extends('${1:layout}')",
    detail: 'extend a layout template',
    documentation: 'specifies the parent layout template this view extends\n\n```d\n@extends(\'layouts/main\')\n```'
  },
  {
    label: '@section',
    snippet: "@section('${1:name}')\n\t$0\n@endsection",
    detail: 'define a named content section',
    documentation: 'defines content filling a `@yield` placeholder in the parent layout\n\n```d\n@section(\'title\')\n  home page\n@endsection\n```'
  },
  {
    label: '@endsection',
    snippet: '@endsection',
    detail: 'close section block',
    documentation: 'terminates a `@section` block'
  },
  {
    label: '@yield',
    snippet: "@yield('${1:name}')",
    detail: 'output a named content section',
    documentation: 'renders content defined by a child template section\n\n```d\n@yield(\'content\')\n```'
  },
  {
    label: '@include',
    snippet: "@include('${1:partial}')",
    detail: 'include a partial template',
    documentation: 'renders another template file inline, partial inherits parent scope automatically\n\n```d\n@include(\'partials/nav\')\n```'
  },
  {
    label: '@if',
    snippet: '@if(${1:condition})\n\t$0\n@endif',
    detail: 'conditional block',
    documentation: 'renders body when condition evaluates to truthy\n\n```d\n@if(user)\n  <p>hello {{ user.name }}</p>\n@endif\n```'
  },
  {
    label: '@elseif',
    snippet: '@elseif(${1:condition})',
    detail: 'secondary condition branch',
    documentation: 'adds an extra condition branch inside an `@if` block\n\n```d\n@elseif(user.isGuest)\n```'
  },
  {
    label: '@else',
    snippet: '@else',
    detail: 'fallback conditional branch',
    documentation: 'fallback branch executed when preceding conditions are falsy'
  },
  {
    label: '@endif',
    snippet: '@endif',
    detail: 'close conditional block',
    documentation: 'terminates an `@if` block'
  },
  {
    label: '@for',
    snippet: '@for(${1:let i = 0; i < ${2:length}; i++})\n\t$0\n@endfor',
    detail: 'javascript for loop',
    documentation: 'standard loop with counter\n\n```d\n@for(let i = 0; i < 5; i++)\n  <span>{{ i }}</span>\n@endfor\n```'
  },
  {
    label: '@endfor',
    snippet: '@endfor',
    detail: 'close for loop block',
    documentation: 'terminates a `@for` loop'
  },
  {
    label: '@foreach',
    snippet: '@foreach(${1:item} of ${2:items})\n\t$0\n@endforeach',
    detail: 'iterate over a collection',
    documentation: 'loops over elements in an iterable collection\n\n```d\n@foreach(post of posts)\n  <h2>{{ post.title }}</h2>\n@endforeach\n```'
  },
  {
    label: '@endforeach',
    snippet: '@endforeach',
    detail: 'close foreach loop block',
    documentation: 'terminates a `@foreach` loop'
  },
  {
    label: '@forelse',
    snippet: '@forelse(${1:item} of ${2:items})\n\t$0\n@empty\n\t${3:<!-- empty -->}\n@endforelse',
    detail: 'loop with empty fallback',
    documentation: 'loops over items or renders `@empty` block when collection is empty\n\n```d\n@forelse(item of items)\n  <li>{{ item.name }}</li>\n@empty\n  <li>no items</li>\n@endforelse\n```'
  },
  {
    label: '@empty',
    snippet: '@empty',
    detail: 'empty fallback branch for forelse',
    documentation: 'branch rendered when forelse collection has zero items'
  },
  {
    label: '@endforelse',
    snippet: '@endforelse',
    detail: 'close forelse loop block',
    documentation: 'terminates a `@forelse` loop'
  },
  {
    label: '@pagination',
    snippet: '@pagination(${1:paginator})',
    detail: 'render pagination links',
    documentation: 'outputs navigation links for a paginator instance\n\n```d\n@pagination(posts)\n```'
  },
  {
    label: '@endpagination',
    snippet: '@endpagination',
    detail: 'close pagination block',
    documentation: 'terminates a `@pagination` block'
  },
  {
    label: '@js',
    snippet: '@js\n\t$0\n@endjs',
    detail: 'inline javascript compute block',
    documentation: 'executes server side javascript to compute view variables near usage\n\n```d\n@js\n  const initials = user.name.slice(0, 2);\n@endjs\n```'
  },
  {
    label: '@endjs',
    snippet: '@endjs',
    detail: 'close javascript compute block',
    documentation: 'terminates an `@js` block'
  },
  {
    label: '@t',
    snippet: "@t('${1:key}')",
    detail: 'translation helper directive',
    documentation: 'outputs localized string for the specified key\n\n```d\n@t(\'nav.home\')\n```'
  },
  {
    label: '@ruby',
    snippet: '@ruby(${1:base}, ${2:reading})',
    detail: 'japanese furigana ruby annotation',
    documentation: 'generates html ruby tag or processes bracket notation\n\n```d\n@ruby(\'漢字\', \'かんじ\')\n```'
  },
  {
    label: '@json',
    snippet: '@json(${1:value})',
    detail: 'safely json encode value',
    documentation: 'serializes server variable to a safe json literal\n\n```d\n@json(settings)\n```'
  }
];

module.exports = { DIRECTIVES };
