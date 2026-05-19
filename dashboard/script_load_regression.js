const fs = require('fs');
const path = require('path');
const vm = require('vm');

const repoRoot = path.resolve(__dirname, '..');
const files = [
  'mod-runtime.js',
  'mod-config.js',
  'sidebar-folder.js',
  'statusbar-folder.js',
  'discord-statusbar.js',
  'tidal-statusbar.js',
];

function createStubElement() {
  return {
    style: {},
    dataset: {},
    className: '',
    classList: {
      add() {},
      remove() {},
      contains() { return false; },
      toggle() {},
    },
    appendChild() {},
    insertBefore() {},
    setAttribute() {},
    addEventListener() {},
    querySelector() { return null; },
    querySelectorAll() { return []; },
    closest() { return null; },
    remove() {},
    textContent: '',
  };
}

function buildContext() {
  const documentElement = createStubElement();
  const head = createStubElement();
  const body = createStubElement();
  const document = {
    head,
    body,
    documentElement,
    readyState: 'complete',
    createElement() { return createStubElement(); },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    getElementById() { return null; },
    addEventListener() {},
  };

  const window = {
    document,
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
    location: { href: 'chrome-extension://test/window.html' },
  };

  const context = {
    console,
    document,
    window,
    location: window.location,
    fetch() {
      return Promise.resolve({ catch() {} });
    },
    setTimeout() { return 1; },
    clearTimeout() {},
    setInterval() { return 1; },
    clearInterval() {},
    Event: function Event(type) { this.type = type; },
    MutationObserver: class MutationObserver {
      constructor() {}
      observe() {}
      disconnect() {}
    },
    chrome: {
      tabs: {
        update() {},
      },
    },
    navigator: {},
  };

  window.window = window;
  window.fetch = context.fetch;
  window.console = console;
  window.setTimeout = context.setTimeout;
  window.clearTimeout = context.clearTimeout;
  window.setInterval = context.setInterval;
  window.clearInterval = context.clearInterval;
  window.Event = context.Event;
  window.MutationObserver = context.MutationObserver;
  window.chrome = context.chrome;
  window.navigator = context.navigator;
  window.location = context.location;

  context.global = context;
  context.globalThis = context;
  context.self = window;

  return vm.createContext(context);
}

const context = buildContext();

for (let pass = 1; pass <= 2; pass += 1) {
  for (const file of files) {
    const source = fs.readFileSync(path.join(repoRoot, file), 'utf8');
    try {
      vm.runInContext(source, context, { filename: file });
    } catch (error) {
      console.error(`FAIL pass=${pass} file=${file}`);
      throw error;
    }
  }
}

console.log('script-load-regression: ok');
