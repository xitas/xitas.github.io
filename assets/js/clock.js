'use strict';

// The one clock for everything that moves. It sets a single timer, for the next
// change that can be seen. While motion is off, the tab is hidden or nothing
// that moves is on the screen, there is no timer at all.
const Clock = (() => {
  const GAP_MS = 400; // Between the changes of two demos.
  const jobs = new Map(); // By the element that changes.
  let timer = 0;
  let lastChange = -GAP_MS;

  const now = () => performance.now();

  // A job that stops keeps the time it had left, so that nothing piles up.
  function update() {
    const runs = Motion.isOn() && !document.hidden;
    for (const job of jobs.values()) {
      const active = runs && job.visible;
      if (active && !job.active) job.due = now() + job.left;
      if (!active && job.active) job.left = Math.max(0, job.due - now());
      job.active = active;
    }
    clearTimeout(timer);
    timer = 0;
    const next = [...jobs.values()].filter((job) => job.active).sort((a, b) => a.due - b.due)[0];
    if (next) timer = setTimeout(() => run(next), Math.max(0, next.due - now()));
  }

  function run(job) {
    if (job.spaced && now() - lastChange < GAP_MS) {
      job.due = lastChange + GAP_MS;
    } else {
      if (job.spaced) lastChange = now();
      job.due = now() + job.step();
    }
    update();
  }

  const observer = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      const job = jobs.get(target);
      if (job) job.visible = isIntersecting;
    }
    update();
  });

  // `step` makes one change and returns the milliseconds until the next. Spaced
  // jobs never change at the same moment.
  function add(node, step, { first = 0, spaced = false } = {}) {
    jobs.set(node, { step, spaced, left: first, due: 0, visible: false, active: false });
    observer.observe(node);
  }

  function remove(node) {
    jobs.delete(node);
    observer.unobserve(node);
    update();
  }

  document.addEventListener('visibilitychange', update);
  Motion.onChange(update);
  return { add, remove };
})();
