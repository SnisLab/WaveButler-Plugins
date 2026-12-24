# AFK mover

Moves clients who are away, muted or idle into a channel, and back when they return.

- The bot needs the right to move clients on the server. It knows how long somebody has been
  idle only with `b_virtualserver_client_list`; away and muted work without it.
- Groups can be excluded.
- The old channel is only kept in memory: after a restart nobody is moved back.
