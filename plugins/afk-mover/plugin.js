// Moves clients who are away, muted or idle into one channel, and back again.
registerPlugin({
  name: 'AFK mover',
  version: '1.0',
  author: 'SnisLab',
  description: 'Moves clients who are away, muted or idle into a channel, and back when they return.',
  apiVersion: 1,
  translations: { de: {
    'AFK mover': 'AFK-Mover',
    'Moves clients who are away, muted or idle into a channel, and back when they return.': 'Verschiebt Abwesende, Stumme und Inaktive in einen Channel und zurück, wenn sie wieder da sind.',
    'AFK channel': 'AFK-Channel',
    'Clients marked as away': 'Clients, die „abwesend“ sind',
    'Clients with muted speakers': 'Clients mit stummen Lautsprechern',
    'Clients with muted microphone': 'Clients mit stummem Mikrofon',
    'Minutes without activity (0 = never)': 'Minuten ohne Aktivität (0 = nie)',
    'Move back when they return': 'Zurückschieben, wenn sie wieder da sind',
    'Never move these groups': 'Diese Gruppen nie verschieben',
    'Check every … seconds': 'Prüfen alle … Sekunden',
    'A microphone is often muted on purpose while listening: use it with care.': 'Ein Mikrofon wird beim Zuhören oft absichtlich stumm geschaltet: mit Bedacht einschalten.',
  } },
  permissions: ['move'],
  vars: [
    { name: 'channel', title: 'AFK channel', type: 'channel' },
    { name: 'away', title: 'Clients marked as away', type: 'bool', default: true },
    { name: 'speakers', title: 'Clients with muted speakers', type: 'bool', default: true },
    { name: 'microphone', title: 'Clients with muted microphone', type: 'bool', default: false,
      help: 'A microphone is often muted on purpose while listening: use it with care.' },
    { name: 'idle', title: 'Minutes without activity (0 = never)', type: 'number', default: 30 },
    { name: 'back', title: 'Move back when they return', type: 'bool', default: true },
    { name: 'except', title: 'Never move these groups', type: 'groups' },
    { name: 'every', title: 'Check every … seconds', type: 'number', default: 10 },
  ],
}, function (bot, config) {
  var origin = {}; // client id -> channel before the move

  function sleeping(p) {
    return (config.away && p.away) || (config.speakers && p.outputMuted) ||
      (config.microphone && p.inputMuted) || (config.idle > 0 && p.idle >= config.idle * 60);
  }

  function check() {
    if (!config.channel) return;
    var clients = {};
    bot.clients().forEach(function (c) { clients[c.id] = c; });
    bot.presence().forEach(function (p) {
      var c = clients[p.id];
      if (!c || c.self) return;
      if (c.groups.some(function (g) { return config.except.indexOf(g) >= 0; })) return;
      if (sleeping(p)) {
        if (c.channel !== config.channel) {
          origin[c.id] = c.channel;
          bot.move(c.id, config.channel, '');
        }
      } else if (config.back && origin[c.id] !== undefined) {
        // only if they are still where we put them
        if (c.channel === config.channel) bot.move(c.id, origin[c.id], '');
        delete origin[c.id];
      }
    });
  }

  bot.every(Math.max(1, config.every) * 1000, function () {
    try { check(); } catch (e) { bot.log.warn('afk check failed: ' + e); }
  });
  bot.on('clientLeave', function (e) { delete origin[e.client.id]; });
});
