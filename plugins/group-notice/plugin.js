// Tells a server group when a member of another group joins or leaves.
registerPlugin({
  name: 'Group notice',
  version: '1.0',
  author: 'SnisLab',
  description: 'Sends a private message to the members of a group when someone of another group joins or leaves.',
  apiVersion: 1,
  translations: { de: {
    'Group notice': 'Gruppen-Hinweis',
    'Sends a private message to the members of a group when someone of another group joins or leaves.': 'Schreibt den Mitgliedern einer Gruppe privat, wenn jemand aus einer anderen Gruppe den Server betritt oder verlässt.',
    'Rules': 'Regeln',
    'Add rule': 'Regel hinzufügen',
    'When a member of this group …': 'Wenn ein Mitglied dieser Gruppe …',
    'joins': 'kommt',
    'leaves': 'geht',
    '… tell this group': '… sage dieser Gruppe Bescheid',
    'Message': 'Nachricht',
    '{nick} joined the server.': '{nick} ist auf dem Server.',
    'Use {nick} for the name.': '{nick} steht für den Namen.',
  } },
  permissions: ['chat'],
  vars: [
    { name: 'rules', title: 'Rules', type: 'list', add: 'Add rule', vars: [
      { name: 'who', title: 'When a member of this group …', type: 'group' },
      { name: 'event', title: 'joins', type: 'select', options: [
        { value: 'join', label: 'joins' }, { value: 'leave', label: 'leaves' } ] },
      { name: 'notify', title: '… tell this group', type: 'group' },
      { name: 'text', title: 'Message', type: 'string', default: '{nick} joined the server.', help: 'Use {nick} for the name.' },
    ] },
  ],
}, function (bot, config) {
  function tell(event, client) {
    if (client.self) return;
    config.rules.forEach(function (r) {
      if (r.event !== event || client.groups.indexOf(r.who) < 0) return;
      var text = r.text.split('{nick}').join(client.nick);
      bot.clients().forEach(function (c) {
        if (!c.self && c.id !== client.id && c.groups.indexOf(r.notify) >= 0) bot.message(c.id, text);
      });
    });
  }
  bot.on('clientJoin', function (e) { tell('join', e.client); });
  bot.on('clientLeave', function (e) { tell('leave', e.client); });
});
