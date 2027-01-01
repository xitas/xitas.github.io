'use strict';

// The command line. Until someone uses it, it types examples and shows what they
// find. Those are for the eyes only: screen readers get an empty field.
const Command = (() => {
  const EXAMPLES = ['make a photo smaller', 'choose the right http code', 'compare two texts', 'remove the location'];
  const HINT = 'What do you want to do?';
  const ROWS = 4; // Of an example.
  const KEY_MS = 75;
  const READ_MS = 3200;
  const ANNOUNCE_MS = 400; // After the last key, so that not every key is read out.

  const $ = (id) => document.getElementById(id);
  let rows = []; // What is shown.
  let active = -1;
  let playing = true;
  let timer = 0;

  function link({ text, label, address }, at) {
    const node = document.createElement('a');
    const [what, where] = [document.createElement('span'), document.createElement('span')];
    node.className = 'result';
    node.id = `result-${at}`;
    node.href = address;
    node.tabIndex = -1; // The arrow keys go to them.
    node.setAttribute('role', 'option');
    what.textContent = text;
    where.textContent = label;
    where.className = 'result-tool';
    node.append(what, where);
    return node;
  }

  function mark(at) {
    active = at;
    [...$('results').querySelectorAll('.result')].forEach((node, i) => node.setAttribute('aria-selected', String(i === at)));
    if (playing || at < 0) $('query').removeAttribute('aria-activedescendant');
    else $('query').setAttribute('aria-activedescendant', `result-${at}`);
    if (!playing && at >= 0) $(`result-${at}`).scrollIntoView({ block: 'nearest' });
  }

  function show(list, at) {
    rows = list;
    $('results').replaceChildren(...list.map(link));
    $('results').scrollTop = 0;
    mark(list.length ? at : -1);
  }

  function announce(text) {
    clearTimeout(timer);
    timer = setTimeout(() => ($('announce').textContent = text), ANNOUNCE_MS);
  }

  // ===== Examples =====

  let example = 0;
  let typed = EXAMPLES[0].length; // The page starts with the whole first one.

  function showExample() {
    const text = EXAMPLES[example].slice(0, typed);
    $('example').textContent = text;
    // The first letters fit too much; the last results stay until then.
    const found = typed > 3 ? Search.find(text) : [];
    if (found.length) show(found.slice(0, ROWS), 0);
  }

  function step() {
    if (typed < EXAMPLES[example].length) {
      typed++;
    } else {
      example = (example + 1) % EXAMPLES.length;
      typed = 1;
    }
    showExample();
    return typed === EXAMPLES[example].length ? READ_MS : KEY_MS;
  }

  function stopExamples() {
    if (!playing) return;
    playing = false;
    Clock.remove($('command'));
    $('results').removeAttribute('aria-hidden');
    $('query').setAttribute('aria-expanded', 'true');
    render();
  }

  // ===== Typing =====

  function render() {
    const text = $('query').value.trim();
    $('example').textContent = $('query').value ? '' : HINT;
    const found = Search.find(text);
    const nothing = text !== '' && !found.length;
    $('nothing').hidden = !nothing;
    $('nothing').textContent = nothing ? `Nothing found for “${text}”. These are all the tools:` : '';
    if (!text) {
      show(Search.find(EXAMPLES[0]).slice(0, ROWS), -1);
      announce('');
    } else if (nothing) {
      show(Tools.all, -1);
      announce(`Nothing found. All ${Tools.all.length} tools are shown.`);
    } else {
      show(found, 0);
      announce(found.length === 1 ? '1 result' : `${found.length} results`);
    }
  }

  function onKey(event) {
    if (event.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const last = rows.length - 1;
      if (event.key === 'ArrowDown') mark(active >= last ? 0 : active + 1);
      else mark(active <= 0 ? last : active - 1);
    } else if (event.key === 'Enter' && rows[active]) {
      event.preventDefault();
      if (event.ctrlKey || event.metaKey) window.open(rows[active].address, '_blank', 'noopener');
      else window.location.assign(rows[active].address);
    } else if (event.key === 'Escape' && $('query').value) {
      event.preventDefault();
      $('query').value = '';
      render();
    }
  }

  const isTyping = (node) => node instanceof HTMLElement && node.matches('input, textarea, select');

  function create() {
    const field = $('query');
    $('results').setAttribute('role', 'listbox');
    $('results').setAttribute('aria-label', 'Results');
    $('results').setAttribute('aria-hidden', 'true');
    show(Search.find(EXAMPLES[0]).slice(0, ROWS), 0);

    field.addEventListener('focus', stopExamples);
    field.addEventListener('input', () => (playing ? stopExamples() : render()));
    field.addEventListener('keydown', onKey);
    document.addEventListener('keydown', (event) => {
      if (event.key !== '/' || event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || isTyping(event.target)) return;
      event.preventDefault();
      field.focus();
      field.select();
    });

    Clock.add($('command'), step, { first: READ_MS });
    // Never stops in the middle of a word.
    Motion.onChange((on) => {
      if (on || !playing) return;
      typed = EXAMPLES[example].length;
      showExample();
    });
    // Typed before this script was there, or kept by the browser.
    if (field.value || document.activeElement === field) stopExamples();
  }

  return { EXAMPLES, create };
})();
