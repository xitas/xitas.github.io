'use strict';

// Moves the small demos. Each is in the page with all its states on top of each
// other; <… data-step> says which one the styles show. Here only the steps are
// counted: data-hold has how long each one stays, in tenths of a second.
const Demos = (() => {
  const FIRST_MS = 1200;
  const APART_MS = 700; // So that they don't start together.

  function create() {
    [...document.querySelectorAll('[data-hold]')].forEach((node, i) => {
      const holds = node.dataset.hold.split(' ').map((tenths) => Number(tenths) * 100);
      const step = () => {
        const next = (Number(node.dataset.step) + 1) % holds.length;
        node.dataset.step = next;
        return holds[next];
      };
      Clock.add(node, step, { first: FIRST_MS + i * APART_MS, spaced: node.classList.contains('card') });
    });
  }

  return { create };
})();
