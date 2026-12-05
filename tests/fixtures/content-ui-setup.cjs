'use strict';

// Shared disposable game/controller fixture. This never loads or writes a real game client.
module.exports = function installContentFixture(language = 'ru') {
    Object.defineProperty(navigator, 'language', { get: () => 'ru-RU' });
    const attach = Element.prototype.attachShadow;
    Element.prototype.attachShadow = function (options) {
      const root = attach.call(this, options);
      if (this.id === 'hwow-firefox-panel') globalThis.testPanelRoot = root;
      return root;
    };
    const values = { hwowLanguage: language };
    const state = globalThis.testFixture = { map: 0, discovers: 0, connects: 0, cancels: 0,
      trialPrepares: 0, flightPrepares: 0, speedStarts: 0, speedStops: 0, flightEnables: 0, flightDisables: 0,
      trial: null, flight: null, probe: null, probeStarts: 0, probeCancels: 0, diagnosticGuids: [], blockFlightDisable: false, values };
    globalThis.HWoWPlatform = { browserName: 'Chrome', mainWorld: true, storage: { local: {
      async get(keys) {
        return Object.fromEntries((Array.isArray(keys) ? keys : [keys])
          .filter(key => Object.hasOwn(values, key)).map(key => [key, values[key]]));
      },
      async set(input) { Object.assign(values, input); },
      async remove(key) { delete values[key]; }
    } } };
    globalThis.HWoWLocalPlayer = { supports: () => true };
    globalThis.HWoWMemory = { Session: class {
      constructor() { this.generation = 0; state.session = this; }
      cancel() { this.generation++; state.cancels++; }
      connect() {
        state.connects++; this.cancel(); this.memory = {}; this.report = { complete: false };
        return this.report;
      }
      view() {
        if (!this.memory) throw new Error('Fixture is disconnected');
        if (this.report?.localPlayer && this.report.localPlayer.map !== state.map)
          throw new Error('Fixture map changed');
        return this.memory;
      }
      async scan() {
        const result = this.discoverPlayer();
        delete result.localPlayer;
        return result;
      }
      discoverPlayer() {
        state.discovers++;
        this.report = { complete: true, guidProvided: true, truncated: false,
          guid: '0x0000000000001234', localPlayer: { map: state.map },
          speedCandidateCount: 1, speedCandidates: [], descriptorCandidates: [] };
        return this.report;
      }
    } };
    globalThis.HWoWProfileDiagnostics = { capture: (session, guid) => { state.diagnosticGuids.push(guid); session.view(); return {}; } };
    globalThis.HWoWCompatibility = { inspect: () => ({ compatible: true }) };
    globalThis.HWoWTrial = { prepare() {
      let complete, notify = () => {};
      state.trialPrepares++;
      const controller = { active: false,
        start({ onStatus }) {
          state.speedStarts++; this.active = true; notify = onStatus;
          notify({ stage: 'active' });
          return new Promise(resolve => { complete = resolve; });
        },
        stop() {
          state.speedStops++;
          if (state.throwSpeedStop) throw new Error('Fixture speed restoration failed');
          const finish = () => {
            this.active = false;
            const result = { stage: 'restored' };
            notify(result); complete?.(result); return result;
          };
          if (state.deferSpeedStop) return new Promise(resolve => { state.finishSpeedStop = () => resolve(finish()); });
          return finish();
        }
      };
      state.trial = controller;
      return controller;
    } };
    globalThis.HWoWFlight = { prepare: () => {
      state.flightPrepares++;
      const controller = { active: false,
      enable({ onStatus }) {
        state.flightEnables++; this.active = true;
        const result = { stage: 'active', message: 'Полёт включён.' };
        onStatus(result); return result;
      },
      disable() {
        state.flightDisables++;
        if (state.blockFlightDisable) return { stage: 'unconfirmed', message: 'Возврат флагов не подтверждён.' };
        this.active = false; return { stage: 'disabled', message: 'Исходные флаги полёта восстановлены.' };
      }
      };
      state.flight = controller;
      return controller;
    } };
    globalThis.HWoWTeleport = { prepare() {
      let position = { x: 1, y: 2, z: 3 };
      return { readPosition: () => ({ ...position }),
        diagnosePosition: () => ({ current: { ...position }, cached: { ...position }, separation: 0 }),
        moveTo(target) {
          const before = position; position = { ...target };
          return { stage: 'moved', before, after: { ...position } };
        }
      };
    } };
    globalThis.HWoWMotionProbe = { prepare() {
      let complete;
      const controller = { active: false,
        record({ onStatus }) { state.probeStarts++; this.active = true; onStatus?.({ stage: 'phase', message: 'Fixture probe pending' }); return new Promise(resolve => { complete = resolve; }); },
        cancel() { state.probeCancels++; this.active = false; complete?.({ stage: 'cancelled', message: 'Проверка отменена.' }); }
      };
      state.probe = controller;
      return controller;
    } };
    globalThis.HWoWGuidInput = { normalize: value => value };

};
