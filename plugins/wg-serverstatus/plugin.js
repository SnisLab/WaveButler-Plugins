/// <reference path="../../docs/wavebutler-plugin.d.ts" />
// Player numbers of the Wargaming servers (WoT, WoWS, WoT Blitz) in channel names.

registerPlugin({
  name: 'Wargaming server status',
  version: '1.2',
  author: 'SnisLab',
  description: 'Writes player numbers of WoT, WoWS and WoT Blitz into channel names.',
  apiVersion: 1,
  translations: { de: {
    'Check every … minutes': 'Abfrage alle … Minuten',
    'Create it at https://developers.wargaming.net': 'Anlegen unter https://developers.wargaming.net',
    'Europe': 'Europa',
    'North America': 'Nordamerika',
    'Asia': 'Asien',
    'Wargaming server status': 'Wargaming Serverstatus',
    'Writes player numbers of WoT, WoWS and WoT Blitz into channel names.': 'Schreibt Spielerzahlen von WoT, WoWS und WoT Blitz in Channel-Namen.',
    'Word when a server reports no number': 'Wort, wenn ein Server keine Zahl meldet',
    'Add channel': 'Channel hinzufügen',
    'Game': 'Spiel',
    'Channel name': 'Channel-Name',
    '%game, %players (all servers together), %players:EU1 (one server); at most 40 characters': '%game, %players (alle Server zusammen), %players:EU1 (ein Server); höchstens 40 Zeichen',
  } },
  permissions: ['channels', 'http'],
  httpHosts: ['api.worldoftanks.eu', 'api.worldoftanks.com', 'api.worldoftanks.asia'],
  vars: [
    { name: 'apiKey', type: 'password', title: 'Wargaming Application-ID', help: 'Create it at https://developers.wargaming.net' },
    { name: 'region', type: 'select', title: 'Region', default: 'eu', options: [
      { value: 'eu', label: 'Europe' }, { value: 'com', label: 'North America' }, { value: 'asia', label: 'Asia' } ] },
    { name: 'interval', type: 'number', title: 'Check every … minutes', default: 5 },
    { name: 'offline', type: 'string', title: 'Word when a server reports no number', default: 'offline' },
    { name: 'channels', type: 'list', title: 'Channel', add: 'Add channel', vars: [
      { name: 'channel', type: 'channel', title: 'Channel' },
      { name: 'game', type: 'select', title: 'Game', default: 'wot', options: [
        { value: 'wot', label: 'World of Tanks' }, { value: 'wows', label: 'World of Warships' }, { value: 'wotb', label: 'WoT Blitz' } ] },
      { name: 'template', type: 'string', title: 'Channel name', help: '%game, %players (all servers together), %players:EU1 (one server); at most 40 characters', default: '[cspacer]%game: %players' },
    ] },
  ],
}, function (bot, config) {
  var names = { wot: 'WoT', wows: 'WoWS', wotb: 'Blitz' };
  var entries = config.channels.filter(function (e) { return e.channel; });
  if (!config.apiKey) {
    bot.log.warn('the application ID is missing');
    return;
  }
  var offline = config.offline || 'offline';

  function name(entry, servers) {
    var byServer = {};
    var total = 0;
    var any = false;
    (servers || []).forEach(function (s) {
      if (typeof s.players_online !== 'number') return;
      byServer[String(s.server).toUpperCase()] = s.players_online;
      total += s.players_online;
      any = true;
    });
    var text = (entry.template || '[cspacer]%game: %players')
      .replace(/%players:([A-Za-z0-9]+)/g, function (all, server) {
        var n = byServer[server.toUpperCase()];
        return n === undefined ? offline : String(n);
      })
      .replace(/%players/g, any ? String(total) : offline)
      .replace(/%game/g, names[entry.game] || entry.game);
    return Array.from(text).slice(0, 40).join('');
  }

  function update() {
    if (!entries.length || bot.self().channel === 0) return;
    bot.http.request({
      url: 'https://api.worldoftanks.' + config.region + '/wgn/servers/info/?application_id=' + encodeURIComponent(config.apiKey),
    }, function (err, res) {
      if (err) return bot.log.warn('request failed:', err);
      var data;
      try { data = JSON.parse(res.body); } catch (e) {
        // Wargaming's own words say more than the number; never with the key in them.
        var text = res.body.split(config.apiKey).join('***').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
        return bot.log.warn('Wargaming answers with HTTP', res.status + ':', text.slice(0, 300) || '(empty)');
      }
      if (data.status !== 'ok') return bot.log.warn('Wargaming reports:', data.error && data.error.message);
      var channels = bot.channels();
      entries.forEach(function (entry) {
        var channel = channels.filter(function (c) { return c.id === entry.channel; })[0];
        if (!channel) return bot.log.warn('channel', entry.channel, 'does not exist');
        var wanted = name(entry, data.data[entry.game]);
        if (channel.name === wanted) return;
        try {
          bot.setChannelName(entry.channel, wanted);
        } catch (e) {
          bot.log.warn('channel not renamed:', e.message);
        }
      });
    });
  }

  bot.every(Math.max(1, config.interval || 5) * 60000, update);
  bot.after(2000, update);
});
