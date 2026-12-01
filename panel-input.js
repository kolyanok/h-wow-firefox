/* Return pointer-operated game controls to the canvas without changing text-field editing. */
(() => {
  'use strict';
  if (globalThis.HWoWPanelInput) return;

  function bind(root, { canvas } = {}) {
    if (!root || typeof root.addEventListener !== 'function' || typeof canvas !== 'function')
      throw new TypeError('Нужны корень панели и функция поиска игрового поля.');

    function focusGame() {
      const target = canvas();
      if (target && typeof target.focus === 'function') target.focus({ preventScroll: true });
    }

    function actionControl(event) {
      const control = event.target?.closest?.('button, summary');
      return control && !control.disabled && !control.hasAttribute('data-hwow-preserve-focus') ? control : null;
    }

    root.addEventListener('pointerdown', event => {
      if (!event.isTrusted || event.button !== 0 || !actionControl(event)) return;
      // Cancelling only this pointer default avoids moving browser focus to the button.
      event.preventDefault();
    });
    root.addEventListener('click', event => {
      if (!event.isTrusted || event.detail <= 0 || !actionControl(event)) return;
      focusGame();
    }, true);

    return Object.freeze({ focusGame });
  }

  const api = Object.freeze({ bind });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else Object.defineProperty(globalThis, 'HWoWPanelInput', { value: api });
})();
