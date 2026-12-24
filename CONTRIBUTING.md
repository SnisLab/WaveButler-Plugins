# Contributing a plugin

1. Create `plugins/<id>/plugin.js`. The id may contain lower case letters, digits and `-`,
   and never changes later. A `README.md` next to it is welcome.
2. Everything is in that one file, at most 1 MiB, readable (not minified).
3. The manifest needs `name`, `version` (`1.0` or `1.0.2`), `description`, `author` and
   `apiVersion: 1`. Write texts in English and add `translations` if you can.
4. Ask only for the permissions and `httpHosts` the plugin really needs, and say in the pull
   request what each one is for.
5. **Raise `version` with every change.** Bots only notice a new version.

The API is described in [docs/API.md](docs/API.md), with
[types](docs/wavebutler-plugin.d.ts) for your editor. The existing plugins are good examples.

Every pull request is checked automatically and then read by a maintainer. Merging it
publishes a new release automatically, and the bots install the update within a day. By
contributing you agree that your plugin is published under the [MIT License](LICENSE).
