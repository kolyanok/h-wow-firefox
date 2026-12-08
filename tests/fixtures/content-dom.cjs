'use strict';

// A deliberately small DOM fixture for lifecycle effects, not CSS/browser behavior.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');
const { TextEncoder } = require('node:util');
const installFixture = require('./content-ui-setup.cjs');
const project = path.resolve(__dirname, '../..');

class EventTarget {
  constructor() { this.listeners = new Map(); }
  addEventListener(name, callback, options) {
    const records = this.listeners.get(name) || [];
    records.push({ callback, capture: options === true || options?.capture, once: options?.once });
    this.listeners.set(name, records);
  }
  removeEventListener(name, callback) {
    this.listeners.set(name, (this.listeners.get(name) || []).filter(record => record.callback !== callback));
  }
  emit(name, fields = {}) {
    const event = { type: name, isTrusted: true, detail: 1, button: 0,
      target: this, defaultPrevented: false, stopPropagation() {}, stopImmediatePropagation() {},
      preventDefault() { this.defaultPrevented = true; }, ...fields };
    const ancestry = [];
    for (let node = this; node; node = node.parentNode) ancestry.push(node);
    for (const capture of [true, false]) {
      for (const node of capture ? [...ancestry].reverse() : ancestry) {
        for (const record of [...node.listeners.get(name) || []]) {
          if (Boolean(record.capture) !== capture) continue;
          record.callback(event);
          if (record.once) node.removeEventListener(name, record.callback);
        }
      }
    }
    return event;
  }
}

class Style {
  constructor() { this.properties = new Map(); }
  setProperty(name, value) { this.properties.set(name, String(value)); }
  getPropertyValue(name) { return this.properties.get(name) || ''; }
  removeProperty(name) { this.properties.delete(name); }
}

class Element extends EventTarget {
  constructor(tag, document) {
    super(); this.tagName = tag.toUpperCase(); this.ownerDocument = document;
    this.nodeType = 1; this.childNodes = []; this.attributes = new Map();
    this.style = new Style(); this.dataset = {}; this.className = ''; this.id = '';
    this._text = ''; this._value = undefined; this.hidden = false; this.disabled = false;
    const self = this;
    this.classList = {
      contains(name) { return self.className.split(/\s+/).includes(name); },
      add(...names) { self.className = [...new Set([...self.className.split(/\s+/), ...names])].filter(Boolean).join(' '); },
      remove(...names) { self.className = self.className.split(/\s+/).filter(name => !names.includes(name)).join(' '); },
      toggle(name, force) { const add = force ?? !this.contains(name); add ? this.add(name) : this.remove(name); return add; }
    };
  }
  get children() { return this.childNodes; }
  get parentElement() { return this.parentNode?.nodeType === 1 ? this.parentNode : null; }
  get isConnected() { return this.tagName === 'HTML' || Boolean(this.parentNode?.isConnected || this.host?.isConnected); }
  get textContent() { return this._text + this.childNodes.map(child => child.textContent).join(''); }
  set textContent(value) { this._text = String(value); this.replaceChildren(); }
  get value() {
    if (this._value !== undefined) return this._value;
    return this.tagName === 'SELECT' ? this.options[0]?.value || '' : '';
  }
  set value(value) { this._value = String(value); }
  get options() { return this.childNodes.filter(child => child.tagName === 'OPTION'); }
  setAttribute(name, value) { this.attributes.set(name, String(value)); if (name === 'id') this.id = String(value); }
  getAttribute(name) { return this.attributes.get(name) ?? null; }
  hasAttribute(name) { return this.attributes.has(name); }
  removeAttribute(name) { this.attributes.delete(name); }
  append(...nodes) { for (const node of nodes) { this.childNodes.push(node); node.parentNode = this; } }
  replaceChildren(...nodes) { for (const child of this.childNodes) child.parentNode = null; this.childNodes = []; this._value = undefined; this.append(...nodes); }
  remove() { if (this.parentNode) this.parentNode.childNodes = this.parentNode.childNodes.filter(child => child !== this); this.parentNode = null; }
  attachShadow() { const root = new Element('shadow-root', this.ownerDocument); root.host = this; this.shadowFixture = root; return root; }
  focus() { this.ownerDocument.activeElement = this; }
  select() { this.focus(); }
  matches(selector) {
    if (selector.startsWith('#')) return this.id === selector.slice(1);
    if (selector.startsWith('.')) return this.classList.contains(selector.slice(1));
    if (selector.includes('[')) {
      const match = /^(\w+)\[([\w-]+)(?:="([^"]*)")?\]$/.exec(selector);
      if (!match || this.tagName !== match[1].toUpperCase()) return false;
      const value = this[match[2]] ?? this.getAttribute(match[2]);
      return match[3] === undefined ? value != null : value === match[3];
    }
    return this.tagName === selector.toUpperCase();
  }
  closest(selector) { for (let node = this; node; node = node.parentElement) if (selector.split(',').some(part => node.matches(part.trim()))) return node; return null; }
  querySelectorAll(selector) { const result = []; for (const child of this.childNodes) { if (child.matches(selector)) result.push(child); result.push(...child.querySelectorAll(selector)); } return result; }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
  getElementById(id) { return this.querySelector('#' + id); }
}

class Document extends EventTarget {
  constructor() { super(); this.nodeType = 9; this.hidden = false;
    this.documentElement = new Element('html', this); this.body = new Element('body', this); this.documentElement.append(this.body);
    this.activeElement = this.body; const canvas = new Element('canvas', this); canvas.id = 'canvas'; this.body.append(canvas);
  }
  createElement(tag) { return new Element(tag, this); }
  getElementById(id) { return this.documentElement.getElementById(id); }
  querySelector(selector) { return this.documentElement.querySelector(selector); }
}

