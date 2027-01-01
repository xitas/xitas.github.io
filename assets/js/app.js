'use strict';

// Connects the header, the command line and the demos.
const App = (() => {
  const $ = (id) => document.getElementById(id);
  const themeButtons = [...document.querySelectorAll('[data-theme-choice]')];

  function showTheme() {
    for (const button of themeButtons) button.setAttribute('aria-pressed', String(button.dataset.themeChoice === Theme.current()));
  }

  for (const button of themeButtons) {
    button.addEventListener('click', () => {
      Theme.choose(button.dataset.themeChoice);
      showTheme();
    });
  }
  showTheme();

  $('motion').addEventListener('click', Motion.toggle);

  function openMenu(isOpen) {
    $('more-menu').hidden = !isOpen;
    $('more').setAttribute('aria-expanded', String(isOpen));
  }
  $('more').addEventListener('click', () => {
    openMenu($('more-menu').hidden);
    $('more').focus(); // Safari doesn't focus a clicked button.
  });
  document.addEventListener('pointerdown', (event) => {
    if (!$('more-holder').contains(event.target)) openMenu(false);
  });
  // Leaving the menu with Tab closes it.
  $('more-holder').addEventListener('focusout', (event) => {
    if (event.relatedTarget && !$('more-holder').contains(event.relatedTarget)) openMenu(false);
  });
  // Before all others, because Escape clears the command line too.
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key !== 'Escape' || event.isComposing || $('more-menu').hidden) return;
      event.preventDefault();
      event.stopPropagation();
      openMenu(false);
      $('more').focus();
    },
    true,
  );

  Command.create();
  Demos.create();
  document.documentElement.dataset.ready = 'true';
  return { openMenu };
})();
