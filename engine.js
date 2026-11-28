/* H-WoW Firefox 0.9: read-only discovery. No writes to game memory. */
(() => {
  'use strict';
  if (typeof location !== 'undefined' &&
      (location.origin !== 'https://lasthavens.com' || location.pathname !== '/play')) return;
  if (globalThis.HWoWMemory) return;

  const bufferGetter = Object.getOwnPropertyDescriptor(WebAssembly.Memory.prototype, 'buffer').get;
  const near = (a, b) => Number.isFinite(a) && Math.abs(a - b) < 0.003;
  const hex = n => `0x${n.toString(16)}`;
  const pause = () => new Promise(resolve => setTimeout(resolve, 0));

  function pageMemory() {
    const page = window.wrappedJSObject;
    if (!page) throw new Error('Нужен Firefox: объект страницы недоступен.');
    const descriptor = Object.getOwnPropertyDescriptor(page, 'wasmMemory');
    if (!descriptor || !Object.hasOwn(descriptor, 'value') || !descriptor.value)
      throw new Error('Память игры пока не найдена. Дождись загрузки игрового мира.');
    return descriptor.value;
  }

  function getBuffer(memory) {
    try {
      // The intrinsic performs a WebAssembly.Memory brand check; never call a page getter.
      const buffer = bufferGetter.call(memory);
      const view = new DataView(buffer);
      if (!view.byteLength || view.byteLength > 0x100000000)
        throw new Error('unsupported size');
      return buffer;
    } catch (_) {
      throw new Error('Firefox не предоставил доступ к буферу WebAssembly. Нужна адаптация подключения.');
    }
  }

  function parseGUID(text) {
    const value = String(text).trim();
    if (!/^0x[0-9a-f]{16}$/i.test(value))
      throw new Error('GUID должен иметь вид 0x0000000000001234 (16 шестнадцатеричных цифр).');
    const id = BigInt(value);
    if (id === 0n) throw new Error('Нулевой GUID не подходит.');
    return { low: Number(id & 0xffffffffn), high: Number(id >> 32n) };
  }

  function speedRow(floats, start) {
    if (start + 9 > floats.length) return null;
    if (!near(floats[start], 2.5) || !near(floats[start + 2], 4.5) ||
        !near(floats[start + 3], 4.722222) || !near(floats[start + 4], 2.5)) return null;
    // Firefox may reject typed-array species/constructor access through an Xray.
    // Numeric reads work without calling page-compartment array methods.
    const row = [];
    for (let index = 0; index < 9; index++) row.push(floats[start + index]);
    // The prefix is a discovery heuristic. The remaining layout is unverified:
    // preserve bounded values for inspection without assigning them meanings.
    if (!row.every(value => Number.isFinite(value) && Math.abs(value) <= 100000) ||
        row[1] < 1 || row[1] > 80) return null;
    return row;
  }

  class Session {
    #scanContext = null;
    #facingFirst = null;

    constructor(provider = pageMemory) {
      this.provider = provider;
      this.memory = null;
      this.generation = 0;
      this.report = null;
    }
    connect() {
      this.cancel();
      this.report = null;
      this.memory = null;
      const memory = this.provider();
      const buffer = getBuffer(memory);
      this.memory = memory;
      this.report = { version: '0.9.0', mode: 'read_only', bytes: buffer.byteLength,
        shared: typeof SharedArrayBuffer !== 'undefined' &&
          Object.prototype.toString.call(buffer) === '[object SharedArrayBuffer]',
        speedCandidates: [], guidMatches: [], descriptorCandidates: [], complete: false };
      return { ...this.report };
    }
    cancel() {
      this.generation++;
      this.#scanContext = null;
      this.#facingFirst = null;
      if (this.report) delete this.report.facingCalibration;
    }
    view() {
      if (!this.memory) throw new Error('Сначала подключись к игре.');
      if (this.provider() !== this.memory) {
        this.cancel(); this.memory = null;
        throw new Error('Игра была перезапущена. Подключись заново.');
      }
      return getBuffer(this.memory);
    }
    async scan({ guid = '', progress = () => {} } = {}) {
      this.cancel();
      this.report = this.report ? { ...this.report, complete: false,
        speedCandidates: [], guidMatches: [], descriptorCandidates: [] } : null;
      const marker = guid.trim() ? parseGUID(guid) : null;
      const token = this.generation;
      const first = this.view();
      const limit = first.byteLength;
      const chunkBytes = 4 * 1024 * 1024;
      const rows = [], hits = [];
      let speedTotal = 0, guidTotal = 0;
      const started = Date.now();
      const little = new Uint8Array(new Uint32Array([0x01020304]).buffer)[0] === 4;
      if (!little) throw new Error('Порядок байтов этой платформы пока не поддержан.');
      for (let offset = 0; offset < limit; offset += chunkBytes) {
        if (token !== this.generation) throw new Error('Поиск остановлен.');
        if (Date.now() - started > 60000) throw new Error('Поиск превысил минуту и остановлен.');
        const buffer = this.view();
        if (buffer.byteLength < limit) throw new Error('Размер памяти изменился. Повтори поиск.');
        const stop = Math.min(offset + chunkBytes, limit);
        // Overlap permits complete structures across chunk boundaries; each start is visited once.
        const readEnd = Math.min(stop + 36, limit);
        const ints = new Uint32Array(buffer, offset, Math.floor((readEnd - offset) / 4));
        const floats = new Float32Array(buffer, offset, ints.length);
        for (let i = 0; i < (stop - offset) / 4; i++) {
          if (ints[i] === 0x40200000) {
            const row = speedRow(floats, i);
            if (row) {
              speedTotal++;
              if (rows.length < 256) rows.push({ offset: offset + i * 4, values: row });
            }
          }
          if (marker && ints[i] === marker.low && ints[i + 1] === marker.high) {
            guidTotal++;
            if (hits.length < 512) hits.push(offset + i * 4);
          }
        }
        progress(Math.round(stop * 100 / limit));
        await pause();
      }
      if (token !== this.generation) throw new Error('Поиск остановлен.');
      const diagnosticView = new DataView(this.view());
      const descriptors = [];
      // TrinityCore 3.3.5 UpdateFields describes this header in four-byte units.
      // These are layout candidates only, not proof of object ownership.
      for (const offset of hits) {
        if (offset + 20 > Math.min(limit, diagnosticView.byteLength)) continue;
        if (diagnosticView.getUint32(offset, true) !== marker.low ||
            diagnosticView.getUint32(offset + 4, true) !== marker.high ||
            diagnosticView.getUint32(offset + 8, true) !== 25 ||
            diagnosticView.getUint32(offset + 12, true) !== 0) continue;
        const scale = diagnosticView.getFloat32(offset + 16, true);
        if (Number.isFinite(scale) && scale >= 0.1 && scale <= 10)
          descriptors.push({ offset, scale });
      }
      const descriptorOffsets = new Set(descriptors.map(descriptor => descriptor.offset));
      const findDescriptorLinks = row => {
        const links = [];
        if (!descriptorOffsets.size) return links;
        for (let offset = Math.max(0, row.offset - 4096); offset < row.offset; offset += 4) {
          const target = diagnosticView.getUint32(offset, true);
          if (descriptorOffsets.has(target)) links.push({
            pointerAddress: hex(offset), descriptorAddress: hex(target),
            distanceToSpeed: offset - row.offset
          });
        }
        return links;
      };
      this.report = {
        ...this.report, bytes: limit, complete: true, elapsedMs: Date.now() - started,
        speedCandidateCount: speedTotal, guidMatchCount: guidTotal, guidProvided: !!marker,
        truncated: speedTotal > rows.length || guidTotal > hits.length,
        speedCandidates: rows.map(row => ({
          address: hex(row.offset), values: row.values,
          nearbyGuid: hits.filter(hit => Math.abs(hit - row.offset) <= 8192)
            .map(hit => ({ address: hex(hit), distance: hit - row.offset })),
          descriptorLinks: findDescriptorLinks(row)
        })),
        guidMatches: hits.map(hex),
        descriptorCandidates: descriptors.map(descriptor => ({
          address: hex(descriptor.offset), type: 25, entry: 0, scale: descriptor.scale
        }))
      };
      this.#scanContext = {
        memory: this.memory, generation: token, marker,
        truncated: this.report.truncated,
        candidates: rows.map(row => ({
          offset: row.offset,
          bits: Array.from(new Uint32Array(new Float32Array(row.values).buffer)),
          nearbyGuid: hits.filter(hit => Math.abs(hit - row.offset) <= 8192)
        }))
      };
      return this.report;
    }

    captureFacing(angle, phase = 'first') {
      if (phase !== 'first' && phase !== 'second') throw new Error('Неизвестный этап проверки направления.');
      if (!Number.isFinite(angle) || angle < -Math.PI || angle > 2 * Math.PI)
        throw new Error('Направление должно быть числом от -π до 2π.');
      const context = this.#scanContext;
      if (!this.report?.complete || !context || context.generation !== this.generation)
        throw new Error('Сначала выполни новый поиск с GUID персонажа.');
      if (!context.marker) throw new Error('Для проверки направления нужен поиск с GUID персонажа.');
      if (context.truncated) throw new Error('Результаты поиска усечены. Нужен более точный поиск.');
      const candidates = context.candidates.filter(row => row.nearbyGuid.length);
      if (candidates.length !== 1)
        throw new Error('Для проверки нужен ровно один кандидат рядом с GUID персонажа.');
      const row = candidates[0];
      const first = this.#facingFirst;
      if (phase === 'second') {
        if (!first || first.context !== context || first.generation !== this.generation)
          throw new Error('Сначала сохрани первое направление.');
        const delta = Math.abs(Math.atan2(Math.sin(angle - first.angle), Math.cos(angle - first.angle)));
        if (delta < 0.2) throw new Error('Поверни персонажа сильнее: нужно изменение хотя бы на 0,2 радиана.');
      }

      const validate = () => {
        const buffer = this.view();
        if (this.memory !== context.memory || context.generation !== this.generation)
          throw new Error('Игра изменилась. Повтори поиск.');
        const view = new DataView(buffer);
        if (row.offset < 0 || row.offset + 36 > view.byteLength)
          throw new Error('Таблица больше недоступна. Повтори поиск.');
        for (let index = 0; index < 9; index++) {
          if (view.getUint32(row.offset + index * 4, true) !== row.bits[index])
            throw new Error('Таблица изменилась. Повтори поиск перед проверкой направления.');
        }
        const matchingGuid = [], changedGuid = [];
        for (const offset of row.nearbyGuid) {
          if (offset < 0 || offset + 8 > view.byteLength ||
              view.getUint32(offset, true) !== context.marker.low ||
              view.getUint32(offset + 4, true) !== context.marker.high)
            changedGuid.push(offset);
          else matchingGuid.push(offset);
        }
        if (!matchingGuid.length)
          throw new Error('Не сохранилось ни одного совпадения GUID. Повтори поиск.');
        return { view, matchingGuid, changedGuid };
      };

      try {
        const before = validate();
        const view = before.view;
        const offsets = [];
        if (phase === 'first') {
          const begin = Math.max(0, row.offset - 1024);
          const end = Math.min(view.byteLength - 4, row.offset + 256);
          for (let offset = begin; offset <= end; offset += 4) {
            if (offset >= row.offset && offset < row.offset + 36) continue;
            const value = view.getFloat32(offset, true);
            if (Number.isFinite(value) && Math.abs(value - angle) <= 0.00005) offsets.push(offset);
          }
        } else {
          for (const offset of first.offsets) {
            const value = view.getFloat32(offset, true);
            if (Number.isFinite(value) && Math.abs(value - angle) <= 0.00005) offsets.push(offset);
          }
        }
        const matches = offsets.map(offset => {
          const result = { address: hex(offset), relativeToSpeed: offset - row.offset };
          if (offset >= 12) {
            const neighbors = [];
            for (let index = 3; index > 0; index--) neighbors.push(view.getFloat32(offset - index * 4, true));
            if (neighbors.every(value => Number.isFinite(value) && Math.abs(value) <= 100000))
              result.precedingFloats = neighbors;
          }
          return result;
        });
        const after = validate();
        // Nearby copies may be temporary. This intersection is diagnostic only;
        // it does not establish ownership of the table or authorize any writes.
        const survivingGuid = before.matchingGuid.filter(offset =>
          after.matchingGuid.includes(offset) &&
          (phase === 'first' || first.matchingGuid.includes(offset)));
        if (!survivingGuid.length)
          throw new Error('Не сохранилось ни одного прежнего совпадения GUID. Повтори поиск.');
        const changedGuid = row.nearbyGuid.filter(offset => !survivingGuid.includes(offset));
        const result = {
          phase, angle, matches,
          survivingGuid: survivingGuid.map(hex), changedGuid: changedGuid.map(hex)
        };
        this.#facingFirst = phase === 'first' ? {
          context, generation: this.generation, angle, offsets, matchingGuid: survivingGuid
        } : null;
        this.report.facingCalibration = result;
        return result;
      } catch (error) {
        this.#facingFirst = null;
        this.#scanContext = null;
        if (this.report) delete this.report.facingCalibration;
        throw error;
      }
    }
  }

  const api = Object.freeze({ Session, parseGUID, speedRow });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else Object.defineProperty(globalThis, 'HWoWMemory', { value: api });
})();
