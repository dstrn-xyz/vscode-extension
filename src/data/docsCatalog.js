/*
 * copyright 2019-2026 dstrn
 * licensed under the apache license, version 2.0
 * https://www.apache.org/licenses/LICENSE-2.0
 */

const DOCS_CATALOG = [
  {
    id: 'routing',
    section: 'fundamentals',
    title: 'routing',
    url: 'https://framework.dstrn.xyz/docs/fundamentals/routing',
    summary: 'route registration methods prefix groups and named route helpers',
    markdown: `
# routing

define routes in \`routes/web.js\`:

\`\`\`javascript
Route.get('/', 'HomeController@index').name('home');
Route.post('/users', 'UserController@store').name('users.store');

Route.group({ prefix: '/admin', middleware: 'AuthMiddleware@requireAuth' }, (admin) => {
  admin.get('/dashboard', 'AdminController@dashboard').name('admin.dashboard');
});
\`\`\`

generate urls with \`route('name', params)\` and check active routes with \`routeIs('admin.*')\`.
`
  },
  {
    id: 'controllers',
    section: 'fundamentals',
    title: 'controllers',
    url: 'https://framework.dstrn.xyz/docs/fundamentals/controllers',
    summary: 'request logic response helpers and validation inside controllers',
    markdown: `
# controllers

controllers return response helper objects:

\`\`\`javascript
export default class UserController {
  async index(req) {
    const users = await User.all();
    return render('users.index', { users });
  }

  async store(req) {
    const val = validate(req.body, { email: 'required|email' });
    if (val.fails()) return abort(422).withErrors(val.errors());
    const user = await User.create(req.body);
    return json({ user });
  }
}
\`\`\`
`
  },
  {
    id: 'responses',
    section: 'fundamentals',
    title: 'responses',
    url: 'https://framework.dstrn.xyz/docs/fundamentals/responses',
    summary: 'return based response pipeline render json redirect back abort and stream',
    markdown: `
# responses

always return response helpers directly from controller methods:

- \`return render('view.name', data)\`
- \`return json(data, 200)\`
- \`return redirect(url, 302)\`
- \`return back()\`
- \`return abort(404, 'not found')\`
- \`return status(200)\`
- \`return stream(writer)\`
`
  },
  {
    id: 'views',
    section: 'fundamentals',
    title: 'views and templating',
    url: 'https://framework.dstrn.xyz/docs/fundamentals/views',
    summary: 'template directives layout extension partials and inline computation',
    markdown: `
# views

dframework compiles \`.d\` templates in memory:

\`\`\`d
@extends('layouts/app')

@section('content')
  <h1>{{ title }}</h1>

  @foreach(user of users)
    <p>{{ user.name }}</p>
  @endforeach

  @include('partials/footer')
@endsection
\`\`\`
`
  },
  {
    id: 'helpers',
    section: 'fundamentals',
    title: 'globals and facades',
    url: 'https://framework.dstrn.xyz/docs/fundamentals/helpers',
    summary: 'global facades Route DB Auth Session Job Log and utility functions',
    markdown: `
# globals and facades

never import global facades in controllers or views:

- \`Route\`: route registration
- \`Socket\`: websocket handlers
- \`DB\`: fluent database query builder
- \`Auth\`: session authentication (\`Auth.user()\`, \`Auth.login()\`)
- \`Session\`: session store (\`Session.get()\`, \`Session.put()\`)
- \`Job\`: worker queue (\`Job.dispatch()\`)
- \`Log\`: structured logger
- \`Config\`: configuration reader
- \`Tracker\`: request telemetry tracker (\`Tracker.capture()\`, \`Tracker.sink()\`)
- \`Locale\`: locale management (\`Locale.set()\`)
`
  },
  {
    id: 'middlewares',
    section: 'fundamentals',
    title: 'middlewares',
    url: 'https://framework.dstrn.xyz/docs/fundamentals/middlewares',
    summary: 'request filtering classes using ClassName@method syntax',
    markdown: `
# middlewares

middlewares use explicit \`ClassName@method\` format:

\`\`\`javascript
export default class AuthMiddleware {
  async requireAuth(req, next) {
    if (!Auth.check()) {
      return redirect('/login', true);
    }
    const devices = await Device.where({ user_id: Auth.user().id, revoked: false }).get();
    return next({ devices });
  }
}
\`\`\`
`
  },
  {
    id: 'models',
    section: 'database',
    title: 'active record models',
    url: 'https://framework.dstrn.xyz/docs/database/models',
    summary: 'active record models relationships and query building',
    markdown: `
# models

\`\`\`javascript
import { Model } from 'dframework';

export default class User extends Model {
  static table = 'users';
  static casts = { metadata: 'json' };

  posts() {
    return this.hasMany(Post, 'user_id');
  }
}

// queries
const users = await User.with('posts').where('status', 'active').get();
const user = await User.find(1);
\`\`\`
`
  },
  {
    id: 'query-builder',
    section: 'database',
    title: 'query builder',
    url: 'https://framework.dstrn.xyz/docs/database/query-builder',
    summary: 'database operations with DB facade and parameterized bindings',
    markdown: `
# query builder

\`\`\`javascript
const rows = await DB.table('users')
  .where('status', 'active')
  .orderBy('created_at', 'desc')
  .get();

// parameterized raw queries
const custom = await DB.query('SELECT * FROM users WHERE email = ?', [email]);

// scoped atomic transactions
const created = await DB.transaction(async () => {
  const user = await User.create({ name: 'test' });
  await Profile.create({ user_id: user.id });
  return user;
});
\`\`\`
`
  },
  {
    id: 'components',
    section: 'frontend',
    title: 'built in components',
    url: 'https://framework.dstrn.xyz/docs/frontend/components',
    summary: 'custom elements library d-form d-link d-checkbox d-combobox d-hamburger',
    markdown: `
# built in components

custom web elements compiled into runtime bundle:

- \`<d-form action="/login" method="POST">\`: ajax form with csrf
- \`<d-link href="/profile">\`: client side router navigation
- \`<d-checkbox text="remember" name="remember">\`: form switch
- \`<d-combobox name="item" placeholder="select">\`: searchable dropdown
- \`<d-hamburger target="#nav-links" breakpoint="md">\`: mobile nav
- \`<d-modal id="dialog">\`: dialog container
`
  },
  {
    id: 'dspa',
    section: 'frontend',
    title: 'dspa client router',
    url: 'https://framework.dstrn.xyz/docs/frontend/dspa',
    summary: 'single page navigation dom morphing and scoped script lifecycle',
    markdown: `
# dspa router

dSPA transforms multi page applications into single page apps:

- links with \`d-link\` attribute or \`<d-link>\` are intercepted
- forms with \`<d-form>\` submit via fetch with auto CSRF
- scripts in swapped content execute in isolated cleanup scopes
`
  },
  {
    id: 'jobs',
    section: 'asynchronous',
    title: 'background jobs',
    url: 'https://framework.dstrn.xyz/docs/asynchronous/jobs',
    summary: 'worker thread queue and job dispatching',
    markdown: `
# background jobs

dispatch jobs to worker threads:

\`\`\`javascript
await Job.dispatch('SendEmailJob', { userId: 1 });
\`\`\`
`
  },
  {
    id: 'websockets',
    section: 'asynchronous',
    title: 'websockets',
    url: 'https://framework.dstrn.xyz/docs/asynchronous/websockets',
    summary: 'realtime websocket routes event broadcasting and user targeting',
    markdown: `
# websockets

\`\`\`javascript
Socket.on('chat.message', 'ChatController@message');

// broadcast to all
Socket.broadcast('post.created', { id: 1 });

// target specific user
Socket.toUser(userId, 'notification', { text: 'hello' });
\`\`\`
`
  },
  {
    id: 'mail',
    section: 'asynchronous',
    title: 'mail',
    url: 'https://framework.dstrn.xyz/docs/asynchronous/mail',
    summary: 'smtp ses log webhook mail transports recipient normalization and faking',
    markdown: `
# mail

send transactional emails and render views:

\`\`\`javascript
await Mail.to('user@example.com').send('emails.welcome', { user });

// raw text email
await Mail.raw('hello world', { to: 'user@example.com', subject: 'hello' });
\`\`\`
`
  },
  {
    id: 'testing',
    section: 'other',
    title: 'testing',
    url: 'https://framework.dstrn.xyz/docs/other/testing',
    summary: 'unified test facade assertions service fakes and browser client',
    markdown: `
# testing

unified test facade and service fakes:

\`\`\`javascript
import { test, Tester } from 'dframework/testing';

test('creates record in database', async () => {
  Tester.fake({ jobs: true, socket: true });

  const res = await Tester.post('/checkout', { cartId: 10 });
  res.assertOk();

  Tester.assertDispatched('SendOrderConfirmationJob');
  Tester.assertBroadcast('order.completed');
  await Tester.assertDatabaseHas('orders', { cart_id: 10 });
});
\`\`\`
`
  }
];

module.exports = { DOCS_CATALOG };
