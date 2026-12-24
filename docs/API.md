# Plugin API, version 1

A plugin is one JavaScript file. Nothing has to be compiled or installed. How to submit one is
described in [CONTRIBUTING.md](../CONTRIBUTING.md).

- [First plugin](#first-plugin) · [Manifest](#manifest) · [Settings](#settings) ·
  [Permissions](#permissions) · [Events](#events) · [Functions](#functions) ·
  [Limits](#limits) · [Translations](#translations) · [Testing](#testing)

## First plugin

This plugin greets everyone who comes into the bot's channel:

```js
/// <reference path="../../docs/wavebutler-plugin.d.ts" />
registerPlugin({
  name: 'Hello',
  version: '1.0',
  description: 'Greets everyone who comes into the bot\'s channel.',
  author: 'Your name',
  apiVersion: 1,
  permissions: ['chat'],
  vars: [
    { name: 'text', title: 'Message', type: 'string', default: 'Hello {nick}!' },
  ],
}, function (bot, config) {
  function greet(client) {
    if (client.self || client.channel !== bot.self().channel) return;
    bot.message(client.id, config.text.replace('{nick}', client.nick));
  }
  bot.on('clientMove', function (e) { greet(e.client); }); // from another channel
  bot.on('clientJoin', function (e) { greet(e.client); }); // straight after connecting
});
```

The first line is optional. It gives your editor the types of the API.

`registerPlugin(manifest, main)` is called exactly once. `main` runs once for every bot in which
the plugin is switched on, and again when its settings are saved. The API only exists inside
`main`: the file is also run on its own to read the manifest, which may take one second at most.

## Manifest

| Field | Meaning |
|---|---|
| `name` | Name in the interface |
| `version` | `1.0` or `1.0.2`; raise it with every change |
| `description` | One sentence about what it does |
| `author` | You |
| `apiVersion` | `1` |
| `permissions` | What the plugin may do, see [Permissions](#permissions) |
| `httpHosts` | Hosts it may talk to; needed with, and only with, the permission `http` |
| `vars` | Its [settings](#settings) |
| `translations` | See [Translations](#translations) |

`version`, `description` and `author` are required in this catalog.

## Settings

Every entry of `vars` becomes a field in the interface. Its value is `config.<name>`.

| Field | Meaning |
|---|---|
| `name` | Letters, digits and `_`, starting with a letter |
| `type` | See below |
| `title`, `help` | Label and explanation |
| `default` | Value until the user changes it |
| `placeholder` | Grey example text, for `string` and `multiline` |
| `options` | For `select`: `[{ value: 'a', label: 'First' }]` |
| `showIf` | `{ other: value }`: show the field only while the field `other` next to it has this value. The value itself is kept |
| `vars`, `add` | For `list`: the fields of an entry, and the label of the button that adds one |

| Type | Value in `config` |
|---|---|
| `string`, `multiline`, `password`, `select` | text |
| `number` | number |
| `bool` | `true` or `false` |
| `channel`, `group` | id of a channel or server group, a number |
| `groups` | array of server group ids |
| `list` | array of objects |

Passwords are stored unencrypted in the bot's database.

A list looks like this:

```js
vars: [{ name: 'streamers', type: 'list', title: 'Streamers', add: 'Add streamer', vars: [
  { name: 'name', type: 'string', title: 'Name' },
  { name: 'channel', type: 'channel', title: 'Channel' },
] }]
// config.streamers = [{ name: 'abc', channel: 5 }]
```

Lists cannot contain lists or passwords. An entry in which nothing was typed or chosen is not
saved; checkboxes and `select` fields do not count.

## Permissions

The user sees the permissions and allows them by switching the plugin on.

| Permission | Allows |
|---|---|
| `chat` | sending messages |
| `move` | moving clients, the bot included |
| `channels` | renaming channels and changing their descriptions |
| `servergroups` | giving and taking server groups |
| `speak` | reading text aloud |
| `audio` | changing playback and volume |
| `http` | requests to the hosts in `httpHosts` |

Events, lists of clients and channels, storage, log and timers need no permission. On the
TeamSpeak server the bot also needs the rights for what the plugin does.

If a new version asks for more, it is not installed automatically, and it only starts after the
user has switched the plugin off and on again.

## Events

`bot.on(name, function (e) { … })` registers a function. The code of a plugin never runs twice at
the same time; events wait for each other.

| Name | Content of `e` |
|---|---|
| `connect` | `reconnected`. Also comes right after switching on if the bot is already connected |
| `disconnect` | `willReconnect` |
| `clientJoin` | `client` has entered the server. Not for those who were there when the bot connected |
| `clientLeave` | `client` has left the server |
| `clientMove` | `client`, `from` (0 if unknown), `to`, `by` (name, or empty) |
| `chat` | `client`, `message`, `private`. The bot's own messages are left out |
| `groupAdded`, `groupRemoved` | `client`, `group` |
| `player` | the same as `bot.audio.state()` |

A **client** is `{ id, dbid, uid, nick, channel, groups, self }`. `id` changes with every
connection, `dbid` and `uid` stay. UIDs look different on TeamSpeak 6 than on TeamSpeak 3.

Someone who comes into the bot's channel causes `clientMove` or, straight after connecting,
`clientJoin`. You usually need both. Without the right to subscribe to all channels, the bot only
sees its own.

## Functions

Errors are thrown; catch them with `try`/`catch`. An error nobody catches is written to the log and
ends the current function, but the plugin goes on. An error while `main` runs keeps the plugin from
starting.

### Server

| Call | Permission |
|---|---|
| `bot.self()`: the bot as a client | – |
| `bot.clients()`: all clients the bot sees | – |
| `bot.client(id)`: a client or `null` | – |
| `bot.channels()`: `[{ id, parent, name }]` | – |
| `bot.presence()`: asks the server for `[{ id, away, inputMuted, outputMuted, idle }]`. `idle` is in seconds, and 0 if the bot may not read the client list | – |
| `bot.language()`: language the bot writes in, `en` or `de` | – |
| `bot.say(text)`: message to the bot's channel | `chat` |
| `bot.message(clientId, text)`: private message | `chat` |
| `bot.broadcast(text)`: message to the whole server | `chat` |
| `bot.move(clientId, channelId, password)`: use `''` for no password | `move` |
| `bot.setChannelName(channelId, name)` | `channels` |
| `bot.setChannelDescription(channelId, text)`: may contain BBCode | `channels` |
| `bot.addGroup(dbid, groupId)`, `bot.removeGroup(dbid, groupId)` | `servergroups` |

Note that groups are given to a `dbid`, not to an `id`.

### Audio

| Call | Permission |
|---|---|
| `bot.speak(text)`: reads up to 300 characters aloud. Fails if the user has not installed speech | `speak` |
| `bot.audio.state()`: `{ playing, title, source, position, volume, muted }` | – |
| `bot.audio.play(source, title)`: a file of the media folder, or an http(s) address of a host in `httpHosts` | `audio` |
| `bot.audio.stop()` | `audio` |
| `bot.audio.setVolume(volume)`: 0 to 100 | `audio` |

### Storage

Text that survives restarts, separate for every bot and plugin. Use `JSON.stringify` for objects.

- `bot.store.get(key)`: text or `null`
- `bot.store.set(key, value)`
- `bot.store.delete(key)`
- `bot.store.keys()`

### Time and log

- `bot.every(ms, fn)`: again and again
- `bot.after(ms, fn)`: once
- `bot.log.info(…)`, `bot.log.warn(…)`, `bot.log.error(…)`: written to the log of the bot

The shortest time is 1000 ms. Timers end with the plugin and cannot be cancelled before.

### HTTP

```js
bot.http.request(
  { method: 'GET', url: 'https://api.example.org/x', headers: {}, body: '' },
  function (err, res) { // res = { status, body }
    if (err) return bot.log.warn(err);
    if (res.status !== 200) return bot.log.warn('status', res.status);
    var data = JSON.parse(res.body);
  });
```

Only hosts in `httpHosts` can be reached, written exactly as in the address and with the port if
there is one. This is also true for redirects. An answer such as 404 is not an `err`.

## Limits

- The language is that of [goja](https://github.com/dop251/goja): ES5.1 and large parts of ES6.
  This is **not Node.js**: there is no `require`, `fetch`, `fs`, `setTimeout` or npm.
- A function may run for 5 seconds, including its calls to the server, which take up to 3 seconds
  each. After that the plugin is stopped.
- It is also stopped if the memory of the bot grows by more than 256 MiB while a function runs.
- If more than 256 events are waiting, further ones are dropped.

| | At most |
|---|---|
| Size of the file | 1 MiB |
| Timers at the same time | 50 |
| Stored keys | 1000, up to 200 bytes each |
| Stored value | 64 KiB |
| HTTP requests at the same time | 8 |
| Time for an HTTP request | 10 seconds |
| Size of an HTTP answer | 1 MiB |

## Translations

Write all texts of the manifest in English and add translations. The key is the text exactly as it
stands in the file. Texts without a translation stay as they are, and so do values in `default`.

```js
registerPlugin({
  name: 'Hello',
  translations: { de: { 'Hello': 'Hallo', 'Message': 'Nachricht' } },
  vars: [{ name: 'text', title: 'Message', type: 'string' }],
  // …
```

For texts your plugin writes on the server, look at `bot.language()`.

## Testing

Upload your `plugin.js` in the web interface under System → Settings → Plugins → Own plugin, then
switch it on under "Plugins" of a bot. Its messages and errors are in the log of the bot.

The checks of a pull request can also be run on Linux (x86-64):

```sh
.github/get-plugincheck.sh ./plugincheck
./plugincheck check plugins/hello
```