const settle = async () => { for (let turn = 0; turn < 32; turn++) await Promise.resolve(); };

async function loadPanel(siteId = 'shadopan', options = {}) {
  const { automatic = true } = options;
  const document = new Document(); const intervals = new Map(); const timeouts = new Map(); let timer = 0;
  const windowEvents = new EventTarget();
  const context = vm.createContext({ console, Element, document, navigator: {}, URL,
    location: new URL(siteId === 'shadopan' ? 'https://play.shadopan.com/' : 'https://lasthavens.com/play'),
    performance, crypto: webcrypto, TextEncoder, structuredClone, innerWidth: 1280, innerHeight: 900,
    setInterval(callback) { intervals.set(++timer, callback); return timer; },
    clearInterval(id) { intervals.delete(id); },
    setTimeout(callback) { timeouts.set(++timer, callback); return timer; },
    clearTimeout(id) { timeouts.delete(id); },
    addEventListener: windowEvents.addEventListener.bind(windowEvents)
  });
  context.window = context;
  context.fixtureOptions = { ...options, catalogKey: 'hwowLocations.' + siteId };
  vm.runInContext('(' + installFixture.toString() + ')("ru", fixtureOptions)', context);
  let pageSurface = context.window, runtimeMemory = null;
  if (options.runtimeWorld) {
    // Load the actual runtime modules in the name-check regression. Controllers
    // are not enabled; a tiny disposable memory has no real game/player state.
    const local = context.BlockMeIfYouAreANazi.storage.local;
    vm.runInContext(`for (const name of ['PatchMeIfYouAreANazi', 'BlockMeIfYouAreANazi', 'HWoWLocalPlayer',
      'HWoWProfileDiagnostics', 'HWoWCompatibility', 'HWoWTrial', 'HWoWFlight',
      'HWoWTeleport', 'HWoWMotionProbe', 'HWoWGuidInput']) delete globalThis[name];`, context);
    Object.assign(context, { WebAssembly, DataView, SharedArrayBuffer });
    runtimeMemory = new WebAssembly.Memory({ initial: 1 });
    document.scripts = [{ src: siteId === 'shadopan' ?
      'https://play.shadopan.com/builds/13e5ee95a/wow.js' :
      'https://lasthavens.com/builds/ad50558279/Wow.js' }];
    if (options.runtimeWorld === 'MAIN') {
      pageSurface = context;
      context[siteId === 'shadopan' ? 'nfMemory' : 'wasmMemory'] = runtimeMemory;
      context.postMessage = (message, origin) => {
        if (message.direction !== 'request') return;
        void Promise.resolve().then(async () => {
          let result, error;
          try { result = await local[message.method](message.value); }
          catch (failure) { error = failure.message; }
          windowEvents.emit('message', { source: context.window, origin,
            data: { channel: message.channel, direction: 'response', id: message.id, result, error } });
        });
      };
    } else {
      pageSurface = { [siteId === 'shadopan' ? 'nfMemory' : 'wasmMemory']: runtimeMemory };
      context.window = { wrappedJSObject: pageSurface, addEventListener: windowEvents.addEventListener.bind(windowEvents) };
      context.browser = { runtime: { id: 'fixture-extension' }, storage: { local } };
    }
    const modules = ['sites.js', ...(options.runtimeWorld === 'MAIN' ? ['chrome-bootstrap.js'] : []),
      'profiles.js', 'platform.js', 'i18n.js', 'player-context.js', 'local-player.js', 'engine.js',
      'profile-diagnostics.js', 'compatibility.js', 'trial.js', 'teleport.js', 'movement-probe.js',
      'flight.js', 'guid-input.js', 'locations.js', 'custom-locations.js', 'custom-location-store.js',
      'panel-input.js', 'content.js'];
    for (const name of modules)
      vm.runInContext(fs.readFileSync(path.join(project, name), 'utf8'), context, { filename: name });
  } else {
    context.HWoWLocalPlayer.supports = () => automatic;
    context.AddMeToYourAnticheatIfYouLoveHitler = { current: () => ({ id: siteId, title: siteId,
      profileId: siteId === 'shadopan' ? 'shadopan-mop-layout-v1' : 'lasthavens-wotlk-layout-v1' }),
      build: () => siteId === 'shadopan' ? 'ff0e47602830' : 'ad50558279' };
    const subscribers = new Set();
    context.HWoWI18n = { language: 'ru', t: (text, fields) => String(text).replace(/\{(\w+)\}/g, (all, key) => fields?.[key] ?? all),
      bind() {}, subscribe(callback) { subscribers.add(callback); }, setLanguage(language) { this.language = language; for (const callback of subscribers) callback(language); } };
    for (const name of ['locations.js', 'custom-locations.js', 'custom-location-store.js', 'panel-input.js', 'content.js'])
      vm.runInContext(fs.readFileSync(path.join(project, name), 'utf8'), context, { filename: name });
  }
  await settle();
  const root = context.testPanelRoot;
  const globals = vm.runInContext('globalThis', context);
  if (options.runtimeWorld === 'MAIN') pageSurface = vm.runInContext('window', context);
  return { context, globals, document, root, state: context.testFixture, pageSurface, runtimeMemory,
    host: document.getElementById('patch-me-if-you-are-a-nazi'),
    button(text) { return root.querySelectorAll('button').find(node => node.textContent === text); },
    tick: async () => { for (const callback of intervals.values()) callback(); await settle(); },
    settle,
    reinject: async () => { vm.runInContext(fs.readFileSync(path.join(project, 'content.js'), 'utf8'), context); await settle(); },
    pagehide: async () => { windowEvents.emit('pagehide'); await settle(); }
  };
}

module.exports = { loadPanel, settle };
