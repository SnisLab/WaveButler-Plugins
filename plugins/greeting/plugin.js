// Greets everyone who comes into the bot's channel.
registerPlugin({
  name: 'Greeting',
  version: '1.1',
  author: 'SnisLab',
  description: 'Sends a message to everyone who joins the bot\'s channel.',
  apiVersion: 1,
  translations: { de: {
    'Greeting': 'Begrüßung',
    'Sends a message to everyone who joins the bot\'s channel.': 'Schreibt jedem, der in den Channel des Bots kommt, eine Nachricht.',
    'Message': 'Nachricht',
    'Hello {nick}!': 'Hallo {nick}!',
  } },
  permissions: ['chat'],
  vars: [
    { name: 'text', title: 'Message', type: 'string', default: 'Hello {nick}!' },
  ],
}, function (bot, config) {
  function greet(client) {
    if (client.self || client.channel !== bot.self().channel) return;
    bot.message(client.id, config.text.replace('{nick}', client.nick));
  }
  // from another channel
  bot.on('clientMove', function (e) { greet(e.client); });
  // new on the server and straight into this channel
  bot.on('clientJoin', function (e) { greet(e.client); });
});
