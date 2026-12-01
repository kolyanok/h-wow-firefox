'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { bind } = require('../panel-input.js');

function page() {
  const listeners = new Map();
  const state = { focused: null, canvasCalls: [], gameEvents: [] };
  const canvas = { focus(options) { state.focused = canvas; state.canvasCalls.push(options); } };
  const root = {
    addEventListener(type, listener, options) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push({ listener, capture: options === true || !!options?.capture });
    },
    send(type, target, overrides = {}) {
      const event = { type, target, isTrusted: true, button: 0, detail: 1,
        defaultPrevented: false,
        preventDefault() { this.defaultPrevented = true; }, ...overrides };
      const registered = listeners.get(type) || [];
      for (const item of registered.filter(item => item.capture)) item.listener(event);
      overrides.targetAction?.();
      for (const item of registered.filter(item => !item.capture)) item.listener(event);
      return event;
    }
  };
  const button = { disabled: false, preserve: false,
    closest(selector) { assert.equal(selector, 'button, summary'); return button; },
    hasAttribute(name) { assert.equal(name, 'data-hwow-preserve-focus'); return button.preserve; } };
  const field = { closest() { return null; } };
  return { root, state, canvas, button, field, listeners };
}

test('pointer action buttons leave canvas focus usable for subsequent game paste', () => {
  const p = page();
  bind(p.root, { canvas: () => p.canvas });
  p.state.focused = p.canvas;
  const child = { closest: () => p.button };
  const down = p.root.send('pointerdown', child);
  if (!down.defaultPrevented) p.state.focused = p.button;
  assert.equal(p.state.focused, p.canvas);
  p.root.send('click', child);
  assert.equal(p.state.focused, p.canvas);
  assert.deepEqual(p.state.canvasCalls, [{ preventScroll: true }]);
  // The game's paste bridge routes by target. It must continue seeing the canvas.
  p.state.gameEvents.push({ type: 'paste', target: p.state.focused });
  assert.equal(p.state.gameEvents[0].target, p.canvas);
});

test('pointer actions return focus from an edited panel field to the game', () => {
  const p = page();
  bind(p.root, { canvas: () => p.canvas });
  p.state.focused = p.field;
  p.root.send('click', p.button);
  assert.equal(p.state.focused, p.canvas);
});

test('action buttons restore game focus before their own handler disables the button', () => {
  const p = page();
  bind(p.root, { canvas: () => p.canvas });
  p.state.focused = p.field;
  p.root.send('click', p.button, { targetAction() {
    assert.equal(p.state.focused, p.canvas);
    p.button.disabled = true;
  } });
  assert.equal(p.state.focused, p.canvas);
  assert.equal(p.button.disabled, true);
  assert.deepEqual(p.state.canvasCalls, [{ preventScroll: true }]);
});

test('keyboard button activation keeps Tab and Enter focus inside the panel', () => {
  const p = page();
  bind(p.root, { canvas: () => p.canvas });
  p.state.focused = p.button;
  p.root.send('keydown', p.button, { key: 'Enter' });
  p.root.send('click', p.button, { detail: 0 });
  p.root.send('keyup', p.button, { key: 'Enter' });
  assert.equal(p.state.focused, p.button);
  assert.deepEqual(p.state.canvasCalls, []);
});

test('pointer summary activation keeps its native details toggle and restores game focus', () => {
  const p = page();
  bind(p.root, { canvas: () => p.canvas });
  const summary = { closest() { return summary; }, hasAttribute: () => false };
  p.state.focused = p.field;
  let open = false;
  assert.equal(p.root.send('pointerdown', summary).defaultPrevented, true);
  const click = p.root.send('click', summary);
  if (!click.defaultPrevented) open = !open;
  assert.equal(open, true);
  assert.equal(p.state.focused, p.canvas);
});

test('native field focus, paste, copy, cut, and context menu remain untouched', () => {
  const p = page();
  bind(p.root, { canvas: () => p.canvas });
  p.state.focused = p.field;
  for (const type of ['pointerdown', 'click', 'paste', 'copy', 'cut', 'contextmenu', 'keydown', 'keyup']) {
    const event = p.root.send(type, p.field);
    assert.equal(event.defaultPrevented, false, type);
  }
  assert.equal(p.state.focused, p.field);
  assert.deepEqual(p.state.canvasCalls, []);
  assert.deepEqual([...p.listeners.keys()], ['pointerdown', 'click']);
});

test('clipboard action buttons may explicitly preserve panel focus', () => {
  const p = page();
  bind(p.root, { canvas: () => p.canvas });
  p.button.preserve = true;
  p.state.focused = p.field;
  assert.equal(p.root.send('pointerdown', p.button).defaultPrevented, false);
  p.root.send('click', p.button);
  assert.equal(p.state.focused, p.field);
  assert.deepEqual(p.state.canvasCalls, []);
});

test('untrusted events, secondary clicks, and disabled buttons do not take canvas focus', () => {
  const p = page();
  bind(p.root, { canvas: () => p.canvas });
  p.state.focused = p.field;
  assert.equal(p.root.send('pointerdown', p.button, { isTrusted: false }).defaultPrevented, false);
  p.root.send('click', p.button, { isTrusted: false });
  assert.equal(p.root.send('pointerdown', p.button, { button: 2 }).defaultPrevented, false);
  p.button.disabled = true;
  assert.equal(p.root.send('pointerdown', p.button).defaultPrevented, false);
  p.root.send('click', p.button);
  assert.equal(p.state.focused, p.field);
  assert.deepEqual(p.state.canvasCalls, []);
});

test('focusGame restores focus on close and tolerates a canvas that is temporarily absent', () => {
  const p = page();
  let target = null;
  const input = bind(p.root, { canvas: () => target });
  assert.doesNotThrow(() => input.focusGame());
  target = p.canvas;
  input.focusGame();
  assert.equal(p.state.focused, p.canvas);
  assert.deepEqual(p.state.canvasCalls, [{ preventScroll: true }]);
});

test('binding rejects incomplete dependencies without attaching partial listeners', () => {
  const p = page();
  assert.throws(() => bind(null, { canvas: () => p.canvas }), TypeError);
  assert.throws(() => bind(p.root), TypeError);
  assert.equal(p.listeners.size, 0);
});
