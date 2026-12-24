// Types of the plugin API, version 1. For your editor, at the top of the plugin file:
// /// <reference path="wavebutler-plugin.d.ts" />

interface Client { id: number; dbid: number; uid: string; nick: string; channel: number; groups: number[]; self: boolean }
interface Channel { id: number; parent: number; name: string }
interface PlayerState { playing: boolean; title: string; source: string; position: number; volume: number; muted: boolean }

interface Events {
  connect: { reconnected: boolean };
  disconnect: { willReconnect: boolean };
  clientJoin: { client: Client };
  clientLeave: { client: Client };
  clientMove: { client: Client; from: number; to: number; by: string };
  chat: { client: Client; message: string; private: boolean };
  groupAdded: { client: Client; group: number };
  groupRemoved: { client: Client; group: number };
  player: PlayerState;
}

interface Bot {
  on<K extends keyof Events>(name: K, fn: (e: Events[K]) => void): void;
  self(): Client;
  /** Language the bot writes in, e.g. "de" or "en". */
  language(): string;
  clients(): Client[];
  client(id: number): Client | null;
  channels(): Channel[];
  /** Asks the server who is away, muted or idle. */
  presence(): Array<{ id: number; away: boolean; inputMuted: boolean; outputMuted: boolean; idle: number }>;
  say(text: string): void;
  message(clientId: number, text: string): void;
  move(clientId: number, channelId: number, password: string): void;
  setChannelName(channelId: number, name: string): void;
  setChannelDescription(channelId: number, text: string): void;
  broadcast(text: string): void;
  addGroup(dbid: number, groupId: number): void;
  removeGroup(dbid: number, groupId: number): void;
  every(ms: number, fn: () => void): void;
  after(ms: number, fn: () => void): void;
  /** Says a text in the channel of the bot. Needs the permission "speak". */
  speak(text: string): void;
  audio: {
    state(): PlayerState;
    play(source: string, title: string): void;
    stop(): void;
    setVolume(volume: number): void;
  };
  store: {
    get(key: string): string | null;
    set(key: string, value: string): void;
    delete(key: string): void;
    keys(): string[];
  };
  log: {
    info(...args: unknown[]): void;
    warn(...args: unknown[]): void;
    error(...args: unknown[]): void;
  };
  http: {
    request(
      options: { method?: string; url: string; headers?: Record<string, string>; body?: string },
      callback: (err: string | null, res: { status: number; body: string } | null) => void,
    ): void;
  };
}

interface Manifest {
  name: string;
  version?: string;
  description?: string;
  author?: string;
  apiVersion: 1;
  permissions?: Array<'chat' | 'move' | 'channels' | 'servergroups' | 'audio' | 'speak' | 'http'>;
  httpHosts?: string[];
  vars?: Var[];
  /** Language, then text as written in this file, then its translation. */
  translations?: Record<string, Record<string, string>>;
}

interface Var {
  name: string;
  title?: string;
  help?: string;
  type: 'string' | 'multiline' | 'password' | 'number' | 'bool' | 'select' | 'channel' | 'group' | 'groups' | 'list';
  default?: string | number | boolean;
  placeholder?: string;
  options?: Array<{ value: string; label: string }>;
  showIf?: Record<string, string | number | boolean>;
  vars?: Var[];
  add?: string;
}

declare function registerPlugin(manifest: Manifest, main: (bot: Bot, config: any) => void): void;
