/// <reference path="../../docs/wavebutler-plugin.d.ts" />
// Shows in channel names and descriptions whether streamers are live on Twitch.

var DEFAULT_DESCRIPTION = '[center][b][size=+2]%Streamer[/size][/b]\n%Pic[/center]\n' +
  '[b]Title:[/b] %Title\n[b]Game:[/b] %Game\n[b]Live for:[/b] %Uptime\n\n%Link\n\n' +
  '[b]Viewers:[/b] %Viewer\n[b]Followers:[/b] %Follower\n[b]Status:[/b] %Status';

registerPlugin({
  name: 'Twitch Status',
  version: '1.2',
  author: 'SnisLab',
  description: 'Keeps channel names and descriptions up to date with Twitch streamers.',
  apiVersion: 1,
  translations: { de: {
    'Message': 'Nachricht',
    'Keeps channel names and descriptions up to date with Twitch streamers.': 'Hält Channel-Namen und -Beschreibungen mit Twitch-Streamern aktuell.',
    'Create an application at https://dev.twitch.tv/console/apps.': 'Anwendung unter https://dev.twitch.tv/console/apps anlegen.',
    'Check every … minutes': 'Abfrage alle … Minuten',
    'Streamers get a live server group': 'Streamer bekommen eine Live-Servergruppe',
    'Live group': 'Live-Gruppe',
    'Server message when someone goes live': 'Servernachricht, wenn jemand live geht',
    '%Streamer (%Game) is live: %URL': '%Streamer (%Game) ist live: %URL',
    'Shorten game names for the channel name': 'Spielnamen für den Channel-Namen kürzen',
    'Add short name': 'Kürzung hinzufügen',
    'Game as Twitch calls it': 'Spiel laut Twitch',
    'Short name': 'Kurzform',
    'Add streamer': 'Streamer hinzufügen',
    'Twitch name (as in the address)': 'Twitch-Name (wie in der Adresse)',
    'Channel to update': 'Channel, der angepasst wird',
    'Channel name when live': 'Channel-Name, wenn live',
    '%Streamer, %Game, %Viewer; at most 40 characters': '%Streamer, %Game, %Viewer; höchstens 40 Zeichen',
    '%Streamer (%Game) is live': '%Streamer (%Game) ist live',
    'Channel name when offline': 'Channel-Name, wenn offline',
    '%Streamer is offline': '%Streamer ist offline',
    'Description': 'Beschreibung',
    'Preview image': 'Vorschaubild',
    'custom size': 'eigene Größe',
    'Width': 'Breite',
    'Height': 'Höhe',
    'Show the profile picture instead of the preview when offline': 'Offline das Profilbild statt der Vorschau zeigen',
    'Do not update further during the stream': 'Während des Streams nicht weiter aktualisieren',
    'TeamSpeak UID of the streamer': 'TeamSpeak-UID des Streamers',
    'Only for the live group.': 'Nur für die Live-Gruppe.',
  } },
  permissions: ['channels', 'servergroups', 'chat', 'http'],
  httpHosts: ['id.twitch.tv', 'api.twitch.tv'],
  vars: [
    { name: 'clientId', type: 'string', title: 'Twitch Client-ID', help: 'Create an application at https://dev.twitch.tv/console/apps.' },
    { name: 'clientSecret', type: 'password', title: 'Twitch Client-Secret' },
    { name: 'interval', type: 'number', title: 'Check every … minutes', default: 5 },
    { name: 'liveGroupOn', type: 'bool', title: 'Streamers get a live server group' },
    { name: 'liveGroup', type: 'group', title: 'Live group', showIf: { liveGroupOn: true } },
    { name: 'messageOn', type: 'bool', title: 'Server message when someone goes live' },
    { name: 'message', type: 'string', title: 'Message', help: '%Streamer, %Game, %URL', default: '%Streamer (%Game) is live: %URL', showIf: { messageOn: true } },
    { name: 'games', type: 'list', title: 'Shorten game names for the channel name', add: 'Add short name', vars: [
      { name: 'from', type: 'string', title: 'Game as Twitch calls it' },
      { name: 'to', type: 'string', title: 'Short name' },
    ] },
    { name: 'streamers', type: 'list', title: 'Streamer', add: 'Add streamer', vars: [
      { name: 'login', type: 'string', title: 'Twitch name (as in the address)' },
      { name: 'channel', type: 'channel', title: 'Channel to update' },
      { name: 'online', type: 'string', title: 'Channel name when live', help: '%Streamer, %Game, %Viewer; at most 40 characters', default: '%Streamer (%Game) is live' },
      { name: 'offline', type: 'string', title: 'Channel name when offline', help: '%Streamer', default: '%Streamer is offline' },
      { name: 'description', type: 'multiline', title: 'Description', help: '%Streamer %Pic %Logo %Title %Game %Uptime %Link %URL %Follower %Viewer %Status', default: DEFAULT_DESCRIPTION },
      { name: 'picture', type: 'select', title: 'Preview image', default: '320x180', options: [
        { value: '80x45', label: '80x45' }, { value: '320x180', label: '320x180' },
        { value: '640x360', label: '640x360' }, { value: 'custom', label: 'custom size' } ] },
      { name: 'width', type: 'number', title: 'Width', default: 400, showIf: { picture: 'custom' } },
      { name: 'height', type: 'number', title: 'Height', default: 225, showIf: { picture: 'custom' } },
      { name: 'logoOffline', type: 'bool', title: 'Show the profile picture instead of the preview when offline' },
      { name: 'freeze', type: 'bool', title: 'Do not update further during the stream' },
      { name: 'uid', type: 'string', title: 'TeamSpeak UID of the streamer', help: 'Only for the live group.' },
    ] },
  ],
}, function (bot, config) {
  var token = '';
  var running = false;
  var streamers = config.streamers.filter(function (s) { return s.login && s.channel; });
  if (!config.clientId || !config.clientSecret) {
    bot.log.warn('client ID and client secret are missing');
    return;
  }

  function json(options, done) {
    bot.http.request(options, function (err, res) {
      if (err) return done(err);
      if (res.status === 401) token = '';
      if (res.status !== 200) return done('HTTP ' + res.status);
      var data;
      try { data = JSON.parse(res.body); } catch (e) { return done('unlesbare Antwort'); }
      done(null, data);
    });
  }

  function login(done) {
    if (token) return done();
    json({
      method: 'POST',
      url: 'https://id.twitch.tv/oauth2/token',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'grant_type=client_credentials&client_id=' + encodeURIComponent(config.clientId) +
        '&client_secret=' + encodeURIComponent(config.clientSecret),
    }, function (err, data) {
      if (err) return bot.log.error('Twitch sign-in failed:', err);
      token = data.access_token;
      done();
    });
  }

  function helix(path, done) {
    json({ url: 'https://api.twitch.tv/helix/' + path, headers: { Authorization: 'Bearer ' + token, 'Client-Id': config.clientId } }, done);
  }

  function fill(template, values) {
    return template.replace(/%(Streamer|Pic|Logo|Title|Game|Uptime|Link|URL|Follower|Viewer|Status)/gi, function (all, key) {
      var v = values[key.toLowerCase()];
      return v === undefined ? all : v;
    });
  }

  function thousands(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function shorten(text, max) {
    var chars = Array.from(text);
    return chars.length <= max ? text : chars.slice(0, max - 3).join('') + '...';
  }

  function channelName(s, live, values) {
    var template = live ? (s.online || '%Streamer (%Game) is live') : (s.offline || '%Streamer is offline');
    var name = fill(template, values);
    if (Array.from(name).length > 40) {
      var game = config.games.filter(function (g) { return g.from === values.game && g.to; })[0];
      if (game) name = fill(template, Object.assign({}, values, { game: game.to }));
    }
    return shorten(name, 40);
  }

  function liveGroup(s, live) {
    if (!config.liveGroupOn || !config.liveGroup || !s.uid) return;
    bot.clients().forEach(function (c) {
      if (c.uid !== s.uid || (c.groups.indexOf(config.liveGroup) >= 0) === live) return;
      try {
        if (live) bot.addGroup(c.dbid, config.liveGroup);
        else bot.removeGroup(c.dbid, config.liveGroup);
      } catch (e) {
        bot.log.warn('live group not changed for', c.nick + ':', e.message);
      }
    });
  }

  function apply(s, user, stream, follower) {
    var live = !!stream;
    var url = 'https://www.twitch.tv/' + user.login;
    var logo = '[img]' + user.profile_image_url + '[/img]';
    var picture = '';
    var uptime = '>> offline <<';
    if (live) {
      var size = s.picture === 'custom' ? (s.width || 400) + 'x' + (s.height || 225) : (s.picture || '320x180');
      var parts = size.split('x');
      // The number makes the TeamSpeak client load a fresh picture.
      picture = '[img]' + stream.thumbnail_url.replace('{width}', parts[0]).replace('{height}', parts[1]) + '?' + Date.now() + '[/img]';
      var minutes = Math.max(0, Math.floor((Date.now() - Date.parse(stream.started_at)) / 60000));
      uptime = Math.floor(minutes / 60) + 'h ' + (minutes % 60) + 'min';
    } else if (s.logoOffline) {
      picture = logo;
    }
    var values = {
      streamer: user.display_name,
      pic: picture,
      logo: logo,
      title: live ? stream.title : '>> offline <<',
      game: live ? stream.game_name : '-',
      uptime: uptime,
      link: '[url]' + url + '[/url]',
      url: url,
      follower: follower === null ? '?' : thousands(follower),
      viewer: live ? thousands(stream.viewer_count) : '0',
      status: user.broadcaster_type === 'partner' ? 'Twitch-Partner' : user.broadcaster_type === 'affiliate' ? 'Twitch-Affiliate' : 'Twitch-User',
    };

    liveGroup(s, live);

    var seenKey = 'live:' + s.login.toLowerCase();
    var seen = bot.store.get(seenKey);
    var isNew = live && seen !== stream.id;
    if (isNew) {
      bot.store.set(seenKey, stream.id);
      // Not for a stream that was running long before the bot looked.
      var fresh = Date.now() - Date.parse(stream.started_at) < (interval + 1) * 60000;
      if (config.messageOn && config.message && fresh) {
        try {
          bot.broadcast(fill(config.message, Object.assign({}, values, { url: url.replace('https://', '') })));
        } catch (e) {
          bot.log.warn('server message not sent:', e.message);
        }
      }
    }
    if (live && s.freeze && !isNew) return;

    var name = channelName(s, live, values);
    var channel = bot.channels().filter(function (c) { return c.id === s.channel; })[0];
    if (!channel) return bot.log.warn('channel', s.channel, 'of', s.login, 'does not exist');
    try {
      if (channel.name !== name) bot.setChannelName(s.channel, name);
      var description = shorten(fill(s.description || DEFAULT_DESCRIPTION, values), 8000);
      var key = 'description:' + s.channel;
      if (bot.store.get(key) !== description) {
        bot.setChannelDescription(s.channel, description);
        bot.store.set(key, description);
      }
    } catch (e) {
      bot.log.warn('channel not changed for', s.login + ':', e.message);
    }
  }

  // One streamer after the other, one request after the other.
  function update(index) {
    var s = streamers[index];
    if (!s) {
      running = false;
      return;
    }
    var next = function (problem) {
      if (problem) bot.log.warn(s.login + ':', problem);
      update(index + 1);
    };
    var name = encodeURIComponent(s.login.trim().toLowerCase());
    helix('users?login=' + name, function (err, users) {
      if (err) return next(err);
      var user = users.data && users.data[0];
      if (!user) return next('there is no such Twitch name');
      helix('streams?user_login=' + name, function (err, streams) {
        if (err) return next(err);
        var stream = streams.data && streams.data[0];
        helix('channels/followers?first=1&broadcaster_id=' + user.id, function (err, followers) {
          apply(s, user, stream && stream.type === 'live' ? stream : null, err ? null : followers.total);
          next();
        });
      });
    });
  }

  function run() {
    if (running || bot.self().channel === 0) return;
    login(function () {
      running = true;
      update(0);
    });
  }

  var interval = Math.max(1, config.interval || 5);
  // A request that never answers must not stop all later rounds.
  bot.every(interval * 60000, function () { running = false; run(); });
  bot.after(2000, run);
});
