/* Read-only movement-flag discovery. This module never writes game memory. */
(() => {
  'use strict';
  if (typeof location !== 'undefined' && !(globalThis.AddMeToYourAnticheatIfYouLoveHitler ? AddMeToYourAnticheatIfYouLoveHitler.current() :
      location.origin === 'https://lasthavens.com' && location.pathname === '/play')) return;
  if (globalThis.HWoWMotionProbe) return;


  function profiles() {
    if (globalThis.HWoWProfiles) return globalThis.HWoWProfiles;
    if (typeof module !== 'undefined' && module.exports) return require('./profiles.js');
    throw new Error('Модуль профилей клиента не загружен.');
  }

  const PHASES = Object.freeze([
    { tag: 'prepare', durationMs: 3000, message: 'Переключись в игру и приготовься. Пока стой на месте.' },
    { tag: 'still_before', durationMs: 1000, message: 'Стой на месте. Не нажимай клавиши движения.' },
    { tag: 'forward', durationMs: 2000, message: 'Сейчас держи W: двигайся вперёд.' },
    { tag: 'still_between', durationMs: 1000, message: 'Отпусти W. Стой на месте.' },
    { tag: 'backward', durationMs: 2000, message: 'Сейчас держи S: двигайся назад.' },
    { tag: 'still_after', durationMs: 1000, message: 'Отпусти S. Стой на месте.' }
  ]);
  const TOTAL_MS = 10000;
  const STEP_MS = 50;
  const IGNORE_MS = 250;
  const locks = new WeakMap();
  const arrayLength = Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, 'byteLength').get;
  const sharedLength = typeof SharedArrayBuffer === 'undefined' ? null :
    Object.getOwnPropertyDescriptor(SharedArrayBuffer.prototype, 'byteLength').get;
  const hex = value => `0x${value.toString(16)}`;
  const now = () => performance.now();

  function parseAddress(value) {
    if (typeof value !== 'string' || !/^0x[0-9a-f]{1,8}$/i.test(value))
      throw new Error('Неверный адрес в отчёте. Повтори поиск персонажа.');
    const result = Number.parseInt(value.slice(2), 16);
    if (result % 4) throw new Error('Адрес не выровнен. Повтори поиск персонажа.');
    return result;
  }

  function sharedBuffer(buffer) {
    try { arrayLength.call(buffer); return false; } catch (_) { /* Check shared brand. */ }
    if (sharedLength) {
      try { sharedLength.call(buffer); return true; } catch (_) { /* Reject unknown buffers. */ }
    }
    throw new Error('Тип памяти не подтверждён.');
  }

  function profileAPI() {
    if (globalThis.HWoWProfileDiagnostics) return globalThis.HWoWProfileDiagnostics;
    if (typeof module !== 'undefined' && module.exports) return require('./profile-diagnostics.js');
    throw new Error('Модуль проверки персонажа не загружен.');
  }

  function rowFromReport(report, layout) {
    const descriptors = new Set((report.descriptorCandidates || [])
      .filter(item => item.type === 25 && item.entry === 0 &&
        Number.isFinite(item.scale) && item.scale >= 0.1 && item.scale <= 10)
      .map(item => parseAddress(item.address)));
    const rows = [];
    for (const row of report.speedCandidates || []) {
      const address = parseAddress(row.address);
      const first = (row.descriptorLinks || []).filter(link => link.distanceToSpeed === layout.descriptorPointers[0]);
      const second = (row.descriptorLinks || []).filter(link => link.distanceToSpeed === layout.descriptorPointers[1]);
      if (first.length !== 1 || second.length !== 1) continue;
      const descriptor = parseAddress(first[0].descriptorAddress);
      if (!descriptors.has(descriptor) || descriptor !== parseAddress(second[0].descriptorAddress) ||
          parseAddress(first[0].pointerAddress) !== address + layout.descriptorPointers[0] ||
          parseAddress(second[0].pointerAddress) !== address + layout.descriptorPointers[1]) continue;
      rows.push(address);
    }
    if (rows.length !== 1) throw new Error('Для проверки нужен один подтверждённый персонаж.');
    return rows[0];
  }

  function mode(counts, total) {
    let value = 0, count = 0, unique = false;
    for (const [candidate, hits] of counts) {
      if (hits > count) { value = candidate >>> 0; count = hits; unique = true; }
      else if (hits === count) unique = false;
    }
    // Human reactions may consume part of a two-second movement phase. Require
    // a clear 60% majority, not a plurality, plus the exact five-phase pattern.
    return { value, count, unique, reliable: unique && count >= 3 && total >= 3 && count * 5 >= total * 3 };
  }

  function prepare(session, guid, build) {
    const layout = profiles().forSession(session);
    const validator = profileAPI();
    // Unknown builds may be inspected without creating a write controller.
    validator.capture(session, guid, build);
    const memory = session.memory;
    const report = session.report;
    const generation = session.generation;
    const row = rowFromReport(report, layout);
    const begin = row - 128;
    const kind = sharedBuffer(session.view());
    let state = 'idle', timer = null, result = null;
    let resolveRecord = null, statusCallback = () => {}, progressCallback = () => {};
    let phaseIndex = 0, phaseStarted = 0, started = null, lastTick = 0;
    const stats = PHASES.map(phase => ({ phase: phase.tag, samples: 0,
      words: Array.from({ length: 32 }, () => new Map()) }));
    let controller;

    function checkedBuffer() {
      if (session.memory !== memory || session.report !== report || session.generation !== generation)
        throw new Error('Состояние игры изменилось. Повтори поиск персонажа.');
      validator.capture(session, guid, build);
      const buffer = session.view();
      if (session.memory !== memory || session.report !== report || session.generation !== generation ||
          sharedBuffer(buffer) !== kind)
        throw new Error('Память игры изменилась. Проверка остановлена.');
      if (begin < 0 || row > new DataView(buffer).byteLength)
        throw new Error('Область движения больше недоступна.');
      return buffer;
    }

    function readWords() {
      const buffer = checkedBuffer();
      const words = [];
      if (kind) {
        const view = new Uint32Array(buffer, begin, 32);
        for (let index = 0; index < 32; index++) words.push(Atomics.load(view, index) >>> 0);
      } else {
        const view = new DataView(buffer);
        for (let index = 0; index < 32; index++) words.push(view.getUint32(begin + index * 4, true));
      }
      checkedBuffer();
      return words;
    }

    function compactPhases() {
      return stats.map(phase => ({ phase: phase.phase, samples: phase.samples,
        // Each entry is [relativeToSpeed, dominant uint32, count, unique mode].
        modes: phase.samples ? phase.words.map((counts, index) => {
          const item = mode(counts, phase.samples);
          return [index * 4 - 128, item.value, item.count, item.unique];
        }) : []
      }));
    }

    function candidates() {
      const found = [];
      for (let index = 0; index < 32; index++) {
        const modes = stats.slice(1).map(phase => mode(phase.words[index], phase.samples));
        if (!modes.every(item => item.reliable)) continue;
        const [before, forward, between, backward, after] = modes.map(item => item.value >>> 0);
        if (((before & 3) >>> 0) !== 0 || before !== between || before !== after ||
            forward !== ((before | 1) >>> 0) || backward !== ((before | 2) >>> 0)) continue;
        found.push({ relativeToSpeed: index * 4 - 128, address: hex(begin + index * 4),
          base: before, forward, backward });
      }
      return found;
    }

    function notify(callback, value) {
      try { callback(value); } catch (_) { /* UI failures must not strand a running probe. */ }
    }

    function finish(stage, message) {
      if (result) return result;
      if (timer !== null) { clearTimeout(timer); timer = null; }
      state = 'done';
      if (locks.get(memory) === controller) locks.delete(memory);
      result = { stage, mode: 'read_only', message, elapsedMs: started === null ? 0 : Math.max(0, now() - started),
        candidates: stage === 'done' ? candidates() : [], phaseSamples: compactPhases() };
      if (resolveRecord) { resolveRecord(result); resolveRecord = null; }
      notify(statusCallback, result);
      return result;
    }

    function announcePhase() {
      const phase = PHASES[phaseIndex];
      notify(statusCallback, { stage: 'phase', phase: phase.tag,
        durationMs: phase.durationMs, message: phase.message });
    }

    function tick() {
      timer = null;
      if (state !== 'recording') return;
      try {
        const time = now();
        if (!Number.isFinite(time) || time < lastTick || time - lastTick > 500 || time - started > 15000)
          throw new Error('Браузер задержал измерения. Оставь вкладку игры активной и повтори проверку.');
        lastTick = time;
        if (time - phaseStarted >= PHASES[phaseIndex].durationMs) {
          phaseIndex++;
          if (phaseIndex === PHASES.length) {
            checkedBuffer();
            finish('done', 'Проверка движения завершена. Найденные поля остаются кандидатами.');
            return;
          }
          phaseStarted = time;
          announcePhase();
          if (state !== 'recording') return;
        }
        const words = readWords();
        const age = time - phaseStarted;
        if (phaseIndex > 0 && age >= IGNORE_MS) {
          const phase = stats[phaseIndex];
          phase.samples++;
          for (let index = 0; index < 32; index++)
            phase.words[index].set(words[index], (phase.words[index].get(words[index]) || 0) + 1);
        }
        const before = PHASES.slice(0, phaseIndex).reduce((sum, phase) => sum + phase.durationMs, 0);
        notify(progressCallback, { phase: PHASES[phaseIndex].tag,
          elapsedMs: Math.max(0, time - started),
          remainingMs: Math.max(0, PHASES[phaseIndex].durationMs - age),
          percent: Math.min(100, Math.round((before + age) * 100 / TOTAL_MS)) });
        if (state === 'recording') timer = setTimeout(tick, STEP_MS);
      } catch (error) { finish('error', error.message || 'Проверка памяти не прошла.'); }
    }

    controller = Object.freeze({
      get active() { return state === 'recording'; },
      record({ onStatus = () => {}, onProgress = () => {} } = {}) {
        if (state !== 'idle') return Promise.reject(new Error('Эта проверка уже запускалась. Подготовь новую.'));
        if (locks.has(memory)) return Promise.reject(new Error('Проверка движения уже выполняется.'));
        if (typeof onStatus !== 'function' || typeof onProgress !== 'function')
          return Promise.reject(new Error('Некорректные обработчики проверки.'));
        try { checkedBuffer(); } catch (error) { return Promise.reject(error); }
        const initialTime = now();
        if (!Number.isFinite(initialTime)) return Promise.reject(new Error('Монотонный таймер недоступен.'));
        statusCallback = onStatus; progressCallback = onProgress;
        started = phaseStarted = lastTick = initialTime;
        state = 'recording'; locks.set(memory, controller);
        const pending = new Promise(resolve => { resolveRecord = resolve; });
        announcePhase();
        if (state === 'recording') tick();
        return pending;
      },
      cancel() { return finish('cancelled', 'Проверка движения отменена. Записей в память не было.'); }
    });
    return controller;
  }

  const api = Object.freeze({ prepare });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else Object.defineProperty(globalThis, 'HWoWMotionProbe', { value: api });
})();
