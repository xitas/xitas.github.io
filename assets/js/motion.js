'use strict';

// Whether things on the page move. <html data-motion> is "on" or "off". Loaded
// before the body, so that nothing moves first and stops then.
const Motion = (() => {
  const KEY = 'motion';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const listeners = [];
  let on = false;

  const isOn = () => on;

  function apply(value) {
    on = value;
    document.documentElement.dataset.motion = on ? 'on' : 'off';
    for (const listener of listeners) listener(on);
  }

  // The setting of the device comes first, at every visit.
  const start = () => apply(!reduced.matches && Settings.get(KEY) !== 'off');

  function toggle() {
    Settings.set(KEY, on ? 'off' : 'on');
    apply(!on);
  }

  reduced.addEventListener('change', start);
  start();
  return { isOn, toggle, onChange: (listener) => void listeners.push(listener) };
})();
