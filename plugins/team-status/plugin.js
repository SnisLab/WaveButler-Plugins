// Shows which team members are online, and opens or closes a support channel.
registerPlugin({
  name: 'Team and support',
  version: '1.0',
  author: 'SnisLab',
  description: 'Lists the team members who are online in a channel description, and opens or closes a support channel by name.',
  apiVersion: 1,
  translations: { de: {
    'Team and support': 'Team und Support',
    'Lists the team members who are online in a channel description, and opens or closes a support channel by name.': 'Listet die Teammitglieder, die online sind, in einer Channel-Beschreibung und öffnet oder schließt einen Support-Channel über seinen Namen.',
    'Team groups': 'Team-Gruppen',
    'Channel for the team list': 'Channel für die Team-Liste',
    'Title of the list': 'Überschrift der Liste',
    'Team online': 'Team online',
    'Text when nobody is online': 'Text, wenn niemand online ist',
    'Nobody of the team is online right now.': 'Gerade ist niemand vom Team online.',
    'Support channel': 'Support-Channel',
    'Support groups (open when one is online)': 'Support-Gruppen (offen, solange eine online ist)',
    'Name when open': 'Name, wenn offen',
    'Name when closed': 'Name, wenn geschlossen',
    'Support [open]': 'Support [offen]',
    'Support [closed]': 'Support [geschlossen]',
    'Tell the support team when someone comes into the support channel': 'Dem Support-Team Bescheid sagen, wenn jemand in den Support-Channel kommt',
    'Message': 'Nachricht',
    '{nick} is waiting in the support channel.': '{nick} wartet im Support-Channel.',
    'At most 40 characters.': 'Höchstens 40 Zeichen.',
    'Team members are the clients in these groups. The bot sees only the clients it may see.': 'Teammitglieder sind die Clients dieser Gruppen. Der Bot sieht nur die Clients, die er sehen darf.',
  } },
  permissions: ['channels', 'chat'],
  vars: [
    { name: 'teamGroups', title: 'Team groups', type: 'groups',
      help: 'Team members are the clients in these groups. The bot sees only the clients it may see.' },
    { name: 'teamChannel', title: 'Channel for the team list', type: 'channel' },
    { name: 'teamTitle', title: 'Title of the list', type: 'string', default: 'Team online' },
    { name: 'teamEmpty', title: 'Text when nobody is online', type: 'string', default: 'Nobody of the team is online right now.' },
    { name: 'supportChannel', title: 'Support channel', type: 'channel' },
    { name: 'supportGroups', title: 'Support groups (open when one is online)', type: 'groups' },
    { name: 'openName', title: 'Name when open', type: 'string', default: 'Support [open]', help: 'At most 40 characters.' },
    { name: 'closedName', title: 'Name when closed', type: 'string', default: 'Support [closed]', help: 'At most 40 characters.' },
    { name: 'notify', title: 'Tell the support team when someone comes into the support channel', type: 'bool', default: false },
    { name: 'notifyText', title: 'Message', type: 'string', default: '{nick} is waiting in the support channel.', showIf: { notify: true } },
  ],
}, function (bot, config) {
  var shownList = null, shownName = null;

  function inGroups(c, groups) {
    return !c.self && c.groups.some(function (g) { return groups.indexOf(g) >= 0; });
  }
  // Nicknames come from outside: no formatting or links in the description.
  function plain(s) { return String(s).replace(/\[/g, '(').replace(/\]/g, ')'); }

  function update() {
    var clients = bot.clients();
    if (config.teamChannel && config.teamGroups.length) {
      var team = clients.filter(function (c) { return inGroups(c, config.teamGroups); })
        .map(function (c) { return plain(c.nick); }).sort();
      var text = '[b]' + plain(config.teamTitle) + '[/b]\n' +
        (team.length ? team.map(function (n) { return '- ' + n; }).join('\n') : plain(config.teamEmpty));
      if (text !== shownList) {
        bot.setChannelDescription(config.teamChannel, text);
        shownList = text;
      }
    }
    if (config.supportChannel && config.supportGroups.length) {
      var open = clients.some(function (c) { return inGroups(c, config.supportGroups); });
      var name = (open ? config.openName : config.closedName).slice(0, 40);
      if (name && name !== shownName) {
        bot.setChannelName(config.supportChannel, name);
        shownName = name;
      }
    }
  }

  function safely() {
    try { update(); } catch (e) { bot.log.warn('team update failed: ' + e); shownList = shownName = null; }
  }

  ['connect', 'clientJoin', 'clientLeave', 'clientMove', 'groupAdded', 'groupRemoved'].forEach(function (name) {
    bot.on(name, function () { safely(); });
  });
  // a client who just left is still in the list while the event runs
  bot.on('clientLeave', function (e) {
    bot.after(1000, safely);
  });
  bot.every(60000, safely);

  if (config.notify) {
    bot.on('clientMove', function (e) {
      if (!config.supportChannel || e.to !== config.supportChannel || e.client.self) return;
      if (inGroups(e.client, config.supportGroups)) return;
      var text = config.notifyText.split('{nick}').join(e.client.nick);
      bot.clients().forEach(function (c) {
        if (inGroups(c, config.supportGroups)) bot.message(c.id, text);
      });
    });
  }
});
