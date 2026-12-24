/// <reference path="../../docs/wavebutler-plugin.d.ts" />
// A WoT clan's upcoming Clan Wars battles in a channel description.

registerPlugin({
  name: 'WoT Clan Wars',
  version: '1.2',
  author: 'SnisLab',
  description: 'Lists your clan\'s upcoming Clan Wars battles in a channel description.',
  apiVersion: 1,
  translations: { de: {
    'Check every … minutes': 'Abfrage alle … Minuten',
    'Lists your clan\'s upcoming Clan Wars battles in a channel description.': 'Listet die anstehenden Clan-Wars-Gefechte deines Clans in einer Channel-Beschreibung.',
    'Create it at https://developers.wargaming.net': 'Anlegen unter https://developers.wargaming.net',
    'Europe': 'Europa',
    'North America': 'Nordamerika',
    'Asia': 'Asien',
    'Clan tag': 'Clan-Kürzel',
    'Channel for the list': 'Channel für die Liste',
    'Time zone: hours ahead of UTC (winter time)': 'Zeitzone: Stunden vor UTC (Winterzeit)',
    'Apply European summer time': 'Europäische Sommerzeit berücksichtigen',
  } },
  permissions: ['channels', 'http'],
  httpHosts: ['api.worldoftanks.eu', 'api.worldoftanks.com', 'api.worldoftanks.asia'],
  vars: [
    { name: 'apiKey', type: 'password', title: 'Wargaming Application-ID', help: 'Create it at https://developers.wargaming.net' },
    { name: 'region', type: 'select', title: 'Region', default: 'eu', options: [
      { value: 'eu', label: 'Europe' }, { value: 'com', label: 'North America' }, { value: 'asia', label: 'Asia' } ] },
    { name: 'tag', type: 'string', title: 'Clan tag', placeholder: 'ABC' },
    { name: 'channel', type: 'channel', title: 'Channel for the list' },
    { name: 'interval', type: 'number', title: 'Check every … minutes', default: 10 },
    { name: 'offset', type: 'number', title: 'Time zone: hours ahead of UTC (winter time)', default: 1 },
    { name: 'summer', type: 'bool', title: 'Apply European summer time', default: true },
  ],
}, function (bot, config) {
  if (!config.apiKey || !config.tag || !config.channel) {
    bot.log.warn('application ID, clan tag and channel are required');
    return;
  }

  function api(path, query, done) {
    bot.http.request({
      url: 'https://api.worldoftanks.' + config.region + '/' + path + '/?application_id=' + encodeURIComponent(config.apiKey) + '&' + query,
    }, function (err, res) {
      if (err) return done(err);
      var data;
      try { data = JSON.parse(res.body); } catch (e) { return done('unlesbare Antwort, HTTP ' + res.status); }
      if (data.status !== 'ok') return done((data.error && data.error.message) || 'Fehler');
      done(null, data.data);
    });
  }

  // Summer time in Europe: from the last Sunday of March to that of October, 01:00 UTC.
  function lastSunday(year, month) {
    var d = new Date(Date.UTC(year, month + 1, 0, 1));
    return d.getTime() - d.getUTCDay() * 86400000;
  }

  function when(seconds) {
    var t = seconds * 1000;
    var hours = Number(config.offset) || 0;
    var year = new Date(t).getUTCFullYear();
    if (config.summer && t >= lastSunday(year, 2) && t < lastSunday(year, 9)) hours += 1;
    var d = new Date(t + hours * 3600000);
    var two = function (n) { return (n < 10 ? '0' : '') + n; };
    return two(d.getUTCDate()) + '.' + two(d.getUTCMonth() + 1) + '. ' + two(d.getUTCHours()) + ':' + two(d.getUTCMinutes());
  }

  function publish(lines) {
    var text = (bot.language() === 'de' ? '[b]Anstehende Clan-Wars-Gefechte[/b] (' : '[b]Upcoming Clan Wars battles[/b] (') + config.tag + ')\n' + (lines.length ? lines.join('\n') : (bot.language() === 'de' ? 'keine' : 'none'));
    if (bot.store.get('description') === config.channel + ':' + text) return;
    try {
      bot.setChannelDescription(config.channel, text.slice(0, 8000));
      bot.store.set('description', config.channel + ':' + text);
    } catch (e) {
      bot.log.warn('description not changed:', e.message);
    }
  }

  // The details of one battle after the other, so that requests do not pile up.
  function describe(battles, lines) {
    var b = battles[lines.length];
    if (!b) return publish(lines);
    api('wot/globalmap/provinces', 'front_id=' + encodeURIComponent(b.front_id) + '&province_id=' + encodeURIComponent(b.province_id) + '&fields=arena_name', function (err, provinces) {
      var map = !err && provinces && provinces[0] ? provinces[0].arena_name : '?';
      var finish = function (rival) {
        var line = when(b.time) + (b.vehicle_level ? (bot.language() === 'de' ? '  Stufe ' : '  tier ') + b.vehicle_level : '') + '  ' + map + (bot.language() === 'de' ? '  gegen ' : '  vs ') + rival;
        describe(battles, lines.concat(line));
      };
      if (!b.competitor_id) return finish('?');
      api('wot/globalmap/claninfo', 'clan_id=' + b.competitor_id + '&fields=tag', function (err, clans) {
        var clan = !err && clans && clans[b.competitor_id];
        finish(clan ? clan.tag : '?');
      });
    });
  }

  function update() {
    if (bot.self().channel === 0) return;
    var tag = config.tag.trim().toUpperCase();
    api('wot/clans/list', 'fields=clan_id,tag&search=' + encodeURIComponent(tag), function (err, clans) {
      if (err) return bot.log.warn('clan search failed:', err);
      var clan = (clans || []).filter(function (c) { return String(c.tag).toUpperCase() === tag; })[0];
      if (!clan) return bot.log.warn('clan not found:', tag);
      api('wot/globalmap/clanbattles', 'clan_id=' + clan.clan_id, function (err, battles) {
        if (err) return bot.log.warn('cannot fetch the battles:', err);
        var next = (battles || []).slice().sort(function (a, b) { return a.time - b.time; }).slice(0, 20);
        describe(next, []);
      });
    });
  }

  bot.every(Math.max(1, config.interval || 10) * 60000, update);
  bot.after(2000, update);
});
