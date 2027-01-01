'use strict';

// Finds tasks by what is typed, and the tool that a wrong address resembles.
const Search = (() => {
  // They say nothing about the task. A search with nothing else uses them all the same.
  const SMALL = new Set('a an and are at be can do for from get how i in into is it make me my of on or please the this to two want what with'.split(' '));
  const EXACT = 1;
  const START = 0.9;
  const INSIDE = 0.6;
  const TYPO = 0.5;
  const IN_WORDS = 0.7; // The search words count less than what is shown.
  const ENOUGH = 0.5; // The part of the typed words that a task must match.

  const plain = (text) => text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '').replace(/\bwi-fi\b/g, 'wifi');
  const split = (text) => plain(text).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const squeeze = (text) => split(text).join('');

  // How many letters were added, left out, changed or swapped with the next one.
  function distance(a, b) {
    let [before, last] = [[], Array.from({ length: b.length + 1 }, (_, j) => j)];
    for (let i = 1; i <= a.length; i++) {
      const row = [i];
      for (let j = 1; j <= b.length; j++) {
        row[j] = Math.min(row[j - 1] + 1, last[j] + 1, last[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], before[j - 2] + 1);
      }
      [before, last] = [last, row];
    }
    return last[b.length];
  }

  // Short words would resemble too many others.
  const allowed = (word) => (word.length < 4 ? 0 : word.length < 8 ? 1 : 2);

  function compare(typed, word) {
    if (typed === word) return EXACT;
    if (word.startsWith(typed)) return START;
    // "compressing", "photos"
    if (word.length > 3 && typed.startsWith(word) && typed.length - word.length < 4) return START;
    return typed.length > 2 && word.includes(typed) ? INSIDE : 0;
  }

  function resembles(typed, word) {
    const most = allowed(typed);
    if (!most || Math.abs(typed.length - word.length) > most) {
      // The start of a longer word, still being typed.
      return most > 0 && typed.length > 4 && word.length > typed.length && distance(typed, word.slice(0, typed.length)) <= 1 ? TYPO : 0;
    }
    return distance(typed, word) <= most ? TYPO : 0;
  }

  const index = Tools.tasks.map((task) => ({
    task,
    shown: [...split(`${task.text} ${task.label} ${task.tool.name}`), squeeze(task.tool.name)],
    words: split(task.words),
  }));

  function score({ shown, words }, typed, rule) {
    const best = (list) => list.reduce((most, word) => Math.max(most, rule(typed, word)), 0);
    return Math.max(best(shown), best(words) * IN_WORDS);
  }

  // The tasks that fit, best first.
  function find(text) {
    const typed = split(text);
    const telling = typed.filter((word) => !SMALL.has(word));
    const words = telling.length ? telling : typed;
    if (!words.length) return [];
    // Typing errors are looked for only in words that are nowhere as they are.
    const rules = words.map((word) => (index.some((entry) => score(entry, word, compare)) ? compare : resembles));
    return index
      .map((entry, order) => {
        const scores = words.map((word, i) => score(entry, word, rules[i]));
        return { task: entry.task, order, matched: scores.filter(Boolean).length, sum: scores.reduce((a, b) => a + b, 0) };
      })
      .filter(({ matched }) => matched && matched >= words.length * ENOUGH)
      .sort((a, b) => b.matched - a.matched || b.sum - a.sum || a.order - b.order)
      .map(({ task }) => task);
  }

  // The tool or task for an address that doesn't exist, or null.
  function suggest(pathname) {
    let path = pathname;
    try {
      path = decodeURIComponent(pathname);
    } catch {
      // Not valid, but it may still resemble a tool.
    }
    const parts = path.split('/').map((part) => squeeze(part.replace(/\.\w+$/, ''))).filter((part) => part.length > 1 && part.length < 40);
    for (const part of parts) {
      const near = Tools.all
        .map((row) => ({ row, far: Math.min(...[row.tool.id, row.tool.name].map((name) => (squeeze(name).startsWith(part) && part.length > 3 ? 0.5 : distance(part, squeeze(name))))) }))
        .sort((a, b) => a.far - b.far)[0];
      if (near.far <= allowed(part)) return near.row;
      // A search word, such as "exif", if it belongs to one tool only.
      const tasks = index.filter(({ shown, words }) => [...shown, ...words].includes(part)).map(({ task }) => task);
      if (new Set(tasks.map(({ tool }) => tool)).size === 1) {
        const oneAddress = new Set(tasks.map(({ address }) => address)).size === 1;
        return oneAddress ? tasks[0] : Tools.all.find(({ tool }) => tool === tasks[0].tool);
      }
    }
    return null;
  }

  return { find, suggest };
})();
