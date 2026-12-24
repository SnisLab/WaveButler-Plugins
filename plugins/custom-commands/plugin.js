// Answers chat commands with a fixed text, for example !rules.
registerPlugin({
  name: 'Custom commands',
  version: '1.0',
  author: 'SnisLab',
  description: 'Answers chat commands with a fixed text, for example !rules.',
  apiVersion: 1,
  translations: { de: {
    'Custom commands': 'Eigene Befehle',
    'Answers chat commands with a fixed text, for example !rules.': 'Beantwortet Chat-Befehle mit einem festen Text, zum Beispiel !regeln.',
    'Commands': 'Befehle',
    'Add command': 'Befehl hinzufügen',
    'Command': 'Befehl',
    'Answer': 'Antwort',
    'Answer privately': 'Privat antworten',
    'Seconds before the same person may ask again': 'Sekunden, bevor dieselbe Person erneut fragen darf',
    'Use {nick} for the name of the person.': '{nick} steht für den Namen der Person.',
    'without the exclamation mark, e.g. rules': 'ohne Ausrufezeichen, z. B. regeln',
  } },
  permissions: ['chat'],
  vars: [
    { name: 'commands', title: 'Commands', type: 'list', add: 'Add command', vars: [
      { name: 'name', title: 'Command', type: 'string', placeholder: 'without the exclamation mark, e.g. rules' },
      { name: 'answer', title: 'Answer', type: 'multiline', help: 'Use {nick} for the name of the person.' },
      { name: 'private', title: 'Answer privately', type: 'bool', default: false },
    ] },
    { name: 'wait', title: 'Seconds before the same person may ask again', type: 'number', default: 10 },
  ],
}, function (bot, config) {
  var last = {}; // uid + command -> time

  bot.on('chat', function (e) {
    var m = e.message.trim();
    if (m.charAt(0) !== '!') return;
    var word = m.slice(1).split(/\s+/)[0].toLowerCase();
    config.commands.forEach(function (c) {
      if (!c.name || !c.answer || c.name.replace(/^!/, '').toLowerCase() !== word) return;
      var key = e.client.uid + ' ' + word, now = Date.now();
      if (last[key] && now - last[key] < config.wait * 1000) return;
      last[key] = now;
      var text = c.answer.split('{nick}').join(e.client.nick);
      if (c.private || e.private) bot.message(e.client.id, text); else bot.say(text);
    });
  });
});
