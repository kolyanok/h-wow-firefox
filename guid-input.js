/* GUID text normalization only. No browser permissions, storage or game-memory access. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else if (typeof define === 'function' && define.amd) define([], factory);
  else if (!root.HWoWGuidInput)
    Object.defineProperty(root, 'HWoWGuidInput', { value: factory() });
})(globalThis, function () {
  'use strict';
  const MAX_LENGTH = 8192;

  function normalize(text) {
    if (typeof text !== 'string') throw new Error('Вставь GUID или строку чата с GUID.');
    if (text.length > MAX_LENGTH) throw new Error('Слишком длинный текст: допустимо не более 8192 символов.');
    if (!text.trim()) throw new Error('Вставь GUID или строку чата с GUID.');

    const values = new Set();
    // Keep malformed adjacent letters/digits in each token so a valid-looking
    // prefix of a longer or nonhex value is never accepted as a complete GUID.
    for (const match of text.matchAll(/0x[\p{L}\p{N}\p{M}_]*/giu)) {
      if (/[\p{L}\p{N}\p{M}_]$/u.test(text.slice(0, match.index)) ||
          !/^0x[0-9a-f]{16}$/i.test(match[0]))
        throw new Error('Нужен полный GUID: 0x и ровно 16 шестнадцатеричных цифр.');
      const value = match[0].toLowerCase();
      if (value === '0x0000000000000000') throw new Error('Нулевой GUID не подходит.');
      values.add(value);
    }
    if (!values.size) throw new Error('GUID не найден. Скопируй результат /dump UnitGUID("player").');
    if (values.size !== 1) throw new Error('В тексте несколько разных GUID. Вставь только GUID своего персонажа.');
    return values.values().next().value;
  }

  return Object.freeze({ normalize });
});
